import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Loader2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APPROVED_MUNICIPALITIES,
  PREFERRED_WINDOW_OPTIONS,
  SERVICE_CATEGORY_LABELS,
} from '../data/currentcareData';
import {
  createIdempotencyKey,
  submitServiceRequest,
} from '../services/serviceRequestSubmit';
import type {
  Municipality,
  NormalizedServiceRequestPayload,
  PageView,
  PreferredTimeWindow,
  RequestType,
  ServiceCategory,
  ServiceRequestErrors,
  ServiceRequestFieldName,
  ServiceRequestFormValues,
  SubmissionUiState,
} from '../types/currentcare';
import { buildDemoFormValues } from '../utils/demoFormFiller';
import {
  getDallasTomorrowDateString,
  validateAndNormalizeServiceRequest,
} from '../utils/serviceRequestValidation';
import { getTurnstileSiteKey, loadTurnstileScript } from '../utils/turnstile';

interface ServiceRequestPageProps {
  isActive: boolean;
  prefilledCategory: ServiceCategory | '';
  prefillNonce: number;
  onNavigate: (view: PageView) => void;
}

interface SubmissionReceipt {
  requestId: string;
  outcome:
    | 'saved_and_notified'
    | 'saved_notification_pending'
    | 'saved_notification_failed';
  message: string;
  summary: NormalizedServiceRequestPayload;
}

