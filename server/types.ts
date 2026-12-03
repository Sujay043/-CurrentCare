import type {
  Municipality,
  NormalizedServiceRequestPayload,
  NotificationStatus,
  PreferredTimeWindow,
  RequestType,
  ServiceCategory,
} from '../src/types/currentcare.ts';

export interface TurnstileVerificationContext {
  token: string;
  remoteIp?: string;
  expectedHostname?: string;
  expectedHostnames?: string[];
  expectedAction?: string;
}

export type TurnstileVerificationResult =
  | {
      ok: true;
      hostname?: string;
      action?: string;
    }
  | {
      ok: false;
      code: 'TURNSTILE_REQUIRED' | 'TURNSTILE_FAILED' | 'TURNSTILE_UNAVAILABLE';
      message: string;
      reasonCode: string;
    };

export interface TurnstileVerifier {
  verify(ctx: TurnstileVerificationContext): Promise<TurnstileVerificationResult>;
}

export interface StoredServiceRequestRecord {
  id: string;
  idempotency_key: string;
  created_at: string;
  request_type: RequestType;
  full_name: string;
  phone: string;
  email: string;
  service_category: ServiceCategory;
  description: string;
  street_address: string;
  city: Municipality;
  zip_code: string;
  preferred_date: string;
  preferred_time_window: PreferredTimeWindow;
  notification_status: NotificationStatus;
  notification_sent_at: string | null;
  notification_error_code: string | null;
}

export type PersistResult =
  | { status: 'created'; record: StoredServiceRequestRecord }
  | { status: 'existing'; record: StoredServiceRequestRecord }
  | { status: 'conflict' }
  | { status: 'error'; errorCode: string };

export interface ServiceRequestRepository {
  createOrGetIdempotent(input: {
    idempotencyKey: string;
    payload: NormalizedServiceRequestPayload;
  }): Promise<PersistResult>;
  markNotificationSent(id: string, sentAtIso: string): Promise<void>;
  markNotificationFailed(id: string, errorCode: string): Promise<void>;
}

export type NotifyResult =
  | { ok: true; sentAtIso: string; providerMessageId?: string }
  | { ok: false; errorCode: string };

export interface BusinessNotifier {
  sendNewRequestNotification(
    record: StoredServiceRequestRecord
  ): Promise<NotifyResult>;
}
