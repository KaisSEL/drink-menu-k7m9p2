import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const LOOPBACK_ADDRS = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

function localPublishPlugin(): Plugin {
  return {
    name: 'local-only-publish-bridge',
    configureServer(server) {
      server.middlewares.use('/__local/publish', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
          return;
        }

        const remoteAddr = req.socket.remoteAddress ?? '';
        const hostHeader = (req.headers.host ?? '').toLowerCase();
        const isLoopbackIp = LOOPBACK_ADDRS.has(remoteAddr);
        const isLoopbackHost =
          hostHeader.startsWith('localhost:') ||
          hostHeader === 'localhost' ||
          hostHeader.startsWith('127.0.0.1:') ||
          hostHeader === '127.0.0.1';

        if (!isLoopbackIp || !isLoopbackHost) {
          res.statusCode = 403;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: 'Forbidden: localhost only' }));
          return;
        }

        const chunks: Buffer[] = [];
        req.on('data', (chunk: Buffer) => chunks.push(chunk));
        req.on('end', () => {
          res.setHeader('Content-Type', 'application/json');
          try {
            const raw = Buffer.concat(chunks).toString('utf8');
            const parsed = JSON.parse(raw) as { menus?: unknown; ingredients?: unknown };
            if (!parsed || !Array.isArray(parsed.menus) || !Array.isArray(parsed.ingredients)) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: 'Invalid shop data payload' }));
              return;
            }

            const targetPath = resolve(process.cwd(), 'public', 'shop-data.json');
            writeFileSync(targetPath, JSON.stringify(parsed, null, 2), 'utf8');

            execFileSync('git', ['add', 'public/shop-data.json'], { cwd: process.cwd() });
            const diffOut = execFileSync('git', ['status', '--porcelain', 'public/shop-data.json'], {
              cwd: process.cwd(),
              encoding: 'utf8',
            }).trim();

            let pushed = false;
            if (diffOut.length > 0) {
              execFileSync(
                'git',
                ['commit', '-m', 'chore: update published shop data'],
                { cwd: process.cwd() }
              );
              execFileSync('git', ['push', 'origin', 'main'], { cwd: process.cwd() });
              pushed = true;
            }

            res.statusCode = 200;
            res.end(
              JSON.stringify({
                ok: true,
                pushed,
                shareUrl: 'https://kaissel.github.io/drink-menu-k7m9p2/?key=bar7x9k2',
              })
            );
          } catch (err) {
            res.statusCode = 500;
            res.end(
              JSON.stringify({
                ok: false,
                error: err instanceof Error ? err.message : 'Publish failed',
              })
            );
          }
        });
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), localPublishPlugin()],
});
