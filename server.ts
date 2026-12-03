import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { createApiApp } from './server/app.ts';
import { ResendBusinessNotifier } from './server/resendNotifier.ts';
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
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.info(`CurrentCare server listening on 0.0.0.0:${port}`);
  });
}

void startServer();
