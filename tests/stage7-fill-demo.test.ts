import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createApiApp } from '../server/app.ts';
import { InMemoryServiceRequestRepository } from '../server/foundationProviders.ts';
import { ResendBusinessNotifier } from '../server/resendNotifier.ts';
import ServiceRequestPage from '../src/components/ServiceRequestPage.tsx';
import { APPROVED_MUNICIPALITIES } from '../src/data/currentcareData.ts';
import type { ServiceRequestFormValues } from '../src/types/currentcare.ts';
import {
  buildDemoFormValues,
  SYNTHETIC_DEMO_EMAIL_DOMAIN,
} from '../src/utils/demoFormFiller.ts';
import {
  getDallasTodayDateString,
  isSyntheticDemoEmail,
  validateAndNormalizeServiceRequest,
} from '../src/utils/serviceRequestValidation.ts';

const EMPTY_VALUES: ServiceRequestFormValues = {
  requestType: '',
  fullName: '',
  phone: '',
  email: '',
  category: '',
  description: '',
  address: '',
  city: '',
  zipCode: '',
  preferredDate: '',
  preferredWindow: '',
};

test('Fill Demo: populates all form fields with valid, approved DFW sample data and synthetic email', () => {
  const now = new Date('2026-12-03T13:30:00Z');
  const filled = buildDemoFormValues(EMPTY_VALUES, { now });

  assert.ok(filled.requestType === 'service' || filled.requestType === 'quote');
  assert.ok(filled.fullName.trim().length >= 5);
  assert.ok(filled.phone.length > 0);
  assert.ok(filled.email.endsWith(`@${SYNTHETIC_DEMO_EMAIL_DOMAIN}`));
  assert.equal(isSyntheticDemoEmail(filled.email), true);
  assert.ok(['electrical', 'plumbing', 'maintenance'].includes(filled.category));
  assert.ok(filled.description.trim().length >= 20);
  assert.ok(filled.address.trim().length > 0);
  assert.ok(APPROVED_MUNICIPALITIES.includes(filled.city as typeof APPROVED_MUNICIPALITIES[number]));
  assert.match(filled.zipCode, /^[0-9]{5}$/);
  assert.ok(filled.preferredDate > getDallasTodayDateString(now));
  assert.ok(
    ['flexible', 'morning', 'afternoon', 'late_afternoon'].includes(
      filled.preferredWindow
    )
  );

  // Must pass full shared frontend + backend validation without relaxing any rule
  const validation = validateAndNormalizeServiceRequest(filled, now);
  assert.equal(validation.valid, true, JSON.stringify(validation.errors));
});

test('Fill Demo: repeated invocations replace ordinary values with fresh sample values', () => {
  const now = new Date('2026-12-03T13:30:00Z');
  const first = buildDemoFormValues(EMPTY_VALUES, { now });
  const second = buildDemoFormValues(first, { now });

  assert.notEqual(second.requestType, first.requestType);
  assert.notEqual(second.fullName, first.fullName);
  assert.notEqual(second.phone, first.phone);
  assert.notEqual(second.email, first.email);
  assert.notEqual(second.category, first.category);
  assert.notEqual(second.description, first.description);
  assert.notEqual(second.address, first.address);
  assert.notEqual(second.city, first.city);

  const validation = validateAndNormalizeServiceRequest(second, now);
  assert.equal(validation.valid, true, JSON.stringify(validation.errors));
});

test('Fill Demo: preserves already-selected preferred date and preferred time window untouched', () => {
  const now = new Date('2026-12-03T13:30:00Z');

  // Both date and time already selected
  const withSelectedSchedule: ServiceRequestFormValues = {
    ...EMPTY_VALUES,
    fullName: 'Old Manual Entry',
    email: 'manual.old@example.org',
    preferredDate: '2026-12-20',
    preferredWindow: 'late_afternoon',
  };
  const nextBoth = buildDemoFormValues(withSelectedSchedule, { now });
  assert.equal(nextBoth.preferredDate, '2026-12-20');
  assert.equal(nextBoth.preferredWindow, 'late_afternoon');
  assert.notEqual(nextBoth.fullName, 'Old Manual Entry');
  assert.notEqual(nextBoth.email, 'manual.old@example.org');

  // Only date pre-selected -> preserves date, fills empty window
  const dateOnly = buildDemoFormValues(
    { ...EMPTY_VALUES, preferredDate: '2026-12-21', preferredWindow: '' },
    { now }
  );
  assert.equal(dateOnly.preferredDate, '2026-12-21');
  assert.ok(dateOnly.preferredWindow !== '');

  // Only window pre-selected -> preserves window, fills empty date
  const windowOnly = buildDemoFormValues(
    { ...EMPTY_VALUES, preferredDate: '', preferredWindow: 'morning' },
    { now }
  );
  assert.equal(windowOnly.preferredWindow, 'morning');
  assert.ok(windowOnly.preferredDate > getDallasTodayDateString(now));
});