const INITIAL_VALUES: ServiceRequestFormValues = {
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

const FIELD_ORDER: ServiceRequestFieldName[] = [
  'requestType',
  'fullName',
  'phone',
  'email',
  'category',
  'description',
  'address',
  'city',
  'zipCode',
  'preferredDate',
  'preferredWindow',
];

function buildPayloadSignature(payload: NormalizedServiceRequestPayload): string {
  return JSON.stringify(payload);
}

export default function ServiceRequestPage({
  isActive,
  prefilledCategory,
  prefillNonce,
  onNavigate,
}: ServiceRequestPageProps) {
  const [values, setValues] = useState<ServiceRequestFormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<ServiceRequestErrors>({});
  const [submissionState, setSubmissionState] =
    useState<SubmissionUiState>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [receipt, setReceipt] = useState<SubmissionReceipt | null>(null);
  const [turnstileReady, setTurnstileReady] = useState(false);
  const [turnstileInteractive, setTurnstileInteractive] = useState(false);

  const siteKey = useMemo(() => getTurnstileSiteKey(), []);
  const minPreferredDate = useMemo(() => getDallasTomorrowDateString(), []);

  const submitButtonRef = useRef<HTMLButtonElement>(null);
  const modalPrimaryButtonRef = useRef<HTMLButtonElement>(null);
  const modalContainerRef = useRef<HTMLDivElement>(null);
  const turnstileContainerRef = useRef<HTMLDivElement>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);
  const pendingTokenResolverRef = useRef<{
    resolve: (token: string) => void;
    reject: (err: Error) => void;
  } | null>(null);
  const idempotencyKeyRef = useRef<string>(createIdempotencyKey());
  const lastSubmittedSignatureRef = useRef<string | null>(null);

  const fieldRefs = useRef<
    Partial<
      Record<
        ServiceRequestFieldName,
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null
      >
    >
  >({});

  // Sync service-category prefill when user clicks a Homepage service card
  useEffect(() => {
    if (prefilledCategory) {
      setValues((prev) => ({ ...prev, category: prefilledCategory }));
      setErrors((prev) => {
        if (!prev.category) return prev;
        const next = { ...prev };
        delete next.category;
        return next;
      });
    }
  }, [prefilledCategory, prefillNonce]);

  const resetTurnstileWidget = useCallback(() => {
    setTurnstileInteractive(false);
    if (
      typeof window !== 'undefined' &&
      window.turnstile &&
      turnstileWidgetIdRef.current
    ) {
      try {
        window.turnstile.reset(turnstileWidgetIdRef.current);
      } catch {
        // Ignore reset failure if widget was already unmounted
      }
    }
  }, []);

  // Initialize Cloudflare Turnstile widget (Managed mode, interaction-only, execute-on-submit)
  useEffect(() => {
    if (!isActive || !siteKey || !turnstileContainerRef.current) {
      return;
    }

    let cancelled = false;

    const mountWidget = async () => {
      try {
        const api = await loadTurnstileScript();
        if (cancelled || !turnstileContainerRef.current) return;
        if (turnstileWidgetIdRef.current) {
          setTurnstileReady(true);
          return;
        }

        const widgetId = api.render(turnstileContainerRef.current, {
          sitekey: siteKey,
          action: 'service_request',
          appearance: 'interaction-only',
          execution: 'execute',
          theme: 'light',
          callback: (token: string) => {
            setTurnstileInteractive(false);
            if (pendingTokenResolverRef.current) {
              const { resolve } = pendingTokenResolverRef.current;
              pendingTokenResolverRef.current = null;
              resolve(token);
            }
          },
          'error-callback': () => {
            setTurnstileInteractive(false);
            if (pendingTokenResolverRef.current) {
              const { reject } = pendingTokenResolverRef.current;
              pendingTokenResolverRef.current = null;
              reject(
                new Error(
                  'Security verification failed. Please try submitting your request again.'
                )
              );
            }
            return true;
          },
          'expired-callback': () => {
            setTurnstileInteractive(false);
            if (pendingTokenResolverRef.current) {
              const { reject } = pendingTokenResolverRef.current;
              pendingTokenResolverRef.current = null;
              reject(
                new Error(
                  'Verification expired before submission completed. Please try again.'
                )
              );
            }
          },
          'timeout-callback': () => {
            setTurnstileInteractive(false);
            if (pendingTokenResolverRef.current) {
              const { reject } = pendingTokenResolverRef.current;
              pendingTokenResolverRef.current = null;
              reject(
                new Error(
                  'Security verification timed out. Please try again.'
                )
              );
            }
          },
          'before-interactive-callback': () => {
            setTurnstileInteractive(true);
            turnstileContainerRef.current?.scrollIntoView({
              behavior: 'smooth',
              block: 'center',
            });
          },
          'after-interactive-callback': () => {
            setTurnstileInteractive(false);
          },
          'unsupported-callback': () => {
            if (pendingTokenResolverRef.current) {
              const { reject } = pendingTokenResolverRef.current;
              pendingTokenResolverRef.current = null;
              reject(
                new Error(
                  'This browser cannot run the required security verification check.'
                )
              );
            }
          },
        });

        turnstileWidgetIdRef.current = widgetId;
        setTurnstileReady(true);
      } catch (err) {
        if (!cancelled) {
          setTurnstileReady(false);
          if (pendingTokenResolverRef.current) {
            const { reject } = pendingTokenResolverRef.current;
            pendingTokenResolverRef.current = null;
            reject(
              err instanceof Error
                ? err
                : new Error('Unable to initialize security verification.')
            );
          }
        }
      }
    };

    void mountWidget();

    return () => {
      cancelled = true;
    };
  }, [isActive, siteKey]);

  // Clean up widget on unmount
  useEffect(() => {
    return () => {
      if (
        typeof window !== 'undefined' &&
        window.turnstile &&
        turnstileWidgetIdRef.current
      ) {
        try {
          window.turnstile.remove(turnstileWidgetIdRef.current);
        } catch {
          // Ignore cleanup errors
        }
        turnstileWidgetIdRef.current = null;
      }
    };
  }, []);

  const isModalOpen =
    submissionState === 'saved-and-notified' ||
    submissionState === 'saved-notification-pending' ||
    submissionState === 'saved-notification-failed';

  // Lock body scroll & focus modal primary action on open; support Escape and focus trap
  useEffect(() => {
    if (!isModalOpen) {
      document.body.style.overflow = '';
      return;
    }

    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => {
      modalPrimaryButtonRef.current?.focus();
    }, 80);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setSubmissionState('idle');
        window.setTimeout(() => {
          submitButtonRef.current?.focus();
        }, 120);
        return;
      }

      if (event.key === 'Tab' && modalContainerRef.current) {
        const focusable = modalContainerRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isModalOpen]);

  const updateField = <K extends ServiceRequestFieldName>(
    field: K,
    value: ServiceRequestFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (
      submissionState === 'verification-failure' ||
      submissionState === 'submission-failure'
    ) {
      setSubmissionState('idle');
      setStatusMessage('');
    }
  };

  const focusField = (field: ServiceRequestFieldName) => {
    const el = fieldRefs.current[field];
    if (!el) return;
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    el.focus();
    el.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'center',
    });
  };

  const acquireTurnstileToken = async (): Promise<string> => {
    if (!siteKey) {
      throw new Error(
        'Anti-spam verification is not configured yet (missing Turnstile site key). Please try again once site configuration is complete.'
      );
    }

    const api =
      typeof window !== 'undefined' && window.turnstile
        ? window.turnstile
        : await loadTurnstileScript();

    const widgetId = turnstileWidgetIdRef.current;
    if (!widgetId) {
      throw new Error(
        'Security verification widget is still initializing. Please try again in a moment.'
      );
    }

    return new Promise<string>((resolve, reject) => {
      // Cancel any stale pending promise before executing fresh check
      if (pendingTokenResolverRef.current) {
        pendingTokenResolverRef.current.reject(
          new Error('Previous verification attempt was superseded.')
        );
      }

      const timeoutHandle = window.setTimeout(() => {
        if (pendingTokenResolverRef.current) {
          pendingTokenResolverRef.current = null;
          setTurnstileInteractive(false);
          reject(
            new Error(
              'Security verification timed out. Please complete the check and try again.'
            )
          );
        }
      }, 240000);

      pendingTokenResolverRef.current = {
        resolve: (token: string) => {
          window.clearTimeout(timeoutHandle);
          resolve(token);
        },
        reject: (err: Error) => {
          window.clearTimeout(timeoutHandle);
          reject(err);
        },
      };

      try {
        // Always start from a fresh widget state for single-use token acquisition
        api.reset(widgetId);
        api.execute(widgetId);
      } catch {
        window.clearTimeout(timeoutHandle);
        pendingTokenResolverRef.current = null;
        reject(
          new Error(
            'Unable to run security verification. Please reload the page and try again.'
          )
        );
      }
    });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submissionState === 'loading') return;

    const validation = validateAndNormalizeServiceRequest(values);
    setErrors(validation.errors);

    if (!validation.valid || !validation.normalized) {
      const firstInvalidField = FIELD_ORDER.find((key) =>
        Boolean(validation.errors[key])
      );
      if (firstInvalidField) {
        focusField(firstInvalidField);
      }
      return;
    }

    const normalized = validation.normalized;
    const signature = buildPayloadSignature(normalized);
    if (
      lastSubmittedSignatureRef.current !== null &&
      lastSubmittedSignatureRef.current !== signature
    ) {
      // Request details changed after a previous attempt -> assign a new idempotency key
      idempotencyKeyRef.current = createIdempotencyKey();
    }
    lastSubmittedSignatureRef.current = signature;

    setSubmissionState('loading');
    setStatusMessage('');

    let turnstileToken = '';
    try {
      turnstileToken = await acquireTurnstileToken();
    } catch (verificationError) {
      resetTurnstileWidget();
      setSubmissionState('verification-failure');
      setStatusMessage(
        verificationError instanceof Error
          ? verificationError.message
          : 'Security verification failed. Please try submitting your request again.'
      );
      return;
    }

    const response = await submitServiceRequest({
      ...normalized,
      turnstileToken,
      idempotencyKey: idempotencyKeyRef.current,
    });

    // Turnstile tokens are strictly single-use: reset widget after each submission
    resetTurnstileWidget();

    if (response.ok) {
      setReceipt({
        requestId: response.requestId,
        outcome: response.outcome,
        message: response.message,
        summary: normalized,
      });
      setStatusMessage(response.message);
      setSubmissionState(
        response.outcome === 'saved_and_notified'
          ? 'saved-and-notified'
          : response.outcome === 'saved_notification_pending'
            ? 'saved-notification-pending'
            : 'saved-notification-failed'
      );
      // Prepare fresh key & clear form state for any subsequent new submission
      idempotencyKeyRef.current = createIdempotencyKey();
      lastSubmittedSignatureRef.current = null;
      return;
    }

    if (
      response.code === 'TURNSTILE_REQUIRED' ||
      response.code === 'TURNSTILE_FAILED' ||
      response.code === 'TURNSTILE_UNAVAILABLE'
    ) {
      setSubmissionState('verification-failure');
      setStatusMessage(response.message);
      return;
    }

    if (response.code === 'VALIDATION_ERROR' && response.fieldErrors) {
      setErrors(response.fieldErrors);
      const firstInvalid = FIELD_ORDER.find((key) =>
        Boolean(response.fieldErrors?.[key])
      );
      if (firstInvalid) {
        focusField(firstInvalid);
      }
    }

    if (response.code === 'IDEMPOTENCY_CONFLICT') {
      // Rotate key so user can retry cleanly if they adjust details
      idempotencyKeyRef.current = createIdempotencyKey();
      lastSubmittedSignatureRef.current = null;
    }

    setSubmissionState('submission-failure');
    setStatusMessage(response.message);
  };

  const handleFillDemo = () => {
    if (submissionState === 'loading') return;

    const nextValues = buildDemoFormValues(values);
    setValues(nextValues);
    setErrors((prev) => {
      const preserved: ServiceRequestErrors = {};
      if (values.preferredDate.trim() !== '' && prev.preferredDate) {
        preserved.preferredDate = prev.preferredDate;
      }
      if (values.preferredWindow !== '' && prev.preferredWindow) {
        preserved.preferredWindow = prev.preferredWindow;
      }
      return preserved;
    });

    if (
      submissionState === 'verification-failure' ||
      submissionState === 'submission-failure'
    ) {
      setSubmissionState('idle');
      setStatusMessage('');
    }
  };

  const handleStartNewRequest = () => {
    setSubmissionState('idle');
    setStatusMessage('');
    setErrors({});
    setReceipt(null);
    setValues(INITIAL_VALUES);
    idempotencyKeyRef.current = createIdempotencyKey();
    lastSubmittedSignatureRef.current = null;
    resetTurnstileWidget();
  };

  const handleResetAndReturnHome = () => {
    handleStartNewRequest();
    onNavigate('home');
  };

  const receiptTimeWindowLabel = receipt
    ? PREFERRED_WINDOW_OPTIONS.find(
        (opt) => opt.value === receipt.summary.preferredWindow
      )?.label ?? receipt.summary.preferredWindow
    : '';

  return (
    <div
      id="page-service-request"
      aria-hidden={!isActive}
      className={`page-view ${isActive ? 'block' : 'hidden'}`}
    >
      {/* Service Request Header / Intro */}
      <section className="w-full border-b border-outline-variant/40 bg-surface-container-lowest/60">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary mb-2">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                Dallas–Fort Worth Metroplex
              </span>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-on-surface mb-2">
                Schedule a Repair or Request a Quote
              </h1>
              <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed font-normal">
                Tell us about your electrical, plumbing, or minor home repair needs across our 7 DFW service cities. Submitting this request does not confirm or schedule an appointment — our team personally reviews every inquiry and contacts you manually by phone or email.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="self-start sm:self-center inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary-container bg-surface-container hover:bg-surface-container-high px-3.5 py-2 rounded-lg transition-all duration-150 active:scale-[0.98] shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Back to Overview
            </button>
          </div>
        </div>
      </section>

      {/* Complete V10 Service Request Form */}
      <section className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <form
          id="intake-form"
          noValidate
          onSubmit={handleSubmit}
          className="bg-surface-container-lowest border border-outline-variant/70 rounded-2xl shadow-sm p-6 sm:p-10 space-y-8"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-on-surface-variant">
              Fields marked with <span className="text-error font-semibold">*</span> are required.
            </p>
            <button
              id="btn-fill-demo"
              type="button"
              disabled={submissionState === 'loading'}
              onClick={handleFillDemo}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary-container bg-surface-container-low hover:bg-surface-container border border-outline-variant px-3.5 py-2 rounded-lg transition-all duration-150 active:scale-[0.98] shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <ClipboardList className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Fill Demo</span>
            </button>
          </div>

          {/* A. Request Type */}
          <section className="space-y-3">
            <div className="border-b border-outline-variant/50 pb-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-on-surface">
                Request Type <span className="text-error">*</span>
              </h2>
            </div>
            <p className="text-xs text-on-surface-variant">
              Select the type of assistance you require:
            </p>
            <div
              role="radiogroup"
              aria-label="Request Type"
              aria-invalid={Boolean(errors.requestType)}
              aria-describedby={
                errors.requestType ? 'err-request-type' : undefined
              }
              className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1"
            >
              <label
                className={`relative flex items-center gap-3 p-3.5 rounded-xl border bg-surface hover:border-primary/40 cursor-pointer transition-all duration-150 has-[:checked]:border-primary has-[:checked]:bg-primary/5 active:scale-[0.99] ${
                  errors.requestType ? 'border-error' : 'border-outline-variant'
                }`}
              >
                <input
                  ref={(el) => {
                    fieldRefs.current.requestType = el;
                  }}
                  id="radio-request-service"
                  type="radio"
                  name="request_type"
                  value="service"
                  checked={values.requestType === 'service'}
                  onChange={() =>
                    updateField('requestType', 'service' as RequestType)
                  }
                  className="h-4 w-4 text-primary border-outline focus:ring-primary focus:ring-offset-0"
                />
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-on-surface">
                    Service Request
                  </span>
                  <span className="text-xs text-on-surface-variant">
                    Repair, malfunction, or troubleshooting
                  </span>
                </div>
              </label>

              <label
                className={`relative flex items-center gap-3 p-3.5 rounded-xl border bg-surface hover:border-primary/40 cursor-pointer transition-all duration-150 has-[:checked]:border-primary has-[:checked]:bg-primary/5 active:scale-[0.99] ${
                  errors.requestType ? 'border-error' : 'border-outline-variant'
                }`}
              >
                <input
                  id="radio-request-quote"
                  type="radio"
                  name="request_type"
                  value="quote"
                  checked={values.requestType === 'quote'}
                  onChange={() =>
                    updateField('requestType', 'quote' as RequestType)
                  }
                  className="h-4 w-4 text-primary border-outline focus:ring-primary focus:ring-offset-0"
                />
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-on-surface">
                    Quote Request
                  </span>
                  <span className="text-xs text-on-surface-variant">
                    Initial scope discussion and review
                  </span>
                </div>
              </label>
            </div>
            {errors.requestType ? (
              <p
                id="err-request-type"
                role="alert"
                className="text-xs text-error font-medium mt-1 form-feedback-error"
              >
                {errors.requestType}
              </p>
            ) : null}
          </section>

          {/* B. Contact Details */}
          <section className="space-y-4">
            <div className="border-b border-outline-variant/50 pb-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-on-surface">
                Contact Details
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="sm:col-span-2">
                <label
                  htmlFor="input-fullname"
                  className="block text-sm font-medium text-on-surface mb-1"
                >
                  Full Name <span className="text-error">*</span>
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.fullName = el;
                  }}
                  id="input-fullname"
                  name="fullname"
                  type="text"
                  autoComplete="name"
                  maxLength={120}
                  required
                  value={values.fullName}
                  onChange={(e) => updateField('fullName', e.target.value)}
                  aria-invalid={Boolean(errors.fullName)}
                  aria-describedby={
                    errors.fullName ? 'err-fullname' : 'hint-fullname'
                  }
                  placeholder="Enter full name (min. 5 characters)"
                  className={`w-full bg-surface-container-low/50 border rounded-lg px-3.5 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:bg-surface-container-lowest focus:ring-2 transition-all duration-150 outline-none ${
                    errors.fullName
                      ? 'border-error focus:border-error focus:ring-error/20'
                      : 'border-outline-variant focus:border-primary focus:ring-primary/20'
                  }`}
                />
                {errors.fullName ? (
                  <p
                    id="err-fullname"
                    role="alert"
                    className="text-xs text-error font-medium mt-1 form-feedback-error"
                  >
                    {errors.fullName}
                  </p>
                ) : null}
                <p
                  id="hint-fullname"
                  className="text-xs text-on-surface-variant mt-1"
                >
                  Primary contact person for callback and repair coordination (5–120 characters).
                </p>
              </div>

              <div>
                <label
                  htmlFor="input-phone"
                  className="block text-sm font-medium text-on-surface mb-1"
                >
                  Phone Number <span className="text-error">*</span>
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.phone = el;
                  }}
                  id="input-phone"
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={20}
                  required
                  value={values.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? 'err-phone' : 'hint-phone'}
                  placeholder="(214) 555-0199"
                  className={`w-full bg-surface-container-low/50 border rounded-lg px-3.5 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:bg-surface-container-lowest focus:ring-2 transition-all duration-150 outline-none ${
                    errors.phone
                      ? 'border-error focus:border-error focus:ring-error/20'
                      : 'border-outline-variant focus:border-primary focus:ring-primary/20'
                  }`}
                />
                {errors.phone ? (
                  <p
                    id="err-phone"
                    role="alert"
                    className="text-xs text-error font-medium mt-1 form-feedback-error"
                  >
                    {errors.phone}
                  </p>
                ) : null}
                <p
                  id="hint-phone"
                  className="text-xs text-on-surface-variant mt-1"
                >
                  Direct 10-digit US callback number (no country code).
                </p>
              </div>

              <div>
                <label
                  htmlFor="input-email"
                  className="block text-sm font-medium text-on-surface mb-1"
                >
                  Email Address <span className="text-error">*</span>
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.email = el;
                  }}
                  id="input-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  required
                  value={values.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'err-email' : 'hint-email'}
                  placeholder="name@domain.com"
                  className={`w-full bg-surface-container-low/50 border rounded-lg px-3.5 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:bg-surface-container-lowest focus:ring-2 transition-all duration-150 outline-none ${
                    errors.email
                      ? 'border-error focus:border-error focus:ring-error/20'
                      : 'border-outline-variant focus:border-primary focus:ring-primary/20'
                  }`}
                />
                {errors.email ? (
                  <p
                    id="err-email"
                    role="alert"
                    className="text-xs text-error font-medium mt-1 form-feedback-error"
                  >
                    {errors.email}
                  </p>
                ) : null}
                <p
                  id="hint-email"
                  className="text-xs text-on-surface-variant mt-1"
                >
                  For direct follow-up regarding your inquiry.
                </p>
              </div>
            </div>
          </section>

          {/* C. Service Details */}
          <section className="space-y-4">
            <div className="border-b border-outline-variant/50 pb-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-on-surface">
                Service Details
              </h2>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="select-category"
                  className="block text-sm font-medium text-on-surface mb-1"
                >
                  Service Category <span className="text-error">*</span>
                </label>
                <select
                  ref={(el) => {
                    fieldRefs.current.category = el;
                  }}
                  id="select-category"
                  name="category"
                  required
                  value={values.category}
                  onChange={(e) =>
                    updateField(
                      'category',
                      e.target.value as ServiceCategory | ''
                    )
                  }
                  aria-invalid={Boolean(errors.category)}
                  aria-describedby={
                    errors.category ? 'err-category' : 'hint-category'
                  }
                  className={`w-full bg-surface-container-low/50 border rounded-lg px-3.5 py-2.5 text-sm text-on-surface focus:bg-surface-container-lowest focus:ring-2 transition-all duration-150 outline-none ${
                    errors.category
                      ? 'border-error focus:border-error focus:ring-error/20'
                      : 'border-outline-variant focus:border-primary focus:ring-primary/20'
                  }`}
                >
                  <option value="">Select Service Category</option>
                  <option value="electrical">Electrical Work</option>
                  <option value="plumbing">Plumbing Support</option>
                  <option value="maintenance">General Repairs</option>
                </select>
                {errors.category ? (
                  <p
                    id="err-category"
                    role="alert"
                    className="text-xs text-error font-medium mt-1 form-feedback-error"
                  >
                    {errors.category}
                  </p>
                ) : null}
                <p
                  id="hint-category"
                  className="text-xs text-on-surface-variant mt-1"
                >
                  Approved categories: Electrical Work, Plumbing Support, or General Repairs.
                </p>
              </div>

              <div>
                <label
                  htmlFor="textarea-description"
                  className="block text-sm font-medium text-on-surface mb-1"
                >
                  Problem Description <span className="text-error">*</span>
                </label>
                <textarea
                  ref={(el) => {
                    fieldRefs.current.description = el;
                  }}
                  id="textarea-description"
                  name="description"
                  rows={4}
                  maxLength={3000}
                  required
                  value={values.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  aria-invalid={Boolean(errors.description)}
                  aria-describedby={
                    errors.description ? 'err-description' : 'hint-description'
                  }
                  placeholder="Describe the repair needed, room or fixture location, and observed symptoms..."
                  className={`w-full bg-surface-container-low/50 border rounded-lg px-3.5 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:bg-surface-container-lowest focus:ring-2 transition-all duration-150 outline-none ${
                    errors.description
                      ? 'border-error focus:border-error focus:ring-error/20'
                      : 'border-outline-variant focus:border-primary focus:ring-primary/20'
                  }`}
                />
                {errors.description ? (
                  <p
                    id="err-description"
                    role="alert"
                    className="text-xs text-error font-medium mt-1 form-feedback-error"
                  >
                    {errors.description}
                  </p>
                ) : null}
                <p
                  id="hint-description"
                  className="text-xs text-on-surface-variant mt-1"
                >
                  Include at least 20 characters (max 3,000) with symptoms and location in the home so our crew can review scope.
                </p>
              </div>
            </div>
          </section>

          {/* D. Property & Preferred Timing */}
          <section className="space-y-4">
            <div className="border-b border-outline-variant/50 pb-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-on-surface">
                Property &amp; Preferred Timing
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-6 gap-4">
              <div className="sm:col-span-6">
                <label
                  htmlFor="input-address"
                  className="block text-sm font-medium text-on-surface mb-1"
                >
                  Street Address <span className="text-error">*</span>
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.address = el;
                  }}
                  id="input-address"
                  name="address"
                  type="text"
                  autoComplete="street-address"
                  maxLength={250}
                  required
                  value={values.address}
                  onChange={(e) => updateField('address', e.target.value)}
                  aria-invalid={Boolean(errors.address)}
                  aria-describedby={errors.address ? 'err-address' : undefined}
                  placeholder="Street address and unit number"
                  className={`w-full bg-surface-container-low/50 border rounded-lg px-3.5 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:bg-surface-container-lowest focus:ring-2 transition-all duration-150 outline-none ${
                    errors.address
                      ? 'border-error focus:border-error focus:ring-error/20'
                      : 'border-outline-variant focus:border-primary focus:ring-primary/20'
                  }`}
                />
                {errors.address ? (
                  <p
                    id="err-address"
                    role="alert"
                    className="text-xs text-error font-medium mt-1 form-feedback-error"
                  >
                    {errors.address}
                  </p>
                ) : null}
              </div>

              <div className="sm:col-span-4">
                <label
                  htmlFor="select-city"
                  className="block text-sm font-medium text-on-surface mb-1"
                >
                  City <span className="text-error">*</span>
                </label>
                <select
                  ref={(el) => {
                    fieldRefs.current.city = el;
                  }}
                  id="select-city"
                  name="city"
                  required
                  value={values.city}
                  onChange={(e) =>
                    updateField('city', e.target.value as Municipality | '')
                  }
                  aria-invalid={Boolean(errors.city)}
                  aria-describedby={errors.city ? 'err-city' : 'hint-city'}
                  className={`w-full bg-surface-container-low/50 border rounded-lg px-3.5 py-2.5 text-sm text-on-surface focus:bg-surface-container-lowest focus:ring-2 transition-all duration-150 outline-none ${
                    errors.city
                      ? 'border-error focus:border-error focus:ring-error/20'
                      : 'border-outline-variant focus:border-primary focus:ring-primary/20'
                  }`}
                >
                  <option value="">Select DFW City</option>
                  {APPROVED_MUNICIPALITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}, TX
                    </option>
                  ))}
                </select>
                {errors.city ? (
                  <p
                    id="err-city"
                    role="alert"
                    className="text-xs text-error font-medium mt-1 form-feedback-error"
                  >
                    {errors.city}
                  </p>
                ) : null}
                <p
                  id="hint-city"
                  className="text-xs text-on-surface-variant mt-1"
                >
                  Serving Dallas, Fort Worth, Arlington, Plano, Irving, Frisco, and Richardson, Texas.
                </p>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="input-zipcode"
                  className="block text-sm font-medium text-on-surface mb-1"
                >
                  5-Digit ZIP Code <span className="text-error">*</span>
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.zipCode = el;
                  }}
                  id="input-zipcode"
                  name="zipcode"
                  type="text"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  maxLength={5}
                  pattern="[0-9]{5}"
                  required
                  value={values.zipCode}
                  onChange={(e) => updateField('zipCode', e.target.value)}
                  aria-invalid={Boolean(errors.zipCode)}
                  aria-describedby={errors.zipCode ? 'err-zipcode' : undefined}
                  placeholder="75201"
                  className={`w-full bg-surface-container-low/50 border rounded-lg px-3.5 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:bg-surface-container-lowest focus:ring-2 transition-all duration-150 outline-none ${
                    errors.zipCode
                      ? 'border-error focus:border-error focus:ring-error/20'
                      : 'border-outline-variant focus:border-primary focus:ring-primary/20'
                  }`}
                />
                {errors.zipCode ? (
                  <p
                    id="err-zipcode"
                    role="alert"
                    className="text-xs text-error font-medium mt-1 form-feedback-error"
                  >
                    {errors.zipCode}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label
                  htmlFor="input-date"
                  className="block text-sm font-medium text-on-surface mb-1"
                >
                  Preferred Date <span className="text-error">*</span>
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.preferredDate = el;
                  }}
                  id="input-date"
                  name="preferred_date"
                  type="date"
                  min={minPreferredDate}
                  required
                  value={values.preferredDate}
                  onChange={(e) => updateField('preferredDate', e.target.value)}
                  aria-invalid={Boolean(errors.preferredDate)}
                  aria-describedby={
                    errors.preferredDate ? 'err-preferred-date' : 'hint-preferred-date'
                  }
                  className={`w-full bg-surface-container-low/50 border rounded-lg px-3.5 py-2.5 text-sm text-on-surface focus:bg-surface-container-lowest focus:ring-2 transition-all duration-150 outline-none ${
                    errors.preferredDate
                      ? 'border-error focus:border-error focus:ring-error/20'
                      : 'border-outline-variant focus:border-primary focus:ring-primary/20'
                  }`}
                />
                {errors.preferredDate ? (
                  <p
                    id="err-preferred-date"
                    role="alert"
                    className="text-xs text-error font-medium mt-1 form-feedback-error"
                  >
                    {errors.preferredDate}
                  </p>
                ) : null}
                <p
                  id="hint-preferred-date"
                  className="text-xs text-on-surface-variant mt-1"
                >
                  Must be tomorrow or a future date in Dallas local time.
                </p>
              </div>

              <div>
                <label
                  htmlFor="select-window"
                  className="block text-sm font-medium text-on-surface mb-1"
                >
                  Preferred Time Window <span className="text-error">*</span>
                </label>
                <select
                  ref={(el) => {
                    fieldRefs.current.preferredWindow = el;
                  }}
                  id="select-window"
                  name="preferred_window"
                  required
                  value={values.preferredWindow}
                  onChange={(e) =>
                    updateField(
                      'preferredWindow',
                      e.target.value as PreferredTimeWindow | ''
                    )
                  }
                  aria-invalid={Boolean(errors.preferredWindow)}
                  aria-describedby={
                    errors.preferredWindow ? 'err-preferred-window' : undefined
                  }
                  className={`w-full bg-surface-container-low/50 border rounded-lg px-3.5 py-2.5 text-sm text-on-surface focus:bg-surface-container-lowest focus:ring-2 transition-all duration-150 outline-none ${
                    errors.preferredWindow
                      ? 'border-error focus:border-error focus:ring-error/20'
                      : 'border-outline-variant focus:border-primary focus:ring-primary/20'
                  }`}
                >
                  <option value="">Select Preferred Time Window</option>
                  {PREFERRED_WINDOW_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {errors.preferredWindow ? (
                  <p
                    id="err-preferred-window"
                    role="alert"
                    className="text-xs text-error font-medium mt-1 form-feedback-error"
                  >
                    {errors.preferredWindow}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="bg-surface-container-low border border-outline-variant/60 p-4 rounded-xl flex items-start gap-3">
              <CalendarClock
                className="w-5 h-5 text-primary shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Preferred dates and times are requests only and do not confirm an appointment. CurrentCare reviews every inquiry and contacts you manually by phone or email during business hours (Mon–Sat, 8:00 AM – 6:00 PM) to arrange scheduling.
              </p>
            </div>
          </section>

          {/* E. Cloudflare Turnstile Managed Verification & Status Banners */}
          <section className="space-y-4">
            <div className="border-b border-outline-variant/50 pb-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-on-surface">
                Security Verification
              </h2>
            </div>

            <div className="rounded-xl border border-outline-variant/70 bg-surface-container-low/40 p-4 space-y-3">
              <div className="flex items-start gap-2.5 text-xs text-on-surface-variant">
                <ShieldCheck
                  className="w-4 h-4 text-primary shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  Protected by Cloudflare Turnstile. Verification runs automatically when you submit—no checkbox is needed unless an interactive check is requested.
                </span>
              </div>

              {turnstileInteractive ? (
                <p
                  role="status"
                  aria-live="polite"
                  className="text-xs font-medium text-primary"
                >
                  Please complete the security challenge below to finish submitting your request.
                </p>
              ) : null}

              <div
                ref={turnstileContainerRef}
                id="turnstile-widget-container"
                data-turnstile-ready={turnstileReady ? 'true' : 'false'}
                className={turnstileInteractive ? 'pt-1' : ''}
              />
            </div>

            {/* Verification Failure Banner */}
            {submissionState === 'verification-failure' && statusMessage ? (
              <div
                id="banner-verification-failure"
                role="alert"
                aria-live="assertive"
                className="rounded-xl border border-error/40 bg-error-container p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-on-error-container form-feedback-error"
              >
                <div className="flex items-start gap-3">
                  <ShieldAlert
                    className="w-5 h-5 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold">
                      Verification Could Not Be Completed
                    </h3>
                    <p className="text-xs leading-relaxed">{statusMessage}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    resetTurnstileWidget();
                    setSubmissionState('idle');
                    setStatusMessage('');
                  }}
                  className="self-start sm:self-center shrink-0 text-xs font-semibold bg-surface-container-lowest text-on-surface px-3.5 py-2 rounded-lg border border-outline-variant hover:bg-surface-container transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  Try Again
                </button>
              </div>
            ) : null}

            {/* Submission Failure Banner */}
            {submissionState === 'submission-failure' && statusMessage ? (
              <div
                id="banner-submission-failure"
                role="alert"
                aria-live="assertive"
                className="rounded-xl border border-error/40 bg-error-container p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-on-error-container form-feedback-error"
              >
                <div className="flex items-start gap-3">
                  <AlertCircle
                    className="w-5 h-5 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold">
                      Request Could Not Be Submitted
                    </h3>
                    <p className="text-xs leading-relaxed">{statusMessage}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSubmissionState('idle');
                    setStatusMessage('');
                  }}
                  className="self-start sm:self-center shrink-0 text-xs font-semibold bg-surface-container-lowest text-on-surface px-3.5 py-2 rounded-lg border border-outline-variant hover:bg-surface-container transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  Dismiss
                </button>
              </div>
            ) : null}
          </section>

          {/* Submit Bar */}
          <div className="pt-4 border-t border-outline-variant/60">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <button
                ref={submitButtonRef}
                id="btn-submit"
                type="submit"
                disabled={submissionState === 'loading'}
                aria-busy={submissionState === 'loading'}
                className="inline-flex items-center justify-center gap-2 text-sm font-semibold bg-primary-container text-on-primary px-8 py-3 rounded-lg hover:bg-primary transition-all duration-150 active:scale-[0.98] shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 min-w-[180px] disabled:opacity-75 disabled:cursor-not-allowed"
              >
                <span>
                  {submissionState === 'loading'
                    ? 'Submitting...'
                    : 'Submit Request'}
                </span>
                {submissionState === 'loading' ? (
                  <Loader2
                    className="w-4 h-4 animate-spin text-on-primary"
                    aria-hidden="true"
                  />
                ) : null}
              </button>

              <p className="text-xs text-on-surface-variant max-w-md leading-relaxed">
                Submitting your request sends your inquiry to CurrentCare for manual review. Our team will contact you by phone or email to discuss scope and arrange an appointment.
              </p>
            </div>
          </div>
        </form>
      </section>

      {/* Accessible Submission Result Modal Dialog */}
      <div
        id="success-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="success-modal-title"
        aria-describedby="success-modal-desc"
        aria-hidden={!isModalOpen}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            handleStartNewRequest();
          }
        }}
        className={`modal-backdrop fixed inset-0 z-[100] flex items-center justify-center p-4 bg-on-surface/45 backdrop-blur-sm ${
          isModalOpen ? 'modal-open' : 'modal-closed'
        }`}
      >
        <div
          ref={modalContainerRef}
          id="modal-container"
          className="modal-card relative w-full max-w-lg bg-surface-container-lowest rounded-2xl shadow-2xl border border-outline-variant/70 p-6 sm:p-8 flex flex-col space-y-5 max-h-[90vh] overflow-y-auto"
        >
          {receipt ? (
            <>
              <div className="flex flex-col items-center text-center space-y-3">
                {receipt.outcome === 'saved_and_notified' ? (
                  <div className="w-14 h-14 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
                  </div>
                ) : (
                  <div className="w-14 h-14 rounded-full bg-tertiary/10 text-tertiary flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-8 h-8" aria-hidden="true" />
                  </div>
                )}

                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                    receipt.outcome === 'saved_and_notified'
                      ? 'bg-primary-fixed/60 text-primary'
                      : 'bg-secondary-container text-on-surface'
                  }`}
                >
                  {receipt.outcome === 'saved_and_notified'
                    ? 'Request Received & Team Notified'
                    : receipt.outcome === 'saved_notification_pending'
                      ? 'Request Saved — Notification Pending'
                      : 'Request Saved — Notification Failed'}
                </span>

                <h2
                  id="success-modal-title"
                  className="text-xl sm:text-2xl font-bold tracking-tight text-on-surface"
                >
                  {receipt.outcome === 'saved_and_notified'
                    ? 'Thank You — Request Submitted'
                    : 'Request Received & Stored'}
                </h2>

                <p
                  id="success-modal-desc"
                  className="text-sm text-on-surface-variant leading-relaxed font-normal"
                >
                  {receipt.message}
                </p>

                <p className="text-xs font-medium text-on-surface-variant">
                  Reference ID:{' '}
                  <span className="font-mono text-on-surface">
                    {receipt.requestId}
                  </span>
                </p>
              </div>

              <div className="bg-surface-container-low rounded-xl border border-outline-variant/60 p-4 space-y-2 text-xs">
                <h3 className="font-bold uppercase tracking-wider text-on-surface mb-2">
                  Submitted Request Summary
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-on-surface-variant">
                  <div>
                    <span className="font-semibold text-on-surface">Type:</span>{' '}
                    {receipt.summary.requestType === 'quote'
                      ? 'Quote Request'
                      : 'Service Request'}
                  </div>
                  <div>
                    <span className="font-semibold text-on-surface">
                      Category:
                    </span>{' '}
                    {SERVICE_CATEGORY_LABELS[receipt.summary.category]}
                  </div>
                  <div>
                    <span className="font-semibold text-on-surface">Name:</span>{' '}
                    {receipt.summary.fullName}
                  </div>
                  <div>
                    <span className="font-semibold text-on-surface">Phone:</span>{' '}
                    {receipt.summary.phone}
                  </div>
                  <div className="sm:col-span-2">
                    <span className="font-semibold text-on-surface">Email:</span>{' '}
                    {receipt.summary.email}
                  </div>
                  <div className="sm:col-span-2">
                    <span className="font-semibold text-on-surface">
                      Location:
                    </span>{' '}
                    {receipt.summary.address}, {receipt.summary.city}, TX{' '}
                    {receipt.summary.zipCode}
                  </div>
                  <div>
                    <span className="font-semibold text-on-surface">
                      Preferred Date:
                    </span>{' '}
                    {receipt.summary.preferredDate}
                  </div>
                  <div>
                    <span className="font-semibold text-on-surface">
                      Preferred Window:
                    </span>{' '}
                    {receiptTimeWindowLabel}
                  </div>
                </div>
              </div>

              <div className="bg-surface-container-low/80 border border-outline-variant/50 rounded-xl p-3.5 text-xs text-on-surface-variant leading-relaxed">
                Submitting a request does not confirm an appointment. CurrentCare reviews every inquiry manually and contacts customers by phone or email during business hours (Mon–Sat, 8:00 AM – 6:00 PM) to confirm scheduling.
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <button
                  ref={modalPrimaryButtonRef}
                  id="btn-modal-close"
                  type="button"
                  onClick={handleResetAndReturnHome}
                  className="flex-1 inline-flex items-center justify-center text-sm font-semibold bg-primary-container text-on-primary px-6 py-3 rounded-lg hover:bg-primary transition-all duration-150 active:scale-[0.98] shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  Return to Homepage
                </button>
                <button
                  id="btn-modal-new-request"
                  type="button"
                  onClick={handleStartNewRequest}
                  className="flex-1 inline-flex items-center justify-center text-sm font-semibold bg-surface-container text-on-surface px-6 py-3 rounded-lg hover:bg-surface-container-high transition-all duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  Submit Another Request
                </button>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
