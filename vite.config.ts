import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const cjsRequire = createRequire(import.meta.url);

/**
 * Local Vite dev middleware that mounts Vercel-compatible /api/* handlers
 * so `npm run dev` supports /api/config, /api/health, /api/admin, etc.
 * directly during development without needing a separate server.
 */
function localVercelApiPlugin() {
  return {
    name: 'spendwise-local-api',
    configureServer(server: { middlewares: { use: (fn: (req: any, res: any, next: () => void) => void) => void } }) {
      process.env.NODE_ENV = process.env.NODE_ENV || 'development';
      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url || '';
        if (!rawUrl.startsWith('/api/')) {
          return next();
        }
        const parsed = new URL(rawUrl, 'http://localhost');
        const routeName = parsed.pathname.replace(/^\/api\//, '').replace(/\/$/, '');
        const handlerPath = path.join(process.cwd(), 'api', `${routeName}.js`);
        if (!fs.existsSync(handlerPath)) {
          return next();
        }

        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          }
          const rawBody = Buffer.concat(chunks).toString('utf8');
          let parsedBody: unknown = undefined;
          if (rawBody && (req.headers['content-type'] || '').includes('application/json')) {
            try {
              parsedBody = JSON.parse(rawBody);
            } catch {
              parsedBody = undefined;
            }
          }

          const query: Record<string, string> = {};
          parsed.searchParams.forEach((v, k) => {
            query[k] = v;
          });

          const apiReq = Object.assign(req, { query, body: parsedBody, rawBody });
          const apiRes = {
            statusCode: 200,
            setHeader(name: string, value: string) {
              res.setHeader(name, value);
              return this;
            },
            status(code: number) {
              this.statusCode = code;
              res.statusCode = code;
              return this;
            },
            json(payload: unknown) {
              if (!res.headersSent) {
                res.setHeader('Content-Type', 'application/json; charset=utf-8');
              }
              res.end(JSON.stringify(payload));
              return this;
            },
            send(payload: string) {
              res.end(payload);
              return this;
            },
            end(payload?: string) {
              res.end(payload);
              return this;
            }
          };

          delete cjsRequire.cache[cjsRequire.resolve(handlerPath)];
          const handler = cjsRequire(handlerPath);
          await handler(apiReq, apiRes);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'Internal API error' }));
        }
      });
    }
  };
}

export default defineConfig({
  plugins: [react(), localVercelApiPlugin()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          supabase: ['@supabase/supabase-js'],
          charts: ['chart.js'],
          motion: ['motion'],
          icons: ['lucide-react']
        }
      }
    }
  }
});
