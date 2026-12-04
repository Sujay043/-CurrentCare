import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createApiApp } from './server/app.ts';
import { ResendBusinessNotifier } from './server/resendNotifier.ts';
import { enrichHtmlWithSeo, resolvePublicOrigin } from './server/seo.ts';
import { SupabaseServiceRequestRepository } from './server/supabaseRepository.ts';
import { CloudflareTurnstileVerifier } from './server/turnstileVerifier.ts';

async function startServer() {
  const port = Number(process.env.PORT ?? 3000);
  const app = createApiApp({
    turnstileVerifier: new CloudflareTurnstileVerifier(),
    repository: new SupabaseServiceRequestRepository(),
    notifier: new ResendBusinessNotifier(),
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    const indexPath = path.resolve(process.cwd(), 'index.html');
    app.get('*', async (req, res, next) => {
      if (req.path.startsWith('/api') || path.extname(req.path)) {
        next();
        return;
      }
      try {
        const template = fs.readFileSync(indexPath, 'utf8');
        const transformed = await vite.transformIndexHtml(
          req.originalUrl,
          template
        );
        const html = enrichHtmlWithSeo(
          transformed,
          req.path,
          resolvePublicOrigin(req)
        );
        res
          .status(200)
          .set({ 'Content-Type': 'text/html; charset=utf-8' })
          .end(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const distIndexHtml = fs.readFileSync(
      path.join(distDir, 'index.html'),
      'utf8'
    );
    app.use(express.static(distDir, { index: false }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || path.extname(req.path)) {
        next();
        return;
      }
      const html = enrichHtmlWithSeo(
        distIndexHtml,
        req.path,
        resolvePublicOrigin(req)
      );
      res
        .status(200)
        .set({ 'Content-Type': 'text/html; charset=utf-8' })
        .end(html);
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.info(`CurrentCare server listening on 0.0.0.0:${port}`);
  });
}

void startServer();
