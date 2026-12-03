import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  getDallasTodayDateString,
  getDallasTomorrowDateString,
  isValidUuid,
  normalizePhoneDigits,
  validateAndNormalizeServiceRequest,
} from '../src/utils/serviceRequestValidation.ts';

// Helper to verify ServiceRequestPage markup without mutating component logic
import ServiceRequestPage from '../src/components/ServiceRequestPage.tsx';

test('Stage 1: Dallas timezone tomorrow cutoff ignores host local timezone', () => {
  // 2026-12-01T02:30:00Z is 2026-11-30 20:30 CST in America/Chicago (still Nov 30!)
  const cstEvening = new Date('2026-12-01T02:30:00Z');
  assert.equal(getDallasTodayDateString(cstEvening), '2026-11-30');
  assert.equal(getDallasTomorrowDateString(cstEvening), '2026-12-01');

  // 2026-12-01T06:00:00Z is 2026-12-01 00:00 CST in America/Chicago (midnight crossed)
  const cstMidnight = new Date('2026-12-01T06:00:00Z');
  assert.equal(getDallasTodayDateString(cstMidnight), '2026-12-01');
  assert.equal(getDallasTomorrowDateString(cstMidnight), '2026-12-02');
});

test('Stage 1: Phone normalization strictly enforces 10 digits and rejects 11 digits / country codes', () => {
  assert.equal(normalizePhoneDigits('(214) 555-0199'), '2145550199');
  assert.equal(normalizePhoneDigits('214.555.0199'), '2145550199');
  assert.equal(normalizePhoneDigits('+1 214 555 0199'), null);
  assert.equal(normalizePhoneDigits('12145550199'), '12145550199');

  const base = {
    requestType: 'service',
    fullName: 'Alice Johnson',
    email: 'alice.johnson+repair@example.com',
    category: 'electrical',
    description: 'Kitchen GFCI outlet trips repeatedly when kettle runs.',
    address: '1234 Elm Street, Suite 2B',
    city: 'Dallas',
    zipCode: '75201',
    preferredDate: '2026-12-02',
    preferredWindow: 'morning',
  };
  const now = new Date('2026-12-01T12:00:00Z');

  assert.equal(
    validateAndNormalizeServiceRequest({ ...base, phone: '12145550199' }, now)
      .valid,
    false
  );
  assert.equal(
    validateAndNormalizeServiceRequest({ ...base, phone: '+1 (214) 555-0199' }, now)
      .valid,
    false
  );
  const valid = validateAndNormalizeServiceRequest(
    { ...base, phone: '(214) 555-0199' },
    now
  );
  assert.equal(valid.valid, true);
  assert.equal(valid.normalized?.phone, '2145550199');
});

test('Stage 1: Exact field boundaries (name 5-120, desc 20-3000, zip 5, cities 7, future date)', () => {
  const now = new Date('2026-12-01T15:00:00Z'); // 2026-12-01 in Dallas
  const validBase = {
    requestType: 'quote',
    fullName: 'Alice',
    phone: '2145550199',
    email: 'customer@sub.example.org',
    category: 'plumbing',
    description: '12345678901234567890', // exact 20 chars
    address: '100 Main St',
    city: 'Fort Worth',
    zipCode: '76102',
    preferredDate: '2026-12-02',
    preferredWindow: 'late_afternoon',
  };

  assert.equal(validateAndNormalizeServiceRequest(validBase, now).valid, true);

  // Reject 4-char trimmed name
  assert.equal(
    validateAndNormalizeServiceRequest({ ...validBase, fullName: '  Al  ' }, now)
      .errors.fullName !== undefined,
    true
  );
  // Reject 121-char name
  assert.equal(
    validateAndNormalizeServiceRequest(
      { ...validBase, fullName: 'A'.repeat(121) },
      now
    ).errors.fullName !== undefined,
    true
  );
  // Reject 19-char trimmed description
  assert.equal(
    validateAndNormalizeServiceRequest(
      { ...validBase, description: '   1234567890123456789   ' },
      now
    ).errors.description !== undefined,
    true
  );
  // Reject 3001-char description
  assert.equal(
    validateAndNormalizeServiceRequest(
      { ...validBase, description: 'x'.repeat(3001) },
      now
    ).errors.description !== undefined,
    true
  );
  // Reject ZIP+4 and 6-digit ZIP
  assert.equal(
    validateAndNormalizeServiceRequest({ ...validBase, zipCode: '75201-1234' }, now)
      .errors.zipCode !== undefined,
    true
  );
  assert.equal(
    validateAndNormalizeServiceRequest({ ...validBase, zipCode: '752011' }, now)
      .errors.zipCode !== undefined,
    true
  );
  // Reject unapproved city
  assert.equal(
    validateAndNormalizeServiceRequest({ ...validBase, city: 'Austin' }, now)
      .errors.city !== undefined,
    true
  );
  // Reject today & past dates
  assert.equal(
    validateAndNormalizeServiceRequest(
      { ...validBase, preferredDate: '2026-12-01' },
      now
    ).errors.preferredDate !== undefined,
    true
  );
  assert.equal(
    validateAndNormalizeServiceRequest(
      { ...validBase, preferredDate: '2026-11-30' },
      now
    ).errors.preferredDate !== undefined,
    true
  );
});

test('Stage 1: Rendered ServiceRequestPage removes fake checkbox & demo preview and starts unselected', () => {
  const html = renderToStaticMarkup(
    React.createElement(ServiceRequestPage, {
      isActive: true,
      prefilledCategory: '',
      prefillNonce: 0,
      onNavigate: () => {},
    })
  );

  // Neither service nor quote is pre-checked
  assert.equal(html.includes('checked=""'), false);
  // Preferred time window starts with empty unselected option
  assert.ok(html.includes('Select Preferred Time Window'));
  // Turnstile container exists
  assert.ok(html.includes('id="turnstile-widget-container"'));
  // No humanVerified checkbox, no demo outcome selector, no demo preview copy
  assert.equal(html.includes('input-human-verified'), false);
  assert.equal(html.includes('select-demo-outcome'), false);
  assert.equal(html.includes('Frontend Demo Preview'), false);
  assert.equal(html.includes('Frontend demonstration only'), false);
  // Date picker min is tomorrow in America/Chicago
  const expectedMin = getDallasTomorrowDateString();
  assert.ok(html.includes(`min="${expectedMin}"`));
  // Phone input uses numeric keyboard
  assert.ok(html.includes('inputMode="numeric"') || html.includes('inputmode="numeric"'));

  // Verify no leftover demo logic in ServiceRequestPage or submit service
  const submitSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/services/serviceRequestSubmit.ts'),
    'utf8'
  );
  assert.equal(submitSource.includes('submitServiceRequestDemo'), false);
  assert.ok(submitSource.includes('/api/service-requests'));
  assert.equal(isValidUuid('550e8400-e29b-41d4-a716-446655440000'), true);
});
