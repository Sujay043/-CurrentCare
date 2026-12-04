import type { Request } from 'express';
import {
  HERO_SOCIAL_IMAGE_PATH,
  PAGE_SEO_METADATA,
} from '../src/utils/seo.ts';
import type { PageView } from '../src/types/currentcare.ts';

const SAFE_HOST_PATTERN = /^[a-zA-Z0-9.-]+(:\d+)?$/;

function escapeXmlAndHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function resolvePublicOrigin(req: Pick<Request, 'protocol' | 'get'>): string | null {
  const configuredAppUrl = (process.env.APP_URL ?? '').trim();
  if (configuredAppUrl) {
    try {
      const parsed = new URL(configuredAppUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.origin;
      }
    } catch {
      // Fall through to validated request host
    }
  }

  const hostHeader = (req.get('host') ?? '').trim();
  if (!hostHeader || !SAFE_HOST_PATTERN.test(hostHeader)) {
    return null;
  }

  const protocol = req.protocol === 'https' ? 'https' : 'http';
  try {
    return new URL(`${protocol}://${hostHeader}`).origin;
  } catch {
    return null;
  }
}

export function buildRobotsTxt(origin: string | null): string {
  const lines = ['User-agent: *', 'Allow: /', 'Disallow: /api/'];
  if (origin) {
    lines.push('', `Sitemap: ${origin}/sitemap.xml`);
  }
  return `${lines.join('\n')}\n`;
}

export function buildSitemapXml(origin: string): string {
  const safeOrigin = escapeXmlAndHtmlAttr(origin.replace(/\/+$/, ''));
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    '  <url>',
    `    <loc>${safeOrigin}/</loc>`,
    '    <changefreq>weekly</changefreq>',
    '    <priority>1.0</priority>',
    '  </url>',
    '  <url>',
    `    <loc>${safeOrigin}/service-request</loc>`,
    '    <changefreq>monthly</changefreq>',
    '    <priority>0.9</priority>',
    '  </url>',
    '</urlset>',
    '',
  ].join('\n');
}

function replaceMetaContent(
  html: string,
  attr: 'name' | 'property',
  key: string,
  newContent: string
): string {
  const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const tagRegex = new RegExp(
    `<meta\\b[^>]*\\b${attr}=["']${escapedKey}["'][^>]*>`,
    'i'
  );
  return html.replace(tagRegex, (tag) => {
    if (/\bcontent=["'][^"']*["']/i.test(tag)) {
      return tag.replace(
        /\bcontent=["'][^"']*["']/i,
        `content="${newContent}"`
      );
    }
    return tag.replace(/\/?>$/, ` content="${newContent}" />`);
  });
}

function replaceCanonicalLink(html: string, href: string): string {
  const canonicalRegex = /<link\b[^>]*\brel=["']canonical["'][^>]*>/i;
  if (canonicalRegex.test(html)) {
    return html.replace(canonicalRegex, (tag) => {
      if (/\bhref=["'][^"']*["']/i.test(tag)) {
        return tag.replace(/\bhref=["'][^"']*["']/i, `href="${href}"`);
      }
      return tag.replace(/\/?>$/, ` href="${href}" />`);
    });
  }
  return html.replace(/<\/head>/i, `    <link rel="canonical" href="${href}" />\n  </head>`);
}

export function enrichHtmlWithSeo(
  html: string,
  pathname: string,
  origin: string | null
): string {
  const normalizedPath = pathname.replace(/\/+$/, '') || '/';
  const view: PageView =
    normalizedPath === '/service-request' ? 'service-request' : 'home';
  const meta = PAGE_SEO_METADATA[view];
  const safeTitle = escapeXmlAndHtmlAttr(meta.title);
  const safeDesc = escapeXmlAndHtmlAttr(meta.description);

  const canonicalHref = origin ? `${origin}${meta.path}` : meta.path;
  const imageHref = origin
    ? `${origin}${HERO_SOCIAL_IMAGE_PATH}`
    : HERO_SOCIAL_IMAGE_PATH;
  const safeCanonical = escapeXmlAndHtmlAttr(canonicalHref);
  const safeImage = escapeXmlAndHtmlAttr(imageHref);

  let updated = html;

  if (view === 'service-request') {
    updated = updated.replace(/<title>[\s\S]*?<\/title>/, `<title>${safeTitle}</title>`);
    updated = replaceMetaContent(updated, 'name', 'description', safeDesc);
    updated = replaceMetaContent(updated, 'property', 'og:title', safeTitle);
    updated = replaceMetaContent(updated, 'property', 'og:description', safeDesc);
    updated = replaceMetaContent(updated, 'name', 'twitter:title', safeTitle);
    updated = replaceMetaContent(updated, 'name', 'twitter:description', safeDesc);
  }

  updated = replaceCanonicalLink(updated, safeCanonical);
  updated = replaceMetaContent(updated, 'property', 'og:url', safeCanonical);
  updated = replaceMetaContent(updated, 'property', 'og:image', safeImage);
  updated = replaceMetaContent(updated, 'name', 'twitter:image', safeImage);

  if (origin) {
    updated = updated.replaceAll(
      `"${HERO_SOCIAL_IMAGE_PATH}"`,
      JSON.stringify(imageHref)
    );
  }

  return updated;
}
