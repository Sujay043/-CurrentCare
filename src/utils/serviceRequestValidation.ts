import {
  APPROVED_MUNICIPALITIES,
  PREFERRED_WINDOW_OPTIONS,
} from '../data/currentcareData.ts';
import type {
  Municipality,
  NormalizedServiceRequestPayload,
  PreferredTimeWindow,
  RequestType,
  ServiceCategory,
  ServiceRequestErrors,
  ServiceRequestFormValues,
} from '../types/currentcare.ts';

export const DALLAS_TIMEZONE = 'America/Chicago';

export const VALID_REQUEST_TYPES: readonly RequestType[] = ['service', 'quote'];

export const VALID_SERVICE_CATEGORIES: readonly ServiceCategory[] = [
  'electrical',
  'plumbing',
  'maintenance',
];

export const VALID_TIME_WINDOWS: readonly PreferredTimeWindow[] =
  PREFERRED_WINDOW_OPTIONS.map((option) => option.value);

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Returns today's calendar date (YYYY-MM-DD) in Dallas local time (America/Chicago).
 */
export function getDallasTodayDateString(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: DALLAS_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;

  if (!year || !month || !day) {
    throw new Error('Unable to resolve America/Chicago calendar date.');
  }

  return `${year}-${month}-${day}`;
}

/**
 * Returns tomorrow's calendar date (YYYY-MM-DD) in Dallas local time (America/Chicago).
 */
export function getDallasTomorrowDateString(now: Date = new Date()): string {
  const today = getDallasTodayDateString(now);
  const match = DATE_PATTERN.exec(today);
  if (!match) {
    throw new Error('Invalid Dallas date representation.');
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const tomorrowUtc = new Date(Date.UTC(year, month - 1, day + 1));
  return tomorrowUtc.toISOString().slice(0, 10);
}

/**
 * Checks whether a YYYY-MM-DD string represents an actual valid calendar date.
 */
export function isValidCalendarDateString(value: string): boolean {
  const match = DATE_PATTERN.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day
  );
}

/**
 * Normalizes ordinary phone formatting characters (spaces, hyphens, parentheses, dots).
 * Returns the stripped string if it contains only digits and ordinary formatting characters,
 * or null if unexpected characters (e.g. letters or '+') are present.
 */
export function normalizePhoneDigits(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (!/^[0-9\s().-]+$/.test(trimmed)) {
    return null;
  }
  return trimmed.replace(/[\s().-]/g, '');
}

export function isValidUuid(value: string): boolean {
  return UUID_PATTERN.test(value.trim());
}

/**
 * Identifies explicitly synthetic demo email addresses using reserved
 * non-routable domains so integrations never treat them as outbound destinations.
 */
export function isSyntheticDemoEmail(email: string): boolean {
  const trimmed = email.trim().toLowerCase();
  const atIndex = trimmed.lastIndexOf('@');
  if (atIndex === -1) return false;
  const domain = trimmed.slice(atIndex + 1);
  return (
    domain === 'invalid' ||
    domain.endsWith('.invalid') ||
    domain === 'test' ||
    domain.endsWith('.test') ||
    domain === 'localhost' ||
    domain.endsWith('.localhost')
  );
}

export interface ValidationResult {
  valid: boolean;
  errors: ServiceRequestErrors;
  normalized?: NormalizedServiceRequestPayload;
}

/**
 * Shared validation and normalization rules enforced on both frontend and backend.
 */
export function validateAndNormalizeServiceRequest(
  rawValues: Partial<Record<keyof ServiceRequestFormValues, unknown>>,
  now: Date = new Date()
): ValidationResult {
  const errors: ServiceRequestErrors = {};

  const requestType =
    typeof rawValues.requestType === 'string' ? rawValues.requestType.trim() : '';
  if (!VALID_REQUEST_TYPES.includes(requestType as RequestType)) {
    errors.requestType = 'Please select Service Request or Quote Request.';
  }

  const fullName =
    typeof rawValues.fullName === 'string' ? rawValues.fullName.trim() : '';
  if (fullName.length < 5) {
    errors.fullName = 'Please enter your full name (at least 5 characters).';
  } else if (fullName.length > 120) {
    errors.fullName = 'Full name must be 120 characters or fewer.';
  }

  const rawPhone =
    typeof rawValues.phone === 'string' ? rawValues.phone : '';
  const normalizedPhone = normalizePhoneDigits(rawPhone);
  if (normalizedPhone === null || !/^[0-9]{10}$/.test(normalizedPhone)) {
    errors.phone =
      'Please enter a valid 10-digit US phone number without a country code.';
  }

  const email =
    typeof rawValues.email === 'string' ? rawValues.email.trim() : '';
  if (!email) {
    errors.email = 'Please enter your email address.';
  } else if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    errors.email = 'Please enter a valid email address (max 254 characters).';
  }

  const category =
    typeof rawValues.category === 'string' ? rawValues.category.trim() : '';
  if (!VALID_SERVICE_CATEGORIES.includes(category as ServiceCategory)) {
    errors.category = 'Please select an approved service category.';
  }

  const description =
    typeof rawValues.description === 'string'
      ? rawValues.description.trim()
      : '';
  if (description.length < 20) {
    errors.description =
      'Please describe the repair or quote details (at least 20 characters).';
  } else if (description.length > 3000) {
    errors.description = 'Description must be 3,000 characters or fewer.';
  }

  const address =
    typeof rawValues.address === 'string' ? rawValues.address.trim() : '';
  if (!address) {
    errors.address = 'Please enter your property street address.';
  } else if (address.length > 250) {
    errors.address = 'Street address must be 250 characters or fewer.';
  }

  const city =
    typeof rawValues.city === 'string' ? rawValues.city.trim() : '';
  if (!APPROVED_MUNICIPALITIES.includes(city as Municipality)) {
    errors.city = 'Please select one of the seven approved DFW cities.';
  }

  const zipCode =
    typeof rawValues.zipCode === 'string' ? rawValues.zipCode.trim() : '';
  if (!/^[0-9]{5}$/.test(zipCode)) {
    errors.zipCode = 'Please enter a valid 5-digit ZIP code.';
  }

  const preferredDate =
    typeof rawValues.preferredDate === 'string'
      ? rawValues.preferredDate.trim()
      : '';
  const todayDallas = getDallasTodayDateString(now);
  if (!preferredDate) {
    errors.preferredDate = 'Please select a preferred future date.';
  } else if (!isValidCalendarDateString(preferredDate)) {
    errors.preferredDate = 'Please enter a valid calendar date.';
  } else if (preferredDate <= todayDallas) {
    errors.preferredDate =
      'Preferred date must be tomorrow or later (Dallas local time).';
  }

  const preferredWindow =
    typeof rawValues.preferredWindow === 'string'
      ? rawValues.preferredWindow.trim()
      : '';
  if (!VALID_TIME_WINDOWS.includes(preferredWindow as PreferredTimeWindow)) {
    errors.preferredWindow = 'Please select a preferred time window.';
  }

  const valid = Object.keys(errors).length === 0;
  if (!valid) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    normalized: {
      requestType: requestType as RequestType,
      fullName,
      phone: normalizedPhone as string,
      email,
      category: category as ServiceCategory,
      description,
      address,
      city: city as Municipality,
      zipCode,
      preferredDate,
      preferredWindow: preferredWindow as PreferredTimeWindow,
    },
  };
}
