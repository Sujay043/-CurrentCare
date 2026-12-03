import type {
  TurnstileVerificationContext,
  TurnstileVerificationResult,
  TurnstileVerifier,
} from './types.ts';

const SITEVERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const SITEVERIFY_TIMEOUT_MS = 10000;

interface CloudflareSiteverifyPayload {
  success?: boolean;
  hostname?: string;
  action?: string;
  challenge_ts?: string;
  'error-codes'?: string[];
}

export interface CloudflareTurnstileOptions {
  secretKey?: string;
  siteverifyUrl?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export class CloudflareTurnstileVerifier implements TurnstileVerifier {
  private readonly secretKey: string;
  private readonly siteverifyUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;

  constructor(options: CloudflareTurnstileOptions = {}) {
    this.secretKey = (
      options.secretKey ??
      process.env.TURNSTILE_SECRET_KEY ??
      ''
    ).trim();
    this.siteverifyUrl = options.siteverifyUrl ?? SITEVERIFY_URL;
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.timeoutMs = options.timeoutMs ?? SITEVERIFY_TIMEOUT_MS;
  }

  async verify(
    ctx: TurnstileVerificationContext
  ): Promise<TurnstileVerificationResult> {
    const token = ctx.token.trim();
    if (!token) {
      return {
        ok: false,
        code: 'TURNSTILE_REQUIRED',
        reasonCode: 'missing_token',
        message: 'Security verification is required before submitting your request.',
      };
    }

    if (!this.secretKey) {
      return {
        ok: false,
        code: 'TURNSTILE_UNAVAILABLE',
        reasonCode: 'missing_server_secret',
        message:
          'Security verification is temporarily unavailable because server verification is not configured.',
      };
    }

    const formBody = new URLSearchParams();
    formBody.set('secret', this.secretKey);
    formBody.set('response', token);
    if (ctx.remoteIp) {
      formBody.set('remoteip', ctx.remoteIp);
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

    let responsePayload: CloudflareSiteverifyPayload;
    try {
      const response = await this.fetchImpl(this.siteverifyUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formBody.toString(),
        signal: controller.signal,
      });

      if (!response.ok) {
        return {
          ok: false,
          code: 'TURNSTILE_UNAVAILABLE',
          reasonCode: `siteverify_http_${response.status}`,
          message:
            'Unable to verify your security check right now. Please try submitting again.',
        };
      }

      responsePayload = (await response.json()) as CloudflareSiteverifyPayload;
    } catch (err) {
      const isTimeout =
        err instanceof DOMException && err.name === 'AbortError';
      return {
        ok: false,
        code: 'TURNSTILE_UNAVAILABLE',
        reasonCode: isTimeout ? 'siteverify_timeout' : 'siteverify_network_error',
        message:
          'Unable to reach the security verification service. Please try again in a moment.',
      };
    } finally {
      clearTimeout(timeoutId);
    }

    if (!responsePayload || responsePayload.success !== true) {
      const errorCodes = Array.isArray(responsePayload?.['error-codes'])
        ? responsePayload['error-codes']
        : [];

      if (
        errorCodes.includes('invalid-input-secret') ||
        errorCodes.includes('missing-input-secret')
      ) {
        return {
          ok: false,
          code: 'TURNSTILE_UNAVAILABLE',
          reasonCode: 'invalid_server_secret',
          message:
            'Security verification is temporarily unavailable due to server configuration.',
        };
      }

      if (errorCodes.includes('timeout-or-duplicate')) {
        return {
          ok: false,
          code: 'TURNSTILE_FAILED',
          reasonCode: 'expired_or_reused_token',
          message:
            'Your security verification expired or was already used. Please submit again to complete a fresh check.',
        };
      }

      return {
        ok: false,
        code: 'TURNSTILE_FAILED',
        reasonCode: 'verification_rejected',
        message:
          'Security verification could not be confirmed. Please complete the check and try again.',
      };
    }

    // Strictly require and verify trusted canonical hostname(s)
    const allowedHostnames = [
      ...(ctx.expectedHostnames ?? []),
      ...(ctx.expectedHostname ? [ctx.expectedHostname] : []),
    ]
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean);

    if (allowedHostnames.length === 0) {
      return {
        ok: false,
        code: 'TURNSTILE_UNAVAILABLE',
        reasonCode: 'missing_canonical_hostname',
        message:
          'Security verification is temporarily unavailable due to server hostname configuration.',
      };
    }

    const returnedHostname = responsePayload.hostname?.trim().toLowerCase();
    if (!returnedHostname || !allowedHostnames.includes(returnedHostname)) {
      return {
        ok: false,
        code: 'TURNSTILE_FAILED',
        reasonCode: 'hostname_mismatch',
        message:
          'Security verification hostname did not match this site. Please refresh and try again.',
      };
    }

    // Strictly require and verify expected action when configured
    if (ctx.expectedAction) {
      const returnedAction =
        typeof responsePayload.action === 'string'
          ? responsePayload.action.trim()
          : '';
      if (!returnedAction || returnedAction !== ctx.expectedAction) {
        return {
          ok: false,
          code: 'TURNSTILE_FAILED',
          reasonCode: returnedAction ? 'action_mismatch' : 'missing_action',
          message:
            'Security verification context did not match this form. Please refresh and try again.',
        };
      }
    }

    return {
      ok: true,
      hostname: responsePayload.hostname,
      action: responsePayload.action,
    };
  }
}
