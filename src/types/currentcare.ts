export type PageView = 'home' | 'service-request';

export type HomeSectionId =
  | 'services'
  | 'how-it-works'
  | 'service-area'
  | 'about'
  | 'faq';

export type ServiceCategory = 'electrical' | 'plumbing' | 'maintenance';

export type RequestType = 'service' | 'quote';

export type PreferredTimeWindow =
  | 'flexible'
  | 'morning'
  | 'afternoon'
  | 'late_afternoon';

export type StepIconKey =
  | 'send'
  | 'fact_check'
  | 'phone_in_talk'
  | 'event_available'
  | 'task_alt';

export type Municipality =
  | 'Dallas'
  | 'Fort Worth'
  | 'Arlington'
  | 'Plano'
  | 'Irving'
  | 'Frisco'
  | 'Richardson';

export interface ServiceDisciplineCard {
  id: ServiceCategory;
  title: string;
  description: string;
  items: string[];
  ctaLabel: string;
}

export interface ProcessStep {
  number: string;
  icon: StepIconKey;
  title: string;
  description: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface ServiceRequestFormValues {
  requestType: RequestType | '';
  fullName: string;
  phone: string;
  email: string;
  category: ServiceCategory | '';
  description: string;
  address: string;
  city: Municipality | '';
  zipCode: string;
  preferredDate: string;
  preferredWindow: PreferredTimeWindow | '';
}

export type ServiceRequestFieldName = keyof ServiceRequestFormValues;

export type ServiceRequestErrors = Partial<
  Record<ServiceRequestFieldName, string>
>;

export interface NormalizedServiceRequestPayload {
  requestType: RequestType;
  fullName: string;
  phone: string;
  email: string;
  category: ServiceCategory;
  description: string;
  address: string;
  city: Municipality;
  zipCode: string;
  preferredDate: string;
  preferredWindow: PreferredTimeWindow;
}

export interface ServiceRequestApiPayload extends NormalizedServiceRequestPayload {
  turnstileToken: string;
  idempotencyKey: string;
}

export type NotificationStatus = 'pending' | 'sent' | 'failed';

export type ApiErrorCode =
  | 'BAD_REQUEST'
  | 'PAYLOAD_TOO_LARGE'
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'TURNSTILE_REQUIRED'
  | 'TURNSTILE_FAILED'
  | 'TURNSTILE_UNAVAILABLE'
  | 'VALIDATION_ERROR'
  | 'IDEMPOTENCY_CONFLICT'
  | 'DATABASE_ERROR'
  | 'INTERNAL_ERROR';

export interface ServiceRequestSuccessResponse {
  ok: true;
  outcome:
    | 'saved_and_notified'
    | 'saved_notification_pending'
    | 'saved_notification_failed';
  requestId: string;
  correlationId: string;
  notificationStatus: NotificationStatus;
  message: string;
  idempotentReplay?: boolean;
}

export interface ServiceRequestErrorResponse {
  ok: false;
  code: ApiErrorCode;
  message: string;
  correlationId: string;
  fieldErrors?: ServiceRequestErrors;
}

export type ServiceRequestApiResponse =
  | ServiceRequestSuccessResponse
  | ServiceRequestErrorResponse;

export type SubmissionUiState =
  | 'idle'
  | 'loading'
  | 'saved-and-notified'
  | 'saved-notification-pending'
  | 'saved-notification-failed'
  | 'verification-failure'
  | 'submission-failure';
