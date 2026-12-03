import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { SupabaseServiceRequestRepository } from '../server/supabaseRepository.ts';
import type { NormalizedServiceRequestPayload } from '../src/types/currentcare.ts';

const SAMPLE_PAYLOAD: NormalizedServiceRequestPayload = {
  requestType: 'service',
  fullName: 'Jordan Ramirez',
  phone: '2145550199',
  email: 'jordan.ramirez@example.com',
  category: 'plumbing',
  description: 'Master bathroom sink drain is backing up slowly.',
  address: '712 Oak Lawn Ave',
  city: 'Dallas',
  zipCode: '75219',
  preferredDate: '2026-12-10',
  preferredWindow: 'afternoon',
};

test('Stage 4: SQL deliverable meets schema, RLS, single-table, and idempotency rules', () => {
  const sqlPath = path.resolve(
    process.cwd(),
    'supabase/sql/001_create_service_requests.sql'
  );
  assert.equal(fs.existsSync(sqlPath), true);
  const sql = fs.readFileSync(sqlPath, 'utf8');

  // SQL only: no markdown fences or explanations
  assert.equal(sql.includes('```'), false);
  assert.equal(/\bDROP\s+TABLE\b/i.test(sql), false);
  assert.equal(/\bTRUNCATE\b/i.test(sql), false);
  assert.equal(/\bDELETE\s+FROM\b/i.test(sql), false);
  assert.equal(/\bCREATE\s+POLICY\b/i.test(sql), false);
  assert.equal(/\busers\b/i.test(sql), false);
  assert.equal(/\buser_id\b/i.test(sql), false);
  assert.equal(/\bnow\(\)\s*<|\bpreferred_date\s*>\s*now\(\)/i.test(sql), false);

  // Only one table created, idempotently
  const createMatches = sql.match(/CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS/gi) ?? [];
  assert.equal(createMatches.length, 1);
  assert.ok(sql.includes('CREATE TABLE IF NOT EXISTS public.service_requests'));

  // All 17 required columns present
  for (const col of [
    'id uuid PRIMARY KEY',
    'idempotency_key uuid NOT NULL UNIQUE',
    'created_at timestamptz NOT NULL DEFAULT now()',
    'request_type text NOT NULL',
    'full_name varchar(120) NOT NULL',
    'phone varchar(10) NOT NULL',
    'email varchar(254) NOT NULL',
    'service_category text NOT NULL',
    'description varchar(3000) NOT NULL',
    'street_address varchar(250) NOT NULL',
    'city text NOT NULL',
    'zip_code varchar(5) NOT NULL',
    'preferred_date date NOT NULL',
    'preferred_time_window text NOT NULL',
    'notification_status text NOT NULL DEFAULT',
    'notification_sent_at timestamptz',
    'notification_error_code varchar(60)',
  ]) {
    assert.ok(sql.includes(col), `Missing SQL definition: ${col}`);
  }

  assert.ok(
    sql.includes('ALTER TABLE public.service_requests ENABLE ROW LEVEL SECURITY;')
  );
  assert.ok(
    sql.includes('REVOKE ALL ON TABLE public.service_requests FROM anon, authenticated;')
  );
});

test('Stage 4: Missing Supabase credentials fail safely without throwing', async () => {
  const repo = new SupabaseServiceRequestRepository({
    supabaseUrl: '',
    supabaseSecretKey: '',
  });
  const res = await repo.createOrGetIdempotent({
    idempotencyKey: '550e8400-e29b-41d4-a716-446655440010',
    payload: SAMPLE_PAYLOAD,
  });
  assert.deepEqual(res, {
    status: 'error',
    errorCode: 'SUPABASE_NOT_CONFIGURED',
  });
});

