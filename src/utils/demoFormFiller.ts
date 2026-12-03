import {
  APPROVED_MUNICIPALITIES,
  PREFERRED_WINDOW_OPTIONS,
} from '../data/currentcareData.ts';
import type {
  Municipality,
  PreferredTimeWindow,
  RequestType,
  ServiceCategory,
  ServiceRequestFormValues,
} from '../types/currentcare.ts';
import { getDallasTodayDateString } from './serviceRequestValidation.ts';

export const SYNTHETIC_DEMO_EMAIL_DOMAIN = 'demo.currentcare.invalid';

interface DemoIdentity {
  fullName: string;
  slug: string;
  areaCode: string;
}

interface DemoLocation {
  city: Municipality;
  streets: readonly string[];
  zipCodes: readonly string[];
}

const DEMO_IDENTITIES: readonly DemoIdentity[] = [
  { fullName: 'Jordan Alvarez', slug: 'jordan.alvarez', areaCode: '214' },
  { fullName: 'Casey Whitaker', slug: 'casey.whitaker', areaCode: '972' },
  { fullName: 'Taylor Caldwell', slug: 'taylor.caldwell', areaCode: '817' },
  { fullName: 'Morgan Gallagher', slug: 'morgan.gallagher', areaCode: '469' },
  { fullName: 'Avery Delgado', slug: 'avery.delgado', areaCode: '214' },
  { fullName: 'Parker Lindholm', slug: 'parker.lindholm', areaCode: '972' },
  { fullName: 'Riley Thornton', slug: 'riley.thornton', areaCode: '817' },
  { fullName: 'Quinn Morales', slug: 'quinn.morales', areaCode: '469' },
];

const DEMO_LOCATIONS: readonly DemoLocation[] = [
  {
    city: 'Dallas',
    streets: [
      '4210 Cedar Springs Rd, Apt 204',
      '8915 Gaston Ave',
      '3140 Oak Lawn Ave',
    ],
    zipCodes: ['75219', '75214', '75201'],
  },
  {
    city: 'Fort Worth',
    streets: [
      '1840 Magnolia Ave',
      '3620 Camp Bowie Blvd',
      '915 Henderson St',
    ],
    zipCodes: ['76104', '76107', '76102'],
  },
  {
    city: 'Arlington',
    streets: [
      '1425 W Pioneer Pkwy',
      '2310 N Collins St, Unit 12',
    ],
    zipCodes: ['76013', '76011'],
  },
  {
    city: 'Plano',
    streets: [
      '2850 Legacy Dr',
      '6120 W Parker Rd',
    ],
    zipCodes: ['75023', '75093'],
  },
  {
    city: 'Irving',
    streets: [
      '3410 N MacArthur Blvd',
      '1920 W Rochelle Rd',
    ],
    zipCodes: ['75062', '75061'],
  },
  {
    city: 'Frisco',
    streets: [
      '7410 Preston Rd',
      '4820 Eldorado Pkwy',
    ],
    zipCodes: ['75034', '75033'],
  },
  {
    city: 'Richardson',
    streets: [
      '1140 E Campbell Rd',
      '645 W Arapaho Rd',
    ],
    zipCodes: ['75081', '75080'],
  },
];

const DEMO_DESCRIPTIONS: Record<ServiceCategory, readonly string[]> = {
  electrical: [
    'Two wall switches in the primary bedroom flicker intermittently and one grounded outlet near the desk has stopped supplying power.',
    'Need troubleshooting and wiring check for a dining room ceiling light fixture that hums and dims inconsistently when turned on.',
    'Looking to replace three worn kitchen outlets and a loose hallway dimmer switch with updated interior switches and sockets.',
  ],
  plumbing: [
    'Guest bathroom sink drain clears very slowly and the hall toilet keeps running intermittently after flushing.',
    'Primary bathroom toilet flush mechanism sticks on most flushes and the shower drain is backing up with slow drainage.',
    'Need repair support for a loose bathroom shower fixture control and recurring drain clog in the upstairs vanity sink.',
  ],
  maintenance: [
    'Looking for minor interior household maintenance including loose baseboard trim reattachment and closet shelf bracket tightening.',
    'Need routine residential upkeep support for loose stair handrail brackets, trim caulking touch-ups, and minor drywall patching.',
    'Requesting minor household maintenance for hallway trim gaps, loose pantry hardware alignment, and basic interior repair tasks.',
  ],
};

const SERVICE_CATEGORIES: readonly ServiceCategory[] = [
  'electrical',
  'plumbing',
  'maintenance',
];

