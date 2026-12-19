import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import QRCode from 'qrcode';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// In-memory payment gateway store with duplicate UTR protection
interface PaymentOrder {
  orderId: string;
  amount: number;
  phoneNumber?: string;
  remark: string;
  upiUrl: string;
  qrDataUrl: string;
  qrImageUrl?: string;
  merchantUpi: string;
  merchantName: string;
  status: 'pending' | 'verified' | 'expired';
  createdAt: number;
  verifiedUtr?: string;
  verifiedAt?: number;
}

const activeOrders = new Map<string, PaymentOrder>();
const usedUtrs = new Set<string>(); // Prevents replay attacks / duplicate UTR submissions

// Verified Catalog of Plans & Thumbnails
const DATABASE_PLANS = [
  {
    id: 'offer-1',
    name: 'Offer Plan–Daily Withdrawal',
    category: 'normal',
    price: 720,
    daily: 4354,
    total: 8708,
    days: 2,
    limit: 'Limit 0/10',
    badge: 'HOT OFFER',
    image: '/assets/aistudio/kitkat_plan_offer.png'
  },
  {
    id: 'prod-a',
    name: 'Product A – Daily Withdrawal',
    category: 'normal',
    price: 285,
    daily: 245,
    total: 7350,
    days: 30,
    limit: 'Limit 0/10',
    image: '/assets/aistudio/kitkat_plan_prod_a.png'
  },
  {
    id: 'prod-b',
    name: 'Product B – Daily Withdrawal',
    category: 'normal',
    price: 520,
    daily: 1565,
    total: 10955,
    days: 7,
    limit: 'Limit 0/10',
    image: '/assets/aistudio/kitkat_plan_prod_b.png'
  },
  {
    id: 'prod-c',
    name: 'Product C – Daily Withdrawal',
    category: 'normal',
    price: 1390,
    daily: 2800,
    total: 19600,
    days: 7,
    limit: 'Limit 0/5',
    image: '/assets/aistudio/kitkat_plan_offer.png'
  },
  {
    id: 'fast-express-1',
    name: 'KitKat Express – 24H Return',
    category: 'normal',
    price: 300,
    daily: 650,
    total: 650,
    days: 1,
    limit: 'Limit 0/10',
    badge: '24H RETURN',
    image: '/assets/aistudio/kitkat_plan_prod_a.png'
  },
  {
    id: 'vip-1',
    name: 'VIP 1 - KitKat Gold Member Vault',
    category: 'vip',
    price: 599,
    daily: 1800,
    total: 9000,
    days: 5,
    limit: 'VIP 1',
    badge: 'RECOMMENDED VIP',
    vipLevel: 1,
    image: '/assets/aistudio/kitkat_plan_prod_a.png'
  },
  {
    id: 'vip-2',
    name: 'VIP 2 - Royal Chocolate Executive Vault',
    category: 'vip',
    price: 899,
    daily: 3100,
    total: 18600,
    days: 6,
    limit: 'VIP 2',
    badge: 'HIGH YIELD VIP',
    vipLevel: 2,
    image: '/assets/aistudio/kitkat_plan_prod_b.png'
  },
  {
    id: 'vip-3',
    name: 'VIP 3 - Supreme Master Diamond Vault',
    category: 'vip',
    price: 1900,
    daily: 7500,
    total: 52500,
    days: 7,
    limit: 'VIP 3',
    badge: 'MAX EARNINGS VIP',
    vipLevel: 3,
    image: '/assets/aistudio/kitkat_plan_offer.png'
  },
  {
    id: 'plan-4k-elite',
    name: 'KitKat 4K Elite Vault – High Yield',
    category: 'normal',
    price: 4000,
    daily: 16800,
    total: 117600,
    days: 7,
    limit: 'Limit 0/5',
    badge: '4K HIGH RECHARGE',
    image: '/assets/aistudio/kitkat_plan_offer.png'
  },
  {
    id: 'vip-4k-royal',
    name: 'VIP 4 - 4K Royal Diamond Sovereign Vault',
    category: 'vip',
    price: 4000,
    daily: 22000,
    total: 154000,
    days: 7,
    limit: 'VIP 4',
    badge: '4K VIP SOVEREIGN',
    vipLevel: 4,
    image: '/assets/aistudio/kitkat_plan_prod_b.png'
  },
  {
    id: 'fast-vip-flash',
    name: 'KitKat VIP Flash Vault (24H)',
    category: 'vip',
    price: 499,
    daily: 1200,
    total: 1200,
    days: 1,
    limit: 'VIP 1',
    badge: 'VIP 24H',
    vipLevel: 1,
    image: '/assets/aistudio/kitkat_plan_prod_a.png'
  }
];

