import type {
  FaqItem,
  Municipality,
  PreferredTimeWindow,
  ProcessStep,
  ServiceCategory,
  ServiceDisciplineCard,
} from '../types/currentcare';

export const HERO_IMAGE_PATH: string | null =
  '/assets/aistudio/high_end_architectural_photography_of_a_bright_contemporary_residential_living_8b50bec6.png';

export const APPROVED_MUNICIPALITIES: Municipality[] = [
  'Dallas',
  'Fort Worth',
  'Arlington',
  'Plano',
  'Irving',
  'Frisco',
  'Richardson',
];

export const SERVICE_CATEGORY_LABELS: Record<ServiceCategory, string> = {
  electrical: 'Electrical Work',
  plumbing: 'Plumbing Support',
  maintenance: 'General Repairs',
};

export const PREFERRED_WINDOW_OPTIONS: {
  value: PreferredTimeWindow;
  label: string;
}[] = [
  { value: 'flexible', label: 'Flexible / First Available' },
  { value: 'morning', label: 'Morning (8:00 AM – 12:00 PM)' },
  { value: 'afternoon', label: 'Afternoon (12:00 PM – 4:00 PM)' },
  { value: 'late_afternoon', label: 'Late Afternoon (4:00 PM – 6:00 PM)' },
];

export const VALUE_PILLARS = [
  {
    title: 'Direct Personal Follow-Up',
    description:
      'Every inquiry is reviewed and verified directly by phone or email.',
  },
  {
    title: 'Scope Consultation',
    description:
      'Clear repair boundaries and details discussed prior to technician dispatch.',
  },
  {
    title: 'Cash-Only Settlement',
    description:
      'Direct settlement immediately upon completion of the repair work.',
  },
];

export const SERVICE_CARDS: ServiceDisciplineCard[] = [
  {
    id: 'electrical',
    title: 'Electrical Work',
    description:
      'Targeted electrical repair work, fixtures, and interior switch and wiring solutions.',
    items: [
      'Wiring and rewiring',
      'Switches, sockets, and outlets',
      'Lighting and fixture installation',
      'Troubleshooting and repairs',
    ],
    ctaLabel: 'Request Electrical Service',
  },
  {
    id: 'plumbing',
    title: 'Plumbing Support',
    description:
      'Focused plumbing repairs for localized drain disruptions and common bathroom fixtures.',
    items: [
      'Drainage and clog clearing',
      'Toilet repairs',
      'Bathroom fixture repairs',
    ],
    ctaLabel: 'Request Plumbing Service',
  },
  {
    id: 'maintenance',
    title: 'General Repairs',
    description:
      'Direct support for routine, minor household maintenance needs across the home.',
    items: [
      'Minor household maintenance',
      'Basic interior repair tasks',
      'Routine residential upkeep support',
    ],
    ctaLabel: 'Request Upkeep Service',
  },
];

export const PROCESS_STEPS: ProcessStep[] = [
  {
    number: '01',
    icon: 'send',
    title: 'Submit Service or Quote Request',
    description:
      'Submit repair specifications, property address, and preferred timing via our online form.',
  },
  {
    number: '02',
    icon: 'fact_check',
    title: 'Scope Review by CurrentCare',
    description:
      'Our team reviews your inquiry to verify municipality boundaries and repair scope alignment.',
  },
  {
    number: '03',
    icon: 'phone_in_talk',
    title: 'Direct Phone or Email Contact',
    description:
      'We reach out directly by phone or email to discuss details and outline the proposed scope.',
  },
  {
    number: '04',
    icon: 'event_available',
    title: 'Appointment Discussed & Confirmed',
    description:
      'Timing and arrival details are mutually finalized through personal communication.',
  },
  {
    number: '05',
    icon: 'task_alt',
    title: 'Service Performed',
    description:
      'The technician completes the requested repair work followed by direct cash-only settlement.',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-ans-1',
    question: 'What specific repair services does CurrentCare provide?',
    answer:
      'We offer electrical work (wiring, rewiring, switches, sockets, outlets, lighting, fixture installation, and troubleshooting), plumbing support (drainage, clogs, toilet repairs, and bathroom fixture repairs), and general repairs (minor household maintenance).',
  },
  {
    id: 'faq-ans-2',
    question: 'Which cities in Dallas–Fort Worth do you serve?',
    answer:
      'Our verified service territory encompasses seven core municipalities: Dallas, Fort Worth, Arlington, Plano, Irving, Frisco, and Richardson, Texas.',
  },
  {
    id: 'faq-ans-3',
    question: 'How do estimates and pricing work?',
    answer:
      'Once you submit a request with the details of your repair needs, our team reviews the scope and contacts you by phone or email to discuss expected requirements and review initial scoping details before confirming your service visit.',
  },
  {
    id: 'faq-ans-4',
    question: 'Does submitting a request confirm my appointment?',
    answer:
      'No. Submitting an online request informs our team of your problem details and preferred timing, but an appointment is only confirmed after our staff contacts you directly via phone or email to agree on arrival time and scope.',
  },
  {
    id: 'faq-ans-5',
    question: 'What payment methods are accepted?',
    answer:
      'CurrentCare operates strictly on a cash-only settlement basis. Payment in cash is due directly upon completion of the repair work.',
  },
  {
    id: 'faq-ans-6',
    question: 'What are your operating hours and emergency policies?',
    answer:
      'Our standard hours are Monday through Saturday, 8:00 AM to 6:00 PM. After-hours emergency requests are considered strictly subject to technician availability with additional dispatch charges. We do not provide guaranteed 24/7 or Sunday coverage.',
  },
];
