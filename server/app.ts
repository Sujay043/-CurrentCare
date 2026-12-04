import crypto from 'node:crypto';
import express, {
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import type {
  NormalizedServiceRequestPayload,
  ServiceRequestErrorResponse,
  ServiceRequestSuccessResponse,
} from '../src/types/currentcare.ts';
import {
  isValidUuid,
  validateAndNormalizeServiceRequest,
} from '../src/utils/serviceRequestValidation.ts';
import type {
  BusinessNotifier,
  ServiceRequestRepository,
  StoredServiceRequestRecord,
  TurnstileVerifier,
} from './types.ts';
import {
  buildRobotsTxt,
  buildSitemapXml,
  resolvePublicOrigin,
} from './seo.ts';

export interface AppDependencies {
  turnstileVerifier: TurnstileVerifier;
  repository: ServiceRequestRepository;
  notifier: BusinessNotifier;
  allowedHostnames?: string[];
  now?: () => Date;
  logger?: Pick<Console, 'info' | 'warn' | 'error'>;
}

const MAX_JSON_BODY_SIZE = '32kb';

export function areRecordAndPayloadEquivalent(
  record: StoredServiceRequestRecord,
  payload: NormalizedServiceRequestPayload
): boolean {
  return (
    record.request_type === payload.requestType &&
    record.full_name === payload.fullName &&
    record.phone === payload.phone &&
    record.email === payload.email &&
    record.service_category === payload.category &&
    record.description === payload.description &&
    record.street_address === payload.address &&
    record.city === payload.city &&
    record.zip_code === payload.zipCode &&
    record.preferred_date === payload.preferredDate &&
    record.preferred_time_window === payload.preferredWindow
  );
}

function normalizeHostEntry(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.includes('://')) {
    try {
      return new URL(trimmed).hostname.toLowerCase();
    } catch {
      return null;
    }
  }
  return trimmed.replace(/\/.*$/, '').replace(/:\d+$/, '').toLowerCase();
}

export function resolveTrustedHostnames(configuredHostnames?: string[]): string[] {
  if (configuredHostnames && configuredHostnames.length > 0) {
    return configuredHostnames
      .map(normalizeHostEntry)
      .filter((h): h is string => Boolean(h));
  }

  const hosts = new Set<string>();

  if (process.env.APP_URL) {
    const normalized = normalizeHostEntry(process.env.APP_URL);
    if (normalized) hosts.add(normalized);
  }

  if (hosts.size === 0 && process.env.NG_ALLOWED_HOSTS) {
    for (const part of process.env.NG_ALLOWED_HOSTS.split(',')) {
      const normalized = normalizeHostEntry(part);
      if (normalized) hosts.add(normalized);
    }
  }

  return Array.from(hosts);
}

function buildResponseForPersistedStatus(params: {
  requestId: string;
  correlationId: string;
  status: 'sent' | 'pending' | 'failed';
  idempotentReplay?: boolean;
}): ServiceRequestSuccessResponse {
  const { requestId, correlationId, status, idempotentReplay } = params;
  const replay = idempotentReplay ? { idempotentReplay: true } : {};

  if (status === 'sent') {
    return {
      ok: true,
      outcome: 'saved_and_notified',
      requestId,
      correlationId,
      notificationStatus: 'sent',
      ...replay,
      message: idempotentReplay
        ? 'Your request has already been received and forwarded to CurrentCare. Submitting does not confirm an appointment; our team will contact you manually by phone or email.'
        : 'Your request has been received and forwarded to CurrentCare. Remember that preferred dates and times are requests only—our team will contact you manually by phone or email to arrange an appointment.',
    };
  }

  if (status === 'pending') {
    return {
      ok: true,
      outcome: 'saved_notification_pending',
      requestId,
      correlationId,
      notificationStatus: 'pending',
      ...replay,
      message:
        'Your request was received and safely stored, and its notification status is currently pending in our system. Please retain your reference ID; our team reviews stored requests manually and will contact you by phone or email.',
    };
  }

  return {
    ok: true,
    outcome: 'saved_notification_failed',
    requestId,
    correlationId,
    notificationStatus: 'failed',
    ...replay,
    message: idempotentReplay
      ? 'Your request was already received and saved, though the automated business notification email could not be delivered. Please save your reference ID while our team reviews stored requests manually.'
      : 'Your request was received and safely stored, but our automated business notification email could not be delivered right now. Please retain your reference ID; our team reviews stored requests manually.',
  };
}

function sendError(
  res: Response,
  status: number,
  payload: ServiceRequestErrorResponse
): void {
  res.status(status).json(payload);
}

