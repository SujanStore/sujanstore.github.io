import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', true);

  // Enforce canonical HTTPS + apex domain on production domain
  app.use((req, res, next) => {
    const rawHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().toLowerCase();
    const hostname = rawHost.split(':')[0];
    const proto = (req.headers['x-forwarded-proto'] || req.protocol || 'http').toString().toLowerCase();

    const isSujanDomain = hostname === 'sujanstore.com.np' || hostname === 'www.sujanstore.com.np';
    if (isSujanDomain && (proto !== 'https' || hostname === 'www.sujanstore.com.np')) {
      return res.redirect(301, `https://sujanstore.com.np${req.originalUrl}`);
    }
    next();
  });

  app.use(express.json());

  // Dev & Server Order Notification Route
  app.post('/api/orders/notify-email', (req, res) => {
    const { orderId, customerName, phone, address, totalPieces, estimatedTotal } = req.body || {};
    console.log(
      `[ORDER NOTIFICATION] Order ${orderId} received: ${customerName} (${phone}), Address: ${address}, Total: ${estimatedTotal} (${totalPieces} pcs)`
    );
    res.json({ ok: true, status: 'received', orderId });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        index: 'index.html',
        maxAge: '7d',
      })
    );
    app.use((req, res, next) => {
      if (req.method === 'GET' && !path.extname(req.path)) {
        const indexPath = path.join(distDir, 'index.html');
        if (fs.existsSync(indexPath)) {
          return res.sendFile(indexPath);
        }
      }
      next();
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`New Sujan Store server listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
