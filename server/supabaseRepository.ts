import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { NormalizedServiceRequestPayload } from '../src/types/currentcare.ts';
import { areRecordAndPayloadEquivalent } from './app.ts';
import type {
  PersistResult,
  ServiceRequestRepository,
  StoredServiceRequestRecord,
} from './types.ts';

export interface SupabaseRepositoryOptions {
  supabaseUrl?: string;
  supabaseSecretKey?: string;
  fetchImpl?: typeof fetch;
}

const REQUEST_COLUMNS = [
  'id',
  'idempotency_key',
  'created_at',
  'request_type',
  'full_name',
  'phone',
  'email',
  'service_category',
  'description',
  'street_address',
  'city',
  'zip_code',
  'preferred_date',
  'preferred_time_window',
  'notification_status',
  'notification_sent_at',
  'notification_error_code',
].join(', ');

function categorizeSupabaseError(error: {
  code?: string;
  message?: string;
}): string {
  const code = error.code ?? '';
  if (code === '42501' || /jwt|apikey|unauthorized|permission/i.test(error.message ?? '')) {
    return 'SUPABASE_AUTH_ERROR';
  }
  if (code.startsWith('22') || code.startsWith('23')) {
    return 'SUPABASE_CONSTRAINT_ERROR';
  }
  if (/fetch|network|timeout|ECONN/i.test(error.message ?? '')) {
    return 'SUPABASE_NETWORK_ERROR';
  }
  return 'SUPABASE_INSERT_FAILED';
}

export class SupabaseServiceRequestRepository
  implements ServiceRequestRepository
{
  private readonly supabaseUrl: string;
  private readonly supabaseSecretKey: string;
  private readonly client: SupabaseClient | null;

  constructor(options: SupabaseRepositoryOptions = {}) {
    this.supabaseUrl = (
      options.supabaseUrl ??
      process.env.SUPABASE_URL ??
      ''
    ).trim();
    this.supabaseSecretKey = (
      options.supabaseSecretKey ??
      process.env.SUPABASE_SECRET_KEY ??
      ''
    ).trim();

    if (this.supabaseUrl && this.supabaseSecretKey) {
      this.client = createClient(this.supabaseUrl, this.supabaseSecretKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
        global: options.fetchImpl
          ? { fetch: options.fetchImpl }
          : undefined,
      });
    } else {
      this.client = null;
    }
  }

  async createOrGetIdempotent(input: {
    idempotencyKey: string;
    payload: NormalizedServiceRequestPayload;
  }): Promise<PersistResult> {
    if (!this.client) {
      return { status: 'error', errorCode: 'SUPABASE_NOT_CONFIGURED' };
    }

    const insertRow = {
      idempotency_key: input.idempotencyKey,
      request_type: input.payload.requestType,
      full_name: input.payload.fullName,
      phone: input.payload.phone,
      email: input.payload.email,
      service_category: input.payload.category,
      description: input.payload.description,
      street_address: input.payload.address,
      city: input.payload.city,
      zip_code: input.payload.zipCode,
      preferred_date: input.payload.preferredDate,
      preferred_time_window: input.payload.preferredWindow,
      notification_status: 'pending',
      notification_sent_at: null,
      notification_error_code: null,
    };

    try {
      const { data, error } = await this.client
        .from('service_requests')
        .insert(insertRow)
        .select(REQUEST_COLUMNS)
        .single();

      if (!error && data) {
        return {
          status: 'created',
          record: data as unknown as StoredServiceRequestRecord,
        };
      }

      if (error && error.code === '23505') {
        const { data: existing, error: lookupError } = await this.client
          .from('service_requests')
          .select(REQUEST_COLUMNS)
          .eq('idempotency_key', input.idempotencyKey)
          .maybeSingle();

        if (lookupError || !existing) {
          return {
            status: 'error',
            errorCode: 'SUPABASE_CONFLICT_LOOKUP_FAILED',
          };
        }

        const existingRecord = existing as unknown as StoredServiceRequestRecord;
        if (!areRecordAndPayloadEquivalent(existingRecord, input.payload)) {
          return { status: 'conflict' };
        }

        return { status: 'existing', record: existingRecord };
      }

      return {
        status: 'error',
        errorCode: categorizeSupabaseError(error ?? {}),
      };
    } catch {
      return {
        status: 'error',
        errorCode: 'SUPABASE_NETWORK_ERROR',
      };
    }
  }

  async markNotificationSent(id: string, sentAtIso: string): Promise<void> {
    if (!this.client) {
      throw new Error('SUPABASE_NOT_CONFIGURED');
    }

    const { error } = await this.client
      .from('service_requests')
      .update({
        notification_status: 'sent',
        notification_sent_at: sentAtIso,
        notification_error_code: null,
      })
      .eq('id', id);

    if (error) {
      throw new Error('SUPABASE_STATUS_UPDATE_FAILED');
    }
  }

  async markNotificationFailed(id: string, errorCode: string): Promise<void> {
    if (!this.client) {
      throw new Error('SUPABASE_NOT_CONFIGURED');
    }

    const safeErrorCode = errorCode.trim().slice(0, 60) || 'NOTIFICATION_FAILED';
    const { error } = await this.client
      .from('service_requests')
      .update({
        notification_status: 'failed',
        notification_sent_at: null,
        notification_error_code: safeErrorCode,
      })
      .eq('id', id);

    if (error) {
      throw new Error('SUPABASE_STATUS_UPDATE_FAILED');
    }
  }
}