test('Stage 4: Supabase repository handles insert, idempotent replay, conflict, status updates, and errors', async () => {
  const dbRows = new Map<string, Record<string, unknown>>();
  let mode: 'normal' | 'auth_fail' | 'network_fail' = 'normal';

  const mockFetch: typeof fetch = async (input, init) => {
    if (mode === 'network_fail') {
      throw new Error('ECONNREFUSED');
    }
    const url = new URL(typeof input === 'string' ? input : input.toString());
    const headers = new Headers(init?.headers);
    assert.equal(headers.get('apikey'), 'sb_secret_test_key');

    if (mode === 'auth_fail') {
      return new Response(
        JSON.stringify({ code: '42501', message: 'Invalid API key' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const method = (init?.method ?? 'GET').toUpperCase();
    if (url.pathname.endsWith('/rest/v1/service_requests') && method === 'POST') {
      const body = JSON.parse(String(init?.body ?? '{}')) as Record<
        string,
        unknown
      >;
      const key = String(body.idempotency_key);
      if (dbRows.has(key)) {
        return new Response(
          JSON.stringify({
            code: '23505',
            message: 'duplicate key value violates unique constraint',
          }),
          { status: 409, headers: { 'Content-Type': 'application/json' } }
        );
      }
      const created = {
        id: '11111111-1111-4111-8111-111111111111',
        created_at: '2026-12-01T18:00:00Z',
        ...body,
      };
      dbRows.set(key, created);
      return new Response(JSON.stringify(created), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (url.pathname.endsWith('/rest/v1/service_requests') && method === 'GET') {
      const keyFilter = url.searchParams.get('idempotency_key') ?? '';
      const key = keyFilter.replace(/^eq\./, '');
      const row = dbRows.get(key) ?? null;
      return new Response(JSON.stringify(row), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (
      url.pathname.endsWith('/rest/v1/service_requests') &&
      method === 'PATCH'
    ) {
      const idFilter = url.searchParams.get('id') ?? '';
      const id = idFilter.replace(/^eq\./, '');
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
  };

  const repo = new SupabaseServiceRequestRepository({
    supabaseUrl: 'https://example-project.supabase.co',
    supabaseSecretKey: 'sb_secret_test_key',
    fetchImpl: mockFetch,
  });

  const key = '550e8400-e29b-41d4-a716-446655440020';

  // 1. Insert valid request
  const inserted = await repo.createOrGetIdempotent({
    idempotencyKey: key,
    payload: SAMPLE_PAYLOAD,
  });
  assert.equal(inserted.status, 'created');
  if (inserted.status === 'created') {
    assert.equal(inserted.record.phone, '2145550199');
    assert.equal(inserted.record.zip_code, '75219');
    assert.equal(inserted.record.notification_status, 'pending');
  }

  // 2. Identical retry returns existing without creating second row
  const replay = await repo.createOrGetIdempotent({
    idempotencyKey: key,
    payload: SAMPLE_PAYLOAD,
  });
  assert.equal(replay.status, 'existing');
  assert.equal(dbRows.size, 1);

  // 3. Conflicting data with same key returns conflict
  const conflict = await repo.createOrGetIdempotent({
    idempotencyKey: key,
    payload: { ...SAMPLE_PAYLOAD, city: 'Frisco' },
  });
  assert.equal(conflict.status, 'conflict');
  assert.equal(dbRows.size, 1);

  // 4. Update notification status
  await repo.markNotificationSent(
    '11111111-1111-4111-8111-111111111111',
    '2026-12-01T18:01:00Z'
  );
  assert.equal(dbRows.get(key)?.notification_status, 'sent');

  await repo.markNotificationFailed(
    '11111111-1111-4111-8111-111111111111',
    'RESEND_API_ERROR'
  );
  assert.equal(dbRows.get(key)?.notification_status, 'failed');
  assert.equal(dbRows.get(key)?.notification_sent_at, null);

  // 5. Auth & network errors categorize safely
  mode = 'auth_fail';
  const authErr = await repo.createOrGetIdempotent({
    idempotencyKey: '550e8400-e29b-41d4-a716-446655440021',
    payload: SAMPLE_PAYLOAD,
  });
  assert.deepEqual(authErr, { status: 'error', errorCode: 'SUPABASE_AUTH_ERROR' });

  mode = 'network_fail';
  const netErr = await repo.createOrGetIdempotent({
    idempotencyKey: '550e8400-e29b-41d4-a716-446655440022',
    payload: SAMPLE_PAYLOAD,
  });
  assert.deepEqual(netErr, {
    status: 'error',
    errorCode: 'SUPABASE_NETWORK_ERROR',
  });
});

test('Stage 4: SUPABASE_SECRET_KEY never appears in frontend source', () => {
  const srcFiles = fs.readdirSync(path.resolve(process.cwd(), 'src'), {
    recursive: true,
    encoding: 'utf8',
  });
  for (const rel of srcFiles) {
    const full = path.resolve(process.cwd(), 'src', rel);
    if (fs.statSync(full).isFile()) {
      const content = fs.readFileSync(full, 'utf8');
      assert.equal(content.includes('SUPABASE_SECRET_KEY'), false);
      assert.equal(content.includes('SUPABASE_URL'), false);
    }
  }
});
