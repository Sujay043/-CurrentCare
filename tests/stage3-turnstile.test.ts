import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { CloudflareTurnstileVerifier } from '../server/turnstileVerifier.ts';

test('Stage 3: Missing token and missing server secret fail closed', async () => {
  const missingSecretVerifier = new CloudflareTurnstileVerifier({
    secretKey: '',
  });

  const missingToken = await missingSecretVerifier.verify({
    token: '   ',
    expectedHostname: 'example.com',
  });
  assert.equal(missingToken.ok, false);
  if (!missingToken.ok) {
    assert.equal(missingToken.code, 'TURNSTILE_REQUIRED');
    assert.equal(missingToken.reasonCode, 'missing_token');
  }

  const missingSecret = await missingSecretVerifier.verify({
    token: 'some-token',
    expectedHostname: 'example.com',
  });
  assert.equal(missingSecret.ok, false);
  if (!missingSecret.ok) {
    assert.equal(missingSecret.code, 'TURNSTILE_UNAVAILABLE');
    assert.equal(missingSecret.reasonCode, 'missing_server_secret');
  }
});

test('Stage 3: Successful Siteverify passes when hostname and action match', async () => {
  let capturedBody = '';
  const verifier = new CloudflareTurnstileVerifier({
    secretKey: 'secret-test-key',
    fetchImpl: (async (_url, init) => {
      capturedBody = String(init?.body ?? '');
      return new Response(
        JSON.stringify({
          success: true,
          hostname: 'ais-dev-preview.example.run.app',
          action: 'service_request',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }) as typeof fetch,
  });

  const result = await verifier.verify({
    token: 'valid-turnstile-token',
    remoteIp: '203.0.113.10',
    expectedHostname: 'ais-dev-preview.example.run.app',
    expectedAction: 'service_request',
  });

  assert.equal(result.ok, true);
  assert.ok(capturedBody.includes('secret=secret-test-key'));
  assert.ok(capturedBody.includes('response=valid-turnstile-token'));
  assert.ok(capturedBody.includes('remoteip=203.0.113.10'));
});

test('Stage 3: Rejects invalid, expired, reused tokens, wrong hostname, wrong action, and invalid secret', async () => {
  const makeVerifier = (payload: Record<string, unknown>, status = 200) =>
    new CloudflareTurnstileVerifier({
      secretKey: 'secret-test-key',
      fetchImpl: (async () =>
        new Response(JSON.stringify(payload), {
          status,
          headers: { 'Content-Type': 'application/json' },
        })) as typeof fetch,
    });

  // Invalid token
  const invalid = await makeVerifier({
    success: false,
    'error-codes': ['invalid-input-response'],
  }).verify({
    token: 'bad-token',
    expectedHostname: 'preview.run.app',
  });
  assert.equal(invalid.ok, false);
  if (!invalid.ok) {
    assert.equal(invalid.code, 'TURNSTILE_FAILED');
    assert.equal(invalid.reasonCode, 'verification_rejected');
  }

  // Expired or reused token (timeout-or-duplicate)
  const expiredOrReused = await makeVerifier({
    success: false,
    'error-codes': ['timeout-or-duplicate'],
  }).verify({
    token: 'reused-token',
    expectedHostname: 'preview.run.app',
  });
  assert.equal(expiredOrReused.ok, false);
  if (!expiredOrReused.ok) {
    assert.equal(expiredOrReused.code, 'TURNSTILE_FAILED');
    assert.equal(expiredOrReused.reasonCode, 'expired_or_reused_token');
  }

  // Wrong hostname
  const wrongHost = await makeVerifier({
    success: true,
    hostname: 'evil-phish.example.com',
    action: 'service_request',
  }).verify({
    token: 'token-other-host',
    expectedHostname: 'preview.run.app',
    expectedAction: 'service_request',
  });
  assert.equal(wrongHost.ok, false);
  if (!wrongHost.ok) {
    assert.equal(wrongHost.code, 'TURNSTILE_FAILED');
    assert.equal(wrongHost.reasonCode, 'hostname_mismatch');
  }

  // Wrong action
  const wrongAction = await makeVerifier({
    success: true,
    hostname: 'preview.run.app',
    action: 'other_action',
  }).verify({
    token: 'token-wrong-action',
    expectedHostname: 'preview.run.app',
    expectedAction: 'service_request',
  });
  assert.equal(wrongAction.ok, false);
  if (!wrongAction.ok) {
    assert.equal(wrongAction.code, 'TURNSTILE_FAILED');
    assert.equal(wrongAction.reasonCode, 'action_mismatch');
  }

  // Missing or empty returned action when expectedAction is configured
  const missingAction = await makeVerifier({
    success: true,
    hostname: 'preview.run.app',
  }).verify({
    token: 'token-missing-action',
    expectedHostname: 'preview.run.app',
    expectedAction: 'service_request',
  });
  assert.equal(missingAction.ok, false);
  if (!missingAction.ok) {
    assert.equal(missingAction.code, 'TURNSTILE_FAILED');
    assert.equal(missingAction.reasonCode, 'missing_action');
  }

  const emptyAction = await makeVerifier({
    success: true,
    hostname: 'preview.run.app',
    action: '   ',
  }).verify({
    token: 'token-empty-action',
    expectedHostname: 'preview.run.app',
    expectedAction: 'service_request',
  });
  assert.equal(emptyAction.ok, false);
  if (!emptyAction.ok) {
    assert.equal(emptyAction.code, 'TURNSTILE_FAILED');
    assert.equal(emptyAction.reasonCode, 'missing_action');
  }

  // Missing canonical hostname fails closed
  const missingCanonicalHost = await makeVerifier({
    success: true,
    hostname: 'preview.run.app',
    action: 'service_request',
  }).verify({
    token: 'token-no-canonical-host',
    expectedAction: 'service_request',
  });
  assert.equal(missingCanonicalHost.ok, false);
  if (!missingCanonicalHost.ok) {
    assert.equal(missingCanonicalHost.code, 'TURNSTILE_UNAVAILABLE');
    assert.equal(missingCanonicalHost.reasonCode, 'missing_canonical_hostname');
  }

  // Invalid server secret
  const badSecret = await makeVerifier({
    success: false,
    'error-codes': ['invalid-input-secret'],
  }).verify({
    token: 'some-token',
    expectedHostname: 'preview.run.app',
  });
  assert.equal(badSecret.ok, false);
  if (!badSecret.ok) {
    assert.equal(badSecret.code, 'TURNSTILE_UNAVAILABLE');
    assert.equal(badSecret.reasonCode, 'invalid_server_secret');
  }
});

test('Stage 3: Handles network failure, HTTP 5xx, and timeouts safely', async () => {
  const networkFail = new CloudflareTurnstileVerifier({
    secretKey: 'secret-test-key',
    fetchImpl: (async () => {
      throw new Error('ECONNRESET');
    }) as typeof fetch,
  });
  const netRes = await networkFail.verify({
    token: 't1',
    expectedHostname: 'preview.run.app',
  });
  assert.equal(netRes.ok, false);
  if (!netRes.ok) {
    assert.equal(netRes.code, 'TURNSTILE_UNAVAILABLE');
    assert.equal(netRes.reasonCode, 'siteverify_network_error');
  }

  const httpFail = new CloudflareTurnstileVerifier({
    secretKey: 'secret-test-key',
    fetchImpl: (async () =>
      new Response('Bad Gateway', { status: 502 })) as typeof fetch,
  });
  const httpRes = await httpFail.verify({
    token: 't2',
    expectedHostname: 'preview.run.app',
  });
  assert.equal(httpRes.ok, false);
  if (!httpRes.ok) {
    assert.equal(httpRes.code, 'TURNSTILE_UNAVAILABLE');
    assert.equal(httpRes.reasonCode, 'siteverify_http_502');
  }

  const timeoutFail = new CloudflareTurnstileVerifier({
    secretKey: 'secret-test-key',
    timeoutMs: 10,
    fetchImpl: ((_url, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('Aborted', 'AbortError'));
        });
      })) as typeof fetch,
  });
  const timeoutRes = await timeoutFail.verify({
    token: 't3',
    expectedHostname: 'preview.run.app',
  });
  assert.equal(timeoutRes.ok, false);
  if (!timeoutRes.ok) {
    assert.equal(timeoutRes.code, 'TURNSTILE_UNAVAILABLE');
    assert.equal(timeoutRes.reasonCode, 'siteverify_timeout');
  }
});

test('Stage 3: Frontend configures Managed interaction-only execute-on-submit and never embeds TURNSTILE_SECRET_KEY', () => {
  const pageSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/ServiceRequestPage.tsx'),
    'utf8'
  );
  assert.ok(pageSrc.includes("appearance: 'interaction-only'"));
  assert.ok(pageSrc.includes("execution: 'execute'"));
  assert.ok(pageSrc.includes("'before-interactive-callback'"));
  assert.ok(pageSrc.includes('api.execute(widgetId)'));
  assert.equal(pageSrc.includes('TURNSTILE_SECRET_KEY'), false);
});
