import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import { createApiApp } from '../server/app.ts';
import { ResendBusinessNotifier } from '../server/resendNotifier.ts';
import { SupabaseServiceRequestRepository } from '../server/supabaseRepository.ts';
import { CloudflareTurnstileVerifier } from '../server/turnstileVerifier.ts';

interface ControlledProviderHarness {
  usedTokens: Set<string>;
  dbRows: Map<string, Record<string, unknown>>;
  sentEmails: Array<{
    from: string;
    to: string[];
    replyTo?: string;
    subject: string;
    html: string;
    text: string;
  }>;
  turnstileMode:
    | 'ok'
    | 'invalid'
    | 'expired'
    | 'wrong-host'
    | 'network-error';
  supabaseMode: 'ok' | 'db-error';
  resendMode: 'ok' | 'api-error';
  baseUrl: string;
  close: () => Promise<void>;
}

async function createE2EHarness(
  nowIso = '2026-12-01T18:00:00Z'
): Promise<ControlledProviderHarness> {
  const usedTokens = new Set<string>();
  const dbRows = new Map<string, Record<string, unknown>>();
  const sentEmails: ControlledProviderHarness['sentEmails'] = [];

  const harness: Omit<ControlledProviderHarness, 'baseUrl' | 'close'> = {
    usedTokens,
    dbRows,
    sentEmails,
    turnstileMode: 'ok',
    supabaseMode: 'ok',
    resendMode: 'ok',
  };

  const verifier = new CloudflareTurnstileVerifier({
    secretKey: 'test_turnstile_secret',
    fetchImpl: (async (_url, init) => {
      if (harness.turnstileMode === 'network-error') {
        throw new Error('Turnstile network outage');
      }
      const params = new URLSearchParams(String(init?.body ?? ''));
      const token = params.get('response') ?? '';

      if (harness.turnstileMode === 'invalid') {
        return new Response(
          JSON.stringify({
            success: false,
            'error-codes': ['invalid-input-response'],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (harness.turnstileMode === 'expired' || usedTokens.has(token)) {
        return new Response(
          JSON.stringify({
            success: false,
            'error-codes': ['timeout-or-duplicate'],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      usedTokens.add(token);
      if (harness.turnstileMode === 'wrong-host') {
        return new Response(
          JSON.stringify({
            success: true,
            hostname: 'wrong-domain.example.com',
            action: 'service_request',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({
          success: true,
          hostname: '127.0.0.1',
          action: 'service_request',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }) as typeof fetch,
  });

  const repository = new SupabaseServiceRequestRepository({
    supabaseUrl: 'https://test-project.supabase.co',
    supabaseSecretKey: 'sb_secret_e2e_key',
    fetchImpl: (async (input, init) => {
      if (harness.supabaseMode === 'db-error') {
        return new Response(
          JSON.stringify({ code: '53300', message: 'too many connections' }),
          { status: 503, headers: { 'Content-Type': 'application/json' } }
        );
      }
      const url = new URL(typeof input === 'string' ? input : input.toString());
      const method = (init?.method ?? 'GET').toUpperCase();

      if (method === 'POST') {
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<
          string,
          unknown
        >;
        const key = String(body.idempotency_key);
        if (dbRows.has(key)) {
          return new Response(
            JSON.stringify({ code: '23505', message: 'duplicate key' }),
            { status: 409, headers: { 'Content-Type': 'application/json' } }
          );
        }
        const created = {
          id: `req-${dbRows.size + 1}`,
          created_at: nowIso,
          ...body,
        };
        dbRows.set(key, created);
        return new Response(JSON.stringify(created), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (method === 'GET') {
        const key = (url.searchParams.get('idempotency_key') ?? '').replace(
          /^eq\./,
          ''
        );
        return new Response(JSON.stringify(dbRows.get(key) ?? null), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (method === 'PATCH') {
        const id = (url.searchParams.get('id') ?? '').replace(/^eq\./, '');
        const patch = JSON.parse(String(init?.body ?? '{}')) as Record<
          string,
          unknown
        >;
        for (const row of dbRows.values()) {
          if (row.id === id) {
            Object.assign(row, patch);
          }
        }
        return new Response(null, { status: 204 });
      }

      return new Response('Not Found', { status: 404 });
    }) as typeof fetch,
  });

  const notifier = new ResendBusinessNotifier({
    apiKey: 're_e2e_test_key',
    fromEmail: 'CurrentCare <requests@example.com>',
    recipientEmail: 'dispatch@example.com',
    now: () => new Date('2026-12-01T18:00:05Z'),
    client: {
      send: async (payload) => {
        if (harness.resendMode === 'api-error') {
          return {
            data: null,
            error: {
              name: 'application_error',
              message: 'Temporary delivery issue',
              statusCode: 500,
            },
          };
        }
        sentEmails.push(payload);
        return { data: { id: `email_${sentEmails.length}` }, error: null };
      },
    },
  });

  const app = createApiApp({
    turnstileVerifier: verifier,
    repository,
    notifier,
    allowedHostnames: ['127.0.0.1'],
    now: () => new Date(nowIso),
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr !== 'string');

  return Object.assign(harness, {
    baseUrl: `http://127.0.0.1:${addr.port}`,
    close: () =>
      new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      ),
  });
}

const BASE_PAYLOAD = {
  requestType: 'service',
  fullName: 'Evelyn Carter',
  phone: '(214) 555-0188',
  email: 'evelyn.carter@example.com',
  category: 'electrical',
  description: 'Hallway dimmer switch buzzes and flickers overhead lights.',
  address: '1500 Commerce St',
  city: 'Dallas',
  zipCode: '75201',
  preferredDate: '2026-12-05',
  preferredWindow: 'morning',
};

test('Stage 6 E2E: Successful service request and quote request full flow', async () => {
  const h = await createE2EHarness();
  try {
    // Service request
    const r1 = await fetch(`${h.baseUrl}/api/service-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...BASE_PAYLOAD,
        turnstileToken: 'tok-svc-1',
        idempotencyKey: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
      }),
    });
    assert.equal(r1.status, 201);
    const j1 = (await r1.json()) as {
      ok: boolean;
      outcome: string;
      notificationStatus: string;
    };
    assert.equal(j1.ok, true);
    assert.equal(j1.outcome, 'saved_and_notified');
    assert.equal(j1.notificationStatus, 'sent');
    assert.equal(h.dbRows.size, 1);
    assert.equal(h.sentEmails.length, 1);
    assert.equal(h.sentEmails[0].subject, 'New Service Request — Evelyn Carter');

    // Quote request
    const r2 = await fetch(`${h.baseUrl}/api/service-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...BASE_PAYLOAD,
        requestType: 'quote',
        category: 'maintenance',
        city: 'Plano',
        zipCode: '75024',
        turnstileToken: 'tok-quote-1',
        idempotencyKey: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2',
      }),
    });
    assert.equal(r2.status, 201);
    const j2 = (await r2.json()) as { ok: boolean; outcome: string };
    assert.equal(j2.outcome, 'saved_and_notified');
    assert.equal(h.dbRows.size, 2);
    assert.equal(h.sentEmails.length, 2);
    assert.equal(h.sentEmails[1].subject, 'New Quote Request — Evelyn Carter');
    assert.ok(h.sentEmails[1].text.includes('CURRENTCARE — NEW QUOTE REQUEST'));
  } finally {
    await h.close();
  }
});

test('Stage 6 E2E: Invalid fields, Dallas date rules, and Turnstile failures never hit DB or Resend', async () => {
  // 2026-12-02T03:00:00Z is Dec 1 21:00 CST in Dallas
  const h = await createE2EHarness('2026-12-02T03:00:00Z');
  try {
    // Today in Dallas (2026-12-01) rejected
    const todayRes = await fetch(`${h.baseUrl}/api/service-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...BASE_PAYLOAD,
        preferredDate: '2026-12-01',
        turnstileToken: 'tok-date-today',
        idempotencyKey: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1',
      }),
    });
    assert.equal(todayRes.status, 400);
    assert.equal(h.dbRows.size, 0);
    assert.equal(h.sentEmails.length, 0);

    // Tomorrow in Dallas (2026-12-02) accepted
    const tomorrowRes = await fetch(`${h.baseUrl}/api/service-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...BASE_PAYLOAD,
        preferredDate: '2026-12-02',
        turnstileToken: 'tok-date-tomorrow',
        idempotencyKey: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2',
      }),
    });
    assert.equal(tomorrowRes.status, 201);

    // Reused Turnstile token rejected
    const reusedRes = await fetch(`${h.baseUrl}/api/service-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...BASE_PAYLOAD,
        preferredDate: '2026-12-03',
        turnstileToken: 'tok-date-tomorrow', // reused!
        idempotencyKey: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb3',
      }),
    });
    assert.equal(reusedRes.status, 403);
    assert.equal(h.dbRows.size, 1);

    // Wrong hostname Turnstile failure
    h.turnstileMode = 'wrong-host';
    const wrongHostRes = await fetch(`${h.baseUrl}/api/service-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...BASE_PAYLOAD,
        turnstileToken: 'tok-host',
        idempotencyKey: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb4',
      }),
    });
    assert.equal(wrongHostRes.status, 403);
    assert.equal(h.dbRows.size, 1);

    // Network failure on Turnstile
    h.turnstileMode = 'network-error';
    const netRes = await fetch(`${h.baseUrl}/api/service-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...BASE_PAYLOAD,
        turnstileToken: 'tok-net',
        idempotencyKey: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb5',
      }),
    });
    assert.equal(netRes.status, 503);
    assert.equal(h.dbRows.size, 1);
    assert.equal(h.sentEmails.length, 1);
  } finally {
    await h.close();
  }
});

test('Stage 6 E2E: DB error stops Resend; Resend error preserves DB row; duplicate idempotency key does not duplicate', async () => {
  const h = await createE2EHarness();
  try {
    // 1. DB error stops Resend
    h.supabaseMode = 'db-error';
    const dbErr = await fetch(`${h.baseUrl}/api/service-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...BASE_PAYLOAD,
        turnstileToken: 'tok-db-err',
        idempotencyKey: 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1',
      }),
    });
    assert.equal(dbErr.status, 503);
    assert.equal(h.dbRows.size, 0);
    assert.equal(h.sentEmails.length, 0);

    // 2. DB succeeds, Resend fails -> preserves DB row with failed status
    h.supabaseMode = 'ok';
    h.resendMode = 'api-error';
    const key = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc2';
    const partial = await fetch(`${h.baseUrl}/api/service-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...BASE_PAYLOAD,
        turnstileToken: 'tok-resend-err-1',
        idempotencyKey: key,
      }),
    });
    assert.equal(partial.status, 201);
    const partialJson = (await partial.json()) as {
      outcome: string;
      notificationStatus: string;
    };
    assert.equal(partialJson.outcome, 'saved_notification_failed');
    assert.equal(partialJson.notificationStatus, 'failed');
    assert.equal(h.dbRows.size, 1);
    assert.equal(h.dbRows.get(key)?.notification_status, 'failed');

    // 3. Idempotent retry with fresh token returns existing row without duplicating
    const retry = await fetch(`${h.baseUrl}/api/service-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...BASE_PAYLOAD,
        turnstileToken: 'tok-resend-err-2',
        idempotencyKey: key,
      }),
    });
    assert.equal(retry.status, 200);
    const retryJson = (await retry.json()) as { idempotentReplay: boolean };
    assert.equal(retryJson.idempotentReplay, true);
    assert.equal(h.dbRows.size, 1);
    assert.equal(h.sentEmails.length, 0);
  } finally {
    await h.close();
  }
});

test('Stage 6 Regression: Untrusted Host/X-Forwarded-Host headers cannot bypass canonical hostname check', async () => {
  const h = await createE2EHarness();
  try {
    h.turnstileMode = 'wrong-host'; // Siteverify returns 'wrong-domain.example.com'
    const spoofed = await fetch(`${h.baseUrl}/api/service-requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Forwarded-Host': 'wrong-domain.example.com',
      },
      body: JSON.stringify({
        ...BASE_PAYLOAD,
        turnstileToken: 'tok-spoofed-host',
        idempotencyKey: 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1',
      }),
    });
    assert.equal(spoofed.status, 403);
    const json = (await spoofed.json()) as { code: string };
    assert.equal(json.code, 'TURNSTILE_FAILED');
    assert.equal(h.dbRows.size, 0);
    assert.equal(h.sentEmails.length, 0);
  } finally {
    await h.close();
  }
});

test('Stage 6 Regression: Notification status accurately reflects DB state on status-update failure and pending idempotent replay', async () => {
  const { InMemoryServiceRequestRepository } = await import(
    '../server/foundationProviders.ts'
  );
  const backingRepo = new InMemoryServiceRequestRepository();
  let failStatusUpdate = true;

  const flakyStatusRepo: typeof backingRepo = Object.assign(
    Object.create(Object.getPrototypeOf(backingRepo)),
    backingRepo,
    {
      createOrGetIdempotent: (input: Parameters<typeof backingRepo.createOrGetIdempotent>[0]) =>
        backingRepo.createOrGetIdempotent(input),
      markNotificationSent: async (id: string, sentAtIso: string) => {
        if (failStatusUpdate) {
          throw new Error('DB update failed');
        }
        return backingRepo.markNotificationSent(id, sentAtIso);
      },
      markNotificationFailed: async (id: string, errorCode: string) => {
        if (failStatusUpdate) {
          throw new Error('DB update failed');
        }
        return backingRepo.markNotificationFailed(id, errorCode);
      },
    }
  );

  const app = createApiApp({
    turnstileVerifier: { verify: async () => ({ ok: true }) },
    repository: flakyStatusRepo,
    notifier: {
      sendNewRequestNotification: async () => ({
        ok: true,
        sentAtIso: '2026-12-01T18:00:05Z',
      }),
    },
    allowedHostnames: ['127.0.0.1'],
    now: () => new Date('2026-12-01T18:00:00Z'),
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr !== 'string');
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    const key = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1';
    const first = await fetch(`${baseUrl}/api/service-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...BASE_PAYLOAD,
        turnstileToken: 'tok-pending-1',
        idempotencyKey: key,
      }),
    });
    assert.equal(first.status, 201);
    const firstJson = (await first.json()) as {
      outcome: string;
      notificationStatus: string;
    };
    // Because markNotificationSent failed, DB remains 'pending' -> API must NOT report 'sent'
    assert.equal(firstJson.notificationStatus, 'pending');
    assert.equal(firstJson.outcome, 'saved_notification_pending');
    assert.equal(backingRepo.getAll()[0].notification_status, 'pending');

    // Idempotent replay while DB row is 'pending' -> API must report 'pending', NOT 'failed'
    const replay = await fetch(`${baseUrl}/api/service-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...BASE_PAYLOAD,
        turnstileToken: 'tok-pending-2',
        idempotencyKey: key,
      }),
    });
    assert.equal(replay.status, 200);
    const replayJson = (await replay.json()) as {
      outcome: string;
      notificationStatus: string;
      idempotentReplay: boolean;
    };
    assert.equal(replayJson.idempotentReplay, true);
    assert.equal(replayJson.notificationStatus, 'pending');
    assert.equal(replayJson.outcome, 'saved_notification_pending');
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
});

test('Stage 6 Security: Built dist/ bundle contains zero server secrets', () => {
  const distAssetsDir = path.resolve(process.cwd(), 'dist/assets');
  assert.equal(fs.existsSync(distAssetsDir), true);
  const files = fs.readdirSync(distAssetsDir);
  for (const file of files) {
    if (file.endsWith('.js')) {
      const bundle = fs.readFileSync(path.join(distAssetsDir, file), 'utf8');
      for (const secretName of [
        'TURNSTILE_SECRET_KEY',
        'SUPABASE_SECRET_KEY',
        'SUPABASE_URL',
        'RESEND_API_KEY',
        'RESEND_FROM_EMAIL',
        'RESEND_RECIPIENT_EMAIL',
      ]) {
        assert.equal(
          bundle.includes(secretName),
          false,
          `Server secret name ${secretName} leaked into client bundle ${file}`
        );
      }
    }
  }
});

