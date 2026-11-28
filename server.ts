import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';

const PORT = Number(process.env.PORT || 3000);
const PY_PORT = 3001;
const PY_URL = `http://127.0.0.1:${PY_PORT}`;

const pyProc = spawn('python3', ['app.py', '--host', '127.0.0.1', '--port', String(PY_PORT)], {
  cwd: process.cwd(),
  stdio: ['ignore', 'pipe', 'pipe'],
});

pyProc.stdout.on('data', (chunk: Buffer) => {
  process.stdout.write(`[python] ${chunk.toString()}`);
});
pyProc.stderr.on('data', (chunk: Buffer) => {
  process.stderr.write(`[python] ${chunk.toString()}`);
});

function stopPython() {
  if (!pyProc.killed) {
    pyProc.kill('SIGTERM');
  }
}

process.on('SIGINT', () => {
  stopPython();
  process.exit(0);
});
process.on('SIGTERM', () => {
  stopPython();
  process.exit(0);
});
process.on('exit', stopPython);

async function fetchWithRetry(url: string, init: RequestInit, attempts = 15): Promise<globalThis.Response> {
  let lastErr: unknown = null;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fetch(url, init);
    } catch (err) {
      lastErr = err;
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
  }
  throw lastErr;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.use('/api', async (req: Request, res: Response) => {
    try {
      const targetUrl = `${PY_URL}${req.originalUrl}`;
      const method = req.method.toUpperCase();
      const init: RequestInit = {
        method,
        headers: { 'Content-Type': 'application/json' },
      };
      if (method !== 'GET' && method !== 'HEAD') {
        init.body = JSON.stringify(req.body ?? {});
      }
      const pyRes = await fetchWithRetry(targetUrl, init);
      const text = await pyRes.text();
      res.status(pyRes.status);
      res.setHeader('Content-Type', pyRes.headers.get('content-type') || 'application/json; charset=utf-8');
      res.send(text);
    } catch {
      res.status(502).json({ ok: false, error: 'Error al comunicarse con el servidor Python.' });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Not found');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor principal en http://0.0.0.0:${PORT} (backend Python en ${PY_URL})`);
  });
}

startServer();
