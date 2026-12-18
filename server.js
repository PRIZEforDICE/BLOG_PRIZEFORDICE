import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const distDir = path.join(__dirname, 'dist');
const indexHtmlPath = path.join(distDir, 'index.html');
const port = Number(process.env.PORT) || 3000;

app.disable('x-powered-by');

// Non-conflicting backend namespace (reserved away from PocketBase /api/ and /_/)
app.get('/backend/health', (_req, res) => {
  res.json({ ok: true, service: 'prize-for-dice-blog' });
});

// Never allow Express/SPA fallback to intercept PocketBase reserved prefixes
app.use(['/api', '/_'], (_req, res) => {
  res.status(404).json({
    error: 'Reserved PocketBase route (/api/ or /_/) is handled by Hostinger proxy.',
  });
});

app.use(
  express.static(distDir, {
    index: false,
    maxAge: '30d',
    immutable: true,
    setHeaders(res, filePath) {
      if (path.basename(filePath) === 'index.html') {
        res.setHeader('Cache-Control', 'no-cache');
      }
    },
  })
);

app.use((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(404).end();
    return;
  }

  if (!fs.existsSync(indexHtmlPath)) {
    res.status(503).send('Application build not found. Please run "npm run build".');
    return;
  }

  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(indexHtmlPath);
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Server listening on port ${port}`);
});
