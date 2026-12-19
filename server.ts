import 'dotenv/config';
import express from 'express';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

const PORT = Number(process.env.PORT) || 3000;

function hasLivePaymentProvider(): boolean {
  const hasRazorpay = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
  const hasStripe = Boolean(process.env.STRIPE_SECRET_KEY);
  return hasRazorpay || hasStripe;
}

function hasLiveVerificationProvider(): boolean {
  return Boolean(
    process.env.VERIFICATION_PROVIDER_NAME &&
      process.env.VERIFICATION_PROVIDER_NAME !== 'demo' &&
      process.env.VERIFICATION_PROVIDER_API_KEY,
  );
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    verificationMode: hasLiveVerificationProvider() ? 'live' : 'demo',
    paymentMode: hasLivePaymentProvider() ? 'live_configured' : 'test_mode',
  });
});

// Grounded 1-to-1 AI Assistant using @google/genai Interactions API
app.post('/api/assistant', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'The AI assistant is not configured with a GEMINI_API_KEY on the server yet.',
        code: 'MISSING_API_KEY',
        suggestBroker: true,
      });
      return;
    }

    const { message, language, context } = req.body ?? {};
    if (typeof message !== 'string' || message.trim().length === 0 || message.length > 1500) {
      res.status(400).json({ error: 'Please enter a short question (1–1500 characters).' });
      return;
    }

    const langName = language === 'hi' ? 'Hindi (Devanagari script)' : 'English';
    const safeContext = typeof context === 'string' ? context.slice(0, 12000) : '';

    const systemInstruction = [
      `You are the Sahwas one-to-one student and intern housing assistant.`,
      `Reply clearly and concisely in ${langName}. Keep responses under 140 words unless listing multiple matching stays.`,
      `STRICT GROUNDING RULE: Answer ONLY using the app data provided below (organizations, listings, roommate matching rules, configured fee/split/refund policy, and next steps).`,
      `Never invent rents, addresses, phone numbers, legal guarantees, live payment confirmations, or verification statuses not present in the provided data.`,
      `Remember: raw sample records are demo/sample data, payments are in test mode unless configured otherwise, and phone/email of roommates stay hidden until mutual accept.`,
      `If the user asks something that cannot be answered from the provided data, explicitly say you do not have that detail in the app and offer to connect them with a broker or manager.`,
      `--- APP DATA ---`,
      safeContext,
    ].join('\n');

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: message.trim(),
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({
        error: 'The assistant returned an empty response. You can request broker or manager contact instead.',
        suggestBroker: true,
      });
      return;
    }

    const lower = reply.toLowerCase();
    const suggestBroker =
      lower.includes('broker') ||
      lower.includes('manager') ||
      lower.includes('ब्रोकर') ||
      lower.includes('मैनेजर') ||
      lower.includes('not have') ||
      lower.includes('unavailable') ||
      lower.includes('जानकारी नहीं');

    res.json({ reply, suggestBroker });
  } catch (err) {
    console.error('Assistant error:', err);
    res.status(502).json({
      error: 'Unable to reach the assistant service right now. You can connect directly with a broker or manager.',
      code: 'ASSISTANT_UPSTREAM_ERROR',
      suggestBroker: true,
    });
  }
});

