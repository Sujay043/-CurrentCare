import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createApiApp } from '../server/app.ts';
import { InMemoryServiceRequestRepository } from '../server/foundationProviders.ts';
import type {
  BusinessNotifier,
  NotifyResult,
  ServiceRequestRepository,
  TurnstileVerifier,
} from '../server/types.ts';

async function startTestServer(app: ReturnType<typeof createApiApp>): Promise<{
  baseUrl: string;
  close: () => Promise<void>;
}> {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Failed to bind ephemeral port.');
  }
  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}

const VALID_BODY = {
  requestType: 'service',
  fullName: 'Test Customer',
  phone: '(214) 555-0199',
  email: 'test.customer@example.com',
  category: 'electrical',
  description: 'Living room outlet is intermittent and warm to the touch.',
  address: '4500 Maple Ave',
  city: 'Dallas',
  zipCode: '75219',
  preferredDate: '2026-12-05',
  preferredWindow: 'morning',
  turnstileToken: 'valid-stub-token',
  idempotencyKey: '550e8400-e29b-41d4-a716-446655440001',
};

const FIXED_NOW = () => new Date('2026-12-01T18:00:00Z'); // Dec 1 12:00 CST

test('Stage 2: Rejects non-JSON, malformed JSON, and oversized payloads safely', async () => {
  const repo = new InMemoryServiceRequestRepository();
  const app = createApiApp({
    turnstileVerifier: {
      verify: async () => ({ ok: true }),
    },
    repository: repo,
    notifier: {
      sendNewRequestNotification: async () => ({
        ok: true,
        sentAtIso: '2026-12-01T18:00:01Z',
      }),
    },
    now: FIXED_NOW,
  });

  const srv = await startTestServer(app);
  try {
    const wrongType = await fetch(`${srv.baseUrl}/api/service-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: 'hello',
    });
    assert.equal(wrongType.status, 415);
    const wrongTypeJson = (await wrongType.json()) as {
      ok: boolean;
      code: string;
      correlationId: string;
    };
    assert.equal(wrongTypeJson.ok, false);
    assert.equal(wrongTypeJson.code, 'UNSUPPORTED_MEDIA_TYPE');
    assert.ok(wrongTypeJson.correlationId);

    const badJson = await fetch(`${srv.baseUrl}/api/service-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{not-valid-json',
    });
    assert.equal(badJson.status, 400);
    const badJsonBody = (await badJson.json()) as { code: string };
    assert.equal(badJsonBody.code, 'BAD_REQUEST');

    const tooLarge = await fetch(`${srv.baseUrl}/api/service-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...VALID_BODY,
        description: 'x'.repeat(40000),
      }),
    });
    assert.equal(tooLarge.status, 413);
    const tooLargeJson = (await tooLarge.json()) as { code: string };
    assert.equal(tooLargeJson.code, 'PAYLOAD_TOO_LARGE');
    assert.equal(repo.getAll().length, 0);
  } finally {
    await srv.close();
  }
});

test('Stage 2: Enforces strict execution order Turnstile -> Validation -> Repository -> Notifier and ignores humanVerified', async () => {
  const callOrder: string[] = [];
  const logEntries: string[] = [];
  const repo = new InMemoryServiceRequestRepository();
  const wrappedRepo: ServiceRequestRepository = {
    createOrGetIdempotent: async (input) => {
      callOrder.push('repository');
      return repo.createOrGetIdempotent(input);
    },
    markNotificationSent: async (id, ts) => repo.markNotificationSent(id, ts),
    markNotificationFailed: async (id, code) =>
      repo.markNotificationFailed(id, code),
  };
  const verifier: TurnstileVerifier = {
    verify: async (ctx) => {
      callOrder.push('turnstile');
      if (!ctx.token) {
        return {
          ok: false,
          code: 'TURNSTILE_REQUIRED',
          reasonCode: 'missing_token',
          message: 'Missing token',
        };
      }
      return { ok: true };
    },
  };
  const notifier: BusinessNotifier = {
    sendNewRequestNotification: async () => {
      callOrder.push('notifier');
      return { ok: true, sentAtIso: '2026-12-01T18:00:05Z' };
    },
  };

  const app = createApiApp({
    turnstileVerifier: verifier,
    repository: wrappedRepo,
    notifier,
    now: FIXED_NOW,
    logger: {
      info: (...args) => logEntries.push(JSON.stringify(args)),
      warn: (...args) => logEntries.push(JSON.stringify(args)),
      error: (...args) => logEntries.push(JSON.stringify(args)),
    },
  });

  const srv = await startTestServer(app);
  try {
    // Attempt with humanVerified=true but missing turnstileToken
    const spoofed = await fetch(`${srv.baseUrl}/api/service-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...VALID_BODY,
        turnstileToken: '',
        humanVerified: true,
      }),
    });
    assert.equal(spoofed.status, 400);
    assert.deepEqual(callOrder, ['turnstile']);
    assert.equal(repo.getAll().length, 0);

    // Invalid form fields fail AFTER Turnstile and BEFORE Repository/Notifier
    callOrder.length = 0;
    const badDate = await fetch(`${srv.baseUrl}/api/service-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...VALID_BODY,
        preferredDate: '2026-12-01', // today in Dallas -> rejected
      }),
    });
    assert.equal(badDate.status, 400);
    assert.deepEqual(callOrder, ['turnstile']);
    assert.equal(repo.getAll().length, 0);

    // Valid request executes Turnstile -> Repository -> Notifier
    callOrder.length = 0;
    const okRes = await fetch(`${srv.baseUrl}/api/service-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(VALID_BODY),
    });
    assert.equal(okRes.status, 201);
    const okJson = (await okRes.json()) as {
      ok: boolean;
      outcome: string;
      requestId: string;
      notificationStatus: string;
    };
    assert.equal(okJson.ok, true);
    assert.equal(okJson.outcome, 'saved_and_notified');
    assert.equal(okJson.notificationStatus, 'sent');
    assert.deepEqual(callOrder, ['turnstile', 'repository', 'notifier']);

    const stored = repo.getAll();
    assert.equal(stored.length, 1);
    assert.equal(stored[0].phone, '2145550199');
    assert.equal(stored[0].notification_status, 'sent');

    // Verify no PII leaked to logs
    const joinedLogs = logEntries.join('\n');
    assert.equal(joinedLogs.includes('Test Customer'), false);
    assert.equal(joinedLogs.includes('2145550199'), false);
    assert.equal(joinedLogs.includes('test.customer@example.com'), false);
    assert.equal(joinedLogs.includes('4500 Maple Ave'), false);
  } finally {
    await srv.close();
  }
});

