import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import nodemailer from 'nodemailer';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_CATEGORIES = new Set([
  'Pertanyaan Bisnis',
  'Kemitraan',
  'Kolaborasi',
  'Pertanyaan Umum',
]);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Pembatasan rate limit sederhana per IP (maks 5 pesan per 10 menit)
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(clientKey: string): boolean {
  const now = Date.now();
  if (rateBuckets.size > 1000) {
    for (const [key, bucket] of rateBuckets) {
      if (bucket.resetAt <= now) {
        rateBuckets.delete(key);
      }
    }
  }

  const existing = rateBuckets.get(clientKey);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(clientKey, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }

  if (existing.count >= RATE_MAX_REQUESTS) {
    return false;
  }

  existing.count += 1;
  return true;
}

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '32kb' }));

  app.post('/api/contact', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        ok: false,
        error:
          'Terlalu banyak percobaan pengiriman pesan. Silakan coba kembali dalam beberapa menit.',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({
        ok: false,
        error: 'Data formulir tidak valid.',
      });
      return;
    }

    const rawCategory =
      typeof body.category === 'string' ? body.category.trim() : '';
    const rawName = typeof body.name === 'string' ? body.name.trim() : '';
    const rawEmail = typeof body.email === 'string' ? body.email.trim() : '';
    const rawOrganization =
      typeof body.organization === 'string' ? body.organization.trim() : '';
    const rawMessage =
      typeof body.message === 'string' ? body.message.trim() : '';

    const category = ALLOWED_CATEGORIES.has(rawCategory)
      ? rawCategory
      : 'Pertanyaan Umum';

    if (rawName.length < 2 || rawName.length > 120) {
      res.status(400).json({
        ok: false,
        error: 'Mohon masukkan nama lengkap Anda (2–120 karakter).',
      });
      return;
    }

    if (
      !EMAIL_REGEX.test(rawEmail) ||
      rawEmail.length > 254 ||
      /[\r\n]/.test(rawEmail)
    ) {
      res.status(400).json({
        ok: false,
        error: 'Mohon masukkan alamat email yang valid.',
      });
      return;
    }

    if (rawOrganization.length > 150) {
      res.status(400).json({
        ok: false,
        error: 'Nama perusahaan/organisasi terlalu panjang.',
      });
      return;
    }

    if (rawMessage.length < 10 || rawMessage.length > 4000) {
      res.status(400).json({
        ok: false,
        error: 'Mohon tuliskan pesan Anda (10–4000 karakter).',
      });
      return;
    }

    const smtpUser = process.env.SMTP_USER?.trim() || '';
    const smtpPass = process.env.SMTP_PASS?.trim() || '';
    const smtpHost = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
    const smtpPort = Number(process.env.SMTP_PORT) || 465;
    const mailTo = process.env.MAIL_TO?.trim() || 'vowsss.id@gmail.com';
    const mailFrom = process.env.MAIL_FROM?.trim() || smtpUser;

    if (!smtpUser || !smtpPass) {
      res.status(503).json({
        ok: false,
        code: 'MAILER_NOT_CONFIGURED',
        error:
          'Layanan mailer server belum dikonfigurasi (SMTP_USER & SMTP_PASS belum diisi pada Secrets). Silakan hubungi kami langsung ke vowsss.id@gmail.com atau WhatsApp.',
      });
      return;
    }

    const safeName = sanitizeHeaderValue(rawName);
    const safeEmail = sanitizeHeaderValue(rawEmail);
    const safeCategory = sanitizeHeaderValue(category);
    const safeOrg = sanitizeHeaderValue(rawOrganization || '-');

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const textContent = [
      'Pesan Baru dari Website Vowsss Studio',
      '=======================================',
      `Kategori   : ${safeCategory}`,
      `Nama       : ${safeName}`,
      `Email      : ${safeEmail}`,
      `Organisasi : ${safeOrg}`,
      '',
      'Pesan:',
      rawMessage,
    ].join('\n');

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; color: #111827; max-width: 600px; line-height: 1.6;">
        <h2 style="margin: 0 0 16px; border-bottom: 1px solid #e5e7eb; padding-bottom: 12px;">
          Pesan Baru dari Website Vowsss Studio
        </h2>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
          <tr>
            <td style="padding: 6px 0; color: #6b7280; width: 130px;">Kategori</td>
            <td style="padding: 6px 0; font-weight: 600;">${escapeHtml(safeCategory)}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #6b7280;">Nama</td>
            <td style="padding: 6px 0; font-weight: 600;">${escapeHtml(safeName)}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #6b7280;">Email</td>
            <td style="padding: 6px 0;">${escapeHtml(safeEmail)}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #6b7280;">Organisasi</td>
            <td style="padding: 6px 0;">${escapeHtml(safeOrg)}</td>
          </tr>
        </table>
        <div style="background: #f9fafb; border: 1px solid #e5e7eb; padding: 16px; white-space: pre-wrap;">${escapeHtml(
          rawMessage
        )}</div>
      </div>
    `;

    try {
      await transporter.sendMail({
        from: `"Vowsss Studio Web" <${mailFrom}>`,
        to: mailTo,
        replyTo: `"${safeName}" <${safeEmail}>`,
        subject: `[Vowsss · ${safeCategory}] Pesan dari ${safeName}`,
        text: textContent,
        html: htmlContent,
      });

      res.status(200).json({
        ok: true,
        message: 'Pesan berhasil dikirim ke email resmi Vowsss.',
      });
    } catch (err) {
      console.error(
        'Mailer send failure:',
        err instanceof Error ? err.message : 'Unknown error'
      );
      res.status(502).json({
        ok: false,
        error:
          'Gagal mengirim pesan melalui server email. Silakan coba lagi atau hubungi vowsss.id@gmail.com.',
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