// Automated Verification Provider interface (Demo/Test Mode when no credentials configured)
app.post('/api/verify/initiate', (req, res) => {
  const { ownerUid, subjectType, documentTypes } = req.body ?? {};
  if (typeof ownerUid !== 'string' || !ownerUid.trim()) {
    res.status(400).json({ error: 'Valid account ID is required.' });
    return;
  }
  const allowedTypes = new Set(['student', 'intern', 'working', 'organization']);
  if (!allowedTypes.has(subjectType)) {
    res.status(400).json({ error: 'Unsupported verification subject type.' });
    return;
  }

  const refId = `DEMO-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const providerLive = hasLiveVerificationProvider();

  if (providerLive) {
    // Placeholder adapter hook when real provider credentials are added server-side
    res.json({
      provider: process.env.VERIFICATION_PROVIDER_NAME || 'external_provider',
      isDemo: false,
      status: 'pending',
      referenceCode: refId,
      documentTypes: Array.isArray(documentTypes) ? documentTypes.slice(0, 4) : [],
      message: 'Provider credentials detected. Connect provider session SDK webhook to finalize live verification.',
    });
    return;
  }

  // Strictly Demo/Test Mode: Never claims real government verification
  res.json({
    provider: 'demo_test_provider',
    isDemo: true,
    status: subjectType === 'organization' ? 'pending' : 'demo_verified',
    referenceCode: refId,
    documentTypes: Array.isArray(documentTypes) ? documentTypes.slice(0, 4) : [],
    message:
      subjectType === 'organization'
        ? 'Demo/Test Mode submission queued for Admin review before the organization becomes public. No real documents were stored.'
        : 'Demo/Test Mode check completed. Marked as Demo Verified (not a live government ID check). No raw documents were stored.',
  });
});

// Server-side Payment Test-Mode Intent & Fee Split Calculator
app.post('/api/payments/create-intent', (req, res) => {
  const { bookingId, seatLockAmount, currency, settings } = req.body ?? {};
  if (typeof bookingId !== 'string' || !bookingId.trim()) {
    res.status(400).json({ error: 'bookingId is required.' });
    return;
  }
  const amount = Number(seatLockAmount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 500000) {
    res.status(400).json({ error: 'seatLockAmount must be a positive number.' });
    return;
  }

  const feeRatePct = Math.max(0, Math.min(25, Number(settings?.bookingFeeRatePct ?? 5)));
  const platformSplitPct = Math.max(0, Math.min(100, Number(settings?.platformSplitPct ?? 60)));
  const instituteSplitPct = 100 - platformSplitPct;
  const refundWindowHours = Math.max(1, Math.min(720, Number(settings?.refundWindowHours ?? 72)));

  const feeAmount = Math.round((amount * feeRatePct) / 100);
  const platformShare = Math.round((feeAmount * platformSplitPct) / 100);
  const instituteShare = feeAmount - platformShare;
  const totalDue = amount + feeAmount;

  const paidAt = new Date();
  const refundWindowEndsAt = new Date(paidAt.getTime() + refundWindowHours * 60 * 60 * 1000);
  const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();

  res.json({
    provider: hasLivePaymentProvider() ? 'provider_sandbox_adapter' : 'sahwas_test_mode',
    paymentMode: 'test_mode',
    currency: typeof currency === 'string' ? currency.slice(0, 8) : 'INR',
    paymentIntentId: `test_pi_${suffix}`,
    receiptNumber: `TEST-RCPT-${suffix}`,
    seatLockAmount: amount,
    feeRatePct,
    feeAmount,
    platformSplitPct,
    instituteSplitPct,
    platformShare,
    instituteShare,
    totalDue,
    paidAt: paidAt.toISOString(),
    refundWindowEndsAt: refundWindowEndsAt.toISOString(),
    message: 'Test-mode payment recorded. No real money was charged or settled.',
  });
});

// Server-side Test-Mode Refund Endpoint enforcing configurable refund window
app.post('/api/payments/refund', (req, res) => {
  const { bookingId, paymentIntentId, totalPaid, refundWindowEndsAt } = req.body ?? {};
  if (typeof bookingId !== 'string' || typeof paymentIntentId !== 'string') {
    res.status(400).json({ error: 'bookingId and paymentIntentId are required.' });
    return;
  }

  const deadline = new Date(String(refundWindowEndsAt || ''));
  if (Number.isNaN(deadline.getTime())) {
    res.status(400).json({ error: 'Invalid refund window deadline.' });
    return;
  }

  const now = new Date();
  if (now.getTime() > deadline.getTime()) {
    res.status(409).json({
      eligible: false,
      error: 'The full refund window has expired. This booking payment is now non-refundable.',
    });
    return;
  }

  const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();
  res.json({
    provider: 'sahwas_test_mode',
    paymentMode: 'test_mode',
    refundId: `test_re_${suffix}`,
    refundedAt: now.toISOString(),
    amount: Number(totalPaid) || 0,
    eligible: true,
    message: 'Test-mode full refund issued within the refund window. No live banking transfer occurred.',
  });
});

// Serve Vite in dev or static dist in production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sahwas server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