test('Stage 2: Handles idempotent retries, conflicting idempotency keys, DB failures, and notification failures', async () => {
  const repo = new InMemoryServiceRequestRepository();
  let notifyCount = 0;
  let nextNotifyResult: NotifyResult = {
    ok: false,
    errorCode: 'RESEND_API_ERROR',
  };

  const app = createApiApp({
    turnstileVerifier: { verify: async () => ({ ok: true }) },
    repository: repo,
    notifier: {
      sendNewRequestNotification: async () => {
        notifyCount += 1;
        return nextNotifyResult;
      },
    },
    now: FIXED_NOW,
  });

  const srv = await startTestServer(app);
  try {
    // 1. Saved row when notification fails -> preserved with notification_status = failed
    const first = await fetch(`${srv.baseUrl}/api/service-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(VALID_BODY),
    });
    assert.equal(first.status, 201);
    const firstJson = (await first.json()) as {
      outcome: string;
      notificationStatus: string;
      requestId: string;
    };
    assert.equal(firstJson.outcome, 'saved_notification_failed');
    assert.equal(firstJson.notificationStatus, 'failed');
    assert.equal(repo.getAll()[0].notification_status, 'failed');
    assert.equal(repo.getAll()[0].notification_error_code, 'RESEND_API_ERROR');
    assert.equal(notifyCount, 1);

    // 2. Identical retry with same idempotencyKey -> returns existing state without duplicate row or re-sending email
    const retry = await fetch(`${srv.baseUrl}/api/service-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(VALID_BODY),
    });
    assert.equal(retry.status, 200);
    const retryJson = (await retry.json()) as {
      idempotentReplay: boolean;
      requestId: string;
      outcome: string;
    };
    assert.equal(retryJson.idempotentReplay, true);
    assert.equal(retryJson.requestId, firstJson.requestId);
    assert.equal(retryJson.outcome, 'saved_notification_failed');
    assert.equal(repo.getAll().length, 1);
    assert.equal(notifyCount, 1);

    // 3. Same idempotencyKey with conflicting payload -> 409 IDEMPOTENCY_CONFLICT
    const conflict = await fetch(`${srv.baseUrl}/api/service-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...VALID_BODY,
        city: 'Plano',
      }),
    });
    assert.equal(conflict.status, 409);
    const conflictJson = (await conflict.json()) as { code: string };
    assert.equal(conflictJson.code, 'IDEMPOTENCY_CONFLICT');
    assert.equal(repo.getAll().length, 1);
  } finally {
    await srv.close();
  }

  // 4. Repository failure never calls notifier
  let notifierCalledOnDbError = false;
  const failingApp = createApiApp({
    turnstileVerifier: { verify: async () => ({ ok: true }) },
    repository: {
      createOrGetIdempotent: async () => ({
        status: 'error',
        errorCode: 'CONNECTION_FAILED',
      }),
      markNotificationSent: async () => {},
      markNotificationFailed: async () => {},
    },
    notifier: {
      sendNewRequestNotification: async () => {
        notifierCalledOnDbError = true;
        return { ok: true, sentAtIso: '2026-12-01T18:00:00Z' };
      },
    },
    now: FIXED_NOW,
  });
  const srv2 = await startTestServer(failingApp);
  try {
    const dbErrRes = await fetch(`${srv2.baseUrl}/api/service-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(VALID_BODY),
    });
    assert.equal(dbErrRes.status, 503);
    const dbErrJson = (await dbErrRes.json()) as { code: string };
    assert.equal(dbErrJson.code, 'DATABASE_ERROR');
    assert.equal(notifierCalledOnDbError, false);
  } finally {
    await srv2.close();
  }
});
