import { Resend } from 'resend';
import {
  PREFERRED_WINDOW_OPTIONS,
  SERVICE_CATEGORY_LABELS,
} from '../src/data/currentcareData.ts';
import {
  DALLAS_TIMEZONE,
  isSyntheticDemoEmail,
} from '../src/utils/serviceRequestValidation.ts';
import type {
  BusinessNotifier,
  NotifyResult,
  StoredServiceRequestRecord,
} from './types.ts';

export interface ResendEmailClient {
  send(payload: {
    from: string;
    to: string[];
    replyTo?: string;
    subject: string;
    html: string;
    text: string;
  }): Promise<{
    data: { id: string } | null;
    error: { name?: string; message?: string; statusCode?: number | null } | null;
  }>;
}

export interface ResendNotifierOptions {
  apiKey?: string;
  fromEmail?: string;
  recipientEmail?: string;
  client?: ResendEmailClient;
  now?: () => Date;
}

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripHeaderControls(raw: string): string {
  return raw.replace(/[\r\n\t]+/g, ' ').trim();
}

function formatUsPhoneDisplay(tenDigits: string): string {
  if (/^[0-9]{10}$/.test(tenDigits)) {
    return `(${tenDigits.slice(0, 3)}) ${tenDigits.slice(3, 6)}-${tenDigits.slice(6)}`;
  }
  return tenDigits;
}

export function formatDallasTimestamp(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return isoTimestamp;
  }
  return new Intl.DateTimeFormat('en-US', {
    timeZone: DALLAS_TIMEZONE,
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'short',
  }).format(date);
}

function isValidConfiguredEmail(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 254) return false;
  // Supports "Name <user@domain.tld>" or "user@domain.tld"
  const angleMatch = /<([^<>]+)>/.exec(trimmed);
  const addr = angleMatch ? angleMatch[1].trim() : trimmed;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr);
}

export interface BuiltNotificationEmail {
  subject: string;
  html: string;
  text: string;
}