test('Fill Demo: UI renders non-submitting button and handler isolates Turnstile/API calls', () => {
  const html = renderToStaticMarkup(
    React.createElement(ServiceRequestPage, {
      isActive: true,
      prefilledCategory: '',
      prefillNonce: 0,
      onNavigate: () => {},
    })
  );

  assert.ok(html.includes('id="btn-fill-demo"'));
  assert.ok(html.includes('Fill Demo'));

  const pageSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/ServiceRequestPage.tsx'),
    'utf8'
  );
  const handlerMatch = /const handleFillDemo = \(\) => \{[\s\S]*?\n  \};/.exec(pageSrc);
  assert.ok(handlerMatch, 'handleFillDemo implementation not found');
  const handlerBody = handlerMatch[0];

  assert.equal(handlerBody.includes('submitServiceRequest'), false);
  assert.equal(handlerBody.includes('acquireTurnstileToken'), false);
  assert.equal(handlerBody.includes('resetTurnstileWidget'), false);
  assert.equal(handlerBody.includes('window.turnstile'), false);
  assert.equal(handlerBody.includes('fetch('), false);
  assert.equal(handlerBody.includes('handleSubmit'), false);
});

test('Fill Demo: normal submission flow preserves DB write & never routes outbound email or replyTo to synthetic address', async () => {
  const now = new Date('2026-12-03T13:30:00Z');
  const demoValues = buildDemoFormValues(EMPTY_VALUES, { now });
  const validation = validateAndNormalizeServiceRequest(demoValues, now);
  assert.equal(validation.valid, true);
  assert.ok(validation.normalized);

  const repo = new InMemoryServiceRequestRepository();
  const capturedPayloads: Record<string, unknown>[] = [];

  const notifier = new ResendBusinessNotifier({
    apiKey: 're_test_key',
    fromEmail: 'CurrentCare Requests <notifications@example.com>',
    recipientEmail: 'owner-inbox@example.com',
    now: () => new Date('2026-12-03T13:31:00Z'),
    client: {
      send: async (payload) => {
        capturedPayloads.push(payload as unknown as Record<string, unknown>);
        return { data: { id: 'msg_demo_1' }, error: null };
      },
    },
  });

  const app = createApiApp({
    turnstileVerifier: { verify: async () => ({ ok: true }) },
    repository: repo,
    notifier,
    now: () => now,
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr !== 'string');

  try {
    const res = await fetch(`http://127.0.0.1:${addr.port}/api/service-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...validation.normalized,
        turnstileToken: 'tok-real-submit',
        idempotencyKey: '55555555-5555-4555-8555-555555555551',
      }),
    });
    assert.equal(res.status, 201);
    const json = (await res.json()) as { outcome: string; notificationStatus: string };
    assert.equal(json.outcome, 'saved_and_notified');
    assert.equal(repo.getAll().length, 1);
    assert.equal(repo.getAll()[0].email, validation.normalized.email);

    // Outbound Resend email goes strictly to RESEND_RECIPIENT_EMAIL and NEVER sets synthetic email in to, cc, bcc, or replyTo
    assert.equal(capturedPayloads.length, 1);
    const mail = capturedPayloads[0];
    assert.deepEqual(mail.to, ['owner-inbox@example.com']);
    assert.equal('replyTo' in mail, false);
    assert.equal('cc' in mail, false);
    assert.equal('bcc' in mail, false);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((e) => (e ? reject(e) : resolve()))
    );
  }
});
