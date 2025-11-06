import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import FormData from 'form-data';
import fetch from 'node-fetch';
import fs from 'fs';

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

const MATHPIX_APP_ID = process.env.MATHPIX_APP_ID;
const MATHPIX_APP_KEY = process.env.MATHPIX_APP_KEY;
const MATHPIX_BASE_URL = process.env.MATHPIX_BASE_URL || 'https://api.mathpix.com';
const PORT = process.env.PORT || 3001;

// Basic health check
app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

// Enable CORS for frontend
app.use(cors({ origin: true }));

// Log keys (safe partial log)
console.log('[math-tools] Mathpix config:', {
  MATHPIX_APP_ID,
  MATHPIX_APP_KEY: MATHPIX_APP_KEY ? MATHPIX_APP_KEY.slice(0, 6) + '...' : 'missing',
  MATHPIX_BASE_URL,
});

// Sanity check
if (!MATHPIX_APP_ID || !MATHPIX_APP_KEY) {
  console.warn('[math-tools] Missing MATHPIX_APP_ID or MATHPIX_APP_KEY in .env');
}

/**
 * Handle PDF upload and forward to Mathpix API
 */
app.post('/api/pdf', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'file is required' });
      return;
    }

    const form = new FormData();
    form.append('file', req.file.buffer, {
      filename: req.file.originalname || 'upload.pdf',
      contentType: req.file.mimetype || 'application/pdf',
    });

    // Add extra options if provided
    if (req.body?.options_json) {
      form.append('options_json', req.body.options_json);
    }

    // Forward request to Mathpix
    console.log("Sending to Mathpix:", {
      MATHPIX_APP_ID,
      MATHPIX_APP_KEY: MATHPIX_APP_KEY?.slice(0, 6) + "...",
      headers: {
        app_id: MATHPIX_APP_ID,
        app_key: MATHPIX_APP_KEY,
        ...form.getHeaders(),
      },
    });
    const upstream = await fetch(`${MATHPIX_BASE_URL}/v3/pdf`, {
      method: 'POST',
      headers: {
        app_id: MATHPIX_APP_ID,
        app_key: MATHPIX_APP_KEY,
        ...form.getHeaders(), // Important: ensures correct multipart boundaries
      },
      body: form,
    });

    console.log({upstream})
    const json = await upstream.json();
    res.status(upstream.status).json(json);
  } catch (err) {
    console.error('Upload proxy error:', err);
    res.status(500).json({ error: 'upload_proxy_error', details: err.message });
  }
});

/**
 * Get PDF processing status
 */
app.get('/api/pdf/:id', async (req, res) => {
  try {
    const upstream = await fetch(`${MATHPIX_BASE_URL}/v3/pdf/${encodeURIComponent(req.params.id)}`, {
      headers: {
        app_id: MATHPIX_APP_ID,
        app_key: MATHPIX_APP_KEY,
      },
    });

    const json = await upstream.json();
    res.status(upstream.status).json(json);
  } catch (err) {
    console.error('Status proxy error:', err);
    res.status(500).json({ error: 'status_proxy_error', details: err.message });
  }
});

/**
 * Stream Mathpix results (Server-Sent Events proxy)
 */
app.get('/pdf/:id/stream', async (req, res) => {
  const controller = new AbortController();
  const { signal } = controller;

  try {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const pageRanges = req.query.page_ranges;
    const url = new URL(`${MATHPIX_BASE_URL}/v3/pdf/${encodeURIComponent(req.params.id)}/stream`);
    if (pageRanges) url.searchParams.set('page_ranges', String(pageRanges));

    const upstream = await fetch(url, {
      headers: {
        Accept: 'text/event-stream',
        app_id: MATHPIX_APP_ID,
        app_key: MATHPIX_APP_KEY,
      },
      signal,
    });

    if (!upstream.ok || !upstream.body) {
      res.status(upstream.status || 502).end();
      return;
    }

    const reader = upstream.body.getReader();
    async function pump() {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value && value.length) {
          res.write(Buffer.from(value)); // pass bytes directly to client
        }
      }
      res.end();
    }

    pump().catch((e) => {
      console.error('SSE piping error:', e);
      try {
        res.end();
      } catch {}
    });

    req.on('close', () => controller.abort());
  } catch (err) {
    console.error('Stream proxy error:', err);
    try {
      res.status(500).end();
    } catch {}
  }
});

app.listen(PORT, () => {
  console.log(`[math-tools server] listening on http://localhost:${PORT}`);
});