export function buildBusinessNotificationEmail(
  record: StoredServiceRequestRecord
): BuiltNotificationEmail {
  const isQuote = record.request_type === 'quote';
  const safeSubjectName = stripHeaderControls(record.full_name);
  const subject = isQuote
    ? `New Quote Request — ${safeSubjectName}`
    : `New Service Request — ${safeSubjectName}`;

  const bannerHeading = isQuote
    ? 'CURRENTCARE — NEW QUOTE REQUEST'
    : 'CURRENTCARE — NEW SERVICE REQUEST';

  const requestTypeLabel = isQuote ? 'Quote Request' : 'Service Request';
  const categoryLabel =
    SERVICE_CATEGORY_LABELS[record.service_category] ?? record.service_category;
  const timeWindowLabel =
    PREFERRED_WINDOW_OPTIONS.find(
      (opt) => opt.value === record.preferred_time_window
    )?.label ?? record.preferred_time_window;
  const submittedDallasTime = formatDallasTimestamp(record.created_at);
  const phoneDisplay = `${formatUsPhoneDisplay(record.phone)} (${record.phone})`;
  const noticeText = isQuote
    ? 'IMPORTANT: This is a quote request, not a confirmed appointment. The business must review the request and contact the customer to arrange and confirm an appointment.'
    : 'IMPORTANT: This is a service request, not a confirmed appointment. The business must review the request and contact the customer to arrange and confirm an appointment.';

  const text = [
    bannerHeading,
    '',
    '1. Request information',
    `- Request ID: ${record.id}`,
    `- Request type: ${requestTypeLabel}`,
    `- Submission date and time (Dallas local time): ${submittedDallasTime}`,
    `- Notification status: ${record.notification_status}`,
    '',
    '2. Customer information',
    `- Full name: ${record.full_name}`,
    `- Phone number: ${phoneDisplay}`,
    `- Email address: ${record.email}`,
    '',
    '3. Service information',
    `- Service category: ${categoryLabel} (${record.service_category})`,
    `- Description: ${record.description}`,
    '',
    '4. Service location',
    `- Street address: ${record.street_address}`,
    `- City: ${record.city}, TX`,
    `- ZIP Code: ${record.zip_code}`,
    '',
    '5. Preferred scheduling',
    `- Preferred date: ${record.preferred_date}`,
    `- Preferred time window: ${timeWindowLabel}`,
    '',
    noticeText,
  ].join('\n');

  const escapedDescriptionHtml = escapeHtml(record.description).replace(
    /\r?\n/g,
    '<br />'
  );

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background-color:#f6faf6;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#18222b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;margin:0 auto;background-color:#ffffff;border:1px solid #bfc9c4;border-radius:12px;overflow:hidden;">
      <tr>
        <td style="background-color:#00473b;color:#ffffff;padding:20px 24px;">
          <h1 style="margin:0;font-size:18px;letter-spacing:0.04em;">${escapeHtml(bannerHeading)}</h1>
        </td>
      </tr>
      <tr>
        <td style="padding:24px;">
          <h2 style="margin:0 0 10px 0;font-size:14px;text-transform:uppercase;letter-spacing:0.04em;color:#00473b;border-bottom:1px solid #dfe4e0;padding-bottom:6px;">1. Request information</h2>
          <p style="margin:0 0 6px 0;font-size:14px;"><strong>Request ID:</strong> ${escapeHtml(record.id)}</p>
          <p style="margin:0 0 6px 0;font-size:14px;"><strong>Request type:</strong> ${escapeHtml(requestTypeLabel)}</p>
          <p style="margin:0 0 6px 0;font-size:14px;"><strong>Submission date and time (America/Chicago):</strong> ${escapeHtml(submittedDallasTime)}</p>
          <p style="margin:0 0 18px 0;font-size:14px;"><strong>Notification status:</strong> ${escapeHtml(record.notification_status)}</p>

          <h2 style="margin:0 0 10px 0;font-size:14px;text-transform:uppercase;letter-spacing:0.04em;color:#00473b;border-bottom:1px solid #dfe4e0;padding-bottom:6px;">2. Customer information</h2>
          <p style="margin:0 0 6px 0;font-size:14px;"><strong>Full name:</strong> ${escapeHtml(record.full_name)}</p>
          <p style="margin:0 0 6px 0;font-size:14px;"><strong>Phone number:</strong> ${escapeHtml(phoneDisplay)}</p>
          <p style="margin:0 0 18px 0;font-size:14px;"><strong>Email address:</strong> ${escapeHtml(record.email)}</p>

          <h2 style="margin:0 0 10px 0;font-size:14px;text-transform:uppercase;letter-spacing:0.04em;color:#00473b;border-bottom:1px solid #dfe4e0;padding-bottom:6px;">3. Service information</h2>
          <p style="margin:0 0 6px 0;font-size:14px;"><strong>Service category:</strong> ${escapeHtml(categoryLabel)} (${escapeHtml(record.service_category)})</p>
          <p style="margin:0 0 18px 0;font-size:14px;line-height:1.5;"><strong>Description:</strong><br />${escapedDescriptionHtml}</p>

          <h2 style="margin:0 0 10px 0;font-size:14px;text-transform:uppercase;letter-spacing:0.04em;color:#00473b;border-bottom:1px solid #dfe4e0;padding-bottom:6px;">4. Service location</h2>
          <p style="margin:0 0 6px 0;font-size:14px;"><strong>Street address:</strong> ${escapeHtml(record.street_address)}</p>
          <p style="margin:0 0 6px 0;font-size:14px;"><strong>City:</strong> ${escapeHtml(record.city)}, TX</p>
          <p style="margin:0 0 18px 0;font-size:14px;"><strong>ZIP Code:</strong> ${escapeHtml(record.zip_code)}</p>

          <h2 style="margin:0 0 10px 0;font-size:14px;text-transform:uppercase;letter-spacing:0.04em;color:#00473b;border-bottom:1px solid #dfe4e0;padding-bottom:6px;">5. Preferred scheduling</h2>
          <p style="margin:0 0 6px 0;font-size:14px;"><strong>Preferred date:</strong> ${escapeHtml(record.preferred_date)}</p>
          <p style="margin:0 0 18px 0;font-size:14px;"><strong>Preferred time window:</strong> ${escapeHtml(timeWindowLabel)}</p>

          <div style="background-color:#f0f5f1;border:1px solid #bfc9c4;border-radius:8px;padding:14px 16px;font-size:13px;line-height:1.5;color:#18222b;">
            ${escapeHtml(noticeText)}
          </div>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, html, text };
}

