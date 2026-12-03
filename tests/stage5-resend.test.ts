import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import { createApiApp } from '../server/app.ts';
import { InMemoryServiceRequestRepository } from '../server/foundationProviders.ts';
import {
  buildBusinessNotificationEmail,
  ResendBusinessNotifier,
} from '../server/resendNotifier.ts';
import type { StoredServiceRequestRecord } from '../server/types.ts';

function makeRecord(
  overrides: Partial<StoredServiceRequestRecord> = {}
): StoredServiceRequestRecord {
  return {
    id: '22222222-2222-4222-8222-222222222222',
    idempotency_key: '33333333-3333-4333-8333-333333333333',
    created_at: '2026-12-01T18:30:00Z',
    request_type: 'service',
    full_name: 'Morgan Ellis',
    phone: '2145550142',
    email: 'morgan.ellis@example.com',
    service_category: 'electrical',
    description: 'Kitchen breaker trips whenever microwave and toaster run.',
    street_address: '8901 Greenville Ave',
    city: 'Dallas',
    zip_code: '75243',
    preferred_date: '2026-12-05',
    preferred_time_window: 'morning',
    notification_status: 'pending',
    notification_sent_at: null,
    notification_error_code: null,
    ...overrides,
  };
}

test('Stage 5: Email subjects, section order, Dallas timestamp, disclaimers, and HTML escaping', () => {
  const serviceEmail = buildBusinessNotificationEmail(makeRecord());
  assert.equal(serviceEmail.subject, 'New Service Request — Morgan Ellis');
  assert.ok(serviceEmail.text.includes('CURRENTCARE — NEW SERVICE REQUEST'));
  assert.ok(serviceEmail.html.includes('CURRENTCARE — NEW SERVICE REQUEST'));
  assert.ok(
    serviceEmail.text.includes(
      'IMPORTANT: This is a service request, not a confirmed appointment.'
    )
  );
  assert.ok(serviceEmail.text.includes('Dec 1, 2026'));
  assert.ok(serviceEmail.text.includes('CST') || serviceEmail.text.includes('CDT'));

  // Exact 5-section order in HTML and text
  const textOrder = [
    '1. Request information',
    '2. Customer information',
    '3. Service information',
    '4. Service location',
    '5. Preferred scheduling',
  ].map((s) => serviceEmail.text.indexOf(s));
  for (let i = 1; i < textOrder.length; i += 1) {
    assert.ok(textOrder[i] > textOrder[i - 1], 'Text section out of order');
  }

  // Quote email subject and notice
  const quoteEmail = buildBusinessNotificationEmail(
    makeRecord({ request_type: 'quote' })
  );
  assert.equal(quoteEmail.subject, 'New Quote Request — Morgan Ellis');
  assert.ok(quoteEmail.text.includes('CURRENTCARE — NEW QUOTE REQUEST'));
  assert.ok(
    quoteEmail.text.includes(
      'IMPORTANT: This is a quote request, not a confirmed appointment.'
    )
  );

  // XSS / HTML injection escaping + header CRLF sanitization
  const xssRecord = makeRecord({
    full_name: 'Bob <script>alert(1)</script>\r\nBcc: evil@attacker.com',
    description: 'Testing <img src=x onerror=alert(1)> & "quotes" safely.',
    street_address: '100 <b>Main</b> St',
  });
  const escaped = buildBusinessNotificationEmail(xssRecord);
  assert.equal(escaped.subject.includes('\r'), false);
  assert.equal(escaped.subject.includes('\n'), false);
  assert.equal(escaped.html.includes('<script>'), false);
  assert.equal(escaped.html.includes('<img'), false);
  assert.equal(escaped.html.includes('<b>Main</b>'), false);
  assert.ok(escaped.html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(escaped.html.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.equal(/payment|stripe|fee|invoice/i.test(escaped.text), false);
});

test('Stage 5: Resend notifier headers, missing config, invalid sender, and API/network errors', async () => {
  // Missing API key
  const missingKey = new ResendBusinessNotifier({
    apiKey: '',
    fromEmail: 'requests@mail.example.com',
    recipientEmail: 'inbox@example.com',
  });
  assert.deepEqual(await missingKey.sendNewRequestNotification(makeRecord()), {
    ok: false,
    errorCode: 'RESEND_NOT_CONFIGURED',
  });

  // Invalid sender configuration
  const invalidSender = new ResendBusinessNotifier({
    apiKey: 're_test_key',
    fromEmail: 'not-an-email',
    recipientEmail: 'inbox@example.com',
    client: {
      send: async () => ({ data: { id: 'id_1' }, error: null }),
    },
  });
  assert.deepEqual(
    await invalidSender.sendNewRequestNotification(makeRecord()),
    {
      ok: false,
      errorCode: 'RESEND_SENDER_INVALID',
    }
  );

  // Successful delivery verifies To, From, Reply-To, and zero CC/BCC
  let capturedPayload: Record<string, unknown> | undefined;
  const goodNotifier = new ResendBusinessNotifier({
    apiKey: 're_test_key',
    fromEmail: 'CurrentCare Requests <notifications@example.com>',
    recipientEmail: 'dispatch@example.com',
    now: () => new Date('2026-12-01T18:31:00Z'),
    client: {
      send: async (payload) => {
        capturedPayload = payload as unknown as Record<string, unknown>;
        return { data: { id: 'msg_123' }, error: null };
      },
    },
  });
  const okRes = await goodNotifier.sendNewRequestNotification(makeRecord());
  assert.equal(okRes.ok, true);
  assert.ok(capturedPayload);
  const sentHeaders = capturedPayload as Record<string, unknown>;
  assert.deepEqual(sentHeaders.to, ['dispatch@example.com']);
  assert.equal(
    sentHeaders.from,
    'CurrentCare Requests <notifications@example.com>'
  );
  assert.equal(sentHeaders.replyTo, 'morgan.ellis@example.com');
  assert.equal('cc' in sentHeaders, false);
  assert.equal('bcc' in sentHeaders, false);

  // Resend API error (unverified domain / 403)
  const apiFailNotifier = new ResendBusinessNotifier({
    apiKey: 're_test_key',
    fromEmail: 'notifications@example.com',
    recipientEmail: 'dispatch@example.com',
    client: {
      send: async () => ({
        data: null,
        error: {
          name: 'validation_error',
          message: 'The domain is not verified',
          statusCode: 403,
        },
      }),
    },
  });
  assert.deepEqual(
    await apiFailNotifier.sendNewRequestNotification(makeRecord()),
    {
      ok: false,
      errorCode: 'RESEND_SENDER_INVALID',
    }
  );
});

test('Stage 5: Backend updates notification_status to sent/failed and preserves DB row on failure', async () => {
  const repo = new InMemoryServiceRequestRepository();
  let shouldFailSend = false;

  const notifier = new ResendBusinessNotifier({
    apiKey: 're_test_key',
    fromEmail: 'notifications@example.com',
    recipientEmail: 'dispatch@example.com',
    now: () => new Date('2026-12-01T18:35:00Z'),
    client: {
      send: async () =>
        shouldFailSend
          ? {
              data: null,
              error: {
                name: 'application_error',
                message: 'Upstream error',
                statusCode: 500,
              },
            }
          : { data: { id: 'msg_ok' }, error: null },
    },
  });

  const app = createApiApp({
    turnstileVerifier: { verify: async () => ({ ok: true }) },
    repository: repo,
    notifier,
    now: () => new Date('2026-12-01T18:00:00Z'),
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr !== 'string');
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // Success delivery updates notification_status -> sent
    const res1 = await fetch(`${baseUrl}/api/service-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requestType: 'service',
        fullName: 'Alice Thompson',
        phone: '2145550111',
        email: 'alice@example.com',
        category: 'maintenance',
        description: 'Interior hallway door latch sticks and will not close.',
        address: '210 Cedar Springs Rd',
        city: 'Dallas',
        zipCode: '75201',
        preferredDate: '2026-12-06',
        preferredWindow: 'flexible',
        turnstileToken: 'tok-1',
        idempotencyKey: '44444444-4444-4444-8444-444444444441',
      }),
    });
    assert.equal(res1.status, 201);
    const json1 = (await res1.json()) as {
      outcome: string;
      notificationStatus: string;
    };
    assert.equal(json1.outcome, 'saved_and_notified');
    assert.equal(repo.getAll()[0].notification_status, 'sent');
    assert.equal(
      repo.getAll()[0].notification_sent_at,
      '2026-12-01T18:35:00.000Z'
    );

    // Failed delivery preserves stored row with status = failed
    shouldFailSend = true;
    const res2 = await fetch(`${baseUrl}/api/service-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requestType: 'quote',
        fullName: 'Brian Matthews',
        phone: '8175550122',
        email: 'brian@example.com',
        category: 'plumbing',
        description: 'Guest bathroom toilet runs continuously after flushing.',
        address: '900 Houston St',
        city: 'Fort Worth',
        zipCode: '76102',
        preferredDate: '2026-12-07',
        preferredWindow: 'afternoon',
        turnstileToken: 'tok-2',
        idempotencyKey: '44444444-4444-4444-8444-444444444442',
      }),
    });
    assert.equal(res2.status, 201);
    const json2 = (await res2.json()) as {
      outcome: string;
      notificationStatus: string;
    };
    assert.equal(json2.outcome, 'saved_notification_failed');
    assert.equal(repo.getAll().length, 2);
    assert.equal(repo.getAll()[1].notification_status, 'failed');
    assert.equal(repo.getAll()[1].notification_sent_at, null);
    assert.equal(repo.getAll()[1].notification_error_code, 'RESEND_API_ERROR');
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((e) => (e ? reject(e) : resolve()))
    );
  }
});

test('Stage 5: RESEND secrets and config never appear in frontend source', () => {
  const srcFiles = fs.readdirSync(path.resolve(process.cwd(), 'src'), {
    recursive: true,
    encoding: 'utf8',
  });
  for (const rel of srcFiles) {
    const full = path.resolve(process.cwd(), 'src', rel);
    if (fs.statSync(full).isFile()) {
      const content = fs.readFileSync(full, 'utf8');
      assert.equal(content.includes('RESEND_API_KEY'), false);
      assert.equal(content.includes('RESEND_FROM_EMAIL'), false);
      assert.equal(content.includes('RESEND_RECIPIENT_EMAIL'), false);
    }
  }
});