export function createApiApp(deps: AppDependencies): express.Express {
  const app = express();
  const getNow = deps.now ?? (() => new Date());
  const logger = deps.logger ?? console;

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Attach correlation ID to every API response
  app.use((_req: Request, res: Response, next: NextFunction) => {
    const correlationId = crypto.randomUUID();
    res.locals.correlationId = correlationId;
    res.setHeader('X-Correlation-Id', correlationId);
    next();
  });

  // Crawler directives & sitemap
  app.get('/robots.txt', (req: Request, res: Response) => {
    const origin = resolvePublicOrigin(req);
    res
      .status(200)
      .type('text/plain; charset=utf-8')
      .send(buildRobotsTxt(origin));
  });

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const origin = resolvePublicOrigin(req) ?? 'http://localhost:3000';
    res
      .status(200)
      .type('application/xml; charset=utf-8')
      .send(buildSitemapXml(origin));
  });

  // Content-Type guard for JSON API mutations
  app.use('/api/service-requests', (req: Request, res: Response, next: NextFunction) => {
    if (req.method === 'POST' && !req.is('application/json')) {
      const correlationId = String(res.locals.correlationId ?? '');
      sendError(res, 415, {
        ok: false,
        code: 'UNSUPPORTED_MEDIA_TYPE',
        correlationId,
        message: 'Request Content-Type must be application/json.',
      });
      return;
    }
    next();
  });

  // Strict JSON payload size guard
  app.use(express.json({ limit: MAX_JSON_BODY_SIZE }));

  // Malformed / oversized JSON body error handler
  app.use(
    (
      err: unknown,
      _req: Request,
      res: Response,
      next: NextFunction
    ) => {
      const correlationId = String(res.locals.correlationId ?? crypto.randomUUID());
      if (err && typeof err === 'object') {
        const errorObj = err as { type?: string; status?: number };
        if (errorObj.type === 'entity.too.large' || errorObj.status === 413) {
          sendError(res, 413, {
            ok: false,
            code: 'PAYLOAD_TOO_LARGE',
            correlationId,
            message: 'Submitted request payload exceeds the maximum allowed size.',
          });
          return;
        }
        if (
          errorObj.type === 'entity.parse.failed' ||
          errorObj.status === 400
        ) {
          sendError(res, 400, {
            ok: false,
            code: 'BAD_REQUEST',
            correlationId,
            message: 'Malformed JSON request payload.',
          });
          return;
        }
      }
      next(err);
    }
  );

  app.post('/api/service-requests', async (req: Request, res: Response) => {
    const correlationId = String(res.locals.correlationId ?? crypto.randomUUID());

    try {
      if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
        sendError(res, 400, {
          ok: false,
          code: 'BAD_REQUEST',
          correlationId,
          message: 'Request body must be a JSON object.',
        });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const turnstileToken =
        typeof body.turnstileToken === 'string'
          ? body.turnstileToken.trim()
          : '';

      // 1. Cloudflare Turnstile verification (always runs before DB/email; never accepts humanVerified)
      const trustedHostnames = resolveTrustedHostnames(deps.allowedHostnames);
      const turnstileResult = await deps.turnstileVerifier.verify({
        token: turnstileToken,
        remoteIp: req.ip,
        expectedHostname: trustedHostnames[0],
        expectedHostnames: trustedHostnames,
        expectedAction: 'service_request',
      });

      if (!turnstileResult.ok) {
        logger.warn('[service-requests] Turnstile rejected submission', {
          correlationId,
          code: turnstileResult.code,
          reasonCode: turnstileResult.reasonCode,
        });
        const status =
          turnstileResult.code === 'TURNSTILE_REQUIRED'
            ? 400
            : turnstileResult.code === 'TURNSTILE_UNAVAILABLE'
              ? 503
              : 403;
        sendError(res, status, {
          ok: false,
          code: turnstileResult.code,
          correlationId,
          message: turnstileResult.message,
        });
        return;
      }

      // 2. Server-side validation (idempotencyKey + all 11 business fields)
      const idempotencyKey =
        typeof body.idempotencyKey === 'string'
          ? body.idempotencyKey.trim()
          : '';
      if (!isValidUuid(idempotencyKey)) {
        sendError(res, 400, {
          ok: false,
          code: 'VALIDATION_ERROR',
          correlationId,
          message: 'A valid UUID idempotency key is required for submission.',
        });
        return;
      }

      const validation = validateAndNormalizeServiceRequest(
        {
          requestType: body.requestType,
          fullName: body.fullName,
          phone: body.phone,
          email: body.email,
          category: body.category,
          description: body.description,
          address: body.address,
          city: body.city,
          zipCode: body.zipCode,
          preferredDate: body.preferredDate,
          preferredWindow: body.preferredWindow,
        },
        getNow()
      );

      if (!validation.valid || !validation.normalized) {
        logger.info('[service-requests] Validation failed', {
          correlationId,
          invalidFields: Object.keys(validation.errors),
        });
        sendError(res, 400, {
          ok: false,
          code: 'VALIDATION_ERROR',
          correlationId,
          message:
            'Please check the highlighted fields and correct any invalid entries.',
          fieldErrors: validation.errors,
        });
        return;
      }

      // 3. Persistence (Supabase)
      const persistResult = await deps.repository.createOrGetIdempotent({
        idempotencyKey,
        payload: validation.normalized,
      });

      if (persistResult.status === 'conflict') {
        logger.warn('[service-requests] Idempotency conflict rejected', {
          correlationId,
        });
        sendError(res, 409, {
          ok: false,
          code: 'IDEMPOTENCY_CONFLICT',
          correlationId,
          message:
            'This submission key was already used with different request details. Please review your form and submit again.',
        });
        return;
      }

      if (persistResult.status === 'error') {
        logger.error('[service-requests] Persistence failed', {
          correlationId,
          errorCode: persistResult.errorCode,
        });
        sendError(res, 503, {
          ok: false,
          code: 'DATABASE_ERROR',
          correlationId,
          message:
            'We could not save your service request right now. Your entries have been preserved—please try again shortly.',
        });
        return;
      }

      if (persistResult.status === 'existing') {
        const existing = persistResult.record;
        const replayResponse = buildResponseForPersistedStatus({
          requestId: existing.id,
          correlationId,
          status: existing.notification_status,
          idempotentReplay: true,
        });

        logger.info('[service-requests] Idempotent replay returned', {
          correlationId,
          requestId: existing.id,
          notificationStatus: existing.notification_status,
        });
        res.status(200).json(replayResponse);
        return;
      }

      // 4. Business Notification (Resend) for newly created row
      const created = persistResult.record;
      const notifyResult = await deps.notifier.sendNewRequestNotification(created);

      if (notifyResult.ok) {
        let persistedStatus: 'sent' | 'pending' = 'sent';
        try {
          await deps.repository.markNotificationSent(
            created.id,
            notifyResult.sentAtIso
          );
        } catch (updateErr) {
          persistedStatus = 'pending';
          logger.warn('[service-requests] Sent status update failed; DB remains pending', {
            correlationId,
            requestId: created.id,
            reason:
              updateErr instanceof Error ? updateErr.message : 'unknown_error',
          });
        }

        const successResponse = buildResponseForPersistedStatus({
          requestId: created.id,
          correlationId,
          status: persistedStatus,
        });
        logger.info('[service-requests] Request saved; notification processed', {
          correlationId,
          requestId: created.id,
          notificationStatus: persistedStatus,
        });
        res.status(201).json(successResponse);
        return;
      }

      // Resend failed after successful persistence: preserve row and record failure
      let persistedFailedStatus: 'failed' | 'pending' = 'failed';
      try {
        await deps.repository.markNotificationFailed(
          created.id,
          notifyResult.errorCode
        );
      } catch (updateErr) {
        persistedFailedStatus = 'pending';
        logger.warn('[service-requests] Failed status update failed; DB remains pending', {
          correlationId,
          requestId: created.id,
          reason:
            updateErr instanceof Error ? updateErr.message : 'unknown_error',
        });
      }

      logger.warn('[service-requests] Request saved; notification failed', {
        correlationId,
        requestId: created.id,
        notificationStatus: persistedFailedStatus,
        notificationErrorCode: notifyResult.errorCode,
      });

      const partialResponse = buildResponseForPersistedStatus({
        requestId: created.id,
        correlationId,
        status: persistedFailedStatus,
      });
      res.status(201).json(partialResponse);
    } catch (unexpectedErr) {
      logger.error('[service-requests] Unexpected server error', {
        correlationId,
        errorName:
          unexpectedErr instanceof Error ? unexpectedErr.name : 'UnknownError',
      });
      sendError(res, 500, {
        ok: false,
        code: 'INTERNAL_ERROR',
        correlationId,
        message:
          'An unexpected error occurred while processing your request. Your form entries have been preserved—please try again.',
      });
    }
  });

  // Safe JSON fallback for unknown /api routes
  app.use('/api', (_req: Request, res: Response) => {
    const correlationId = String(res.locals.correlationId ?? '');
    sendError(res, 404, {
      ok: false,
      code: 'BAD_REQUEST',
      correlationId,
      message: 'API endpoint not found.',
    });
  });

  return app;
}
