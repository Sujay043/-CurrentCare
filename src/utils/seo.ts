import type { PageView } from '../types/currentcare';

export const HERO_SOCIAL_IMAGE_PATH =
  '/assets/aistudio/high_end_architectural_photography_of_a_bright_contemporary_residential_living_8b50bec6.png';

export interface PageSeoMetadata {
  path: '/' | '/service-request';
  title: string;
  description: string;
}

export const PAGE_SEO_METADATA: Record<PageView, PageSeoMetadata> = {
  home: {
    path: '/',
    title: 'CurrentCare Electrical & Home Repairs | Dallas–Fort Worth',
    description:
      'Request residential electrical, plumbing, and minor home repairs across 7 Dallas–Fort Worth cities. Submit a service or free quote request online today.',
  },
  'service-request': {
    path: '/service-request',
    title: 'Request Repair or Free Quote | CurrentCare DFW',
    description:
      'Submit an electrical, plumbing, or minor home repair or quote request for Dallas, Fort Worth, Arlington, Plano, Irving, Frisco, or Richardson.',
  },
};

export function getInitialViewFromPathname(pathname: string): PageView {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  return normalized === '/service-request' ? 'service-request' : 'home';
}

function setMetaContent(
  attribute: 'name' | 'property',
  key: string,
  content: string
): void {
  const selector = `meta[${attribute}="${key}"]`;
  const existing = document.head.querySelector<HTMLMetaElement>(selector);
  if (existing) {
    existing.setAttribute('content', content);
    return;
  }
  const el = document.createElement('meta');
  el.setAttribute(attribute, key);
  el.setAttribute('content', content);
  document.head.appendChild(el);
}

function setCanonicalHref(href: string): void {
  const existing = document.head.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]'
  );
  if (existing) {
    existing.setAttribute('href', href);
    return;
  }
  const el = document.createElement('link');
  el.setAttribute('rel', 'canonical');
  el.setAttribute('href', href);
  document.head.appendChild(el);
}

export function syncDocumentSeo(
  view: PageView,
  options: { updateHistory?: boolean } = {}
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  const meta = PAGE_SEO_METADATA[view];
  const origin = window.location.origin;
  const canonicalUrl = `${origin}${meta.path}`;
  const absoluteImageUrl = `${origin}${HERO_SOCIAL_IMAGE_PATH}`;

  document.title = meta.title;
  setMetaContent('name', 'description', meta.description);
  setCanonicalHref(canonicalUrl);

  setMetaContent('property', 'og:title', meta.title);
  setMetaContent('property', 'og:description', meta.description);
  setMetaContent('property', 'og:url', canonicalUrl);
  setMetaContent('property', 'og:image', absoluteImageUrl);

  setMetaContent('name', 'twitter:title', meta.title);
  setMetaContent('name', 'twitter:description', meta.description);
  setMetaContent('name', 'twitter:image', absoluteImageUrl);

  if (options.updateHistory) {
    const currentNormalized = window.location.pathname.replace(/\/+$/, '') || '/';
    if (currentNormalized !== meta.path) {
      window.history.pushState({ view }, '', meta.path);
    }
  }
}
