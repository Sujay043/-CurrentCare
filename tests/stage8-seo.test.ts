import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import { createApiApp } from '../server/app.ts';
import { InMemoryServiceRequestRepository } from '../server/foundationProviders.ts';
import {
  buildRobotsTxt,
  buildSitemapXml,
  enrichHtmlWithSeo,
  resolvePublicOrigin,
} from '../server/seo.ts';
import { ResendBusinessNotifier } from '../server/resendNotifier.ts';
import { APPROVED_MUNICIPALITIES, FAQ_ITEMS } from '../src/data/currentcareData.ts';
import {
  getInitialViewFromPathname,
  HERO_SOCIAL_IMAGE_PATH,
  PAGE_SEO_METADATA,
} from '../src/utils/seo.ts';

test('SEO: titles and meta descriptions satisfy length guidelines and route detection works', () => {
  for (const [view, meta] of Object.entries(PAGE_SEO_METADATA)) {
    assert.ok(
      meta.title.length >= 30 && meta.title.length <= 60,
      `${view} title length (${meta.title.length}) should be 30–60 chars`
    );
    assert.ok(
      meta.description.length >= 120 && meta.description.length <= 160,
      `${view} description length (${meta.description.length}) should be 120–160 chars`
    );
  }

  assert.equal(getInitialViewFromPathname('/'), 'home');
  assert.equal(getInitialViewFromPathname('/service-request'), 'service-request');
  assert.equal(getInitialViewFromPathname('/service-request/'), 'service-request');
});

test('SEO: index.html includes valid OpenGraph, Twitter cards, canonical, and factual Schema.org JSON-LD', () => {
  const indexHtml = fs.readFileSync(
    path.resolve(process.cwd(), 'index.html'),
    'utf8'
  );

  assert.ok(indexHtml.includes('property="og:url"'));
  assert.ok(indexHtml.includes('property="og:image"'));
  assert.ok(indexHtml.includes('name="twitter:image"'));
  assert.ok(indexHtml.includes('name="robots"'));

  const ldMatch = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(
    indexHtml
  );
  assert.ok(ldMatch, 'JSON-LD script block missing in index.html');
  const parsed = JSON.parse(ldMatch[1]) as {
    '@context': string;
    '@graph': Array<Record<string, unknown>>;
  };

  assert.equal(parsed['@context'], 'https://schema.org');
  const business = parsed['@graph'].find(
    (item) => item['@type'] === 'HomeAndConstructionBusiness'
  );
  assert.ok(business, 'HomeAndConstructionBusiness schema missing');
  assert.equal(business.paymentAccepted, 'Cash');
  assert.equal('telephone' in business, false);
  assert.equal('address' in business, false);
  assert.equal('aggregateRating' in business, false);

  const areaServed = business.areaServed as Array<{ name: string }>;
  assert.deepEqual(
    areaServed.map((c) => c.name),
    APPROVED_MUNICIPALITIES
  );

  const faqSchema = parsed['@graph'].find(
    (item) => item['@type'] === 'FAQPage'
  ) as { mainEntity: Array<{ name: string }> } | undefined;
  assert.ok(faqSchema, 'FAQPage schema missing');
  assert.equal(faqSchema.mainEntity.length, FAQ_ITEMS.length);
});

test('SEO: enrichHtmlWithSeo and resolvePublicOrigin sanitize host headers and resolve absolute URLs', () => {
  const indexHtml = fs.readFileSync(
    path.resolve(process.cwd(), 'index.html'),
    'utf8'
  );
  const origin = 'https://currentcare.example.com';
  const enrichedHome = enrichHtmlWithSeo(indexHtml, '/', origin);

  assert.ok(
    enrichedHome.includes('<link rel="canonical" href="https://currentcare.example.com/"')
  );
  assert.ok(
    new RegExp(
      `property="og:image"\\s+content="${origin}${HERO_SOCIAL_IMAGE_PATH}"`
    ).test(enrichedHome)
  );
  assert.ok(enrichedHome.includes(`"${origin}${HERO_SOCIAL_IMAGE_PATH}"`));

  const enrichedReq = enrichHtmlWithSeo(indexHtml, '/service-request', origin);
  assert.ok(
    enrichedReq.includes(
      '<title>Request Repair or Free Quote | CurrentCare DFW</title>'
    )
  );
  assert.ok(
    enrichedReq.includes(
      '<link rel="canonical" href="https://currentcare.example.com/service-request"'
    )
  );

  // Rejects header injection attempts when APP_URL is unset
  const prevAppUrl = process.env.APP_URL;
  delete process.env.APP_URL;
  try {
    assert.equal(
      resolvePublicOrigin({
        protocol: 'https',
        get: () => 'evil.com"><script>',
      } as never),
      null
    );
    assert.equal(
      resolvePublicOrigin({
        protocol: 'https',
        get: () => 'demo.currentcare.example:3000',
      } as never),
      'https://demo.currentcare.example:3000'
    );
  } finally {
    if (prevAppUrl !== undefined) {
      process.env.APP_URL = prevAppUrl;
    }
  }

  assert.ok(buildRobotsTxt(origin).includes('Sitemap: https://currentcare.example.com/sitemap.xml'));
  assert.ok(buildSitemapXml(origin).includes('<loc>https://currentcare.example.com/service-request</loc>'));
});

test('SEO: /robots.txt and /sitemap.xml endpoints respond cleanly on Express server', async () => {
  const app = createApiApp({
    turnstileVerifier: { verify: async () => ({ ok: true }) },
    repository: new InMemoryServiceRequestRepository(),
    notifier: new ResendBusinessNotifier({}),
  });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr !== 'string');
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    const robotsRes = await fetch(`${baseUrl}/robots.txt`);
    assert.equal(robotsRes.status, 200);
    assert.ok(robotsRes.headers.get('content-type')?.includes('text/plain'));
    const robotsText = await robotsRes.text();
    assert.ok(robotsText.includes('Disallow: /api/'));
    assert.ok(robotsText.includes('Sitemap:'));

    const sitemapRes = await fetch(`${baseUrl}/sitemap.xml`);
    assert.equal(sitemapRes.status, 200);
    assert.ok(sitemapRes.headers.get('content-type')?.includes('application/xml'));
    const sitemapText = await sitemapRes.text();
    assert.ok(sitemapText.includes('/service-request</loc>'));
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((e) => (e ? reject(e) : resolve()))
    );
  }
});
