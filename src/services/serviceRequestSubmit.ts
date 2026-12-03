import type {
  ServiceRequestApiPayload,
  ServiceRequestApiResponse,
} from '../types/currentcare';

const REQUEST_TIMEOUT_MS = 20000;

export function createIdempotencyKey(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  // Fallback RFC 4122 v4 UUID generator
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const r = (Math.random() * 16) | 0;
    const v = char === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export async function submitServiceRequest(
  payload: ServiceRequestApiPayload
): Promise<ServiceRequestApiResponse> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => {
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch('/api/service-requests', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        code: 'INTERNAL_ERROR',
        correlationId: '',
        message:
          'Unable to reach the request service right now. Your entries are preserved—please try again.',
      };
    }

    const data = (await response.json()) as ServiceRequestApiResponse;
    return data;
  } catch (error) {
    const isAbort =
      error instanceof DOMException && error.name === 'AbortError';
    return {
      ok: false,
      code: 'INTERNAL_ERROR',
      correlationId: '',
      message: isAbort
        ? 'The submission timed out before a response was received. Your form entries have been preserved—please try again.'
        : 'Network error while submitting your request. Your form entries have been preserved—please check your connection and try again.',
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}