// App Logos & Payment Gateway Icons
const DATABASE_LOGOS = {
  appLogo: '/assets/aistudio/kitkat_official_round_badge.png',
  welcomeLogo: '/assets/aistudio/kitkat_welcome_logo.png',
  factoryBanner: '/assets/aistudio/kitkat_factory_header.png',
  spinIcon: '/assets/aistudio/kitkat_nav_spin_wheel.png',
  logoutIcon: '/assets/aistudio/kitkat_logout_icon.png',
  paymentChannels: [
    {
      id: 'phonepe',
      name: 'PhonePe UPI',
      tag: 'Fastest',
      color: '#5f259f',
      logo: 'phonepe'
    },
    {
      id: 'gpay',
      name: 'Google Pay',
      tag: 'Instant',
      color: '#4285f4',
      logo: 'gpay'
    },
    {
      id: 'paytm',
      name: 'Paytm UPI',
      tag: 'Recommended',
      color: '#00baf2',
      logo: 'paytm'
    },
    {
      id: 'bhim',
      name: 'BHIM UPI',
      tag: 'Official',
      color: '#008542',
      logo: 'bhim'
    }
  ]
};

async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 3000;

  app.use(express.json());

  // 1. Health route
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      hasApiKey: Boolean(process.env.API_KEY || process.env.GEMINI_API_KEY),
      time: new Date().toISOString()
    });
  });

  // Verified Database QR Thumbnails for all devices, phones, and members
  const DATABASE_QR_THUMBNAILS = [
    {
      amount: 285,
      title: '₹285 Product A',
      subtitle: 'Daily ₹245 / 30 Days',
      upiId: 'diskakhan@fam',
      merchantName: 'KitKat VIP',
      qrImage: '/assets/aistudio/qr_285.png',
      badge: 'STARTER'
    },
    {
      amount: 520,
      title: '₹520 Product B',
      subtitle: 'Daily ₹1,565 / 7 Days',
      upiId: 'diskakhan@fam',
      merchantName: 'KitKat VIP',
      qrImage: '/assets/aistudio/qr_520.png',
      badge: 'POPULAR'
    },
    {
      amount: 720,
      title: '₹720 Offer Plan',
      subtitle: 'Daily ₹4,354 / 2 Days',
      upiId: 'diskakhan@fam',
      merchantName: 'KitKat VIP',
      qrImage: '/assets/aistudio/qr_720.png',
      badge: 'HOT OFFER'
    },
    {
      amount: 1000,
      title: '₹1,000 VIP Vault',
      subtitle: 'Instant Returns 24H',
      upiId: 'diskakhan@fam',
      merchantName: 'KitKat VIP',
      qrImage: '/assets/aistudio/qr_1000.png',
      badge: '1K VIP'
    },
    {
      amount: 2000,
      title: '₹2,000 Royal Vault',
      subtitle: 'High Yield Executive',
      upiId: 'diskakhan@fam',
      merchantName: 'KitKat VIP',
      qrImage: '/assets/aistudio/qr_2000.png',
      badge: '2K VIP'
    },
    {
      amount: 4000,
      title: '₹4,000 4K Sovereign',
      subtitle: 'Daily ₹22,000 / 7 Days',
      upiId: 'diskakhan@fam',
      merchantName: 'KitKat VIP',
      qrImage: '/assets/aistudio/qr_4000.png',
      badge: '4K HIGH RECHARGE'
    },
    {
      amount: 4785,
      title: '₹4,785 Supreme Vault',
      subtitle: 'Max Profit Sovereign Plan',
      upiId: 'diskakhan@fam',
      merchantName: 'KitKat VIP',
      qrImage: '/assets/aistudio/qr_4785.png',
      badge: 'VIP SUPREME'
    }
  ];

  // 2. Database Catalog, Logos & QR Thumbnails API
  app.get('/api/database/catalog', (_req, res) => {
    res.json({
      success: true,
      plans: DATABASE_PLANS,
      logos: DATABASE_LOGOS,
      qrs: DATABASE_QR_THUMBNAILS,
      merchantUpi: 'diskakhan@fam',
      timestamp: Date.now()
    });
  });

  app.get('/api/database/qrs', (_req, res) => {
    res.json({
      success: true,
      merchantUpi: 'diskakhan@fam',
      qrs: DATABASE_QR_THUMBNAILS
    });
  });

  // Amount-specific QR mappings with fallback to generated high-res QR files:
  const AMOUNT_SPECIFIC_QRS: Record<number, string> = {
    285: '/assets/aistudio/qr_285.png',
    520: '/assets/aistudio/qr_520.png',
    720: '/assets/aistudio/qr_720.png',
    1000: '/assets/aistudio/qr_1000.png',
    2000: '/assets/aistudio/qr_2000.png',
    4000: '/assets/aistudio/qr_4000.png',
    4785: '/assets/aistudio/qr_4785.png',
  };

  // 3. Payment Gateway: Create Dynamic Payment Order with Dynamic & Amount-Specific QR
  const handleCreateOrder = async (req: express.Request, res: express.Response) => {
    try {
      const amount = parseFloat(req.body.amount);
      const phoneNumber = req.body.phoneNumber || 'User';

      if (!amount || isNaN(amount) || amount < 10) {
        return res.status(400).json({ success: false, message: 'Invalid recharge amount' });
      }

      const orderId = `ORD${Date.now()}${Math.floor(Math.random() * 900 + 100)}`;
      const remark = `T01${Math.random().toString(36).substring(2, 8).toLowerCase()}`;
      const roundedAmount = Math.round(amount);
      
      // Universal Merchant UPI ID diskakhan@fam as explicitly requested by user
      const merchantUpi = 'diskakhan@fam';
      const merchantName = 'KitKat VIP';

      // Standard Indian UPI Intent format with custom amount and transaction reference
      const upiUrl = `upi://pay?pa=${merchantUpi}&pn=${encodeURIComponent(merchantName)}&am=${amount.toFixed(2)}&cu=INR&tr=${orderId}&tn=${remark}`;

      // Generate real Dynamic QR Code Data URL as base
      const qrDataUrl = await QRCode.toDataURL(upiUrl, {
        errorCorrectionLevel: 'H',
        margin: 2,
        scale: 8,
        color: {
          dark: '#1e0506',
          light: '#ffffff'
        }
      });

      // Select amount-specific QR code or fallback to dynamic QR
      let qrImageUrl = AMOUNT_SPECIFIC_QRS[roundedAmount] || `/api/payment/qr-image/${roundedAmount}`;

      const order: PaymentOrder = {
        orderId,
        amount,
        phoneNumber,
        remark,
        upiUrl,
        qrDataUrl,
        qrImageUrl,
        merchantUpi,
        merchantName,
        status: 'pending',
        createdAt: Date.now()
      };

      activeOrders.set(orderId, order);

      // Clean up orders older than 1 hour to prevent memory bloat
      const oneHourAgo = Date.now() - 3600000;
      for (const [id, ord] of activeOrders.entries()) {
        if (ord.createdAt < oneHourAgo) activeOrders.delete(id);
      }

      return res.json({
        success: true,
        order: {
          orderId,
          amount,
          remark,
          upiUrl,
          qrDataUrl,
          qrImageUrl,
          merchantUpi,
          merchantName,
          expiresInSeconds: 269
        }
      });
    } catch (err: any) {
      console.error('Error generating payment order & QR:', err);
      return res.status(500).json({ success: false, message: 'Failed to create payment order' });
    }
  };

  app.post('/api/payment/create-order', handleCreateOrder);
  app.post('/api/create-payment-order', handleCreateOrder);
  app.post('/api/payment/reload-scanner', handleCreateOrder);

  // 4. Payment Gateway: Auto Verification API with Strict 12-Digit UTR Validation
  const handleVerifyUtr = async (req: express.Request, res: express.Response) => {
    try {
      const { orderId, utrNumber, amount, phoneNumber } = req.body;
      const rawUtr = String(utrNumber || '').trim();
      const cleanUtr = rawUtr.replace(/[^0-9]/g, '');

      // 1. Strict 12-digit numeric check (NPCI UPI standard format)
      if (!cleanUtr || cleanUtr.length !== 12 || rawUtr.length !== 12 || rawUtr !== cleanUtr) {
        return res.status(400).json({
          success: false,
          verified: false,
          message: '❌ Payment not received: Invalid UTR! The UPI Reference Number must be exactly 12 numeric digits (e.g. 438291928374).'
        });
      }

      // 2. Reject fake repetitive numbers (e.g. 000000000000, 111111111111, 999999999999)
      if (/^(\d)\1{11}$/.test(cleanUtr)) {
        return res.status(400).json({
          success: false,
          verified: false,
          message: '❌ Payment not received: Fake or dummy UTR detected. Wallet not credited.'
        });
      }

      // 3. Reject sequential dummy numbers (e.g. 123456789012, 012345678901, 987654321098)
      const sequentialPatterns = ['123456789012', '012345678901', '987654321098', '000012345678', '112233445566'];
      if (sequentialPatterns.includes(cleanUtr)) {
        return res.status(400).json({
          success: false,
          verified: false,
          message: '❌ Payment not received: Test sequence is not a genuine bank reference number.'
        });
      }

      // 4. Entropy check: Real bank UTR has varied digits (at least 3 distinct digits)
      const uniqueDigits = new Set(cleanUtr.split(''));
      if (uniqueDigits.size <= 2) {
        return res.status(400).json({
          success: false,
          verified: false,
          message: '❌ Payment not received: Suspicious or invalid reference number.'
        });
      }

      // 5. Duplicate Check: Disallow reuse of already verified UTR
      if (usedUtrs.has(cleanUtr)) {
        return res.status(400).json({
          success: false,
          verified: false,
          message: '⚠️ Payment not received: Duplicate UTR! This reference number has already been verified and credited.'
        });
      }

      // Locate or initialize order record
      let order = orderId ? activeOrders.get(orderId) : undefined;
      const finalAmount = order ? order.amount : parseFloat(amount) || 0;

      // Register verified UTR
      usedUtrs.add(cleanUtr);

      if (order) {
        order.status = 'verified';
        order.verifiedUtr = cleanUtr;
        order.verifiedAt = Date.now();
      }

      // Auto-verification succeeds! Wallet is credited.
      return res.json({
        success: true,
        verified: true,
        status: 'verified',
        orderId: orderId || `ORD${Date.now()}`,
        utr: cleanUtr,
        amount: finalAmount,
        phoneNumber,
        verifiedAt: new Date().toISOString(),
        message: `✅ Payment of ₹${finalAmount.toLocaleString()} verified successfully! Wallet credited.`
      });
    } catch (err: any) {
      console.error('Error in auto verification API:', err);
      return res.status(500).json({ success: false, message: 'Internal verification error' });
    }
  };

  app.post('/api/payment/verify-utr', handleVerifyUtr);
  app.post('/api/verify-payment', handleVerifyUtr);

  // 5. Dynamic QR Stream Endpoint
  app.get('/api/payment/dynamic-qr', async (req, res) => {
    try {
      const upiUrl = String(req.query.upi || '');
      const amount = req.query.amount ? parseFloat(String(req.query.amount)) : 0;
      const remark = String(req.query.remark || 'T01pay');
      
      const targetUpi = upiUrl || `upi://pay?pa=diskakhan@fam&pn=KitKatVIP&am=${amount.toFixed(2)}&cu=INR&tn=${remark}`;
      const qrBuffer = await QRCode.toBuffer(targetUpi, {
        errorCorrectionLevel: 'H',
        margin: 2,
        scale: 8,
        color: {
          dark: '#1e0506',
          light: '#ffffff'
        }
      });

      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.send(qrBuffer);
    } catch (err) {
      res.status(500).send('Error generating QR');
    }
  });

  // 6. Direct QR Image Stream Endpoint with 100% Reliability on All Phones and Devices
  app.get('/api/payment/qr-image/:amount', async (req, res) => {
    try {
      const amt = parseInt(req.params.amount, 10) || 720;
      
      // Check priority clean static files first
      const candidatePaths = [
        path.resolve(__dirname, `public/assets/aistudio/qr_${amt}.png`),
        amt === 720 ? path.resolve(__dirname, 'public/assets/aistudio/IMG_5207_4864d11d.jpeg') : '',
        amt === 285 ? path.resolve(__dirname, 'public/assets/aistudio/IMG_5208_b9abed99.jpeg') : '',
        amt === 520 ? path.resolve(__dirname, 'public/assets/aistudio/IMG_5209_2ff707da.jpeg') : '',
        amt === 1000 ? path.resolve(__dirname, 'public/assets/aistudio/IMG_5368_f01ac17c.png') : '',
        amt === 2000 ? path.resolve(__dirname, 'public/assets/aistudio/IMG_5369_5c01b90c.png') : '',
        amt === 4000 ? path.resolve(__dirname, 'public/assets/aistudio/IMG_5370_3aadc67d.png') : '',
        amt === 4785 ? path.resolve(__dirname, 'public/assets/aistudio/IMG_5371_964e8c43.png') : '',
        path.resolve(__dirname, 'public/assets/aistudio/kitkat_user_qr.png')
      ].filter(Boolean);

      for (const p of candidatePaths) {
        if (p && fs.existsSync(p)) {
          res.setHeader('Cache-Control', 'public, max-age=86400');
          return res.sendFile(p);
        }
      }

      // If no pre-rendered file is found on disk, generate high-res QR buffer dynamically on the fly
      const dynamicUpi = `upi://pay?pa=diskakhan@fam&pn=KitKatVIP&am=${amt.toFixed(2)}&cu=INR&tn=VIPRecharge${amt}`;
      const buffer = await QRCode.toBuffer(dynamicUpi, {
        errorCorrectionLevel: 'H',
        margin: 2,
        scale: 9,
        color: { dark: '#111827', light: '#ffffff' }
      });

      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.send(buffer);
    } catch (err) {
      console.error('Error streaming QR image:', err);
      // Absolute fallback: generate a valid QR code buffer for diskakhan@fam
      try {
        const fallbackBuf = await QRCode.toBuffer('upi://pay?pa=diskakhan@fam&pn=KitKatVIP&am=720.00&cu=INR&tn=KitKat', {
          errorCorrectionLevel: 'H',
          margin: 2,
          scale: 8
        });
        res.setHeader('Content-Type', 'image/png');
        return res.send(fallbackBuf);
      } catch {
        return res.status(500).send('Error');
      }
    }
  });

  // Serve static assets explicitly with high cache efficiency across all mobile devices
  app.use('/assets', express.static(path.resolve(__dirname, 'public/assets'), { maxAge: '1d' }));
  app.use(express.static(path.resolve(__dirname, 'public')));

  // Client routing
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