function pickDifferent<T>(
  items: readonly T[],
  exclude: T | '',
  randomFn: () => number
): T {
  const candidates =
    exclude !== '' && items.length > 1
      ? items.filter((item) => item !== exclude)
      : items;
  const pool = candidates.length > 0 ? candidates : items;
  const index = Math.floor(randomFn() * pool.length) % pool.length;
  return pool[index];
}

function addDaysToIsoDate(isoDate: string, daysToAdd: number): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day + daysToAdd));
  return utc.toISOString().slice(0, 10);
}

function buildDemoPhone(areaCode: string, currentPhone: string, randomFn: () => number): string {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const lineLastTwo = String(Math.floor(randomFn() * 90) + 10);
    const formatted = `(${areaCode}) 555-01${lineLastTwo}`;
    if (formatted !== currentPhone) {
      return formatted;
    }
  }
  return `(${areaCode}) 555-0194`;
}

function buildDemoEmail(slug: string, currentEmail: string, randomFn: () => number): string {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = Math.floor(randomFn() * 9000) + 1000;
    const candidate = `${slug}.demo${code}@${SYNTHETIC_DEMO_EMAIL_DOMAIN}`;
    if (candidate !== currentEmail) {
      return candidate;
    }
  }
  return `${slug}.demo${Date.now() % 10000}@${SYNTHETIC_DEMO_EMAIL_DOMAIN}`;
}

export interface DemoFillOptions {
  now?: Date;
  random?: () => number;
}

/**
 * Generates fresh synthetic sample values for CurrentCare's Service Request form.
 * Preserves already-selected appointment scheduling preferences (preferredDate / preferredWindow)
 * while replacing ordinary contact, service, and location fields with valid sample data.
 */
export function buildDemoFormValues(
  currentValues: ServiceRequestFormValues,
  options: DemoFillOptions = {}
): ServiceRequestFormValues {
  const randomFn = options.random ?? Math.random;
  const now = options.now ?? new Date();

  const requestType: RequestType =
    currentValues.requestType === 'service'
      ? 'quote'
      : currentValues.requestType === 'quote'
        ? 'service'
        : randomFn() < 0.5
          ? 'service'
          : 'quote';

  const identityCandidates = DEMO_IDENTITIES.filter(
    (entry) => entry.fullName !== currentValues.fullName
  );
  const identityPool =
    identityCandidates.length > 0 ? identityCandidates : DEMO_IDENTITIES;
  const identity =
    identityPool[Math.floor(randomFn() * identityPool.length) % identityPool.length];

  const category = pickDifferent(SERVICE_CATEGORIES, currentValues.category, randomFn);
  const description = pickDifferent(
    DEMO_DESCRIPTIONS[category],
    currentValues.description,
    randomFn
  );

  const cityCandidates = APPROVED_MUNICIPALITIES.filter(
    (city) => city !== currentValues.city
  );
  const cityPool =
    cityCandidates.length > 0 ? cityCandidates : APPROVED_MUNICIPALITIES;
  const chosenCity =
    cityPool[Math.floor(randomFn() * cityPool.length) % cityPool.length];
  const location =
    DEMO_LOCATIONS.find((loc) => loc.city === chosenCity) ?? DEMO_LOCATIONS[0];

  const address = pickDifferent(location.streets, currentValues.address, randomFn);
  const zipCode = pickDifferent(location.zipCodes, currentValues.zipCode, randomFn);

  // Preserve already-selected preferred date & preferred time window untouched.
  const hasExistingDate = currentValues.preferredDate.trim() !== '';
  const hasExistingWindow = currentValues.preferredWindow !== '';

  const dallasToday = getDallasTodayDateString(now);
  const dayOffset = Math.floor(randomFn() * 6) + 2; // 2..7 days in the future (America/Chicago)
  const preferredDate = hasExistingDate
    ? currentValues.preferredDate
    : addDaysToIsoDate(dallasToday, dayOffset);

  const windowValues = PREFERRED_WINDOW_OPTIONS.map((opt) => opt.value);
  const preferredWindow: PreferredTimeWindow = hasExistingWindow
    ? (currentValues.preferredWindow as PreferredTimeWindow)
    : pickDifferent(windowValues, '', randomFn);

  return {
    requestType,
    fullName: identity.fullName,
    phone: buildDemoPhone(identity.areaCode, currentValues.phone, randomFn),
    email: buildDemoEmail(identity.slug, currentValues.email, randomFn),
    category,
    description,
    address,
    city: location.city,
    zipCode,
    preferredDate,
    preferredWindow,
  };
}
