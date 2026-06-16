import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware to parse JSON payloads
  app.use(express.json());

  // Proxy API route for Google Apps Script
  app.get('/api/backend', async (req, res) => {
    const url = process.env.APPS_SCRIPT_URL;
    if (!url) {
      console.error("APPS_SCRIPT_URL is not set on the server.");
      return res.status(500).json({ status: 'error', message: 'APPS_SCRIPT_URL not configured' });
    }

    try {
      const response = await fetch(url);
      const data = await response.json();
      res.json(data);
    } catch (error: any) {
      console.error("Error proxying GET to Apps Script:", error);
      res.status(500).json({ status: 'error', message: error.message || 'Internal proxy error' });
    }
  });

  app.post('/api/backend', async (req, res) => {
    const url = process.env.APPS_SCRIPT_URL;
    if (!url) {
      console.error("APPS_SCRIPT_URL is not set on the server.");
      return res.status(500).json({ status: 'error', message: 'APPS_SCRIPT_URL not configured' });
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        body: JSON.stringify(req.body),
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const text = await response.text();
      try {
        const data = JSON.parse(text);
        res.json(data);
      } catch {
        res.send(text);
      }
    } catch (error: any) {
      console.error("Error proxying POST to Apps Script:", error);
      res.status(500).json({ status: 'error', message: error.message || 'Internal proxy error' });
    }
  });

  // Integrate Vite for dev, or serve client-side static bundle in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
