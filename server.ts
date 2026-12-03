import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { env } from './server/config/env.ts';
import { registerBackendApi } from './server/app.ts';

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');

  registerBackendApi(app);

  if (env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(env.PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${env.PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