function categorizeResendError(error: {
  name?: string;
  message?: string;
  statusCode?: number | null;
}): string {
  const status = error.statusCode ?? 0;
  const name = (error.name ?? '').toLowerCase();
  const msg = (error.message ?? '').toLowerCase();

  if (status === 401 || name.includes('invalid_api_key')) {
    return 'RESEND_AUTH_ERROR';
  }
  if (
    status === 403 ||
    msg.includes('domain') ||
    msg.includes('sender') ||
    msg.includes('from')
  ) {
    return 'RESEND_SENDER_INVALID';
  }
  if (status === 422 || name.includes('validation')) {
    return 'RESEND_VALIDATION_ERROR';
  }
  if (status === 429 || name.includes('rate_limit')) {
    return 'RESEND_RATE_LIMITED';
  }
  return 'RESEND_API_ERROR';
}

export class ResendBusinessNotifier implements BusinessNotifier {
  private readonly apiKey: string;
  private readonly fromEmail: string;
  private readonly recipientEmail: string;
  private readonly client: ResendEmailClient | null;
  private readonly now: () => Date;

  constructor(options: ResendNotifierOptions = {}) {
    this.apiKey = (options.apiKey ?? process.env.RESEND_API_KEY ?? '').trim();
    this.fromEmail = (
      options.fromEmail ??
      process.env.RESEND_FROM_EMAIL ??
      ''
    ).trim();
    this.recipientEmail = (
      options.recipientEmail ??
      process.env.RESEND_RECIPIENT_EMAIL ??
      ''
    ).trim();
    this.now = options.now ?? (() => new Date());

    if (options.client) {
      this.client = options.client;
    } else if (this.apiKey) {
      const resend = new Resend(this.apiKey);
      this.client = {
        send: async (payload) => resend.emails.send(payload),
      };
    } else {
      this.client = null;
    }
  }

  async sendNewRequestNotification(
    record: StoredServiceRequestRecord
  ): Promise<NotifyResult> {
    if (!this.apiKey || !this.fromEmail || !this.recipientEmail || !this.client) {
      return {
        ok: false,
        errorCode: 'RESEND_NOT_CONFIGURED',
      };
    }

    if (
      !isValidConfiguredEmail(this.fromEmail) ||
      !isValidConfiguredEmail(this.recipientEmail)
    ) {
      return {
        ok: false,
        errorCode: 'RESEND_SENDER_INVALID',
      };
    }

    const built = buildBusinessNotificationEmail(record);
    const trimmedCustomerEmail = record.email.trim();
    const useCustomerReplyTo =
      Boolean(trimmedCustomerEmail) &&
      !isSyntheticDemoEmail(trimmedCustomerEmail);

    try {
      const result = await this.client.send({
        from: this.fromEmail,
        to: [this.recipientEmail],
        ...(useCustomerReplyTo ? { replyTo: trimmedCustomerEmail } : {}),
        subject: built.subject,
        html: built.html,
        text: built.text,
      });

      if (result.error) {
        return {
          ok: false,
          errorCode: categorizeResendError(result.error),
        };
      }

      return {
        ok: true,
        sentAtIso: this.now().toISOString(),
        providerMessageId: result.data?.id,
      };
    } catch {
      return {
        ok: false,
        errorCode: 'RESEND_NETWORK_ERROR',
      };
    }
  }
}
