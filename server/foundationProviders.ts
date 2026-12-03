import crypto from 'node:crypto';
import type { NormalizedServiceRequestPayload } from '../src/types/currentcare.ts';
import { areRecordAndPayloadEquivalent } from './app.ts';
import type {
  BusinessNotifier,
  NotifyResult,
  PersistResult,
  ServiceRequestRepository,
  StoredServiceRequestRecord,
  TurnstileVerificationContext,
  TurnstileVerificationResult,
  TurnstileVerifier,
} from './types.ts';

/**
 * Stage 2 fail-closed unconfigured Turnstile verifier (replaced by Stage 3 Cloudflare integration).
 */
export class UnconfiguredTurnstileVerifier implements TurnstileVerifier {
  async verify(
    ctx: TurnstileVerificationContext
  ): Promise<TurnstileVerificationResult> {
    if (!ctx.token) {
      return {
        ok: false,
        code: 'TURNSTILE_REQUIRED',
        reasonCode: 'missing_token',
        message: 'Please complete the security verification check and try again.',
      };
    }
    return {
      ok: false,
      code: 'TURNSTILE_UNAVAILABLE',
      reasonCode: 'turnstile_not_configured',
      message:
        'Security verification is not configured on the server yet. Please try again later.',
    };
  }
}

/**
 * In-memory repository used exclusively for Stage 2 foundation testing (replaced by Stage 4 Supabase).
 */
export class InMemoryServiceRequestRepository
  implements ServiceRequestRepository
{
  private readonly recordsById = new Map<string, StoredServiceRequestRecord>();
  private readonly idByIdempotencyKey = new Map<string, string>();

  async createOrGetIdempotent(input: {
    idempotencyKey: string;
    payload: NormalizedServiceRequestPayload;
  }): Promise<PersistResult> {
    const existingId = this.idByIdempotencyKey.get(input.idempotencyKey);
    if (existingId) {
      const existing = this.recordsById.get(existingId);
      if (!existing) {
        return { status: 'error', errorCode: 'INCONSISTENT_STATE' };
      }
      if (!areRecordAndPayloadEquivalent(existing, input.payload)) {
        return { status: 'conflict' };
      }
      return { status: 'existing', record: { ...existing } };
    }

    const record: StoredServiceRequestRecord = {
      id: crypto.randomUUID(),
      idempotency_key: input.idempotencyKey,
      created_at: new Date().toISOString(),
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

    this.recordsById.set(record.id, record);
    this.idByIdempotencyKey.set(input.idempotencyKey, record.id);
    return { status: 'created', record: { ...record } };
  }

  async markNotificationSent(id: string, sentAtIso: string): Promise<void> {
    const existing = this.recordsById.get(id);
    if (!existing) return;
    existing.notification_status = 'sent';
    existing.notification_sent_at = sentAtIso;
    existing.notification_error_code = null;
  }

  async markNotificationFailed(id: string, errorCode: string): Promise<void> {
    const existing = this.recordsById.get(id);
    if (!existing) return;
    existing.notification_status = 'failed';
    existing.notification_sent_at = null;
    existing.notification_error_code = errorCode.slice(0, 60);
  }

  getAll(): StoredServiceRequestRecord[] {
    return Array.from(this.recordsById.values()).map((r) => ({ ...r }));
  }
}

export class UnconfiguredRepository implements ServiceRequestRepository {
  async createOrGetIdempotent(): Promise<PersistResult> {
    return { status: 'error', errorCode: 'DATABASE_NOT_CONFIGURED' };
  }
  async markNotificationSent(): Promise<void> {}
  async markNotificationFailed(): Promise<void> {}
}

export class UnconfiguredNotifier implements BusinessNotifier {
  async sendNewRequestNotification(): Promise<NotifyResult> {
    return { ok: false, errorCode: 'EMAIL_NOT_CONFIGURED' };
  }
}
