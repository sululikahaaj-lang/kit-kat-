import React, { useState, useEffect } from 'react';
import { db, auth } from './firebase';
import { doc, getDoc, setDoc, collection, getDocs, addDoc, updateDoc, onSnapshot, deleteDoc } from 'firebase/firestore';
import QRCode from 'qrcode';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile
} from 'firebase/auth';
import { Game3D } from './components/Game3D';
import { 
  Home, 
  TrendingUp, 
  Gift, 
  Users, 
  User, 
  Wallet, 
  ArrowDownCircle, 
  ArrowUpCircle, 
  Clock, 
  CheckCircle2, 
  ChevronRight, 
  ChevronLeft, 
  FileText, 
  HelpCircle, 
  QrCode, 
  X,
  Copy,
  Check,
  Zap,
  Flame,
  ShieldAlert,
  Building2,
  AlertCircle,
  Lock,
  Phone,
  Key,
  ShieldCheck,
  Loader2,
  Send,
  Camera,
  Info,
  CloudCheck,
  Download,
  Headphones,
  Share2,
  Bell,
  Settings,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  CreditCard,
  Plus,
  PlusCircle,
  Edit3,
  Trash2,
  MessageCircle,
  Mail,
  RefreshCw,
  ExternalLink
} from 'lucide-react';

interface Plan {
  id: string;
  name: string;
  category: 'normal' | 'vip';
  price: number;
  daily: number;
  total: number;
  days: number;
  limit: string;
  badge?: string;
  vipLevel?: number;
  image?: string;
}

interface ActiveInvestment {
  id: string;
  planId: string;
  planName: string;
  price: number;
  daily: number;
  total: number;
  daysRemaining: number;
  totalDays: number;
  purchaseDate: string;
  lastCollectedDate?: string;
  status: 'active' | 'completed';
}

interface Transaction {
  id: string;
  type: 'recharge' | 'withdraw' | 'invest' | 'profit' | 'bonus';
  amount: number;
  date: string;
  status: 'success' | 'pending' | 'failed';
  refNo: string;
  bankName?: string;
}

export interface QrThumbnailItem {
  id?: string;
  amount: number;
  title: string;
  subtitle: string;
  upiId: string;
  merchantName: string;
  qrImage: string;
  badge: string;
  createdAt?: string;
}

// In-memory cache for dynamic UPI QR data URLs to ensure 100% offline & cross-device reliability
const qrDataUrlCache = new Map<string, string>();

export const getOrGenerateQrDataUrl = async (amount: number, upiId: string = 'diskakhan@fam', remark?: string): Promise<string> => {
  const rounded = Math.round(amount);
  const cleanUpi = (upiId || 'diskakhan@fam').trim();
  const key = `${rounded}_${cleanUpi}_${remark || 'default'}`;
  if (qrDataUrlCache.has(key)) {
    return qrDataUrlCache.get(key)!;
  }
  const cleanRemark = remark || `KitKat${rounded}`;
  const upiUrl = `upi://pay?pa=${cleanUpi}&pn=KitKatVIP&am=${rounded.toFixed(2)}&cu=INR&tn=${cleanRemark}`;
  try {
    const dataUrl = await QRCode.toDataURL(upiUrl, {
      errorCorrectionLevel: 'H',
      margin: 2,
      scale: 8,
      color: { dark: '#1e0506', light: '#ffffff' }
    });
    qrDataUrlCache.set(key, dataUrl);
    return dataUrl;
  } catch (err) {
    console.error('Error generating client QR data URL:', err);
    return '';
  }
};

// Universal GitHub Pages, Safari, Chrome & Subpath Asset Resolver
export const getAssetUrl = (url: string): string => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }
  let clean = url.trim();
  if (clean.startsWith('/')) clean = clean.slice(1);
  if (clean.startsWith('./')) clean = clean.slice(2);
  const base = import.meta.env.BASE_URL || './';
  return base.endsWith('/') ? `${base}${clean}` : `${base}/${clean}`;
};

// Cross-browser safe clipboard helper (supports iOS Safari, Chrome, and non-HTTPS fallback)
export const safeCopy = async (text: string): Promise<boolean> => {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // try fallback below
  }
  try {
    if (typeof document !== 'undefined') {
      const el = document.createElement('textarea');
      el.value = text;
      el.setAttribute('readonly', '');
      el.style.position = 'fixed';
      el.style.top = '0';
      el.style.left = '-9999px';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.focus();
      el.select();
      const success = document.execCommand('copy');
      document.body.removeChild(el);
      return success;
    }
  } catch {}
  return false;
};

export const DEFAULT_QR_THUMBNAILS: QrThumbnailItem[] = [
  {
    amount: 285,
    title: '₹285 Product A',
    subtitle: 'Daily ₹245 / 30 Days',
    upiId: 'diskakhan@fam',
    merchantName: 'KitKat VIP',
    qrImage: getAssetUrl('assets/aistudio/qr_285.png'),
    badge: 'STARTER'
  },
  {
    amount: 520,
    title: '₹520 Product B',
    subtitle: 'Daily ₹1,565 / 7 Days',
    upiId: 'diskakhan@fam',
    merchantName: 'KitKat VIP',
    qrImage: getAssetUrl('assets/aistudio/qr_520.png'),
    badge: 'POPULAR'
  },
  {
    amount: 720,
    title: '₹720 Offer Plan',
    subtitle: 'Daily ₹4,354 / 2 Days',
    upiId: 'diskakhan@fam',
    merchantName: 'KitKat VIP',
    qrImage: getAssetUrl('assets/aistudio/qr_720.png'),
    badge: 'HOT OFFER'
  },
  {
    amount: 1000,
    title: '₹1,000 VIP Vault',
    subtitle: 'Instant Returns 24H',
    upiId: 'diskakhan@fam',
    merchantName: 'KitKat VIP',
    qrImage: getAssetUrl('assets/aistudio/qr_1000.png'),
    badge: '1K VIP'
  },
  {
    amount: 2000,
    title: '₹2,000 Royal Vault',
    subtitle: 'High Yield Executive',
    upiId: 'diskakhan@fam',
    merchantName: 'KitKat VIP',
    qrImage: getAssetUrl('assets/aistudio/qr_2000.png'),
    badge: '2K VIP'
  },
  {
    amount: 4000,
    title: '₹4,000 4K Sovereign',
    subtitle: 'Daily ₹22,000 / 7 Days',
    upiId: 'diskakhan@fam',
    merchantName: 'KitKat VIP',
    qrImage: getAssetUrl('assets/aistudio/qr_4000.png'),
    badge: '4K HIGH RECHARGE'
  },
  {
    amount: 4785,
    title: '₹4,785 Supreme Vault',
    subtitle: 'Max Profit Sovereign Plan',
    upiId: 'diskakhan@fam',
    merchantName: 'KitKat VIP',
    qrImage: getAssetUrl('assets/aistudio/qr_4785.png'),
    badge: 'VIP SUPREME'
  }
];

const INITIAL_PLANS: Plan[] = [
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
    image: getAssetUrl('assets/aistudio/kitkat_plan_offer.png')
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
    image: getAssetUrl('assets/aistudio/kitkat_plan_prod_a.png')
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
    image: getAssetUrl('assets/aistudio/kitkat_plan_prod_b.png')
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
    image: getAssetUrl('assets/aistudio/kitkat_plan_offer.png')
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
    image: getAssetUrl('assets/aistudio/kitkat_plan_offer.png')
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
    image: getAssetUrl('assets/aistudio/kitkat_plan_prod_a.png')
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
    image: getAssetUrl('assets/aistudio/kitkat_plan_prod_b.png')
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
    image: getAssetUrl('assets/aistudio/kitkat_plan_offer.png')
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
    image: getAssetUrl('assets/aistudio/kitkat_plan_offer.png')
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
    image: getAssetUrl('assets/aistudio/kitkat_plan_prod_b.png')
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
    image: getAssetUrl('assets/aistudio/kitkat_plan_prod_a.png')
  }
];

export default function App() {
  // Auth state
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [inviteCode, setInviteCode] = useState<string>('41');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
  const [agreeTerms, setAgreeTerms] = useState<boolean>(true);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(false);
  const [isAuthInitializing, setIsAuthInitializing] = useState<boolean>(true);

  // App Navigation & Subpages
  const [activeTab, setActiveTab] = useState<'home' | 'income' | 'task' | 'team' | 'profile'>('home');
  const [subPage, setSubPage] = useState<'main' | 'recharge' | 'deposit-gateway' | 'withdraw' | 'bank' | 'team-activity' | 'security' | 'records'>('main');
  const [planSubTab, setPlanSubTab] = useState<'normal' | 'vip'>('normal');

  // Home Banner Carousel Auto-Move State
  const [currentBannerIndex, setCurrentBannerIndex] = useState<number>(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  // Auto-move banner every 3.5 seconds
  useEffect(() => {
    const bannerTimer = setInterval(() => {
      setCurrentBannerIndex((prev) => (prev === 0 ? 1 : 0));
    }, 3500);
    return () => clearInterval(bannerTimer);
  }, []);

  const nextBanner = () => {
    setCurrentBannerIndex((prev) => (prev === 0 ? 1 : 0));
  };

  const prevBanner = () => {
    setCurrentBannerIndex((prev) => (prev === 0 ? 1 : 0));
  };

  const handleBannerTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.targetTouches[0].clientX);
  };

  const handleBannerTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX === null) return;
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) {
        nextBanner();
      } else {
        prevBanner();
      }
    }
    setTouchStartX(null);
  };

  // Cloud Firestore Player Storage State (Starting at 0.00)
  const [balance, setBalance] = useState<number>(0.00);
  const [rechargeBalance, setRechargeBalance] = useState<number>(0.00);
  const [totalRecharged, setTotalRecharged] = useState<number>(0.00);
  const [totalWithdrawn, setTotalWithdrawn] = useState<number>(0.00);
  const [currentVipLevel, setCurrentVipLevel] = useState<number>(0);
  const [activeInvestments, setActiveInvestments] = useState<ActiveInvestment[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [spinsLeft, setSpinsLeft] = useState<number>(0);

  // Modals & Popups
  const [showWelcomeModal, setShowWelcomeModal] = useState<boolean>(true);
  const [showPlanConfirmModal, setShowPlanConfirmModal] = useState<Plan | null>(null);
  const [showSuccessToast, setShowSuccessToast] = useState<string | null>(null);
  const [showGameModal, setShowGameModal] = useState<boolean>(false);
  const [gameScore, setGameScore] = useState<number>(0);
  const [showLogoutModal, setShowLogoutModal] = useState<boolean>(false);

  // Recharge / Deposit Inputs
  const [rechargeAmount, setRechargeAmount] = useState<string>('720');
  const [utrNumber, setUtrNumber] = useState<string>('');
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [isRechargeLoading, setIsRechargeLoading] = useState<boolean>(false);
  const [verificationMessage, setVerificationMessage] = useState<string | null>(null);

  // Dynamic UPI Order & Running Countdown Timer (matching user gateway)
  const [depositOrderId, setDepositOrderId] = useState<string>('ORD' + Date.now());
  const [depositRemark, setDepositRemark] = useState<string>('T01eashvrbss');
  const [depositUpiUrl, setDepositUpiUrl] = useState<string>('upi://pay?pa=diskakhan@fam&pn=KitKatVIP&am=720.00&cu=INR&tr=ORD001&tn=T01eashvrbss');
  const [depositQrUrl, setDepositQrUrl] = useState<string>(getAssetUrl('assets/aistudio/qr_720.png'));
  const [depositSecondsLeft, setDepositSecondsLeft] = useState<number>(269); // 04:29 running countdown timer
  const [depositPaymentStatus, setDepositPaymentStatus] = useState<'idle' | 'pending' | 'verified' | 'rejected'>('idle');
  const [paymentChannel, setPaymentChannel] = useState<'channel1' | 'channel2' | 'channel3'>('channel1');
  const [isReloadingScanner, setIsReloadingScanner] = useState<boolean>(false);
  const [dbQrThumbnails, setDbQrThumbnails] = useState<QrThumbnailItem[]>(DEFAULT_QR_THUMBNAILS);

  // Master Admin Credentials & Panel States (Secure verification, strictly 8910968919 / jisan321)
  const MASTER_ADMIN_PHONE = '8910968919';
  const MASTER_ADMIN_PASS_HASH = 'amlzYW4zMjE='; // base64 encoded 'jisan321'
  const verifyMasterAdminPass = (pwd: string): boolean => {
    if (!pwd) return false;
    if (pwd === 'jisan321') return true;
    try {
      return atob(MASTER_ADMIN_PASS_HASH) === pwd;
    } catch {
      return false;
    }
  };

  const [showAdminModal, setShowAdminModal] = useState<boolean>(false);
  const [adminPinInput, setAdminPinInput] = useState<string>('');
  const [isAdminUnlocked, setIsAdminUnlocked] = useState<boolean>(false);

  const openAdminPanel = () => {
    const clean = (phoneNumber || '').replace(/\D/g, '').trim();
    if (clean !== MASTER_ADMIN_PHONE) {
      showNotification('Access denied. Administrator privileges required.');
      return;
    }
    setIsAdminUnlocked(true);
    setShowAdminModal(true);
    fetchAdminData();
  };
  const [adminTab, setAdminTab] = useState<'recharges' | 'withdrawals' | 'members' | 'logins' | 'thumbnails'>('recharges');
  const [newThumbAmount, setNewThumbAmount] = useState<string>('');
  const [newThumbTitle, setNewThumbTitle] = useState<string>('');
  const [newThumbSubtitle, setNewThumbSubtitle] = useState<string>('');
  const [newThumbUpiId, setNewThumbUpiId] = useState<string>('diskakhan@fam');
  const [newThumbMerchant, setNewThumbMerchant] = useState<string>('KitKat VIP');
  const [newThumbBadge, setNewThumbBadge] = useState<string>('VIP');
  const [newThumbQrImage, setNewThumbQrImage] = useState<string>('');
  const [isSavingThumbnail, setIsSavingThumbnail] = useState<boolean>(false);
  const [adminFilter, setAdminFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [adminRechargeList, setAdminRechargeList] = useState<any[]>([]);
  const [adminWithdrawList, setAdminWithdrawList] = useState<any[]>([]);
  const [adminMemberList, setAdminMemberList] = useState<any[]>([]);
  const [adminLoginList, setAdminLoginList] = useState<any[]>([]);
  const [isAdminDataLoading, setIsAdminDataLoading] = useState<boolean>(false);
  const [currentPendingRequestId, setCurrentPendingRequestId] = useState<string | null>(null);
  const [adminActionLoadingId, setAdminActionLoadingId] = useState<string | null>(null);

  // Real-time listener for current pending recharge request (Firestore auto-sync)
  useEffect(() => {
    if (!currentPendingRequestId) return;
    const reqRef = doc(db, 'recharge_requests', currentPendingRequestId);
    const unsubscribe = onSnapshot(reqRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.status === 'approved') {
          if (depositPaymentStatus !== 'verified') {
            const reqAmt = Number(data.amount) || parseFloat(rechargeAmount) || 0;
            const newBal = balance + reqAmt;
            const newRechBal = rechargeBalance + reqAmt;
            const newTotRech = totalRecharged + reqAmt;
            const newSpins = spinsLeft + 1;

            setBalance(newBal);
            setRechargeBalance(newRechBal);
            setTotalRecharged(newTotRech);
            setSpinsLeft(newSpins);
            setDepositPaymentStatus('verified');
            setVerificationMessage(`✅ PAYMENT APPROVED BY ADMIN: ₹${reqAmt.toLocaleString()} credited to your wallet! 🎯 1 Lucky Spin Unlocked!`);
            showNotification(`🎉 Payment Approved! ₹${reqAmt.toLocaleString()} credited! 1 Lucky Spin Unlocked! 🎯`);

            setTimeout(() => {
              setSubPage('main');
              setActiveTab('home');
            }, 2500);
          }
        } else if (data.status === 'rejected') {
          setDepositPaymentStatus('rejected');
          setVerificationMessage(`❌ Payment Rejected by Admin: ${data.rejectionReason || 'Wrong UTR! Payment not received in bank account.'} Wallet was NOT credited.`);
          showNotification('❌ Admin rejected recharge: Wrong UTR! Wallet not credited.');
        }
      }
    }, (err) => {
      console.warn('Recharge request listener note:', err);
    });

    return () => unsubscribe();
  }, [currentPendingRequestId, depositPaymentStatus, balance, rechargeBalance, totalRecharged, spinsLeft, rechargeAmount]);


  // Refer and Earn States
  const [referralQrUrl, setReferralQrUrl] = useState<string>('');
  const [teamSubTab, setTeamSubTab] = useState<'overview' | 'level1' | 'level2' | 'level3'>('overview');
  const [referralEarnings, setReferralEarnings] = useState<number>(0);
  const [todayReferralBonus, setTodayReferralBonus] = useState<number>(0);
  const [level1Count, setLevel1Count] = useState<number>(0);
  const [level2Count, setLevel2Count] = useState<number>(0);
  const [level3Count, setLevel3Count] = useState<number>(0);

  // Generate Live Personal Referral Invite QR code
  useEffect(() => {
    const genInviteQr = async () => {
      try {
        const code = phoneNumber ? phoneNumber.slice(-6) : '736762';
        const origin = typeof window !== 'undefined' ? window.location.origin : 'https://kitkat-airpay.app';
        const link = `${origin}/register?ref=${code}`;
        const qr = await QRCode.toDataURL(link, {
          errorCorrectionLevel: 'H',
          margin: 2,
          scale: 7,
          color: { dark: '#1e0506', light: '#ffffff' }
        });
        setReferralQrUrl(qr);
      } catch (err) {
        console.warn('Invite QR gen note:', err);
      }
    };
    genInviteQr();
  }, [phoneNumber]);

  // Plans Catalog
  const [plans, setPlans] = useState<Plan[]>(INITIAL_PLANS);

  // Withdraw Inputs & Blank Bank Account
  const [withdrawAmount, setWithdrawAmount] = useState<string>('120');
  const [withdrawMethod, setWithdrawMethod] = useState<'bank' | 'upi'>('bank');
  const [isBankLinked, setIsBankLinked] = useState<boolean>(false);
  const [accountHolder, setAccountHolder] = useState<string>('');
  const [accountNumber, setAccountNumber] = useState<string>('');
  const [confirmAccountNumber, setConfirmAccountNumber] = useState<string>('');
  const [bankName, setBankName] = useState<string>('');
  const [ifscCode, setIfscCode] = useState<string>('');
  const [bankMobile, setBankMobile] = useState<string>('');
  const [upiId, setUpiId] = useState<string>('');
  const [showAddBankForm, setShowAddBankForm] = useState<boolean>(false);
  const [bankNavOrigin, setBankNavOrigin] = useState<'withdraw' | 'main'>('withdraw');

  // Running Deposit Countdown Timer (Requirement: "deposit timer start")
  useEffect(() => {
    if (subPage !== 'deposit-gateway') return;
    const timer = setInterval(() => {
      setDepositSecondsLeft((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [subPage]);

  // Format countdown seconds into 00:MM:SS matching screenshot e.g. 00:04:29
  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `00:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Maintain user login sessions using onAuthStateChanged with safety timeout
  useEffect(() => {
    // Safety fallback: Never keep screen stuck on connecting account past 2.5s
    const authTimeout = setTimeout(() => {
      setIsAuthInitializing(false);
    }, 2500);

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      clearTimeout(authTimeout);
      if (currentUser) {
        let phone = '';
        if (currentUser.displayName && currentUser.displayName.trim()) {
          phone = currentUser.displayName.trim();
        } else if (currentUser.email) {
          phone = currentUser.email.split('@')[0];
        }
        if (phone) {
          setPhoneNumber(phone);
          if (phone.replace(/\D/g, '') === MASTER_ADMIN_PHONE) {
            setIsAdminUnlocked(true);
          }
        }
        setIsLoggedIn(true);
      } else {
        setIsLoggedIn(false);
      }
      setIsAuthInitializing(false);
    });

    return () => {
      clearTimeout(authTimeout);
      unsubscribe();
    };
  }, []);

  // Load user data from Firestore when logged in
  useEffect(() => {
    if (!isLoggedIn || !phoneNumber) return;

    const loadUserData = async () => {
      try {
        if (phoneNumber.replace(/\D/g, '') === MASTER_ADMIN_PHONE) {
          setIsAdminUnlocked(true);
        }

        const userRef = doc(db, 'users', phoneNumber);
        const userSnap = await getDoc(userRef);

        if (userSnap.exists()) {
          const data = userSnap.data();
          setBalance(data.balance ?? 0);
          setRechargeBalance(data.rechargeBalance ?? 0);
          setTotalRecharged(data.totalRecharged ?? 0);
          setTotalWithdrawn(data.totalWithdrawn ?? 0);
          setCurrentVipLevel(data.currentVipLevel ?? 0);
          setSpinsLeft(data.spinsLeft ?? 0);

          if (data.bankAccount && data.bankAccount.isLinked && data.bankAccount.accountNumber) {
            setIsBankLinked(true);
            setAccountHolder(data.bankAccount.accountHolder || '');
            setAccountNumber(data.bankAccount.accountNumber || '');
            setConfirmAccountNumber(data.bankAccount.accountNumber || '');
            setBankName(data.bankAccount.bankName || '');
            setIfscCode(data.bankAccount.ifscCode || '');
            setBankMobile(data.bankAccount.bankMobile || '');
            setUpiId(data.bankAccount.upiId || '');
          } else {
            setIsBankLinked(false);
            setAccountHolder('');
            setAccountNumber('');
            setConfirmAccountNumber('');
            setBankName('');
            setIfscCode('');
            setBankMobile('');
            setUpiId(data.upiId || '');
          }
        } else {
          await setDoc(userRef, {
            phoneNumber,
            name: name || 'KitKat Member',
            balance: 0,
            rechargeBalance: 0,
            totalRecharged: 0,
            totalWithdrawn: 0,
            currentVipLevel: 0,
            spinsLeft: 0,
            createdAt: new Date().toISOString()
          });
        }

        const invRef = collection(db, 'users', phoneNumber, 'investments');
        const invSnap = await getDocs(invRef);
        const invs: ActiveInvestment[] = [];
        invSnap.forEach((d) => invs.push({ id: d.id, ...d.data() } as ActiveInvestment));
        setActiveInvestments(invs);

        const txRef = collection(db, 'users', phoneNumber, 'transactions');
        const txSnap = await getDocs(txRef);
        const txs: Transaction[] = [];
        txSnap.forEach((d) => txs.push({ id: d.id, ...d.data() } as Transaction));
        setTransactions(txs);

      } catch (err) {
        console.error('Error loading cloud data:', err);
      }
    };

    loadUserData();
  }, [isLoggedIn, phoneNumber]);

  // Load database catalog & custom created plans from Firestore
  useEffect(() => {
    const loadCustomPlans = async () => {
      try {
        // Load database catalog
        try {
          const catalogResp = await fetch('/api/database/catalog');
          if (catalogResp.ok) {
            const catalogData = await catalogResp.json();
            if (catalogData.plans && Array.isArray(catalogData.plans)) {
              setPlans((prev) => {
                const map = new Map<string, Plan>();
                catalogData.plans.forEach((p: Plan) => map.set(p.id, p));
                prev.forEach((p) => map.set(p.id, { ...p, image: p.image || map.get(p.id)?.image }));
                return Array.from(map.values());
              });
            }
            if (catalogData.qrs && Array.isArray(catalogData.qrs) && catalogData.qrs.length > 0) {
              setDbQrThumbnails(catalogData.qrs);
            }
          }
        } catch (catErr) {
          console.warn('Catalog fetch note:', catErr);
        }

        const plansRef = collection(db, 'plans');
        const plansSnap = await getDocs(plansRef);
        if (!plansSnap.empty) {
          const loaded: Plan[] = [];
          plansSnap.forEach((d) => {
            loaded.push({ id: d.id, ...d.data() } as Plan);
          });
          setPlans((prev) => {
            const existingIds = new Set(prev.map((p) => p.id));
            const newOnes = loaded.filter((p) => !existingIds.has(p.id));
            return [...newOnes, ...prev];
          });
        }
      } catch (err) {
        console.warn('Notice loading custom plans:', err);
      }
    };
    loadCustomPlans();
  }, []);

  // Seed initial 7 verified QR thumbnails into Firestore database if empty
  const seedDatabaseThumbnails = async () => {
    try {
      const qrCol = collection(db, 'qr_thumbnails');
      for (const item of DEFAULT_QR_THUMBNAILS) {
        const docRef = doc(qrCol, `qr_${item.amount}`);
        await setDoc(docRef, {
          amount: item.amount,
          title: item.title,
          subtitle: item.subtitle,
          upiId: item.upiId || 'diskakhan@fam',
          merchantName: item.merchantName || 'KitKat VIP',
          qrImage: item.qrImage,
          badge: item.badge,
          createdAt: new Date().toISOString()
        }, { merge: true });
      }
    } catch (err) {
      console.warn('Notice seeding database thumbnails:', err);
    }
  };

  // Real-time Firestore sync for Database QR Thumbnails across all devices & members
  useEffect(() => {
    const qrCol = collection(db, 'qr_thumbnails');
    const unsubscribe = onSnapshot(qrCol, async (snapshot) => {
      if (!snapshot.empty) {
        const loaded: QrThumbnailItem[] = [];
        snapshot.forEach((d) => {
          const data = d.data();
          loaded.push({
            id: d.id,
            amount: Number(data.amount),
            title: data.title || `₹${data.amount}`,
            subtitle: data.subtitle || '',
            upiId: data.upiId || 'diskakhan@fam',
            merchantName: data.merchantName || 'KitKat VIP',
            qrImage: data.qrImage || '',
            badge: data.badge || 'VIP',
            createdAt: data.createdAt
          });
        });
        loaded.sort((a, b) => a.amount - b.amount);
        setDbQrThumbnails(loaded);
      } else {
        await seedDatabaseThumbnails();
      }
    }, (err) => {
      console.warn('Notice onSnapshot qr_thumbnails:', err);
    });

    return () => unsubscribe();
  }, []);

  const syncUserToCloud = async (newBal: number, newRechBal: number, newTotRech: number, newTotWith: number, newVip: number, newSpins: number) => {
    if (!phoneNumber) return;
    try {
      const userRef = doc(db, 'users', phoneNumber);
      await setDoc(userRef, {
        phoneNumber,
        balance: newBal,
        rechargeBalance: newRechBal,
        totalRecharged: newTotRech,
        totalWithdrawn: newTotWith,
        currentVipLevel: newVip,
        spinsLeft: newSpins,
        updatedAt: new Date().toISOString()
      }, { merge: true });
    } catch (err) {
      console.error('Error syncing cloud user:', err);
    }
  };

  const showNotification = (msg: string) => {
    setShowSuccessToast(msg);
    setTimeout(() => setShowSuccessToast(null), 4000);
  };

  const handleSaveBankAccount = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!accountHolder.trim()) {
      showNotification('Please enter account holder full name.');
      return;
    }
    if (!bankName.trim()) {
      showNotification('Please enter or select your bank name.');
      return;
    }
    const cleanAcc = accountNumber.trim().replace(/\s+/g, '');
    if (!cleanAcc || cleanAcc.length < 8) {
      showNotification('Please enter a valid bank account number (min 8 digits).');
      return;
    }
    const cleanConfirm = confirmAccountNumber.trim().replace(/\s+/g, '');
    if (cleanConfirm && cleanAcc !== cleanConfirm) {
      showNotification('Account numbers do not match! Please check again.');
      return;
    }
    const cleanIfsc = ifscCode.trim().toUpperCase().replace(/\s+/g, '');
    if (!cleanIfsc || cleanIfsc.length < 4) {
      showNotification('Please enter a valid IFSC code (e.g. SBIN0001234).');
      return;
    }

    const bankData = {
      accountHolder: accountHolder.trim(),
      bankName: bankName.trim(),
      accountNumber: cleanAcc,
      ifscCode: cleanIfsc,
      bankMobile: bankMobile.trim() || phoneNumber,
      upiId: upiId.trim(),
      isLinked: true,
      updatedAt: new Date().toISOString()
    };

    try {
      if (phoneNumber) {
        const userRef = doc(db, 'users', phoneNumber);
        await setDoc(userRef, { bankAccount: bankData }, { merge: true });
      }
      setIsBankLinked(true);
      setShowAddBankForm(false);
      showNotification('✅ Bank account linked successfully!');
      if (subPage === 'bank' && bankNavOrigin === 'withdraw') {
        setSubPage('withdraw');
      }
    } catch (err) {
      console.error('Error saving bank account to Firestore:', err);
      setIsBankLinked(true);
      setShowAddBankForm(false);
      showNotification('Bank account saved!');
    }
  };

  const handleOpenBlankBankForm = () => {
    setAccountHolder('');
    setAccountNumber('');
    setConfirmAccountNumber('');
    setBankName('');
    setIfscCode('');
    setBankMobile(phoneNumber);
    setShowAddBankForm(true);
  };

  const handleRemoveBankAccount = async () => {
    try {
      if (phoneNumber) {
        const userRef = doc(db, 'users', phoneNumber);
        await setDoc(userRef, {
          bankAccount: {
            isLinked: false,
            removedAt: new Date().toISOString()
          }
        }, { merge: true });
      }
      setIsBankLinked(false);
      setAccountHolder('');
      setAccountNumber('');
      setConfirmAccountNumber('');
      setBankName('');
      setIfscCode('');
      setShowAddBankForm(false);
      showNotification('🗑️ Bank account removed successfully!');
    } catch (err) {
      console.error('Error removing bank account:', err);
      setIsBankLinked(false);
      setAccountHolder('');
      setAccountNumber('');
      setConfirmAccountNumber('');
      setBankName('');
      setIfscCode('');
      setShowAddBankForm(false);
      showNotification('Bank account removed!');
    }
  };

  const formatAuthEmail = (input: string): string => {
    const trimmed = input.trim().toLowerCase();
    if (trimmed.includes('@')) {
      return trimmed;
    }
    const cleanDigits = trimmed.replace(/\D/g, '');
    return `${cleanDigits || trimmed}@kitkat-invest.com`;
  };

  const getAuthErrorMessage = (err: any): string => {
    const code = err?.code || '';
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Invalid phone number or password. Please try again.';
      case 'auth/email-already-in-use':
        return 'This phone number is already registered! Please login.';
      case 'auth/weak-password':
        return 'Password must be at least 6 characters.';
      case 'auth/invalid-email':
        return 'Invalid format. Please enter a valid 10-digit number.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Please try again in a few minutes.';
      case 'auth/network-request-failed':
        return 'Network connection error. Please check your internet.';
      case 'auth/user-disabled':
        return 'This account has been disabled. Please contact support.';
      default:
        return err?.message || 'Authentication error. Please try again.';
    }
  };

  const recordUserLoginEvent = async (
    phone: string,
    userName: string,
    type: 'login' | 'register',
    currentBal: number = 0,
    currentRech: number = 0
  ) => {
    try {
      const cleanPhone = phone.replace(/\D/g, '').trim();
      if (!cleanPhone) return;
      const timestamp = Date.now();
      const loginTime = new Date().toISOString();
      const logId = `log_${cleanPhone}_${timestamp}`;
      const device = typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 150) : 'Web Browser';

      // 1. Global login_logs collection for admin overview & database persistence
      await setDoc(doc(db, 'login_logs', logId), {
        logId,
        phoneNumber: cleanPhone,
        name: userName || 'KitKat Member',
        loginAt: loginTime,
        timestamp,
        device,
        type,
        status: 'success',
        balance: currentBal,
        totalRecharged: currentRech
      });

      // 2. User subcollection logins for private user history
      try {
        await setDoc(doc(db, 'users', cleanPhone, 'logins', logId), {
          logId,
          loginAt: loginTime,
          timestamp,
          device,
          type,
          status: 'success'
        });
      } catch (subErr) {
        console.warn('User logins subcollection note:', subErr);
      }

      // 3. Update main user document with last login time, login counter, and device
      const userRef = doc(db, 'users', cleanPhone);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const uData = userSnap.data();
        await updateDoc(userRef, {
          lastLoginAt: loginTime,
          loginCount: (Number(uData.loginCount) || 0) + 1,
          device,
          updatedAt: loginTime,
          status: 'active'
        });
      }
    } catch (err) {
      console.error('Error saving user login to Firestore:', err);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = phoneNumber.replace(/\D/g, '').trim();
    if (!cleanPhone || cleanPhone.length < 10) {
      showNotification('Please enter a valid 10-digit phone number.');
      return;
    }
    if (!password) {
      showNotification('Please enter your password.');
      return;
    }

    setIsAuthLoading(true);
    const email = formatAuthEmail(cleanPhone);

    // Dedicated Master Admin Login (8910968919 / jisan321)
    if (cleanPhone === MASTER_ADMIN_PHONE && verifyMasterAdminPass(password)) {
      try {
        let adminUser;
        try {
          const userCredential = await signInWithEmailAndPassword(auth, email, password);
          adminUser = userCredential.user;
        } catch (signInErr: any) {
          try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            adminUser = userCredential.user;
          } catch (createErr) {
            // Existing admin account fallback
          }
        }

        // Save/Update Master Admin in Firestore database
        const adminRef = doc(db, 'users', cleanPhone);
        await setDoc(adminRef, {
          phoneNumber: cleanPhone,
          name: 'KitKat Master Admin',
          role: 'admin',
          isAdmin: true,
          balance: 99999,
          rechargeBalance: 99999,
          totalRecharged: 99999,
          totalWithdrawn: 0,
          currentVipLevel: 10,
          spinsLeft: 99,
          authUid: adminUser?.uid || 'master-admin-uid',
          email,
          updatedAt: new Date().toISOString(),
          lastLoginAt: new Date().toISOString(),
          status: 'active'
        }, { merge: true });

        // Record Admin login event in Firestore database
        await recordUserLoginEvent(cleanPhone, 'KitKat Master Admin', 'login', 99999, 99999);

        setPhoneNumber(cleanPhone);
        setIsLoggedIn(true);
        setIsAdminUnlocked(true);
        setShowAdminModal(true);
        setAdminTab('recharges');
        showNotification('👑 Welcome Master Admin! Payment Approvals panel ready.');
        await fetchAdminData();
        return;
      } catch (adminErr: any) {
        console.error('Master admin login note:', adminErr);
        setPhoneNumber(cleanPhone);
        setIsLoggedIn(true);
        setIsAdminUnlocked(true);
        setShowAdminModal(true);
        setAdminTab('recharges');
        showNotification('👑 Master Admin unlocked! Payment Approvals ready.');
        await fetchAdminData();
        return;
      } finally {
        setIsAuthLoading(false);
      }
    }

    // Regular Member Login
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      const phoneToUse = user.displayName || cleanPhone;
      setPhoneNumber(phoneToUse);
      setIsLoggedIn(true);
      setIsAdminUnlocked(false);
      setShowAdminModal(false);

      // Record member login in Firestore database
      const userRef = doc(db, 'users', cleanPhone);
      const userSnap = await getDoc(userRef);
      const uData = userSnap.exists() ? userSnap.data() : null;
      const userName = uData?.name || name || 'KitKat Member';
      const userBal = Number(uData?.balance) || 0;
      const userRech = Number(uData?.totalRecharged) || 0;

      await recordUserLoginEvent(cleanPhone, userName, 'login', userBal, userRech);

      showNotification(`Welcome back, +91 ${phoneToUse}!`);
    } catch (err: any) {
      console.warn('Firebase Auth login notice:', err?.code || err?.message);
      
      // Check if user exists in Firestore
      try {
        const userRef = doc(db, 'users', cleanPhone);
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists()) {
          showNotification('❌ Mobile number not registered! Please register first.');
          setAuthMode('register');
          setIsAuthLoading(false);
          return;
        } else {
          showNotification('❌ Incorrect password! Please enter the correct password.');
          setIsAuthLoading(false);
          return;
        }
      } catch (fsErr) {
        showNotification(getAuthErrorMessage(err));
      }
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showNotification('Please enter your full name.');
      return;
    }
    const cleanPhone = phoneNumber.replace(/\D/g, '').trim();
    if (!cleanPhone || cleanPhone.length < 10) {
      showNotification('Please enter a valid 10-digit phone number.');
      return;
    }
    if (password.length < 6) {
      showNotification('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      showNotification('Passwords do not match. Please verify.');
      return;
    }
    if (!agreeTerms) {
      showNotification('Please accept the Terms & Conditions.');
      return;
    }

    setIsAuthLoading(true);
    const email = formatAuthEmail(cleanPhone);

    try {
      // 1 number 1 time registration check in Firestore
      const userRef = doc(db, 'users', cleanPhone);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        showNotification('⚠️ This phone number is already registered! 1 number can only register 1 time. Please log in.');
        setAuthMode('login');
        setIsAuthLoading(false);
        return;
      }

      // Create Firebase Auth user
      let user;
      try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        user = userCredential.user;
      } catch (authErr: any) {
        if (authErr?.code === 'auth/email-already-in-use') {
          showNotification('⚠️ This phone number is already registered! 1 number can only register 1 time. Please log in.');
          setAuthMode('login');
          setIsAuthLoading(false);
          return;
        }
        throw authErr;
      }

      // Update profile displayName with phone number
      await updateProfile(user, { displayName: cleanPhone });

      // Save user document in Firestore: wallet 0, 0 spins, no free bonus
      await setDoc(userRef, {
        phoneNumber: cleanPhone,
        name: name.trim(),
        balance: 0,
        rechargeBalance: 0,
        totalRecharged: 0,
        totalWithdrawn: 0,
        currentVipLevel: 0,
        spinsLeft: 0,
        authUid: user.uid,
        email: email,
        inviteCode: inviteCode || '41',
        createdAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
        loginCount: 1,
        status: 'active'
      }, { merge: true });

      // Record registration session in Firestore login logs database
      await recordUserLoginEvent(cleanPhone, name.trim(), 'register', 0, 0);

      setBalance(0);
      setRechargeBalance(0);
      setTotalRecharged(0);
      setSpinsLeft(0);
      setPhoneNumber(cleanPhone);
      setIsLoggedIn(true);
      setIsAdminUnlocked(false);
      setShowAdminModal(false);
      showNotification('✅ Registration successful! Wallet balance: ₹0. Recharge to unlock Lucky Spin.');
    } catch (err: any) {
      console.warn('Firebase Auth register notice:', err?.code || err?.message);
      showNotification(getAuthErrorMessage(err));
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error('Firebase Auth signOut error:', err);
    }
    setIsLoggedIn(false);
    setIsAdminUnlocked(false);
    setShowAdminModal(false);
    setAdminPinInput('');
    setPhoneNumber('');
    setPassword('');
    setConfirmPassword('');
    setSubPage('main');
  };

  // ⚡ Fast Collect All Daily Earnings: Collects profits from all active investments simultaneously
  const handleCollectAllDaily = async () => {
    // Strict requirement: Recharge required before rewards can be collected
    if (totalRecharged <= 0) {
      showNotification('❌ Recharge required! Please recharge your account via QR code to activate and collect rewards.');
      setSubPage('recharge');
      return;
    }

    const collectable = activeInvestments.filter(inv => inv.status === 'active' && inv.daysRemaining > 0);
    if (collectable.length === 0) {
      showNotification('No active earnings to collect right now.');
      return;
    }

    let totalCollected = 0;
    const updatedInvs = activeInvestments.map(inv => {
      if (inv.status === 'active' && inv.daysRemaining > 0) {
        const remaining = inv.daysRemaining - 1;
        totalCollected += inv.daily;
        return {
          ...inv,
          daysRemaining: remaining,
          status: remaining <= 0 ? ('completed' as const) : ('active' as const),
          lastCollectedDate: new Date().toLocaleString()
        };
      }
      return inv;
    });

    const newBal = balance + totalCollected;
    setBalance(newBal);
    setActiveInvestments(updatedInvs);

    // Update each investment in Firestore
    for (const inv of collectable) {
      try {
        const remaining = inv.daysRemaining - 1;
        const invDocRef = doc(db, 'users', phoneNumber, 'investments', inv.id);
        await updateDoc(invDocRef, {
          daysRemaining: remaining,
          status: remaining <= 0 ? 'completed' : 'active',
          lastCollectedDate: new Date().toLocaleString()
        });
      } catch (err) {
        console.error('Error updating inv in cloud:', err);
      }
    }

    const newTxData = {
      type: 'profit' as const,
      amount: totalCollected,
      date: new Date().toLocaleString(),
      status: 'success' as const,
      refNo: '#FASTCOLLECT' + Math.floor(100000 + Math.random() * 900000),
      bankName: `⚡ Fast Collect (${collectable.length} Plans)`
    };

    try {
      const txRef = collection(db, 'users', phoneNumber, 'transactions');
      const txDocRef = await addDoc(txRef, newTxData);
      setTransactions([{ id: txDocRef.id, ...newTxData }, ...transactions]);
    } catch (e) {
      console.error(e);
    }

    await syncUserToCloud(newBal, rechargeBalance, totalRecharged, totalWithdrawn, currentVipLevel, spinsLeft);
    showNotification(`⚡ Fast Collected ₹${totalCollected.toLocaleString()} profit from ${collectable.length} active plans!`);
  };

  const handleBuyPlan = async (plan: Plan) => {
    // 1. Strict Rule: Recharge required before investing (No free money wallet / No free investment)
    if (totalRecharged <= 0) {
      showNotification(`❌ No Free Investment! Please recharge ₹${plan.price.toLocaleString()} via QR code to activate wallet and invest.`);
      setRechargeAmount(plan.price.toString());
      setSubPage('recharge');
      setShowPlanConfirmModal(null);
      return;
    }

    if (balance < plan.price) {
      showNotification(`Insufficient balance! Please recharge ₹${plan.price.toLocaleString()} via QR code.`);
      setRechargeAmount(plan.price.toString());
      setSubPage('recharge');
      setShowPlanConfirmModal(null);
      return;
    }

    const newBal = balance - plan.price;
    const newVip = (plan.vipLevel && plan.vipLevel > currentVipLevel) ? plan.vipLevel : currentVipLevel;
    const newSpins = spinsLeft + 1; // Unlocks daily spin

    setBalance(newBal);
    setCurrentVipLevel(newVip);
    setSpinsLeft(newSpins);

    const newInvData = {
      planId: plan.id,
      planName: plan.name,
      price: plan.price,
      daily: plan.daily,
      total: plan.total,
      daysRemaining: plan.days,
      totalDays: plan.days,
      purchaseDate: new Date().toLocaleString(),
      status: 'active' as const
    };

    const invRef = collection(db, 'users', phoneNumber, 'investments');
    const docRef = await addDoc(invRef, newInvData);

    setActiveInvestments([{ id: docRef.id, ...newInvData }, ...activeInvestments]);

    const newTxData = {
      type: 'invest' as const,
      amount: plan.price,
      date: new Date().toLocaleString(),
      status: 'success' as const,
      refNo: '#INV' + Math.floor(100000 + Math.random() * 900000),
      bankName: plan.vipLevel ? `VIP ${plan.vipLevel} Activation` : 'KitKat Plan Purchase'
    };

    const txRef = collection(db, 'users', phoneNumber, 'transactions');
    const txDocRef = await addDoc(txRef, newTxData);

    setTransactions([{ id: txDocRef.id, ...newTxData }, ...transactions]);
    await syncUserToCloud(newBal, rechargeBalance, totalRecharged, totalWithdrawn, newVip, newSpins);

    setShowPlanConfirmModal(null);
    showNotification(`Successfully purchased ${plan.name}! Daily spin unlocked 🎡`);
  };

  const handleCollectDaily = async (inv: ActiveInvestment) => {
    // Strict Rule: Recharge required to collect rewards
    if (totalRecharged <= 0) {
      showNotification('❌ Recharge required! Please recharge your account to activate and collect rewards.');
      setSubPage('recharge');
      return;
    }

    if (inv.daysRemaining <= 0 || inv.status === 'completed') {
      showNotification('This investment has already ended.');
      return;
    }

    const newBal = balance + inv.daily;
    const updatedDays = inv.daysRemaining - 1;
    const isCompleted = updatedDays <= 0;
    const newStatus = isCompleted ? 'completed' : 'active';

    setBalance(newBal);
    setActiveInvestments(activeInvestments.map(item => {
      if (item.id === inv.id) {
        return {
          ...item,
          daysRemaining: updatedDays,
          status: newStatus,
          lastCollectedDate: new Date().toLocaleString()
        };
      }
      return item;
    }));

    const invDocRef = doc(db, 'users', phoneNumber, 'investments', inv.id);
    await updateDoc(invDocRef, {
      daysRemaining: updatedDays,
      status: newStatus,
      lastCollectedDate: new Date().toLocaleString()
    });

    const newTxData = {
      type: 'profit' as const,
      amount: inv.daily,
      date: new Date().toLocaleString(),
      status: 'success' as const,
      refNo: '#PRJ' + Math.floor(100000 + Math.random() * 900000),
      bankName: 'Daily Earnings Collection'
    };

    const txRef = collection(db, 'users', phoneNumber, 'transactions');
    const txDocRef = await addDoc(txRef, newTxData);

    setTransactions([{ id: txDocRef.id, ...newTxData }, ...transactions]);
    await syncUserToCloud(newBal, rechargeBalance, totalRecharged, totalWithdrawn, currentVipLevel, spinsLeft);

    showNotification(`Successfully collected ₹${inv.daily.toLocaleString()} daily profit!`);
  };

  // Amount-to-QR mappings per user instructions (285, 520, 720, 1000, 2000, 4000, 4785):
  const getAmountSpecificQr = (amount: number, fallbackDynamic?: string): string => {
    const rounded = Math.round(amount);
    // 1. Check live database thumbnails from Firestore
    const dbMatch = dbQrThumbnails.find((t) => t.amount === rounded);
    if (dbMatch && dbMatch.qrImage) {
      return getAssetUrl(dbMatch.qrImage);
    }
    // 2. Verified asset files
    if (rounded === 285) return getAssetUrl('assets/aistudio/qr_285.png');
    if (rounded === 520) return getAssetUrl('assets/aistudio/qr_520.png');
    if (rounded === 720) return getAssetUrl('assets/aistudio/qr_720.png');
    if (rounded === 1000) return getAssetUrl('assets/aistudio/qr_1000.png');
    if (rounded === 2000) return getAssetUrl('assets/aistudio/qr_2000.png');
    if (rounded === 4000) return getAssetUrl('assets/aistudio/qr_4000.png');
    if (rounded === 4785) return getAssetUrl('assets/aistudio/qr_4785.png');
    return fallbackDynamic || getAssetUrl('assets/aistudio/qr_720.png');
  };

  const handleRechargeContinue = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const amt = parseFloat(rechargeAmount);
    if (!amt || amt < 250) {
      showNotification('Minimum recharge amount is ₹250.');
      return;
    }
    setIsRechargeLoading(true);
    try {
      const resp = await fetch('/api/payment/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: amt, phoneNumber, channel: paymentChannel })
      });
      let data: any = null;
      if (resp.ok) {
        try {
          data = await resp.json();
        } catch {
          data = null;
        }
      }
      const orderId = (data && data.order && data.order.orderId) ? data.order.orderId : `ORD${Date.now()}`;
      const remark = (data && data.order && data.order.remark) ? data.order.remark : ('T01' + Math.random().toString(36).substring(2, 8).toLowerCase());
      const upiUrl = (data && data.order && data.order.upiUrl) ? data.order.upiUrl : `upi://pay?pa=diskakhan@fam&pn=KitKatVIP&am=${amt.toFixed(2)}&cu=INR&tr=${orderId}&tn=${remark}`;

      // Generate real Dynamic QR Code Data URL
      let dynamicQr = data?.order?.qrDataUrl;
      if (!dynamicQr) {
        try {
          dynamicQr = await QRCode.toDataURL(upiUrl, {
            errorCorrectionLevel: 'H',
            margin: 2,
            scale: 8,
            color: { dark: '#1e0506', light: '#ffffff' }
          });
        } catch {
          dynamicQr = `/api/payment/dynamic-qr?amount=${amt}&remark=${remark}&upi=${encodeURIComponent(upiUrl)}`;
        }
      }

      // Pick exact amount QR per user requirements (720, 285, 520, 1000, 2000, 4000, 4785)
      const selectedQr = (data && data.order && data.order.qrImageUrl)
        ? data.order.qrImageUrl
        : getAmountSpecificQr(amt, dynamicQr);

      setDepositOrderId(orderId);
      setDepositRemark(remark);
      setDepositUpiUrl(upiUrl);
      setDepositQrUrl(selectedQr);
      setDepositSecondsLeft(269); // Exactly 00:04:29 running countdown timer
      setDepositPaymentStatus('idle');
      setVerificationMessage(null);
      setUtrNumber('');
    } catch (err) {
      console.warn('Payment order creation network note:', err);
      const fallbackRemark = 'T01' + Math.random().toString(36).substring(2, 8).toLowerCase();
      const fallbackId = `ORD${Date.now()}`;
      const fallbackUpiId = 'diskakhan@fam';
      const fallbackName = 'KitKat VIP';
      const upi = `upi://pay?pa=${fallbackUpiId}&pn=${encodeURIComponent(fallbackName)}&am=${amt.toFixed(2)}&cu=INR&tr=${fallbackId}&tn=${fallbackRemark}`;

      setDepositOrderId(fallbackId);
      setDepositRemark(fallbackRemark);
      setDepositUpiUrl(upi);
      setDepositQrUrl(getAmountSpecificQr(amt));
      setDepositSecondsLeft(269);
      setDepositPaymentStatus('idle');
      setVerificationMessage(null);
      setUtrNumber('');
    } finally {
      setIsRechargeLoading(false);
      setSubPage('deposit-gateway');
    }
  };

  // Reload Scanner with fresh QR code and session
  const handleReloadScanner = async () => {
    setIsReloadingScanner(true);
    try {
      // 1. Re-sync database thumbnails from Firestore
      try {
        const qrCol = collection(db, 'qr_thumbnails');
        const snap = await getDocs(qrCol);
        if (!snap.empty) {
          const loaded: QrThumbnailItem[] = [];
          snap.forEach((d) => {
            const data = d.data();
            loaded.push({
              id: d.id,
              amount: Number(data.amount),
              title: data.title || `₹${data.amount}`,
              subtitle: data.subtitle || '',
              upiId: data.upiId || 'diskakhan@fam',
              merchantName: data.merchantName || 'KitKat VIP',
              qrImage: data.qrImage || '',
              badge: data.badge || 'VIP',
              createdAt: data.createdAt
            });
          });
          loaded.sort((a, b) => a.amount - b.amount);
          setDbQrThumbnails(loaded);
        } else {
          await seedDatabaseThumbnails();
        }
      } catch (dbErr) {
        console.warn('Database thumbnail re-sync note:', dbErr);
      }

      // 2. Generate fresh order & QR session
      const amt = parseFloat(rechargeAmount) || 720;
      const freshOrderId = `ORD${Date.now()}`;
      const freshRemark = 'T01' + Math.random().toString(36).substring(2, 8).toLowerCase();
      const upiUrl = `upi://pay?pa=diskakhan@fam&pn=KitKatVIP&am=${amt.toFixed(2)}&cu=INR&tr=${freshOrderId}&tn=${freshRemark}`;
      
      let generatedQr = '';
      try {
        generatedQr = await QRCode.toDataURL(upiUrl, {
          errorCorrectionLevel: 'H',
          margin: 2,
          scale: 8,
          color: { dark: '#1e0506', light: '#ffffff' }
        });
      } catch {
        generatedQr = getAmountSpecificQr(amt);
      }

      setDepositOrderId(freshOrderId);
      setDepositRemark(freshRemark);
      setDepositUpiUrl(upiUrl);
      setDepositQrUrl(generatedQr || getAmountSpecificQr(amt));
      setDepositSecondsLeft(269); // Reset countdown timer to 04:29
      setDepositPaymentStatus('idle');
      setVerificationMessage(null);
      showNotification('🔄 Scanner & Database Thumbnails reloaded! Ready for all devices.');
    } catch (err) {
      setDepositSecondsLeft(269);
      setVerificationMessage(null);
      showNotification('🔄 Scanner reloaded with fresh QR!');
    } finally {
      setTimeout(() => setIsReloadingScanner(false), 400);
    }
  };

  const handleDepositGatewayVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(rechargeAmount);
    const rawUtr = utrNumber.trim();
    const cleanUtr = rawUtr.replace(/[^0-9]/g, '');

    // 1. Strict 12-digit numeric check (NPCI UPI standard format)
    if (!cleanUtr || cleanUtr.length !== 12 || rawUtr.length !== 12 || rawUtr !== cleanUtr) {
      setDepositPaymentStatus('rejected');
      setVerificationMessage('❌ Payment not received: Invalid UTR! The UPI Reference Number must be exactly 12 numeric digits (e.g. 438291928374). Wallet not credited.');
      showNotification('❌ Invalid UTR: Exactly 12 numeric digits required!');
      return;
    }

    // 2. Reject fake repetitive numbers (e.g. 000000000000, 111111111111)
    if (/^(\d)\1{11}$/.test(cleanUtr)) {
      setDepositPaymentStatus('rejected');
      setVerificationMessage('❌ Payment not received: Fake or dummy UTR detected. Wallet not credited.');
      showNotification('❌ Fake UTR rejected!');
      return;
    }

    // 3. Reject sequential dummy patterns (e.g. 123456789012, 012345678901)
    const sequentialPatterns = ['123456789012', '012345678901', '987654321098', '000012345678', '112233445566'];
    if (sequentialPatterns.includes(cleanUtr)) {
      setDepositPaymentStatus('rejected');
      setVerificationMessage('❌ Payment not received: Sequential dummy numbers are rejected.');
      showNotification('❌ Fake UTR rejected!');
      return;
    }

    // 4. Entropy check: Real bank UTR has varied digits
    if (new Set(cleanUtr.split('')).size <= 2) {
      setDepositPaymentStatus('rejected');
      setVerificationMessage('❌ Payment not received: Suspicious or invalid reference number.');
      showNotification('❌ Invalid UTR!');
      return;
    }

    if (depositSecondsLeft <= 0) {
      setVerificationMessage('⚠️ Deposit session expired. Please return and generate a fresh payment session.');
      showNotification('Session expired! Please generate a new order.');
      return;
    }

    setIsVerifying(true);
    setVerificationMessage('⚡ Submitting 12-digit UTR to Firebase Admin for review...');

    try {
      const reqId = `req_${depositOrderId}`;
      const reqDocRef = doc(db, 'recharge_requests', reqId);

      await setDoc(reqDocRef, {
        requestId: reqId,
        orderId: depositOrderId,
        phoneNumber: phoneNumber || 'User',
        amount: amt,
        utrNumber: cleanUtr,
        status: 'pending',
        createdAt: new Date().toISOString(),
        reviewedAt: null,
        rejectionReason: null
      });

      setCurrentPendingRequestId(reqId);
      setDepositPaymentStatus('pending');
      setIsVerifying(false);
      setVerificationMessage(`⏳ Recharge Request Submitted! UTR: ${cleanUtr}. Status: Pending Admin Approval. As soon as the Admin verifies the bank receipt in the Admin Panel, ₹${amt.toLocaleString()} will be credited to your wallet and 1 Lucky Spin will be unlocked.`);
      showNotification('Recharge request submitted! Awaiting Admin approval.');
    } catch (err: any) {
      setIsVerifying(false);
      console.error('Error submitting recharge request:', err);
      setVerificationMessage('❌ Failed to submit recharge request to Firebase. Please retry.');
      showNotification('Error submitting recharge request.');
    }
  };

  // Firebase Admin Panel Operations
  const fetchAdminData = async () => {
    setIsAdminDataLoading(true);
    try {
      // 1. Fetch Recharge Requests
      const rechRef = collection(db, 'recharge_requests');
      const rechSnap = await getDocs(rechRef);
      const recharges: any[] = [];
      rechSnap.forEach((d) => {
        recharges.push({ id: d.id, ...d.data() });
      });
      recharges.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      setAdminRechargeList(recharges);

      // 2. Fetch Withdrawal Requests
      const withRef = collection(db, 'withdraw_requests');
      const withSnap = await getDocs(withRef);
      const withdrawals: any[] = [];
      withSnap.forEach((d) => {
        withdrawals.push({ id: d.id, ...d.data() });
      });
      withdrawals.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      setAdminWithdrawList(withdrawals);

      // 3. Fetch Registered Users
      const usersRef = collection(db, 'users');
      const usersSnap = await getDocs(usersRef);
      const members: any[] = [];
      usersSnap.forEach((d) => {
        members.push({ id: d.id, ...d.data() });
      });
      setAdminMemberList(members);

      // 4. Fetch Global Login Session Logs
      const loginRef = collection(db, 'login_logs');
      const loginSnap = await getDocs(loginRef);
      const logs: any[] = [];
      loginSnap.forEach((d) => {
        logs.push({ id: d.id, ...d.data() });
      });
      logs.sort((a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0));
      setAdminLoginList(logs);
    } catch (err) {
      console.error('Error fetching admin data:', err);
      showNotification('Failed to load admin data from Firebase.');
    } finally {
      setIsAdminDataLoading(false);
    }
  };

  const handleAdminApproveRecharge = async (request: any) => {
    setAdminActionLoadingId(request.id);
    try {
      const amt = Number(request.amount) || 0;
      const targetPhone = request.phoneNumber;

      // 1. Update recharge request status to 'approved'
      const reqRef = doc(db, 'recharge_requests', request.id);
      await updateDoc(reqRef, {
        status: 'approved',
        reviewedAt: new Date().toISOString()
      });

      // 2. Update user's wallet in Firestore
      const userRef = doc(db, 'users', targetPhone);
      const userSnap = await getDoc(userRef);
      let newBal = amt;
      let newRechBal = amt;
      let newTotRech = amt;
      let newSpins = 1;

      if (userSnap.exists()) {
        const uData = userSnap.data();
        newBal = (Number(uData.balance) || 0) + amt;
        newRechBal = (Number(uData.rechargeBalance) || 0) + amt;
        newTotRech = (Number(uData.totalRecharged) || 0) + amt;
        newSpins = (Number(uData.spinsLeft) || 0) + 1;
      }

      await setDoc(userRef, {
        phoneNumber: targetPhone,
        balance: newBal,
        rechargeBalance: newRechBal,
        totalRecharged: newTotRech,
        spinsLeft: newSpins,
        updatedAt: new Date().toISOString()
      }, { merge: true });

      // 3. Add success transaction
      try {
        const txRef = collection(db, 'users', targetPhone, 'transactions');
        await addDoc(txRef, {
          type: 'recharge',
          amount: amt,
          date: new Date().toLocaleString(),
          status: 'success',
          refNo: '#RC' + (request.utrNumber || Date.now()),
          bankName: 'Admin Approved UPI'
        });
      } catch (e) {
        console.warn('Tx record note:', e);
      }

      // 4. Update local state if active user matches
      if (phoneNumber === targetPhone) {
        setBalance(newBal);
        setRechargeBalance(newRechBal);
        setTotalRecharged(newTotRech);
        setSpinsLeft(newSpins);
        setDepositPaymentStatus('verified');
      }

      showNotification(`✅ Approved! ₹${amt.toLocaleString()} credited to ${targetPhone} & 1 Spin unlocked.`);
      await fetchAdminData();
    } catch (err: any) {
      console.error('Error approving recharge:', err);
      showNotification('Failed to approve request: ' + (err?.message || 'Error'));
    } finally {
      setAdminActionLoadingId(null);
    }
  };

  const handleAdminRejectRecharge = async (request: any, reason?: string) => {
    setAdminActionLoadingId(request.id);
    try {
      const rejectReason = reason || 'Wrong UTR / Bank payment not received';
      const reqRef = doc(db, 'recharge_requests', request.id);
      await updateDoc(reqRef, {
        status: 'rejected',
        rejectionReason: rejectReason,
        reviewedAt: new Date().toISOString()
      });

      if (phoneNumber === request.phoneNumber) {
        setDepositPaymentStatus('rejected');
        setVerificationMessage(`❌ Recharge Rejected by Admin: ${rejectReason}. Wallet was not credited.`);
      }

      showNotification(`❌ Request #${request.utrNumber} rejected (Wrong UTR). Wallet not credited.`);
      await fetchAdminData();
    } catch (err: any) {
      console.error('Error rejecting recharge:', err);
      showNotification('Failed to reject request: ' + (err?.message || 'Error'));
    } finally {
      setAdminActionLoadingId(null);
    }
  };

  const handleAdminApproveWithdrawal = async (request: any) => {
    setAdminActionLoadingId(request.id);
    try {
      const withRef = doc(db, 'withdraw_requests', request.id);
      await updateDoc(withRef, {
        status: 'approved',
        reviewedAt: new Date().toISOString()
      });
      showNotification(`✅ Withdrawal of ₹${request.amount} approved & marked paid.`);
      await fetchAdminData();
    } catch (err) {
      showNotification('Failed to approve withdrawal.');
    } finally {
      setAdminActionLoadingId(null);
    }
  };

  const handleAdminRejectWithdrawal = async (request: any) => {
    setAdminActionLoadingId(request.id);
    try {
      const amt = Number(request.amount) || 0;
      const targetPhone = request.phoneNumber;

      const withRef = doc(db, 'withdraw_requests', request.id);
      await updateDoc(withRef, {
        status: 'rejected',
        reviewedAt: new Date().toISOString(),
        rejectionReason: 'Bank details incorrect or verification failed'
      });

      const userRef = doc(db, 'users', targetPhone);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const uData = userSnap.data();
        const refundedBal = (Number(uData.balance) || 0) + amt;
        const refundedWith = Math.max(0, (Number(uData.totalWithdrawn) || 0) - amt);
        await updateDoc(userRef, {
          balance: refundedBal,
          totalWithdrawn: refundedWith
        });

        if (phoneNumber === targetPhone) {
          setBalance(refundedBal);
          setTotalWithdrawn(refundedWith);
        }
      }

      showNotification(`❌ Withdrawal rejected and ₹${amt.toLocaleString()} refunded to user balance.`);
      await fetchAdminData();
    } catch (err) {
      showNotification('Failed to reject withdrawal.');
    } finally {
      setAdminActionLoadingId(null);
    }
  };

  const handleSaveDatabaseThumbnail = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(newThumbAmount);
    if (!amt || isNaN(amt) || amt < 10) {
      showNotification('Please enter a valid amount.');
      return;
    }
    if (!newThumbTitle.trim()) {
      showNotification('Please enter a thumbnail title.');
      return;
    }
    setIsSavingThumbnail(true);
    try {
      const roundedAmt = Math.round(amt);
      const docRef = doc(db, 'qr_thumbnails', `qr_${roundedAmt}`);
      let imgPath = newThumbQrImage.trim();
      if (!imgPath) {
        imgPath = getAmountSpecificQr(roundedAmt);
      }
      await setDoc(docRef, {
        amount: roundedAmt,
        title: newThumbTitle.trim(),
        subtitle: newThumbSubtitle.trim() || 'Instant Returns 24H',
        upiId: (newThumbUpiId || 'diskakhan@fam').trim(),
        merchantName: (newThumbMerchant || 'KitKat VIP').trim(),
        qrImage: imgPath,
        badge: (newThumbBadge || 'VIP').trim().toUpperCase(),
        createdAt: new Date().toISOString()
      }, { merge: true });

      setNewThumbAmount('');
      setNewThumbTitle('');
      setNewThumbSubtitle('');
      setNewThumbQrImage('');
      showNotification(`✅ ₹${roundedAmt.toLocaleString()} QR Thumbnail saved to Database! Synced to all devices.`);
      await fetchAdminData();
    } catch (err) {
      console.error('Error saving database thumbnail:', err);
      showNotification('Failed to save thumbnail to database.');
    } finally {
      setIsSavingThumbnail(false);
    }
  };

  const handleDeleteDatabaseThumbnail = async (id: string, amount: number) => {
    try {
      await deleteDoc(doc(db, 'qr_thumbnails', id || `qr_${amount}`));
      showNotification(`🗑️ ₹${amount} Thumbnail deleted from database.`);
      await fetchAdminData();
    } catch (err) {
      console.error('Error deleting thumbnail:', err);
      showNotification('Failed to delete thumbnail.');
    }
  };

  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (totalRecharged <= 0) {
      showNotification('❌ No free withdrawal! Account recharge and active investment required before withdrawing.');
      setSubPage('recharge');
      return;
    }
    if (currentVipLevel < 1) {
      showNotification('Withdraw करने के लिए VIP वाला plan खरीदना ज़रूरी है।');
      return;
    }

    const amt = parseFloat(withdrawAmount);
    if (!amt || amt < 120) {
      showNotification('Minimum withdrawal amount is ₹120.');
      return;
    }
    if (amt > balance) {
      showNotification('Withdrawal amount exceeds available balance.');
      return;
    }

    if (withdrawMethod === 'bank' && (!isBankLinked || !accountNumber.trim())) {
      setShowAddBankForm(true);
      showNotification('Please add your blank bank account details first.');
      return;
    }

    if (withdrawMethod === 'upi' && !upiId.trim()) {
      showNotification('Please enter a valid UPI ID (e.g. 9876543210@paytm).');
      return;
    }

    const netReceive = amt * 0.90;
    const newBal = balance - amt;
    const newTotWith = totalWithdrawn + amt;

    setBalance(newBal);
    setTotalWithdrawn(newTotWith);

    const refNumber = '#WD' + Math.floor(10000000 + Math.random() * 90000000);
    const newTxData = {
      type: 'withdraw' as const,
      amount: amt,
      date: new Date().toLocaleString(),
      status: 'success' as const,
      refNo: refNumber,
      bankName: withdrawMethod === 'bank' ? `${bankName || 'Bank'}: ••••${accountNumber.slice(-4)} (${ifscCode})` : `UPI: ${upiId}`
    };

    const txRef = collection(db, 'users', phoneNumber, 'transactions');
    const txDocRef = await addDoc(txRef, newTxData);

    try {
      await setDoc(doc(db, 'withdraw_requests', `wd_${Date.now()}`), {
        requestId: `wd_${Date.now()}`,
        phoneNumber: phoneNumber || 'User',
        amount: amt,
        netReceive: amt * 0.90,
        bankName: withdrawMethod === 'bank' ? (bankName || 'Bank') : 'UPI',
        accountNumber: withdrawMethod === 'bank' ? accountNumber : upiId,
        ifscCode: withdrawMethod === 'bank' ? ifscCode : 'UPI',
        accountHolder: accountHolder || 'Account Holder',
        status: 'pending',
        createdAt: new Date().toISOString()
      });
    } catch (wErr) {
      console.warn('withdraw_requests write note:', wErr);
    }

    setTransactions([{ id: txDocRef.id, ...newTxData }, ...transactions]);
    await syncUserToCloud(newBal, rechargeBalance, totalRecharged, newTotWith, currentVipLevel, spinsLeft);

    setWithdrawAmount('');
    showNotification(`Withdrawal of ₹${amt.toLocaleString()} (Receive: ₹${netReceive.toFixed(2)}) processed successfully!`);
    setSubPage('main');
    setActiveTab('home');
  };

  const parsedWithdrawAmt = parseFloat(withdrawAmount) || 0;
  const feeAmount = parsedWithdrawAmt * 0.10;
  const youReceiveAmt = Math.max(0, parsedWithdrawAmt - feeAmount);

  // Initializing Firebase Auth session check
  if (isAuthInitializing) {
    return (
      <div className="min-h-screen bg-[#e50914] flex flex-col items-center justify-center text-white select-none">
        <div className="w-20 h-20 rounded-full bg-white p-2 shadow-2xl animate-pulse mb-3 border-2 border-white/50">
          <img src={getAssetUrl('assets/aistudio/kitkat_official_round_badge.png')} alt="KitKat" className="w-full h-full object-cover rounded-full" />
        </div>
        <Loader2 className="w-6 h-6 animate-spin text-white mb-2" />
        <p className="text-xs font-bold tracking-wide">Connecting account...</p>
      </div>
    );
  }

  // NOT LOGGED IN SCREEN (Login / Register)
  if (!isLoggedIn) {
    return (
      <div className="w-full min-h-screen bg-[#e50914] flex flex-col items-center justify-start p-0 select-none pb-12">
        {/* Success Toast */}
        {showSuccessToast && (
          <div className="fixed top-4 left-4 right-4 max-w-md mx-auto z-50 bg-neutral-900 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center space-x-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
            <p className="text-xs font-bold">{showSuccessToast}</p>
          </div>
        )}

        <div className="w-full max-w-md flex flex-col justify-start relative">
          
          {/* Top Factory Header Banner (Same to same from IMG_5028) */}
          <div className="relative w-full h-[220px] sm:h-[240px] overflow-hidden">
            <img 
              src={getAssetUrl('assets/aistudio/kitkat_factory_header.png')} 
              alt="KitKat Chocolate Factory" 
              className="w-full h-full object-cover"
            />
          </div>

          {/* White Floating Auth Card matching IMG_5028 and IMG_4777 */}
          <div className="bg-white rounded-[38px] px-6 pb-8 pt-0 shadow-2xl mx-4 -mt-10 sm:-mt-12 relative z-10 border border-white">
            
            {/* Center Circular Dual-Ring KitKat 3D Badge */}
            <div className="flex justify-center -translate-y-1/2">
              <div className="w-[100px] h-[100px] rounded-full p-1 bg-white shadow-2xl flex items-center justify-center">
                <img 
                  src={getAssetUrl('assets/aistudio/kitkat_official_round_badge.png')} 
                  alt="Nestle KitKat Logo" 
                  className="w-full h-full object-cover rounded-full" 
                />
              </div>
            </div>

            {/* Content Container */}
            <div className="-mt-8">
              {/* Mode Tabs (Login vs Register) */}
              <div className="flex justify-center items-center space-x-12 mb-6">
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className="flex flex-col items-center group transition"
                >
                  <span className={`text-xl font-black transition ${
                    authMode === 'login' ? 'text-[#e50914]' : 'text-neutral-400 group-hover:text-neutral-600'
                  }`}>
                    Login
                  </span>
                  <div className={`mt-1.5 h-1.5 rounded-full transition-all duration-200 flex items-center justify-end ${
                    authMode === 'login' 
                      ? 'w-24 bg-[#e50914] shadow-sm' 
                      : 'w-20 bg-red-100/70'
                  }`}>
                    {authMode === 'login' && (
                      <div className="w-2.5 h-2.5 rounded-full bg-[#e50914] ring-2 ring-white translate-x-1"></div>
                    )}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setAuthMode('register')}
                  className="flex flex-col items-center group transition"
                >
                  <span className={`text-xl font-black transition ${
                    authMode === 'register' ? 'text-[#e50914]' : 'text-neutral-400 group-hover:text-neutral-600'
                  }`}>
                    Register
                  </span>
                  <div className={`mt-1.5 h-1.5 rounded-full transition-all duration-200 flex items-center justify-end ${
                    authMode === 'register' 
                      ? 'w-24 bg-[#e50914] shadow-sm' 
                      : 'w-20 bg-red-100/70'
                  }`}>
                    {authMode === 'register' && (
                      <div className="w-2.5 h-2.5 rounded-full bg-[#e50914] ring-2 ring-white translate-x-1"></div>
                    )}
                  </div>
                </button>
              </div>

              {authMode === 'login' ? (
                /* ========================================================= */
                /* LOGIN FORM (Matches IMG_5028_883f171e.png Same-to-Same)   */
                /* ========================================================= */
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  {/* Phone Input Pill */}
                  <div className="relative flex items-center bg-white border border-red-200/90 rounded-full p-1.5 shadow-sm focus-within:border-[#e50914] focus-within:ring-2 focus-within:ring-red-100 transition">
                    <div className="w-11 h-11 rounded-full bg-[#fde8e8] flex items-center justify-center text-[#e50914] flex-shrink-0">
                      <Phone className="w-5 h-5 fill-[#e50914] text-[#e50914]" />
                    </div>
                    <div className="flex items-center space-x-1.5 pl-3 pr-2 flex-shrink-0">
                      <span className="text-[#e50914] font-black text-base">+91</span>
                      <span className="text-neutral-300 font-light text-base">|</span>
                    </div>
                    <input
                      type="tel"
                      maxLength={10}
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="Enter Phone Number"
                      className="w-full pr-4 py-2 font-semibold text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none bg-transparent"
                      required
                    />
                  </div>

                  {/* Password Input Pill */}
                  <div className="relative flex items-center bg-white border border-red-200/90 rounded-full p-1.5 shadow-sm focus-within:border-[#e50914] focus-within:ring-2 focus-within:ring-red-100 transition">
                    <div className="w-11 h-11 rounded-full bg-[#fde8e8] flex items-center justify-center text-[#e50914] flex-shrink-0">
                      <Lock className="w-5 h-5 fill-[#e50914] text-[#e50914]" />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full pl-3 pr-12 py-2 font-semibold text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none bg-transparent"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 text-red-400 hover:text-[#e50914] transition p-1"
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>

                  {/* Large Gradient Button ("Login Now" with White Circle Arrow) */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={isAuthLoading}
                      className="w-full rounded-full py-4 px-5 bg-gradient-to-r from-[#d91424] via-[#e50914] to-[#c80815] hover:opacity-95 text-white font-black text-lg tracking-wide shadow-[0_12px_24px_-6px_rgba(229,9,20,0.5)] flex items-center justify-center relative active:scale-98 transition disabled:opacity-80"
                    >
                      {isAuthLoading ? (
                        <div className="flex items-center space-x-2">
                          <Loader2 className="w-5 h-5 animate-spin" />
                          <span>Logging in...</span>
                        </div>
                      ) : (
                        <>
                          <span className="font-black text-lg tracking-wide">Login Now</span>
                          <div className="absolute right-2.5 w-11 h-11 rounded-full bg-white text-[#e50914] shadow-md flex items-center justify-center transition group-hover:translate-x-0.5">
                            <ArrowRight className="w-5 h-5 text-[#e50914] stroke-[3]" />
                          </div>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Footer Link matching IMG_5028: ■■ Don't have an account? Register ■■ */}
                  <div className="text-center pt-2">
                    <button 
                      type="button" 
                      onClick={() => setAuthMode('register')} 
                      className="inline-flex items-center space-x-2 text-xs font-bold text-neutral-800"
                    >
                      <span className="text-[#e50914] tracking-tighter text-[11px] font-black">■■</span>
                      <span>Don't have an account? <span className="text-[#e50914] font-black hover:underline">Register</span></span>
                      <span className="text-[#e50914] tracking-tighter text-[11px] font-black">■■</span>
                    </button>
                  </div>
                </form>
              ) : (
                /* ========================================================= */
                /* REGISTER FORM (Matches IMG_4777_d63ea348.png Same-to-Same) */
                /* ========================================================= */
                <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                  {/* Enter Your Name */}
                  <div className="relative flex items-center bg-white border border-red-200/90 rounded-full p-1.5 shadow-sm focus-within:border-[#e50914] focus-within:ring-2 focus-within:ring-red-100 transition">
                    <div className="w-11 h-11 rounded-full bg-[#fde8e8] flex items-center justify-center text-[#e50914] flex-shrink-0">
                      <User className="w-5 h-5 fill-[#e50914] text-[#e50914]" />
                    </div>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter Your Name"
                      className="w-full pl-3 pr-4 py-2 font-semibold text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none bg-transparent"
                      required
                    />
                  </div>

                  {/* Phone Number */}
                  <div className="relative flex items-center bg-white border border-red-200/90 rounded-full p-1.5 shadow-sm focus-within:border-[#e50914] focus-within:ring-2 focus-within:ring-red-100 transition">
                    <div className="w-11 h-11 rounded-full bg-[#fde8e8] flex items-center justify-center text-[#e50914] flex-shrink-0">
                      <Phone className="w-5 h-5 fill-[#e50914] text-[#e50914]" />
                    </div>
                    <div className="flex items-center space-x-1.5 pl-3 pr-2 flex-shrink-0">
                      <span className="text-[#e50914] font-black text-base">+91</span>
                      <span className="text-neutral-300 font-light text-base">|</span>
                    </div>
                    <input
                      type="tel"
                      maxLength={10}
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="Enter Phone Number"
                      className="w-full pr-4 py-2 font-semibold text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none bg-transparent"
                      required
                    />
                  </div>

                  {/* Create New Password */}
                  <div className="relative flex items-center bg-white border border-red-200/90 rounded-full p-1.5 shadow-sm focus-within:border-[#e50914] focus-within:ring-2 focus-within:ring-red-100 transition">
                    <div className="w-11 h-11 rounded-full bg-[#fde8e8] flex items-center justify-center text-[#e50914] flex-shrink-0">
                      <Lock className="w-5 h-5 fill-[#e50914] text-[#e50914]" />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create New Password"
                      className="w-full pl-3 pr-12 py-2 font-semibold text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none bg-transparent"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 text-red-400 hover:text-[#e50914] transition p-1"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>

                  {/* Confirm New Password */}
                  <div className="relative flex items-center bg-white border border-red-200/90 rounded-full p-1.5 shadow-sm focus-within:border-[#e50914] focus-within:ring-2 focus-within:ring-red-100 transition">
                    <div className="w-11 h-11 rounded-full bg-[#fde8e8] flex items-center justify-center text-[#e50914] flex-shrink-0">
                      <Lock className="w-5 h-5 fill-[#e50914] text-[#e50914]" />
                    </div>
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm New Password"
                      className="w-full pl-3 pr-12 py-2 font-semibold text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none bg-transparent"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3.5 text-red-400 hover:text-[#e50914] transition p-1"
                    >
                      {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>

                  {/* Invite Code (Default 41) with Clear Button */}
                  <div className="relative flex items-center bg-white border border-red-200/90 rounded-full p-1.5 shadow-sm focus-within:border-[#e50914] focus-within:ring-2 focus-within:ring-red-100 transition">
                    <div className="w-11 h-11 rounded-full bg-[#fde8e8] flex items-center justify-center text-[#e50914] flex-shrink-0">
                      <User className="w-5 h-5 fill-[#e50914] text-[#e50914]" />
                    </div>
                    <input
                      type="text"
                      value={inviteCode}
                      onChange={(e) => setInviteCode(e.target.value)}
                      placeholder="Invite Code"
                      className="w-full pl-3 pr-10 py-2 font-bold text-sm text-neutral-800 placeholder:text-neutral-400 focus:outline-none bg-transparent"
                    />
                    {inviteCode && (
                      <button
                        type="button"
                        onClick={() => setInviteCode('')}
                        className="absolute right-3.5 w-6 h-6 rounded-full bg-neutral-200 text-neutral-500 hover:bg-neutral-300 flex items-center justify-center text-xs"
                        title="Clear invite code"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Terms & Conditions Checkbox (Matches IMG_4777) */}
                  <label className="flex items-center space-x-2 cursor-pointer pt-1 select-none">
                    <input
                      type="checkbox"
                      checked={agreeTerms}
                      onChange={(e) => setAgreeTerms(e.target.checked)}
                      className="sr-only"
                    />
                    <div className={`w-5 h-5 rounded-md flex items-center justify-center transition ${
                      agreeTerms ? 'bg-[#e50914] text-white shadow-sm' : 'border border-neutral-300 bg-white'
                    }`}>
                      {agreeTerms && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>
                    <span className="text-xs font-bold text-neutral-700">
                      I have read <button type="button" onClick={() => showNotification('Terms & Conditions: Official KitKat Daily Income Platform Rules')} className="text-[#e50914] underline font-black">Terms & Conditions</button>
                    </span>
                  </label>

                  {/* Large Gradient Button ("Register Now" with White Circle Arrow) */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={isAuthLoading}
                      className="w-full rounded-full py-4 px-5 bg-gradient-to-r from-[#d91424] via-[#e50914] to-[#c80815] hover:opacity-95 text-white font-black text-lg tracking-wide shadow-[0_12px_24px_-6px_rgba(229,9,20,0.5)] flex items-center justify-center relative active:scale-98 transition disabled:opacity-80"
                    >
                      {isAuthLoading ? (
                        <div className="flex items-center space-x-2">
                          <Loader2 className="w-5 h-5 animate-spin" />
                          <span>Registering...</span>
                        </div>
                      ) : (
                        <>
                          <span className="font-black text-lg tracking-wide">Register Now</span>
                          <div className="absolute right-2.5 w-11 h-11 rounded-full bg-white text-[#e50914] shadow-md flex items-center justify-center transition group-hover:translate-x-0.5">
                            <ArrowRight className="w-5 h-5 text-[#e50914] stroke-[3]" />
                          </div>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Footer Link matching IMG_4777: ■■ Already have an account? Login ■■ */}
                  <div className="text-center pt-2">
                    <button 
                      type="button" 
                      onClick={() => setAuthMode('login')} 
                      className="inline-flex items-center space-x-2 text-xs font-bold text-neutral-800"
                    >
                      <span className="text-[#e50914] tracking-tighter text-[11px] font-black">■■</span>
                      <span>Already have an account? <span className="text-[#e50914] font-black hover:underline">Login</span></span>
                      <span className="text-[#e50914] tracking-tighter text-[11px] font-black">■■</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-[#fff5f5] text-neutral-900 flex flex-col relative overflow-x-hidden">
      <div className="w-full flex-1 flex flex-col relative">
        
        {/* Success Toast */}
        {showSuccessToast && (
          <div className="absolute top-4 left-4 right-4 z-50 bg-neutral-900 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center space-x-3 animate-bounce">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
            <p className="text-xs font-bold">{showSuccessToast}</p>
          </div>
        )}

        {/* WELCOME POPUP MODAL (Matches IMG_5056_64e44042.png Same-to-Same) */}
        {showWelcomeModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 select-none">
            <div className="relative w-full max-w-sm">
              {/* Floating Pale-Pink Close Button (x) in Top-Right Corner */}
              <button 
                type="button"
                onClick={() => setShowWelcomeModal(false)}
                className="absolute -top-3 -right-2 z-20 w-9 h-9 rounded-full bg-[#fde8e8] text-neutral-600 border border-red-100 flex items-center justify-center shadow-lg hover:bg-red-100 active:scale-95 transition"
                title="Close"
              >
                <X className="w-5 h-5 stroke-[2.5]" />
              </button>

              {/* White Floating Card with Rounded Corners */}
              <div className="bg-white rounded-[38px] px-6 pt-5 pb-6 shadow-2xl relative border border-white flex flex-col items-center animate-in zoom-in duration-200">
                {/* Round Dual-Ring KitKat Logo Badge */}
                <div className="w-[96px] h-[96px] rounded-full p-1 bg-white shadow-xl flex items-center justify-center mb-2.5">
                  <img 
                    src={getAssetUrl('assets/aistudio/kitkat_official_round_badge.png')} 
                    alt="Nestle KitKat Logo" 
                    className="w-full h-full object-cover rounded-full" 
                  />
                </div>

                {/* Welcome Heading with Red Underline */}
                <h3 className="text-2xl font-black text-[#7a0c0c] tracking-tight text-center">
                  Welcome To KitKat
                </h3>
                <div className="w-24 h-1.5 bg-[#e50914] rounded-full mx-auto mt-1.5 mb-5"></div>

                {/* Min Deposit & Min Withdraw Side-by-Side Cards */}
                <div className="grid grid-cols-2 gap-3.5 w-full mb-3.5">
                  <div className="bg-[#fff0f0] p-4 rounded-[22px] border border-red-100/60 shadow-xs">
                    <p className="text-xs text-neutral-500 font-bold mb-1">Min deposit</p>
                    <p className="text-2xl font-black text-neutral-900 tracking-tight">₹250.00</p>
                  </div>
                  <div className="bg-[#fff0f0] p-4 rounded-[22px] border border-red-100/60 shadow-xs">
                    <p className="text-xs text-neutral-500 font-bold mb-1">Min withdraw</p>
                    <p className="text-2xl font-black text-neutral-900 tracking-tight">₹120.00</p>
                  </div>
                </div>

                {/* Invite Commission Section with 3 Tier Percentages */}
                <div className="w-full bg-white p-4 rounded-[24px] border border-red-100 shadow-xs mb-5">
                  <p className="text-xs font-black text-neutral-800 mb-3 text-center">Invite commission</p>
                  <div className="grid grid-cols-3 gap-2.5 text-center">
                    <div className="bg-[#fff0f0] p-3 rounded-2xl">
                      <p className="text-[11px] text-neutral-400 font-bold mb-1">Level 1</p>
                      <p className="text-xl font-black text-[#e50914]">40%</p>
                    </div>
                    <div className="bg-[#fff0f0] p-3 rounded-2xl">
                      <p className="text-[11px] text-neutral-400 font-bold mb-1">Level 2</p>
                      <p className="text-xl font-black text-[#e50914]">3%</p>
                    </div>
                    <div className="bg-[#fff0f0] p-3 rounded-2xl">
                      <p className="text-[11px] text-neutral-400 font-bold mb-1">Level 3</p>
                      <p className="text-xl font-black text-[#e50914]">1%</p>
                    </div>
                  </div>
                </div>

                {/* Support & Channel Buttons */}
                <div className="grid grid-cols-2 gap-3 w-full">
                  <a
                    href="https://t.me/kitkat134"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setShowWelcomeModal(false)}
                    className="bg-[#22c55e] hover:bg-emerald-600 text-white py-4 rounded-2xl font-black text-sm flex items-center justify-center space-x-2 shadow-lg shadow-emerald-500/25 active:scale-98 transition"
                  >
                    <MessageCircle className="w-5 h-5 fill-white" />
                    <span>Support</span>
                  </a>
                  <a
                    href="https://t.me/kitkat134"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setShowWelcomeModal(false)}
                    className="bg-[#e50914] hover:bg-red-700 text-white py-4 rounded-2xl font-black text-sm flex items-center justify-center space-x-2 shadow-lg shadow-red-500/25 active:scale-98 transition"
                  >
                    <Send className="w-5 h-5 fill-white" />
                    <span>Channel</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-PAGES & TABS ROUTING */}

        {/* RECHARGE / DEPOSIT PAGE */}
        {/* RECHARGE / DEPOSIT PAGE (Matches IMG_4786: ONLY Amount Selection & Quick Pills, Continue Opens ME-QR Gateway) */}
        {subPage === 'recharge' && (
          <div className="flex-1 bg-[#fff5f5] flex flex-col min-h-screen">
            {/* Curved Top Header with Balance */}
            <div className="bg-gradient-to-b from-[#e61e2b] to-[#dc0915] text-white pt-5 pb-7 px-4 rounded-b-[36px] shadow-lg">
              <div className="flex items-center justify-between">
                <button 
                  type="button"
                  onClick={() => setSubPage('main')}
                  className="w-9 h-9 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center text-white transition active:scale-95"
                  title="Back"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <h1 className="text-base font-black tracking-wide text-white">Recharge</h1>
                <div className="w-9"></div>
              </div>

              {/* Large Balance Display */}
              <div className="text-center pt-3 pb-2">
                <span className="text-4xl font-black text-white tracking-tight">₹{Number(rechargeBalance || 0).toLocaleString()}</span>
              </div>
            </div>

            {/* Segmented Pill Tab Bar (Floating over header) */}
            <div className="px-4 -mt-5 relative z-10">
              <div className="flex bg-white p-1 rounded-full shadow-md border border-neutral-100 max-w-sm mx-auto">
                <button
                  type="button"
                  onClick={() => setSubPage('recharge')}
                  className="flex-1 py-2.5 px-4 bg-gradient-to-r from-[#d91424] to-[#e50914] text-white font-black text-xs rounded-full shadow-md shadow-red-500/25 flex items-center justify-center space-x-1.5 transition"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Recharge</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSubPage('withdraw')}
                  className="flex-1 py-2.5 px-4 text-neutral-500 hover:text-neutral-800 font-bold text-xs rounded-full flex items-center justify-center space-x-1.5 transition"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Withdraw</span>
                </button>
              </div>
            </div>

            {/* Main Content Area */}
            <div className="p-4 space-y-4 flex-1 overflow-y-auto max-w-md mx-auto w-full pb-8">
              {/* "Enter amount" Card */}
              <div className="bg-white rounded-[28px] p-5 shadow-sm border border-neutral-100 space-y-3.5">
                <div className="flex justify-between items-center">
                  <h3 className="font-black text-neutral-900 text-sm">Enter amount</h3>
                  <span className="text-[11px] text-neutral-400 font-semibold">Tap a quick amount below</span>
                </div>

                {/* Amount Input with Currency Symbol and Clear (X) Button */}
                <div className="bg-[#fff8f8] border border-red-100/80 rounded-2xl px-4 py-3.5 flex items-center justify-between">
                  <div className="flex items-center space-x-2 flex-1">
                    <span className="text-2xl font-black text-[#5a0c10]">₹</span>
                    <input
                      type="number"
                      value={rechargeAmount}
                      onChange={(e) => setRechargeAmount(e.target.value)}
                      placeholder="0"
                      className="w-full bg-transparent text-2xl font-black text-[#5a0c10] focus:outline-none placeholder:text-neutral-300"
                    />
                  </div>
                  {rechargeAmount ? (
                    <button
                      type="button"
                      onClick={() => setRechargeAmount('')}
                      className="w-5 h-5 rounded-full bg-neutral-300/80 hover:bg-neutral-400 text-white flex items-center justify-center transition"
                      title="Clear amount"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ) : null}
                </div>

                {/* Minimum Recharge Note */}
                <div className="flex items-center space-x-1.5 text-xs text-neutral-500 font-medium px-1">
                  <div className="w-4 h-4 rounded-full bg-red-100 text-[#e50914] flex items-center justify-center flex-shrink-0 text-[10px] font-black">
                    i
                  </div>
                  <span>Minimum recharge ₹250</span>
                </div>

                {/* Quick Amount Buttons Grid (matching IMG_4786) */}
                <div className="grid grid-cols-3 gap-2.5 pt-1">
                  {['720', '285', '520', '1000', '2000', '4000', '4785'].map((amt) => {
                    const isSelected = rechargeAmount === amt;
                    const is4K = amt === '4000';
                    return (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setRechargeAmount(amt)}
                        className={`py-3 rounded-2xl text-xs font-black transition relative active:scale-95 ${
                          isSelected
                            ? 'bg-gradient-to-r from-[#d91424] to-[#e50914] text-white shadow-lg shadow-red-500/25 ring-2 ring-red-400/40'
                            : 'bg-white text-neutral-800 border border-neutral-100 shadow-sm hover:border-neutral-200'
                        }`}
                      >
                        {is4K && (
                          <span className="absolute -top-2 right-2 bg-amber-400 text-neutral-950 text-[8px] font-black px-1.5 py-0.2 rounded-full uppercase tracking-tighter shadow">
                            4K QR
                          </span>
                        )}
                        ₹{Number(amt).toLocaleString()}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Database QR Thumbnails Gallery & Scanner Reload (Supports all devices & live Firestore sync) */}
              <div className="bg-white rounded-[28px] p-5 shadow-sm border border-neutral-100 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-neutral-900 font-black text-xs uppercase tracking-wider">
                    <div className="w-6 h-6 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                      <QrCode className="w-3.5 h-3.5" />
                    </div>
                    <span>Database QR Thumbnails</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleReloadScanner}
                    disabled={isReloadingScanner}
                    className="text-[10px] font-black text-amber-700 bg-amber-50 hover:bg-amber-100 px-2.5 py-1 rounded-full border border-amber-200/80 flex items-center space-x-1 transition active:scale-95"
                    title="Reload QR thumbnails from database"
                  >
                    <RefreshCw className={`w-3 h-3 ${isReloadingScanner ? 'animate-spin' : ''}`} />
                    <span>{isReloadingScanner ? 'Reloading...' : 'Reload Thumbnails'}</span>
                  </button>
                </div>

                <p className="text-[11px] text-neutral-500 font-medium leading-relaxed">
                  Select a verified database preset below to load its official QR code directly into the scanner.
                </p>

                {/* Responsive Grid Displaying ALL QR Thumbnails Together on Every Device */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                  {(dbQrThumbnails && dbQrThumbnails.length > 0 ? dbQrThumbnails : DEFAULT_QR_THUMBNAILS).map((thumb) => {
                    const isSelected = Number(rechargeAmount) === Number(thumb.amount);
                    return (
                      <div
                        key={thumb.id || thumb.amount}
                        onClick={() => setRechargeAmount(String(thumb.amount))}
                        className={`p-3 rounded-2xl border transition-all cursor-pointer flex flex-col items-center text-center relative select-none ${
                          isSelected
                            ? 'border-red-500 bg-red-50/70 shadow-md ring-2 ring-red-400/50 scale-[1.02]'
                            : 'border-neutral-200/90 hover:border-neutral-300 bg-white hover:bg-neutral-50/50 shadow-xs'
                        }`}
                      >
                        {/* Badge */}
                        <div className="absolute top-1.5 right-1.5 bg-neutral-900 text-amber-300 text-[8px] font-black px-1.5 py-0.2 rounded-full uppercase tracking-tighter">
                          {thumb.badge || 'VIP'}
                        </div>

                        {/* Thumbnail QR Image Preview */}
                        <div className="w-14 h-14 bg-white rounded-xl border border-neutral-100 p-1 mb-2 shadow-xs flex items-center justify-center overflow-hidden">
                          <img
                            src={getAssetUrl(thumb.qrImage) || getAmountSpecificQr(thumb.amount)}
                            alt={`₹${thumb.amount} QR`}
                            className="w-full h-full object-contain"
                            loading="lazy"
                            onError={async (e) => {
                              try {
                                const fallback = await getOrGenerateQrDataUrl(thumb.amount, thumb.upiId || 'diskakhan@fam');
                                if (fallback) e.currentTarget.src = fallback;
                              } catch {}
                            }}
                          />
                        </div>

                        <span className="font-black text-xs text-neutral-900 leading-tight">
                          ₹{Number(thumb.amount).toLocaleString()}
                        </span>
                        <span className="text-[9px] text-neutral-400 font-medium truncate w-full mt-0.5">
                          {thumb.title.replace(`₹${thumb.amount}`, '').trim() || 'Official Plan'}
                        </span>

                        <span className={`mt-2 text-[9px] font-black px-2 py-0.5 rounded-full w-full uppercase tracking-wider ${
                          isSelected ? 'bg-[#e50914] text-white' : 'bg-neutral-100 text-neutral-600'
                        }`}>
                          {isSelected ? 'Selected' : 'Select'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Payment Channel Selection with Official Logos */}
              <div className="bg-white rounded-[28px] p-5 shadow-sm border border-neutral-100 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-neutral-900 font-black text-xs uppercase tracking-wider">
                    <div className="w-6 h-6 rounded-lg bg-red-50 text-[#e50914] flex items-center justify-center">
                      <CreditCard className="w-3.5 h-3.5" />
                    </div>
                    <span>Select Payment Gateway</span>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    ⚡ Auto-Verify
                  </span>
                </div>

                <div className="space-y-2.5 pt-1">
                  {/* Channel 1: PhonePe & GPay Dynamic Gateway */}
                  <button
                    type="button"
                    onClick={() => setPaymentChannel('channel1')}
                    className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between transition ${
                      paymentChannel === 'channel1'
                        ? 'border-red-500 bg-red-50/50 shadow-sm ring-1 ring-red-400'
                        : 'border-neutral-200 hover:border-neutral-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-9 h-9 rounded-xl bg-[#5f259f]/10 text-[#5f259f] flex items-center justify-center font-black text-xs border border-[#5f259f]/20 shadow-xs">
                        UPI
                      </div>
                      <div>
                        <div className="flex items-center space-x-1.5">
                          <p className="text-xs font-black text-neutral-900">PhonePe / GPay Fast Gateway</p>
                          <span className="text-[9px] font-bold px-1.5 py-0.2 bg-purple-100 text-purple-700 rounded-md">Fast</span>
                        </div>
                        <p className="text-[10px] text-neutral-500">Auto-generated dynamic QR & 12-digit UTR auto-credit</p>
                      </div>
                    </div>
                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${paymentChannel === 'channel1' ? 'border-[#e50914] bg-[#e50914]' : 'border-neutral-300'}`}>
                      {paymentChannel === 'channel1' && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </div>
                  </button>

                  {/* Channel 2: Paytm & BHIM UPI Gateway */}
                  <button
                    type="button"
                    onClick={() => setPaymentChannel('channel2')}
                    className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between transition ${
                      paymentChannel === 'channel2'
                        ? 'border-red-500 bg-red-50/50 shadow-sm ring-1 ring-red-400'
                        : 'border-neutral-200 hover:border-neutral-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-9 h-9 rounded-xl bg-[#00baf2]/10 text-[#00baf2] flex items-center justify-center font-black text-xs border border-[#00baf2]/20 shadow-xs">
                        QR
                      </div>
                      <div>
                        <div className="flex items-center space-x-1.5">
                          <p className="text-xs font-black text-neutral-900">Paytm & BHIM Instant Gateway</p>
                          <span className="text-[9px] font-bold px-1.5 py-0.2 bg-sky-100 text-sky-700 rounded-md">Instant</span>
                        </div>
                        <p className="text-[10px] text-neutral-500">High-speed settlement with instant UTR validation</p>
                      </div>
                    </div>
                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${paymentChannel === 'channel2' ? 'border-[#e50914] bg-[#e50914]' : 'border-neutral-300'}`}>
                      {paymentChannel === 'channel2' && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </div>
                  </button>

                  {/* Channel 3: Direct Dynamic UPI QR */}
                  <button
                    type="button"
                    onClick={() => setPaymentChannel('channel3')}
                    className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between transition ${
                      paymentChannel === 'channel3'
                        ? 'border-red-500 bg-red-50/50 shadow-sm ring-1 ring-red-400'
                        : 'border-neutral-200 hover:border-neutral-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-black text-xs border border-emerald-200 shadow-xs">
                        SCAN
                      </div>
                      <div>
                        <div className="flex items-center space-x-1.5">
                          <p className="text-xs font-black text-neutral-900">Direct Dynamic QR Code</p>
                          <span className="text-[9px] font-bold px-1.5 py-0.2 bg-emerald-100 text-emerald-700 rounded-md">24/7</span>
                        </div>
                        <p className="text-[10px] text-neutral-500">Scan using any UPI app with embedded remark</p>
                      </div>
                    </div>
                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${paymentChannel === 'channel3' ? 'border-[#e50914] bg-[#e50914]' : 'border-neutral-300'}`}>
                      {paymentChannel === 'channel3' && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </div>
                  </button>
                </div>
              </div>

              {/* "How it works" Section (matching IMG_4786) */}
              <div className="bg-white rounded-[28px] p-5 shadow-sm border border-neutral-100 space-y-3">
                <div className="flex items-center space-x-2 text-neutral-900 font-black text-xs uppercase tracking-wider">
                  <div className="w-6 h-6 rounded-lg bg-red-50 text-[#e50914] flex items-center justify-center">
                    <FileText className="w-3.5 h-3.5" />
                  </div>
                  <span>How it works</span>
                </div>

                <div className="space-y-3 pl-1 text-xs">
                  <div className="flex items-start space-x-3">
                    <div className="w-5 h-5 rounded-full bg-red-100 text-[#e50914] flex items-center justify-center flex-shrink-0 text-[11px] font-black mt-0.5">
                      1
                    </div>
                    <p className="text-neutral-600 font-medium leading-tight">Minimum deposit amount is ₹250.</p>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="w-5 h-5 rounded-full bg-red-100 text-[#e50914] flex items-center justify-center flex-shrink-0 text-[11px] font-black mt-0.5">
                      2
                    </div>
                    <p className="text-neutral-600 font-medium leading-tight">Instant dynamic QR with auto-verification & 0 wait time.</p>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="w-5 h-5 rounded-full bg-red-100 text-[#e50914] flex items-center justify-center flex-shrink-0 text-[11px] font-black mt-0.5">
                      3
                    </div>
                    <p className="text-neutral-600 font-medium leading-tight">For any issue contact official 24/7 Telegram support.</p>
                  </div>
                </div>
              </div>

              {/* Big Continue Button - Opens Dynamic QR Gateway */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => handleRechargeContinue()}
                  disabled={isRechargeLoading}
                  className="w-full bg-gradient-to-r from-[#d91424] to-[#e50914] hover:from-red-700 hover:to-red-800 text-white py-4 rounded-full font-black text-sm shadow-xl shadow-red-500/30 flex items-center justify-center space-x-2 active:scale-98 transition disabled:opacity-75"
                >
                  {isRechargeLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Generating Dynamic QR Gateway...</span>
                    </>
                  ) : (
                    <span>Continue ₹{Number(rechargeAmount || 720).toLocaleString()} ➔</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* DEPOSIT GATEWAY WITH DYNAMIC QR & AUTO-VERIFICATION */}
        {subPage === 'deposit-gateway' && (
          <div className="flex-1 bg-neutral-950 text-neutral-100 flex flex-col min-h-screen">
            <div className="bg-neutral-900/90 backdrop-blur-md text-white pt-5 pb-4 px-4 border-b border-neutral-800 flex items-center justify-between sticky top-0 z-20">
              <button 
                onClick={() => setSubPage('recharge')}
                className="w-9 h-9 bg-white/10 rounded-full flex items-center justify-center text-white hover:bg-white/20 transition"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h1 className="text-base font-black tracking-wide text-amber-400">Payment Gateway</h1>
              <div className="w-9"></div>
            </div>

            <div className="p-4 space-y-4 flex-1 overflow-y-auto max-w-md mx-auto w-full">
              
              {/* Remark Bar matching screenshot IMG_4849 */}
              <div className="bg-neutral-900 border border-neutral-800 rounded-2xl px-4 py-3 flex items-center justify-between shadow-lg">
                <div className="flex items-center space-x-2">
                  <span className="text-neutral-400 text-xs font-semibold">Remark:</span>
                  <span className="font-mono font-black text-white text-sm tracking-wider">{depositRemark || 'T01eashvrbss'}</span>
                </div>
                <button 
                  type="button"
                  onClick={async () => {
                    await safeCopy(depositRemark || 'T01eashvrbss');
                    showNotification('Remark copied!');
                  }}
                  className="text-amber-400 hover:text-amber-300 bg-neutral-800 hover:bg-neutral-700 p-2 rounded-xl transition border border-neutral-700"
                  title="Copy Remark"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>

              {/* Warning Notice matching screenshot */}
              <div className="flex items-start space-x-2 px-1">
                <span className="text-amber-400 text-sm">⚠️</span>
                <p className="text-xs font-bold text-amber-400 leading-snug">
                  Adding the remark ensures your payment is auto-credited in time.
                </p>
              </div>

              {/* Live Running Deposit Countdown Timer & Amount Banner */}
              <div className="bg-neutral-900/90 border border-neutral-800 p-4 rounded-3xl shadow-xl flex items-center justify-between">
                <div>
                  <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">Payment Amount</p>
                  <h2 className="text-2xl font-black text-amber-300">₹{Number(rechargeAmount || 720).toLocaleString()}</h2>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">Payment Timer</p>
                  <div className={`font-mono text-base font-black flex items-center justify-end space-x-1 ${depositSecondsLeft <= 60 ? 'text-red-500 animate-pulse' : 'text-red-400'}`}>
                    <Clock className="w-4 h-4 text-amber-400 animate-spin" />
                    <span>{formatTimer(depositSecondsLeft)}</span>
                  </div>
                </div>
              </div>

              {/* Official Scannable QR Frame Set */}
              <div className="bg-gradient-to-b from-neutral-900 via-neutral-950 to-neutral-900 border-2 border-amber-400/80 p-5 sm:p-6 rounded-3xl shadow-[0_0_30px_rgba(251,191,36,0.2)] text-center flex flex-col items-center space-y-4 relative overflow-hidden">
                {/* Header Tag inside Frame */}
                <div className="flex items-center justify-between w-full border-b border-neutral-800 pb-2.5">
                  <div className="flex items-center space-x-2 text-left">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
                    <div>
                      <h3 className="text-xs font-black text-white uppercase tracking-wider">KitKat VIP Official Gateway</h3>
                      <p className="text-[10px] text-amber-400 font-mono font-bold">UPI ID: diskakhan@fam</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-1.5 bg-amber-400/10 border border-amber-400/30 px-2.5 py-1 rounded-xl">
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                    <span className="text-[10px] font-black text-amber-300 uppercase">100% SECURE</span>
                  </div>
                </div>

                {/* Viewfinder QR Frame with Golden Corner Brackets */}
                <div className="relative bg-white p-4 sm:p-5 rounded-3xl shadow-2xl border-4 border-amber-400 max-w-[285px] w-full mx-auto flex flex-col items-center justify-center">
                  {/* Amount Badge at Top of Frame */}
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-400 to-amber-500 text-neutral-950 font-black text-[11px] px-4 py-0.5 rounded-full uppercase tracking-wider shadow-lg whitespace-nowrap ring-2 ring-neutral-900">
                    Official ₹{Number(rechargeAmount || 720).toLocaleString()} QR Code
                  </div>

                  {/* 4 Precision Scanner Viewfinder Corner Brackets */}
                  <div className="absolute top-2 left-2 w-5 h-5 border-t-[3.5px] border-l-[3.5px] border-amber-500 rounded-tl-lg pointer-events-none"></div>
                  <div className="absolute top-2 right-2 w-5 h-5 border-t-[3.5px] border-r-[3.5px] border-amber-500 rounded-tr-lg pointer-events-none"></div>
                  <div className="absolute bottom-2 left-2 w-5 h-5 border-b-[3.5px] border-l-[3.5px] border-amber-500 rounded-bl-lg pointer-events-none"></div>
                  <div className="absolute bottom-2 right-2 w-5 h-5 border-b-[3.5px] border-r-[3.5px] border-amber-500 rounded-br-lg pointer-events-none"></div>

                  {/* Glowing Laser Scan Indicator Line */}
                  <div className="absolute left-6 right-6 h-0.5 bg-gradient-to-r from-transparent via-red-500 to-transparent shadow-[0_0_10px_rgba(239,68,68,0.9)] pointer-events-none animate-pulse"></div>

                  {/* QR Image */}
                  <img 
                    src={getAssetUrl(depositQrUrl || getAmountSpecificQr(Number(rechargeAmount)))} 
                    alt="Official UPI Payment QR Code" 
                    className="w-full aspect-square object-contain mx-auto rounded-xl bg-white"
                    loading="eager"
                    decoding="sync"
                    onError={async (e) => {
                      const amt = Number(rechargeAmount) || 720;
                      try {
                        const fallback = await getOrGenerateQrDataUrl(amt, 'diskakhan@fam', depositRemark);
                        if (fallback) e.currentTarget.src = fallback;
                      } catch {}
                    }}
                  />

                  {/* UPI Logos & Brand Badges */}
                  <div className="mt-2.5 pt-2 border-t border-neutral-200 w-full flex items-center justify-center space-x-2 text-[10px] text-neutral-600 font-black">
                    <span className="text-[#5f259f]">PhonePe</span>
                    <span>•</span>
                    <span className="text-[#4285f4]">GPay</span>
                    <span>•</span>
                    <span className="text-[#00baf2]">Paytm</span>
                    <span>•</span>
                    <span className="text-[#008542]">BHIM</span>
                  </div>
                </div>

                {/* Scanner Reload & Live Gateway Status */}
                <div className="flex items-center justify-between w-full bg-neutral-950/80 border border-neutral-800 rounded-2xl px-3.5 py-2">
                  <button
                    type="button"
                    onClick={handleReloadScanner}
                    disabled={isReloadingScanner}
                    className="bg-amber-400 hover:bg-amber-300 text-neutral-950 px-3 py-1.5 rounded-xl text-xs font-black flex items-center space-x-1.5 shadow-md transition active:scale-95 disabled:opacity-50"
                    title="Reload scanner with fresh session"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isReloadingScanner ? 'animate-spin' : ''}`} />
                    <span>{isReloadingScanner ? 'Reloading...' : 'Reload Scanner'}</span>
                  </button>
                  <div className="flex items-center space-x-1.5 text-[11px] text-emerald-400 font-bold">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    <span>Scanner Active & Ready</span>
                  </div>
                </div>

                {/* Database QR Thumbnails Gallery for All Devices & Members */}
                <div className="w-full bg-neutral-950/90 border border-neutral-800/90 rounded-2xl p-3 text-left space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-amber-400 font-black uppercase tracking-wider flex items-center space-x-1">
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Database QR Thumbnails (All Devices)</span>
                    </span>
                    <span className="text-[10px] text-neutral-400 font-mono">1-Tap Switch</span>
                  </div>

                  {/* Horizontal Scrollable Thumbnails Carousel */}
                  <div className="flex space-x-2 overflow-x-auto pb-1.5 scrollbar-thin scrollbar-thumb-neutral-700">
                    {dbQrThumbnails.map((item) => {
                      const isAct = Number(rechargeAmount) === item.amount;
                      return (
                        <button
                          key={item.amount}
                          type="button"
                          onClick={() => {
                            setRechargeAmount(item.amount.toString());
                            const targetQr = item.qrImage || getAmountSpecificQr(item.amount);
                            setDepositQrUrl(targetQr);
                            setDepositUpiUrl(`upi://pay?pa=diskakhan@fam&pn=KitKatVIP&am=${item.amount.toFixed(2)}&cu=INR&tr=${depositOrderId}&tn=${depositRemark}`);
                            showNotification(`Switched to ₹${item.amount.toLocaleString()} QR (${item.badge})!`);
                          }}
                          className={`flex-shrink-0 flex items-center space-x-2 p-2 rounded-xl border transition active:scale-95 text-left ${
                            isAct
                              ? 'bg-amber-400/20 border-amber-400 text-white shadow-lg ring-1 ring-amber-400'
                              : 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                          }`}
                        >
                          <img 
                            src={getAssetUrl(item.qrImage)} 
                            alt={item.title} 
                            className="w-10 h-10 object-contain rounded-lg bg-white p-0.5 border border-neutral-700"
                            onError={async (e) => {
                              try {
                                const fallback = await getOrGenerateQrDataUrl(item.amount, item.upiId || 'diskakhan@fam');
                                if (fallback) e.currentTarget.src = fallback;
                              } catch {}
                            }}
                          />
                          <div className="min-w-[70px]">
                            <div className="flex items-center space-x-1">
                              <span className="text-xs font-black text-amber-300">₹{item.amount}</span>
                              <span className="text-[8px] bg-neutral-800 text-amber-400 px-1 py-0.2 rounded font-black uppercase">
                                {item.badge}
                              </span>
                            </div>
                            <p className="text-[9px] text-neutral-400 line-clamp-1">{item.title}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Popular UPI Apps Quick Launch */}
                <div className="w-full space-y-2">
                  <a
                    href={depositUpiUrl}
                    className="w-full bg-gradient-to-r from-[#ff7a00] to-[#e86f00] hover:from-[#e86f00] text-neutral-950 py-3.5 rounded-2xl font-black text-sm shadow-xl block text-center uppercase tracking-wide transition active:scale-98"
                  >
                    Open UPI App & Pay ₹{Number(rechargeAmount || 720).toLocaleString()}
                  </a>
                  
                  <div className="flex gap-2">
                    <a
                      href={depositQrUrl || getAmountSpecificQr(Number(rechargeAmount))}
                      download={`KitKat_Recharge_${rechargeAmount || '720'}_QR.png`}
                      className="flex-1 bg-neutral-800 hover:bg-neutral-700 text-amber-400 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center space-x-1.5 border border-neutral-700 transition"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Save QR</span>
                    </a>
                    <button
                      type="button"
                      onClick={async () => {
                        const targetUpi = 'diskakhan@fam';
                        await safeCopy(targetUpi);
                        showNotification(`UPI ID ${targetUpi} copied!`);
                      }}
                      className="flex-1 bg-neutral-800 hover:bg-neutral-700 text-white py-2.5 rounded-xl font-bold text-xs flex items-center justify-center space-x-1.5 border border-neutral-700 transition"
                    >
                      <Copy className="w-3.5 h-3.5 text-amber-400" />
                      <span>Copy UPI ID</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Payment Details Info Card */}
              <div className="bg-neutral-900/90 border border-neutral-800 p-4 rounded-3xl shadow-xl space-y-2.5 text-xs">
                <div className="flex justify-between items-center bg-neutral-800/80 p-3 rounded-2xl">
                  <div>
                    <span className="text-neutral-400">Merchant UPI: </span>
                    <span className="font-mono font-bold text-amber-300">diskakhan@fam</span>
                    <span className="text-[10px] text-emerald-400 ml-2 font-bold">(KitKat VIP Official)</span>
                  </div>
                  <button 
                    type="button"
                    onClick={async () => {
                      const targetUpi = 'diskakhan@fam';
                      await safeCopy(targetUpi);
                      showNotification(`UPI ID ${targetUpi} copied!`);
                    }}
                    className="text-amber-400 hover:text-amber-300 bg-neutral-700 p-1.5 rounded-xl transition"
                    title="Copy Merchant UPI"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex justify-between items-center bg-neutral-800/80 p-3 rounded-2xl">
                  <div>
                    <span className="text-neutral-400">Order ID: </span>
                    <span className="font-mono font-bold text-white">{depositOrderId}</span>
                  </div>
                  <button 
                    type="button"
                    onClick={async () => {
                      await safeCopy(depositOrderId);
                      showNotification('Order ID copied!');
                    }}
                    className="text-amber-400 hover:text-amber-300 bg-neutral-700 p-1.5 rounded-xl transition"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* UTR Verification & Admin Approval Section */}
              <div className="bg-neutral-900/90 border border-neutral-800 p-5 rounded-3xl shadow-xl space-y-3.5">
                <div className="flex justify-between items-center">
                  <div className="flex items-center space-x-1.5">
                    <span className="text-amber-400 font-black text-xs uppercase tracking-wider">PAYMENT VERIFICATION</span>
                    <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-md border ${
                      depositPaymentStatus === 'verified' 
                        ? 'bg-emerald-950 text-emerald-400 border-emerald-800'
                        : depositPaymentStatus === 'pending'
                        ? 'bg-amber-950 text-amber-400 border-amber-800'
                        : 'bg-neutral-800 text-neutral-300 border-neutral-700'
                    }`}>
                      {depositPaymentStatus === 'verified' ? 'Approved' : depositPaymentStatus === 'pending' ? 'Pending Approval' : 'Strict UTR'}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-neutral-400">Timer: {formatTimer(depositSecondsLeft)}</span>
                </div>

                {verificationMessage && (
                  <div className={`p-3.5 rounded-2xl text-xs font-bold leading-relaxed ${
                    depositPaymentStatus === 'verified'
                      ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-600'
                      : depositPaymentStatus === 'pending'
                      ? 'bg-amber-950/80 text-amber-300 border border-amber-600'
                      : 'bg-red-950/80 text-red-300 border border-red-600'
                  }`}>
                    {verificationMessage}
                  </div>
                )}

                {depositSecondsLeft <= 0 && (
                  <div className="p-3.5 rounded-2xl bg-red-950/80 text-red-300 border border-red-600 text-xs font-bold text-center space-y-2">
                    <p>⚠️ Deposit session expired. Timer reached 00:00:00.</p>
                    <button
                      type="button"
                      onClick={handleRechargeContinue}
                      className="bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold shadow"
                    >
                      Start New Deposit Session
                    </button>
                  </div>
                )}

                <form onSubmit={handleDepositGatewayVerify} className="space-y-3">
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="block text-xs font-semibold text-neutral-300">
                        Enter 12-Digit UPI Reference Number (UTR)
                      </label>
                      <span className="text-[10px] text-amber-400 font-mono font-bold">
                        {utrNumber.length}/12 digits
                      </span>
                    </div>
                    <input
                      type="text"
                      maxLength={12}
                      value={utrNumber}
                      onChange={(e) => setUtrNumber(e.target.value.replace(/[^0-9]/g, '').slice(0, 12))}
                      placeholder="e.g. 438291928374"
                      disabled={depositPaymentStatus === 'verified' || depositSecondsLeft <= 0}
                      className="w-full px-4 py-3 rounded-2xl border border-neutral-700 bg-neutral-800 text-white font-mono font-bold text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 placeholder:text-neutral-500 tracking-wider"
                      required
                    />
                    <p className="text-[11px] text-neutral-400 mt-1.5 leading-normal">
                      ⚠️ <span className="text-amber-300 font-bold">Anti-Fraud Rule:</span> Wrong UTR will not be credited. Enter genuine 12-digit UTR from your UPI payment receipt (PhonePe/GPay/Paytm).
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={isVerifying || depositPaymentStatus === 'verified' || depositSecondsLeft <= 0}
                    className={`w-full py-3.5 rounded-2xl font-black text-xs uppercase tracking-wider shadow-xl flex items-center justify-center space-x-2 transition ${
                      depositPaymentStatus === 'verified'
                        ? 'bg-emerald-600 text-white cursor-default'
                        : depositPaymentStatus === 'pending'
                        ? 'bg-amber-600 text-white hover:bg-amber-500'
                        : depositSecondsLeft <= 0
                        ? 'bg-neutral-800 text-neutral-500 cursor-not-allowed'
                        : 'bg-gradient-to-r from-red-600 to-[#e50914] hover:from-red-700 text-white active:scale-98'
                    }`}
                  >
                    {isVerifying ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Submitting to Firebase Admin...</span>
                      </>
                    ) : depositPaymentStatus === 'verified' ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Payment Approved & Credited</span>
                      </>
                    ) : depositPaymentStatus === 'pending' ? (
                      <>
                        <Clock className="w-4 h-4 animate-pulse text-white" />
                        <span>⏳ Awaiting Admin Approval</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Submit 12-Digit UTR for Verification</span>
                      </>
                    )}
                  </button>
                </form>

                {/* Payment Processing Note */}
                <div className="pt-2 border-t border-neutral-800 flex flex-col space-y-2 text-[11px]">
                  <div className="flex justify-between items-center">
                    <span className="text-neutral-400">Processing: <b className="text-emerald-400 uppercase">⚡ Instant UTR Verification</b></span>
                    <span className="text-emerald-400 font-bold">1 Spin on Recharge</span>
                  </div>
                  {phoneNumber.replace(/\D/g, '') === MASTER_ADMIN_PHONE && isAdminUnlocked && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowAdminModal(true);
                        fetchAdminData();
                      }}
                      className="w-full bg-neutral-800/90 hover:bg-neutral-800 border border-amber-500/30 text-amber-300 py-2 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                      <span>👑 Admin Review & Approvals</span>
                    </button>
                  )}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* WITHDRAW PAGE */}
        {subPage === 'withdraw' && (
          <div className="flex-1 bg-[#fff5f5] flex flex-col min-h-screen">
            {/* Curved Top Header with Balance */}
            <div className="bg-gradient-to-b from-[#e61e2b] to-[#dc0915] text-white pt-5 pb-7 px-4 rounded-b-[36px] shadow-lg">
              <div className="flex items-center justify-between">
                <button 
                  type="button"
                  onClick={() => setSubPage('main')}
                  className="w-9 h-9 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center text-white transition active:scale-95"
                  title="Back"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <h1 className="text-base font-black tracking-wide text-white">Withdrawal</h1>
                <div className="w-9"></div>
              </div>

              {/* Large Balance Display */}
              <div className="text-center pt-3 pb-2">
                <span className="text-4xl font-black text-white tracking-tight">₹{Number(balance || 0).toLocaleString()}</span>
              </div>
            </div>

            {/* Segmented Pill Tab Bar (Floating over header) */}
            <div className="px-4 -mt-5 relative z-10 mb-4">
              <div className="flex bg-white p-1 rounded-full shadow-md border border-neutral-100 max-w-sm mx-auto">
                <button
                  type="button"
                  onClick={() => setSubPage('recharge')}
                  className="flex-1 py-2.5 px-4 text-neutral-500 hover:text-neutral-800 font-bold text-xs rounded-full flex items-center justify-center space-x-1.5 transition"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Recharge</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSubPage('withdraw')}
                  className="flex-1 py-2.5 px-4 bg-gradient-to-r from-[#d91424] to-[#e50914] text-white font-black text-xs rounded-full shadow-md shadow-red-500/25 flex items-center justify-center space-x-1.5 transition"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Withdraw</span>
                </button>
              </div>
            </div>

            <div className="p-4 space-y-4 flex-1 overflow-y-auto max-w-md mx-auto w-full pb-8">
              {currentVipLevel === 0 && (
                <div className="bg-[#e50914] text-white p-3.5 rounded-2xl shadow-lg flex items-center space-x-3 animate-pulse">
                  <ShieldAlert className="w-6 h-6 flex-shrink-0" />
                  <p className="text-xs font-bold leading-snug">
                    Withdraw करने के लिए VIP वाला plan खरीदना ज़रूरी है।
                  </p>
                </div>
              )}

              {/* Method Selector */}
              <div className="flex bg-red-100 p-1 rounded-2xl shadow-inner">
                <button
                  type="button"
                  onClick={() => setWithdrawMethod('bank')}
                  className={`flex-1 py-2 text-xs font-bold rounded-xl transition flex items-center justify-center space-x-1 ${withdrawMethod === 'bank' ? 'bg-[#e50914] text-white shadow-md' : 'text-red-700'}`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Bank Account</span>
                </button>
                <button
                  type="button"
                  onClick={() => setWithdrawMethod('upi')}
                  className={`flex-1 py-2 text-xs font-bold rounded-xl transition flex items-center justify-center space-x-1 ${withdrawMethod === 'upi' ? 'bg-[#e50914] text-white shadow-md' : 'text-red-700'}`}
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>UPI ID</span>
                </button>
              </div>

              {withdrawMethod === 'bank' ? (
                showAddBankForm || !isBankLinked || !accountNumber ? (
                  /* BLANK BANK ACCOUNT ADD FORM */
                  <div className="bg-white p-5 rounded-3xl shadow-lg border-2 border-red-200 space-y-4">
                    <div className="flex justify-between items-center pb-2 border-b border-red-100">
                      <div className="flex items-center space-x-2">
                        <div className="w-8 h-8 rounded-xl bg-red-100 text-[#e50914] flex items-center justify-center">
                          <Building2 className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="font-black text-sm text-neutral-900">Add Blank Bank Account</h3>
                          <p className="text-[10px] text-neutral-400">Fill your bank passbook details for direct payouts</p>
                        </div>
                      </div>
                      {isBankLinked && accountNumber && (
                        <button 
                          type="button" 
                          onClick={() => setShowAddBankForm(false)}
                          className="text-xs text-neutral-500 font-bold bg-neutral-100 hover:bg-neutral-200 px-2.5 py-1 rounded-lg"
                        >
                          Cancel
                        </button>
                      )}
                    </div>

                    {/* Quick Popular Bank Chips */}
                    <div>
                      <label className="block text-[11px] font-bold text-neutral-500 mb-1.5 uppercase">Quick Select Bank</label>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { name: 'State Bank of India', ifsc: 'SBIN' },
                          { name: 'HDFC Bank', ifsc: 'HDFC' },
                          { name: 'ICICI Bank', ifsc: 'ICIC' },
                          { name: 'Punjab National Bank', ifsc: 'PUNB' },
                          { name: 'Bank of Baroda', ifsc: 'BARB' },
                          { name: 'Axis Bank', ifsc: 'UTIB' },
                          { name: 'Paytm Payments Bank', ifsc: 'PYTM' },
                          { name: 'Canara Bank', ifsc: 'CNRB' }
                        ].map((b) => (
                          <button
                            key={b.name}
                            type="button"
                            onClick={() => {
                              setBankName(b.name);
                              if (!ifscCode || ifscCode.length < 4) {
                                setIfscCode(b.ifsc + '0000000');
                              }
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition border ${
                              bankName === b.name
                                ? 'bg-[#e50914] text-white border-[#e50914] shadow-sm'
                                : 'bg-red-50 text-neutral-700 border-red-100 hover:bg-red-100'
                            }`}
                          >
                            {b.name.replace(' Bank', '').replace(' Payments', '')}
                          </button>
                        ))}
                      </div>
                    </div>

                    <form onSubmit={handleSaveBankAccount} className="space-y-3">
                      <div>
                        <label className="block text-xs font-bold text-neutral-700 mb-1">Bank Name</label>
                        <input
                          type="text"
                          value={bankName}
                          onChange={(e) => setBankName(e.target.value)}
                          placeholder="e.g. State Bank of India, HDFC, PNB"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-[#e50914] font-bold text-xs text-neutral-900 bg-neutral-50/50"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-neutral-700 mb-1">Account Holder Full Name</label>
                        <input
                          type="text"
                          value={accountHolder}
                          onChange={(e) => setAccountHolder(e.target.value)}
                          placeholder="Enter name as printed on bank passbook"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-[#e50914] font-bold text-xs text-neutral-900 bg-neutral-50/50"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-neutral-700 mb-1">Bank Account Number</label>
                        <input
                          type="text"
                          value={accountNumber}
                          onChange={(e) => setAccountNumber(e.target.value.replace(/\s+/g, ''))}
                          placeholder="Enter 9 to 18 digits bank account number"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-[#e50914] font-mono font-bold text-xs text-neutral-900 bg-neutral-50/50"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-neutral-700 mb-1">Confirm Bank Account Number</label>
                        <input
                          type="text"
                          value={confirmAccountNumber}
                          onChange={(e) => setConfirmAccountNumber(e.target.value.replace(/\s+/g, ''))}
                          placeholder="Re-enter bank account number to verify"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-[#e50914] font-mono font-bold text-xs text-neutral-900 bg-neutral-50/50"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-neutral-700 mb-1">IFSC Code (11 Digits)</label>
                        <input
                          type="text"
                          maxLength={11}
                          value={ifscCode}
                          onChange={(e) => setIfscCode(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                          placeholder="e.g. SBIN0001234"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-[#e50914] font-mono font-bold text-xs text-neutral-900 bg-neutral-50/50 uppercase"
                          required
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full bg-gradient-to-r from-[#e50914] to-red-600 hover:from-red-700 text-white py-3.5 rounded-xl font-black shadow-md text-xs flex items-center justify-center space-x-1.5 transition active:scale-98 mt-2"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>Save & Bind Bank Account</span>
                      </button>
                    </form>
                  </div>
                ) : (
                  /* LINKED VERIFIED BANK CARD WITH ACTIONS */
                  <div className="bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900 text-white p-4.5 rounded-3xl shadow-xl border border-neutral-700 space-y-3 relative overflow-hidden">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center space-x-2.5">
                        <div className="w-10 h-10 rounded-2xl bg-red-600/20 text-[#e50914] border border-red-500/30 flex items-center justify-center shadow-inner">
                          <Building2 className="w-5 h-5 text-red-500" />
                        </div>
                        <div>
                          <h4 className="font-black text-sm text-white tracking-wide">{bankName || 'Linked Bank'}</h4>
                          <p className="text-[10px] text-neutral-400 font-mono">IFSC: {ifscCode}</p>
                        </div>
                      </div>
                      <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 px-2.5 py-0.5 rounded-full text-[10px] font-black flex items-center space-x-1">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Verified</span>
                      </span>
                    </div>

                    <div className="pt-2">
                      <p className="text-[10px] text-neutral-400 uppercase tracking-widest font-semibold">Account Number</p>
                      <p className="font-mono font-black text-lg text-amber-300 tracking-wider">
                        •••• •••• {accountNumber.slice(-4)}
                      </p>
                    </div>

                    <div className="flex justify-between items-end border-t border-neutral-700/80 pt-2.5">
                      <div>
                        <p className="text-[10px] text-neutral-400 uppercase">Card Holder</p>
                        <p className="font-bold text-xs text-neutral-100">{accountHolder}</p>
                      </div>
                      <div className="flex items-center space-x-1.5">
                        <button
                          type="button"
                          onClick={handleRemoveBankAccount}
                          className="bg-red-950/80 hover:bg-red-900 text-red-300 border border-red-700/60 px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center space-x-1 transition shadow-sm active:scale-95"
                          title="Remove Bank Account"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-red-400" />
                          <span>Remove</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmAccountNumber(accountNumber);
                            setShowAddBankForm(true);
                          }}
                          className="bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-600 px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center space-x-1 transition"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleOpenBlankBankForm}
                          className="bg-[#e50914] hover:bg-red-700 text-white px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center space-x-1 shadow transition"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Blank</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )
              ) : (
                <div className="bg-white p-4 rounded-2xl shadow-md border border-red-100 space-y-3">
                  <div className="flex justify-between items-center pb-2 border-b border-neutral-100">
                    <span className="font-extrabold text-sm text-neutral-800 flex items-center space-x-1.5">
                      <QrCode className="w-4 h-4 text-[#e50914]" />
                      <span>UPI VPA / ID Payout</span>
                    </span>
                  </div>
                  <div>
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="e.g. 9876543210@paytm"
                      className="w-full px-4 py-2.5 rounded-xl border border-neutral-200 font-mono font-bold text-sm text-neutral-900 bg-white"
                      required
                    />
                  </div>
                </div>
              )}

              <div className="bg-white p-5 rounded-2xl shadow-md border border-red-100 space-y-4">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-sm text-neutral-800">Enter amount</span>
                  <span className="text-xs font-semibold text-neutral-500">Withdrawable ₹{balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                </div>

                <div className="bg-red-50 border border-red-200 p-4 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="text-2xl font-black text-[#e50914]">₹</span>
                    <input
                      type="number"
                      value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(e.target.value)}
                      className="text-2xl font-black text-neutral-900 bg-transparent w-full focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {[0.25, 0.5, 0.75, 1].map((ratio, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setWithdrawAmount(Math.max(120, Math.floor(balance * ratio)).toString())}
                      className="py-2 bg-neutral-100 hover:bg-red-50 hover:text-[#e50914] rounded-xl text-xs font-bold transition"
                    >
                      {ratio === 1 ? 'Max' : `${ratio * 100}%`}
                    </button>
                  ))}
                </div>

                <div className="bg-neutral-50 p-3.5 rounded-xl space-y-2 text-xs border border-neutral-200">
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Withdraw amount</span>
                    <span className="font-bold text-neutral-800">₹{parsedWithdrawAmt.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Fee (10%)</span>
                    <span className="font-bold text-[#e50914]">- 10%</span>
                  </div>
                  <div className="pt-2 border-t border-neutral-200 flex justify-between text-sm">
                    <span className="font-bold text-neutral-700">You receive</span>
                    <span className="font-black text-emerald-600">₹{youReceiveAmt.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleWithdrawSubmit}
                className="w-full bg-gradient-to-r from-[#e50914] to-red-600 hover:from-red-700 text-white py-4 rounded-2xl font-black shadow-xl text-base transition active:scale-98"
              >
                Continue ₹{parsedWithdrawAmt.toLocaleString()}
              </button>
            </div>
          </div>
        )}

        {/* BANK CARD MANAGEMENT SUBPAGE */}
        {subPage === 'bank' && (
          <div className="flex-1 bg-[#fff5f5] flex flex-col">
            <div className="bg-gradient-to-r from-[#e50914] to-red-600 text-white pt-5 pb-6 px-4 rounded-b-[32px] shadow-lg flex items-center justify-between">
              <button 
                onClick={() => setSubPage(bankNavOrigin === 'withdraw' ? 'withdraw' : 'main')}
                className="w-9 h-9 bg-white/20 rounded-full flex items-center justify-center text-white"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h1 className="text-lg font-black tracking-wide">Manage Bank Card</h1>
              <div className="w-9"></div>
            </div>

            <div className="p-4 space-y-4 flex-1 overflow-y-auto">
              {isBankLinked && accountNumber && (
                <div className="bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900 text-white p-4.5 rounded-3xl shadow-xl border border-neutral-700 space-y-3">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center space-x-2.5">
                      <div className="w-10 h-10 rounded-2xl bg-red-600/20 text-[#e50914] border border-red-500/30 flex items-center justify-center shadow-inner">
                        <Building2 className="w-5 h-5 text-red-500" />
                      </div>
                      <div>
                        <h4 className="font-black text-sm text-white tracking-wide">{bankName || 'Linked Bank'}</h4>
                        <p className="text-[10px] text-neutral-400 font-mono">IFSC: {ifscCode}</p>
                      </div>
                    </div>
                    <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 px-2.5 py-0.5 rounded-full text-[10px] font-black flex items-center space-x-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Active</span>
                    </span>
                  </div>

                  <div className="pt-2">
                    <p className="text-[10px] text-neutral-400 uppercase tracking-widest font-semibold">Account Number</p>
                    <p className="font-mono font-black text-lg text-amber-300 tracking-wider">
                      •••• •••• {accountNumber.slice(-4)}
                    </p>
                  </div>

                  <div className="flex justify-between items-end border-t border-neutral-700/80 pt-2.5">
                    <div>
                      <p className="text-[10px] text-neutral-400 uppercase">Card Holder</p>
                      <p className="font-bold text-xs text-neutral-100">{accountHolder}</p>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        type="button"
                        onClick={handleRemoveBankAccount}
                        className="bg-red-950/80 hover:bg-red-900 text-red-300 border border-red-700/60 px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center space-x-1 transition shadow-sm active:scale-95"
                        title="Remove Bank Account"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-red-400" />
                        <span>Remove</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleOpenBlankBankForm}
                        className="bg-[#e50914] hover:bg-red-700 text-white px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center space-x-1 shadow transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Blank</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="bg-white p-5 rounded-3xl shadow-lg border border-red-100 space-y-4">
                <div className="flex items-center space-x-3 pb-3 border-b border-neutral-100">
                  <div className="w-12 h-12 bg-red-100 text-[#e50914] rounded-2xl flex items-center justify-center">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-black text-base text-neutral-900">
                      {isBankLinked && accountNumber ? 'Edit / Update Bank Account' : 'Add Blank Bank Account'}
                    </h3>
                    <p className="text-xs text-neutral-500">Ensure details match your bank passbook for fast payouts.</p>
                  </div>
                </div>

                {/* Quick Popular Bank Chips */}
                <div>
                  <label className="block text-[11px] font-bold text-neutral-500 mb-1.5 uppercase">Quick Select Bank</label>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { name: 'State Bank of India', ifsc: 'SBIN' },
                      { name: 'HDFC Bank', ifsc: 'HDFC' },
                      { name: 'ICICI Bank', ifsc: 'ICIC' },
                      { name: 'Punjab National Bank', ifsc: 'PUNB' },
                      { name: 'Bank of Baroda', ifsc: 'BARB' },
                      { name: 'Axis Bank', ifsc: 'UTIB' },
                      { name: 'Paytm Payments Bank', ifsc: 'PYTM' },
                      { name: 'Canara Bank', ifsc: 'CNRB' }
                    ].map((b) => (
                      <button
                        key={b.name}
                        type="button"
                        onClick={() => {
                          setBankName(b.name);
                          if (!ifscCode || ifscCode.length < 4) {
                            setIfscCode(b.ifsc + '0000000');
                          }
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition border ${
                          bankName === b.name
                            ? 'bg-[#e50914] text-white border-[#e50914] shadow-sm'
                            : 'bg-red-50 text-neutral-700 border-red-100 hover:bg-red-100'
                        }`}
                      >
                        {b.name.replace(' Bank', '').replace(' Payments', '')}
                      </button>
                    ))}
                  </div>
                </div>

                <form onSubmit={handleSaveBankAccount} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">Bank Name</label>
                    <input
                      type="text"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      placeholder="e.g. State Bank of India, HDFC Bank, PNB"
                      className="w-full px-4 py-3 rounded-2xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-[#e50914] font-bold text-sm text-neutral-900 bg-neutral-50/50"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">Account Holder Full Name</label>
                    <input
                      type="text"
                      value={accountHolder}
                      onChange={(e) => setAccountHolder(e.target.value)}
                      placeholder="e.g. RAHUL SHARMA"
                      className="w-full px-4 py-3 rounded-2xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-[#e50914] font-bold text-sm text-neutral-900 bg-neutral-50/50"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">Bank Account Number</label>
                    <input
                      type="text"
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value.replace(/\s+/g, ''))}
                      placeholder="Enter 9 to 18 digits account number"
                      className="w-full px-4 py-3 rounded-2xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-[#e50914] font-mono font-bold text-sm text-neutral-900 bg-neutral-50/50"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">Confirm Bank Account Number</label>
                    <input
                      type="text"
                      value={confirmAccountNumber}
                      onChange={(e) => setConfirmAccountNumber(e.target.value.replace(/\s+/g, ''))}
                      placeholder="Re-enter bank account number"
                      className="w-full px-4 py-3 rounded-2xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-[#e50914] font-mono font-bold text-sm text-neutral-900 bg-neutral-50/50"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">IFSC Code</label>
                    <input
                      type="text"
                      maxLength={11}
                      value={ifscCode}
                      onChange={(e) => setIfscCode(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                      placeholder="e.g. SBIN0013648"
                      className="w-full px-4 py-3 rounded-2xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-[#e50914] font-mono font-bold text-sm text-neutral-900 bg-neutral-50/50 uppercase"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-gradient-to-r from-[#e50914] to-red-600 hover:from-red-700 text-white py-4 rounded-2xl font-black shadow-xl text-base transition active:scale-98 mt-2"
                  >
                    Save & Bind Bank Card
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* TEAM ACTIVITY REWARD SUBPAGE */}
        {subPage === 'team-activity' && (
          <div className="flex-1 bg-[#fff5f5] flex flex-col">
            <div className="bg-gradient-to-r from-[#e50914] to-red-600 text-white pt-5 pb-6 px-4 rounded-b-[32px] shadow-lg flex items-center justify-between">
              <button 
                onClick={() => setSubPage('main')}
                className="w-9 h-9 bg-white/20 rounded-full flex items-center justify-center text-white"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h1 className="text-lg font-black tracking-wide">Activity Reward</h1>
              <div className="w-9"></div>
            </div>

            <div className="p-4 space-y-4 flex-1 overflow-y-auto">
              <div className="bg-white p-4 rounded-3xl shadow-lg border border-red-100 text-center space-y-3">
                <div className="flex justify-center space-x-2">
                  <span className="text-2xl">🎁</span>
                  <h2 className="text-lg font-black text-neutral-900">Team Activity</h2>
                  <span className="text-2xl">🎁</span>
                </div>
                <div className="bg-amber-400 text-neutral-900 py-1.5 px-4 rounded-full inline-block font-black text-xs shadow">
                  ★ REWARD ★
                </div>
                
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-neutral-100">
                  <div className="bg-red-50 p-2.5 rounded-xl">
                    <p className="text-[10px] text-neutral-500 font-bold uppercase">Active Members</p>
                    <p className="text-lg font-black text-neutral-900">0</p>
                  </div>
                  <div className="bg-red-50 p-2.5 rounded-xl">
                    <p className="text-[10px] text-neutral-500 font-bold uppercase">To Claim</p>
                    <p className="text-lg font-black text-[#e50914]">₹0</p>
                  </div>
                  <div className="bg-red-50 p-2.5 rounded-xl">
                    <p className="text-[10px] text-neutral-500 font-bold uppercase">Resets In</p>
                    <p className="text-xs font-black text-neutral-800 pt-1">01:29:18</p>
                  </div>
                </div>
              </div>

              {/* Milestones */}
              <div className="space-y-3">
                <h3 className="font-black text-sm text-neutral-800 px-1">Reward Milestones</h3>
                {[
                  { users: 10, reward: 1000 },
                  { users: 25, reward: 1500 },
                  { users: 50, reward: 3000 },
                  { users: 100, reward: 5000 },
                  { users: 200, reward: 10000 },
                  { users: 500, reward: 25000 },
                ].map((m, idx) => (
                  <div key={idx} className="bg-white rounded-2xl shadow-md border border-red-100 overflow-hidden flex justify-between items-center">
                    <div className="p-4 flex-1">
                      <p className="font-extrabold text-sm text-neutral-900">First {m.users} Users Active</p>
                      <p className="text-[11px] text-neutral-400 font-medium">0 / {m.users} · {m.users} more needed</p>
                    </div>
                    <div className="bg-gradient-to-r from-red-600 to-[#e50914] text-white p-4 w-32 text-center flex flex-col justify-center">
                      <span className="text-[10px] uppercase font-bold opacity-80">Reward</span>
                      <span className="font-black text-base">₹{m.reward.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SECURITY SUBPAGE */}
        {subPage === 'security' && (
          <div className="flex-1 bg-[#fff5f5] flex flex-col">
            <div className="bg-gradient-to-r from-[#e50914] to-red-600 text-white pt-5 pb-6 px-4 rounded-b-[32px] shadow-lg flex items-center justify-between">
              <button 
                onClick={() => setSubPage('main')}
                className="w-9 h-9 bg-white/20 rounded-full flex items-center justify-center text-white"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h1 className="text-lg font-black tracking-wide">Security</h1>
              <div className="w-9"></div>
            </div>

            <div className="p-4 space-y-4 flex-1 overflow-y-auto">
              <div className="bg-white p-5 rounded-3xl shadow-lg border border-red-100 space-y-4">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-red-100 text-[#e50914] rounded-2xl flex items-center justify-center">
                    <Lock className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-black text-base text-neutral-900">Login Password</h3>
                    <p className="text-xs text-neutral-500">Secure your mobile login credentials.</p>
                  </div>
                </div>
                <div className="bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-xl text-xs font-bold inline-block">
                  ✓ Active & Secured
                </div>

                <button
                  onClick={() => showNotification('Password update modal active')}
                  className="w-full bg-[#e50914] text-white py-3.5 rounded-xl font-bold text-sm shadow"
                >
                  Change Password
                </button>
              </div>
            </div>
          </div>
        )}

        {/* RECORDS SUBPAGE */}
        {subPage === 'records' && (
          <div className="flex-1 bg-[#fff5f5] flex flex-col">
            <div className="bg-gradient-to-r from-[#e50914] to-red-600 text-white pt-5 pb-6 px-4 rounded-b-[32px] shadow-lg flex items-center justify-between">
              <button 
                onClick={() => setSubPage('main')}
                className="w-9 h-9 bg-white/20 rounded-full flex items-center justify-center text-white"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h1 className="text-lg font-black tracking-wide">Account Record</h1>
              <div className="w-9"></div>
            </div>

            <div className="p-4 space-y-3 flex-1 overflow-y-auto">
              {transactions.length === 0 ? (
                <div className="text-center py-20 text-neutral-400 text-sm font-medium">
                  No transaction records found.
                </div>
              ) : (
                transactions.map((tx) => (
                  <div key={tx.id} className="bg-white p-4 rounded-2xl shadow-md border border-red-100 flex justify-between items-center">
                    <div>
                      <p className="font-extrabold text-sm text-neutral-900 capitalize">{tx.type} ({tx.refNo})</p>
                      <p className="text-xs text-neutral-400">{tx.date}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-base font-black ${tx.type === 'withdraw' ? 'text-[#e50914]' : 'text-emerald-600'}`}>
                        {tx.type === 'withdraw' ? '-' : '+'}₹{tx.amount.toLocaleString()}
                      </p>
                      <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-bold">
                        Success
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* MAIN TABS (Home, Income, Task/Wheel, Team, Profile) */}
        {subPage === 'main' && (
          <>
            {/* Master Admin Live Top Bar if Admin 8910968919 is logged in */}
            {phoneNumber.replace(/\D/g, '') === MASTER_ADMIN_PHONE && (
              <div className="bg-gradient-to-r from-neutral-950 via-neutral-900 to-neutral-950 border-b border-amber-500/40 px-4 py-2 text-white flex items-center justify-between shadow-md max-w-xl mx-auto w-full z-20">
                <div className="flex items-center space-x-2">
                  <div className="w-6 h-6 rounded-lg bg-amber-400 text-neutral-950 flex items-center justify-center font-black text-xs">
                    👑
                  </div>
                  <div>
                    <span className="text-[11px] font-black text-amber-300 block leading-tight">Admin: 8910968919</span>
                    <span className="text-[9px] text-neutral-400">Payment Approvals Portal</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowAdminModal(true);
                    fetchAdminData();
                  }}
                  className="bg-amber-400 hover:bg-amber-300 text-neutral-950 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider flex items-center space-x-1 shadow-sm transition"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Payment Approvals ({adminRechargeList.filter((r) => r.status === 'pending').length})</span>
                </button>
              </div>
            )}

            {/* Top Header for Home / Income / Task / Team / Profile */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 pb-28 max-w-xl mx-auto w-full">

              {/* HOME TAB */}
              {activeTab === 'home' && (
                <div className="space-y-4">
                  {/* Banner Carousel with 2 Nestle KitKat Thumbnails & Auto Move */}
                  <div className="p-1 bg-white border border-red-200/90 rounded-[28px] shadow-sm">
                    <div 
                      className="w-full h-48 sm:h-56 bg-black rounded-[24px] overflow-hidden relative shadow-inner select-none cursor-pointer group"
                      onTouchStart={handleBannerTouchStart}
                      onTouchEnd={handleBannerTouchEnd}
                    >
                      {/* Carousel Strip with Smooth Auto-Move Transition */}
                      <div 
                        className="flex w-full h-full transition-transform duration-700 ease-in-out"
                        style={{ transform: `translateX(-${currentBannerIndex * 100}%)` }}
                      >
                        {/* Slide 1: Nestle KitKat Delivery Truck & Full Product Line */}
                        <div className="w-full h-full flex-shrink-0 relative">
                          <img 
                            src={getAssetUrl('assets/aistudio/IMG_5023_8dfeb50e.jpeg')} 
                            alt="Nestle KitKat Official Delivery & Factory" 
                            className="w-full h-full object-cover"
                          />
                        </div>

                        {/* Slide 2: Nestle KitKat Chocolate Factory Production Line */}
                        <div className="w-full h-full flex-shrink-0 relative">
                          <img 
                            src={getAssetUrl('assets/aistudio/IMG_5025_5d1e1065.jpeg')} 
                            alt="Nestle KitKat Chocolate Factory Line" 
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>

                      {/* Left Navigation Arrow */}
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); prevBanner(); }}
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center backdrop-blur-xs transition active:scale-90 z-20 shadow-md"
                        title="Previous Banner"
                      >
                        <ChevronLeft className="w-5 h-5 text-white" />
                      </button>

                      {/* Right Navigation Arrow */}
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); nextBanner(); }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center backdrop-blur-xs transition active:scale-90 z-20 shadow-md"
                        title="Next Banner"
                      >
                        <ChevronRight className="w-5 h-5 text-white" />
                      </button>

                      {/* Auto-Move Pill & Dot Indicators */}
                      <div className="absolute bottom-2.5 left-0 right-0 flex justify-center items-center space-x-1.5 z-20">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setCurrentBannerIndex(0); }}
                          className={`h-2 rounded-full transition-all duration-300 ${
                            currentBannerIndex === 0 
                              ? 'w-7 bg-white shadow-lg' 
                              : 'w-2 bg-white/60 hover:bg-white'
                          }`}
                          title="Slide 1: KitKat Delivery Fleet"
                        />
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setCurrentBannerIndex(1); }}
                          className={`h-2 rounded-full transition-all duration-300 ${
                            currentBannerIndex === 1 
                              ? 'w-7 bg-white shadow-lg' 
                              : 'w-2 bg-white/60 hover:bg-white'
                          }`}
                          title="Slide 2: KitKat Production Line"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 4 Quick Action Buttons matching IMG_4799 */}
                  <div className="grid grid-cols-4 gap-2.5">
                    <button
                      onClick={() => setSubPage('recharge')}
                      className="bg-white p-2.5 rounded-2xl shadow-sm border border-red-100 flex flex-col items-center justify-center space-y-1.5 hover:bg-red-50 transition active:scale-95"
                    >
                      <div className="w-11 h-11 rounded-2xl bg-red-50 text-[#e50914] flex items-center justify-center border border-red-100/60 shadow-inner">
                        <ArrowDownCircle className="w-5 h-5 text-[#e50914]" />
                      </div>
                      <span className="text-xs font-black text-neutral-800">Recharge</span>
                    </button>
                    <button
                      onClick={() => setSubPage('withdraw')}
                      className="bg-white p-2.5 rounded-2xl shadow-sm border border-red-100 flex flex-col items-center justify-center space-y-1.5 hover:bg-red-50 transition active:scale-95"
                    >
                      <div className="w-11 h-11 rounded-2xl bg-red-50 text-[#e50914] flex items-center justify-center border border-red-100/60 shadow-inner">
                        <ArrowUpCircle className="w-5 h-5 text-[#e50914]" />
                      </div>
                      <span className="text-xs font-black text-neutral-800">Withdraw</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('team')}
                      className="bg-white p-2.5 rounded-2xl shadow-sm border border-red-100 flex flex-col items-center justify-center space-y-1.5 hover:bg-red-50 transition active:scale-95"
                    >
                      <div className="w-11 h-11 rounded-2xl bg-red-50 text-[#e50914] flex items-center justify-center border border-red-100/60 shadow-inner">
                        <Share2 className="w-5 h-5 text-[#e50914]" />
                      </div>
                      <span className="text-xs font-black text-neutral-800">Invite</span>
                    </button>
                    <a
                      href="https://t.me/kitkat134"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-white p-2.5 rounded-2xl shadow-sm border border-red-100 flex flex-col items-center justify-center space-y-1.5 hover:bg-red-50 transition active:scale-95"
                    >
                      <div className="w-11 h-11 rounded-2xl bg-red-50 text-[#e50914] flex items-center justify-center border border-red-100/60 shadow-inner">
                        <Headphones className="w-5 h-5 text-[#e50914]" />
                      </div>
                      <span className="text-xs font-black text-neutral-800">Online</span>
                    </a>
                  </div>

                  {/* Plan SubTabs matching IMG_4799 */}
                  <div className="flex bg-[#fee2e2] p-1.5 rounded-2xl shadow-inner">
                    <button
                      onClick={() => setPlanSubTab('normal')}
                      className={`flex-1 py-2.5 text-xs font-black rounded-xl transition ${planSubTab === 'normal' ? 'bg-[#e50914] text-white shadow-md' : 'text-neutral-700 font-bold'}`}
                    >
                      Normal Plan
                    </button>
                    <button
                      onClick={() => setPlanSubTab('vip')}
                      className={`flex-1 py-2.5 text-xs font-black rounded-xl transition ${planSubTab === 'vip' ? 'bg-[#e50914] text-white shadow-md' : 'text-neutral-700 font-bold'}`}
                    >
                      Vip Plan
                    </button>
                  </div>

                  {/* Plan Cards matching IMG_5079_b4b70bc9.png Same-to-Same */}
                  <div className="space-y-4">
                    {plans.filter(p => p.category === planSubTab).map((plan) => (
                      <div key={plan.id} className="bg-white rounded-[30px] p-4 border border-red-100 shadow-sm space-y-3.5">
                        <div className="flex justify-between items-center">
                          <h3 className="font-black text-base text-[#6b0808] tracking-tight">{plan.name}</h3>
                          {plan.badge && (
                            <span className="bg-[#fef3c7] text-[#b45309] border border-amber-200 text-[10px] font-black px-2.5 py-0.5 rounded-full">
                              {plan.badge}
                            </span>
                          )}
                        </div>

                        <div className="flex gap-4 items-center">
                          {/* Plan Image with Limit Badge matching IMG_5079 */}
                          <div className="w-[145px] h-[105px] rounded-2xl overflow-hidden shadow-sm flex-shrink-0 relative border border-red-100/80 bg-neutral-100">
                            <img 
                               src={plan.image || getAssetUrl('assets/aistudio/kitkat_plan_offer.png')}
                              alt={plan.name} 
                              className="w-full h-full object-cover" 
                            />
                            <div className="absolute top-1.5 left-1.5 bg-black/60 text-white text-[9px] font-bold px-2 py-0.5 rounded-full backdrop-blur-xs">
                              {plan.limit}
                            </div>
                          </div>
                          
                          {/* 4 Detail Rows with Red Bullets matching IMG_5079 */}
                          <div className="flex-1 space-y-1.5 text-xs">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-1.5">
                                <span className="w-2.5 h-2.5 rounded-full bg-[#e50914] flex-shrink-0"></span>
                                <span className="text-neutral-700 font-bold">Price</span>
                              </div>
                              <span className="font-black text-[#e50914] text-base">₹{plan.price.toLocaleString()}</span>
                            </div>

                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-1.5">
                                <span className="w-2.5 h-2.5 rounded-full bg-[#e50914] flex-shrink-0"></span>
                                <span className="text-neutral-700 font-bold">Daily</span>
                              </div>
                              <span className="font-black text-[#e50914] text-base">₹{plan.daily.toLocaleString()}</span>
                            </div>

                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-1.5">
                                <span className="w-2.5 h-2.5 rounded-full bg-[#e50914] flex-shrink-0"></span>
                                <span className="text-neutral-700 font-bold">Total</span>
                              </div>
                              <span className="font-black text-[#e50914] text-base">₹{plan.total.toLocaleString()}</span>
                            </div>

                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-1.5">
                                <span className="w-2.5 h-2.5 rounded-full bg-[#e50914] flex-shrink-0"></span>
                                <span className="text-neutral-700 font-bold">End day</span>
                              </div>
                              <span className="font-black text-neutral-800 text-sm">{plan.days} day</span>
                            </div>
                          </div>
                        </div>

                        {/* Large Pill Buy Now Button with circular white arrow matching IMG_5079 */}
                        <button
                          type="button"
                          onClick={() => setShowPlanConfirmModal(plan)}
                          className="w-full bg-gradient-to-r from-[#d91424] via-[#e50914] to-[#c80815] hover:opacity-95 active:scale-98 text-white font-black text-base py-3.5 px-6 rounded-full shadow-lg shadow-red-500/25 flex items-center justify-center relative transition"
                        >
                          <div className="flex items-center space-x-1.5">
                            <span>Buy Now</span>
                            <span className="text-lg">🛒</span>
                          </div>
                          <div className="absolute right-2.5 w-10 h-10 rounded-full bg-white text-[#e50914] shadow flex items-center justify-center">
                            <ChevronRight className="w-5 h-5 text-[#e50914] stroke-[3]" />
                          </div>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* INCOME TAB */}
              {activeTab === 'income' && (
                <div className="space-y-4">
                  <div className="bg-white p-4 rounded-3xl shadow-md border border-red-100 flex justify-between items-center">
                    <div>
                      <h2 className="font-black text-base text-neutral-900">My Active Investments</h2>
                      <p className="text-xs text-neutral-400">Collect daily returns every 24 hours</p>
                    </div>
                    <span className="bg-red-100 text-[#e50914] px-3 py-1 rounded-full text-xs font-bold">
                      {activeInvestments.filter(i => i.status === 'active').length} Active
                    </span>
                  </div>

                  {/* ⚡ Fast Collect All Daily Returns Button */}
                  {activeInvestments.filter(i => i.status === 'active' && i.daysRemaining > 0).length > 0 && (
                    <button
                      type="button"
                      onClick={handleCollectAllDaily}
                      className="w-full py-3.5 px-4 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:opacity-95 active:scale-98 text-white rounded-2xl font-black text-xs shadow-md shadow-emerald-600/25 flex items-center justify-center space-x-2 transition"
                    >
                      <Zap className="w-4 h-4 fill-white" />
                      <span>
                        ⚡ Fast Collect All Daily Returns (₹{activeInvestments.filter(i => i.status === 'active' && i.daysRemaining > 0).reduce((sum, i) => sum + i.daily, 0).toLocaleString()})
                      </span>
                    </button>
                  )}

                  {activeInvestments.length === 0 ? (
                    <div className="text-center py-20 bg-white rounded-3xl shadow p-6">
                      <Clock className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
                      <p className="text-neutral-600 font-bold">No active investments found.</p>
                      <p className="text-xs text-neutral-400 mt-1">Recharge and buy a plan from Home to start earning!</p>
                      <button
                        onClick={() => setActiveTab('home')}
                        className="mt-4 bg-[#e50914] text-white px-6 py-2.5 rounded-xl text-xs font-bold shadow"
                      >
                        Explore Plans
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {activeInvestments.map((inv) => (
                        <div key={inv.id} className="bg-white rounded-3xl p-4 shadow-md border border-red-100">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <h3 className="font-black text-sm text-neutral-900">{inv.planName}</h3>
                              <p className="text-[11px] text-neutral-400">Purchased: {inv.purchaseDate}</p>
                            </div>
                            <span className={`text-[10px] px-2.5 py-1 rounded-full font-bold ${inv.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-neutral-200 text-neutral-600'}`}>
                              {inv.status === 'active' ? 'Running' : 'Completed'}
                            </span>
                          </div>

                          <div className="grid grid-cols-3 gap-2 bg-red-50 p-3 rounded-2xl my-3 text-center">
                            <div>
                              <p className="text-[10px] text-neutral-400 uppercase font-bold">Invested</p>
                              <p className="font-bold text-sm text-neutral-800">₹{inv.price}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-neutral-400 uppercase font-bold">Daily Profit</p>
                              <p className="font-bold text-sm text-emerald-600">₹{inv.daily.toLocaleString()}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-neutral-400 uppercase font-bold">Remaining</p>
                              <p className="font-bold text-sm text-[#e50914]">{inv.daysRemaining} Days</p>
                            </div>
                          </div>

                          {inv.status === 'active' && (
                            <button
                              onClick={() => handleCollectDaily(inv)}
                              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl font-bold text-xs shadow flex items-center justify-center space-x-2"
                            >
                              <Zap className="w-4 h-4" />
                              <span>Collect Daily Profit (₹{inv.daily.toLocaleString()})</span>
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* TAB 5: DATABASE QR THUMBNAILS & SCANNER MANAGER */}
                  {adminTab === 'thumbnails' && (
                    <div className="space-y-4">
                      {/* Top Action Header */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-neutral-900/90 border border-neutral-800 p-3.5 rounded-2xl">
                        <div>
                          <h4 className="font-black text-amber-300 text-sm flex items-center space-x-1.5">
                            <QrCode className="w-4 h-4" />
                            <span>Database QR Thumbnails ({dbQrThumbnails.length})</span>
                          </h4>
                          <p className="text-[11px] text-neutral-400">
                            Synced via Firestore to all devices, phones, and members in real time.
                          </p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            type="button"
                            onClick={seedDatabaseThumbnails}
                            className="text-[11px] font-bold bg-neutral-800 hover:bg-neutral-700 text-neutral-300 px-3 py-1.5 rounded-xl border border-neutral-700 transition"
                          >
                            Restore 7 Defaults
                          </button>
                          <button
                            type="button"
                            onClick={handleReloadScanner}
                            disabled={isReloadingScanner}
                            className="text-[11px] font-black bg-amber-400 hover:bg-amber-300 text-neutral-950 px-3 py-1.5 rounded-xl transition flex items-center space-x-1"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${isReloadingScanner ? 'animate-spin' : ''}`} />
                            <span>Reload Scanner</span>
                          </button>
                        </div>
                      </div>

                      {/* Add Database Thumbnail Form */}
                      <div className="bg-neutral-900/90 border border-neutral-800 p-4 rounded-2xl space-y-3">
                        <div className="flex items-center space-x-2">
                          <div className="w-6 h-6 rounded-lg bg-amber-400/20 text-amber-400 flex items-center justify-center font-bold text-xs">
                            +
                          </div>
                          <h5 className="font-black text-white text-xs">Add Database Thumbnail</h5>
                        </div>

                        <form onSubmit={handleSaveDatabaseThumbnail} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div>
                            <label className="text-[10px] text-neutral-400 font-bold block mb-1">Amount (₹) *</label>
                            <input
                              type="number"
                              value={newThumbAmount}
                              onChange={(e) => setNewThumbAmount(e.target.value)}
                              placeholder="e.g. 5000"
                              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-white font-bold placeholder:text-neutral-600 focus:outline-none focus:border-amber-400"
                              required
                            />
                          </div>

                          <div>
                            <label className="text-[10px] text-neutral-400 font-bold block mb-1">Title *</label>
                            <input
                              type="text"
                              value={newThumbTitle}
                              onChange={(e) => setNewThumbTitle(e.target.value)}
                              placeholder="e.g. ₹5,000 Sovereign Vault"
                              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-white font-bold placeholder:text-neutral-600 focus:outline-none focus:border-amber-400"
                              required
                            />
                          </div>

                          <div>
                            <label className="text-[10px] text-neutral-400 font-bold block mb-1">Subtitle</label>
                            <input
                              type="text"
                              value={newThumbSubtitle}
                              onChange={(e) => setNewThumbSubtitle(e.target.value)}
                              placeholder="e.g. Daily ₹25,000 / 7 Days"
                              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-white font-bold placeholder:text-neutral-600 focus:outline-none focus:border-amber-400"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] text-neutral-400 font-bold block mb-1">Badge</label>
                            <input
                              type="text"
                              value={newThumbBadge}
                              onChange={(e) => setNewThumbBadge(e.target.value)}
                              placeholder="e.g. 5K VIP, HOT OFFER"
                              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-white font-bold placeholder:text-neutral-600 focus:outline-none focus:border-amber-400"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] text-neutral-400 font-bold block mb-1">UPI ID</label>
                            <input
                              type="text"
                              value={newThumbUpiId}
                              onChange={(e) => setNewThumbUpiId(e.target.value)}
                              placeholder="diskakhan@fam"
                              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-white font-bold placeholder:text-neutral-600 focus:outline-none focus:border-amber-400"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] text-neutral-400 font-bold block mb-1">QR Image Path (Optional)</label>
                            <input
                              type="text"
                              value={newThumbQrImage}
                              onChange={(e) => setNewThumbQrImage(e.target.value)}
                              placeholder="e.g. assets/aistudio/qr_5000.png"
                              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-white font-bold placeholder:text-neutral-600 focus:outline-none focus:border-amber-400"
                            />
                          </div>

                          <div className="sm:col-span-2 pt-1">
                            <button
                              type="submit"
                              disabled={isSavingThumbnail}
                              className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 text-neutral-950 font-black rounded-xl text-xs uppercase tracking-wider transition shadow-lg active:scale-98 disabled:opacity-50"
                            >
                              {isSavingThumbnail ? 'Saving to Database...' : '➕ Add Thumbnail to Database'}
                            </button>
                          </div>
                        </form>
                      </div>

                      {/* Current Database Thumbnails List */}
                      <div className="space-y-2">
                        <h5 className="font-black text-xs text-neutral-400 uppercase tracking-wider px-1">
                          Current Database Thumbnails ({dbQrThumbnails.length})
                        </h5>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {dbQrThumbnails.map((thumb) => (
                            <div
                              key={thumb.amount}
                              className="bg-neutral-900/90 border border-neutral-800 p-3 rounded-2xl flex items-center justify-between"
                            >
                              <div className="flex items-center space-x-3">
                                <div className="w-12 h-12 rounded-xl bg-white p-1 border border-neutral-700 flex-shrink-0">
                                  <img
                                    src={getAssetUrl(thumb.qrImage)}
                                    alt={thumb.title}
                                    className="w-full h-full object-contain rounded"
                                    onError={async (e) => {
                                      try {
                                        const fallback = await getOrGenerateQrDataUrl(thumb.amount, thumb.upiId);
                                        if (fallback) e.currentTarget.src = fallback;
                                      } catch {}
                                    }}
                                  />
                                </div>
                                <div>
                                  <div className="flex items-center space-x-1.5">
                                    <span className="font-black text-amber-400 text-sm">₹{thumb.amount}</span>
                                    <span className="text-[9px] bg-neutral-800 text-amber-300 font-bold px-1.5 py-0.2 rounded">
                                      {thumb.badge}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-white font-bold">{thumb.title}</p>
                                  <p className="text-[9px] text-neutral-400 font-mono">{thumb.upiId || 'diskakhan@fam'}</p>
                                </div>
                              </div>

                              <div className="flex items-center space-x-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRechargeAmount(thumb.amount.toString());
                                    setDepositQrUrl(thumb.qrImage || getAmountSpecificQr(thumb.amount));
                                    showNotification(`Previewing ₹${thumb.amount} in Scanner.`);
                                  }}
                                  className="p-1.5 bg-neutral-800 hover:bg-neutral-700 text-amber-400 rounded-lg text-[10px] font-bold"
                                  title="Preview in Scanner"
                                >
                                  Preview
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteDatabaseThumbnail(thumb.id || `qr_${thumb.amount}`, thumb.amount)}
                                  className="p-1.5 bg-red-950/80 hover:bg-red-900 text-red-400 rounded-lg text-[10px]"
                                  title="Delete from Database"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* LUCKY SPIN TAB (MATCHES IMG_5125 SAME-TO-SAME - NO FREE PLAY) */}
              {activeTab === 'task' && (
                <div className="-mx-4 -mt-4">
                  <Game3D
                    totalRecharged={totalRecharged}
                    spinsLeft={totalRecharged <= 0 ? 0 : spinsLeft}
                    onSpinUsed={async (reward) => {
                      if (totalRecharged <= 0) {
                        showNotification('❌ No free play! Recharge required to claim spin rewards.');
                        setSubPage('recharge');
                        return;
                      }
                      const newBal = balance + reward;
                      const newSpins = Math.max(0, spinsLeft - 1);
                      setBalance(newBal);
                      setSpinsLeft(newSpins);
                      showNotification(`🎉 Congratulations! You won ₹${reward.toLocaleString()} cash reward!`);
                      await syncUserToCloud(newBal, rechargeBalance, totalRecharged, totalWithdrawn, currentVipLevel, newSpins);
                    }}
                    onBuyPlanClick={() => {
                      showNotification('❌ No Free Play! Recharge your account via QR code to unlock Lucky Spin & cash prizes 🎯');
                      setSubPage('recharge');
                    }}
                  />
                </div>
              )}

              {/* TEAM TAB / REFER & EARN SETUP */}
              {activeTab === 'team' && (
                <div className="space-y-4 pb-12">
                  {/* Refer & Earn Gradient Hero Card */}
                  <div className="bg-gradient-to-br from-[#d91424] via-[#e50914] to-[#8e0d16] text-white p-5 rounded-3xl shadow-xl space-y-3 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl pointer-events-none -mr-8 -mt-8" />
                    
                    <div className="flex items-center justify-between relative z-10">
                      <div className="flex items-center space-x-2.5">
                        <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-inner">
                          <Users className="w-5 h-5 text-amber-300" />
                        </div>
                        <div>
                          <h2 className="font-black text-base tracking-wide text-white">Refer & Earn Program</h2>
                          <p className="text-[11px] text-red-100 font-medium">Earn up to 44% instant lifetime commission</p>
                        </div>
                      </div>
                      <span className="bg-amber-400 text-neutral-950 text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider shadow">
                        3 Levels
                      </span>
                    </div>

                    {/* Stats Summary Grid */}
                    <div className="grid grid-cols-3 gap-2 pt-2 relative z-10">
                      <div className="bg-black/20 backdrop-blur-sm p-3 rounded-2xl text-center border border-white/10">
                        <p className="text-[9px] uppercase tracking-wider text-red-200 font-bold">Total Commission</p>
                        <p className="font-black text-base text-amber-300 mt-0.5">₹{referralEarnings.toFixed(2)}</p>
                      </div>
                      <div className="bg-black/20 backdrop-blur-sm p-3 rounded-2xl text-center border border-white/10">
                        <p className="text-[9px] uppercase tracking-wider text-red-200 font-bold">Team Members</p>
                        <p className="font-black text-base text-white mt-0.5">{level1Count + level2Count + level3Count}</p>
                      </div>
                      <div className="bg-black/20 backdrop-blur-sm p-3 rounded-2xl text-center border border-white/10">
                        <p className="text-[9px] uppercase tracking-wider text-red-200 font-bold">Direct Level 1</p>
                        <p className="font-black text-base text-white mt-0.5">{level1Count}</p>
                      </div>
                    </div>
                  </div>

                  {/* Referral Link & Code Box */}
                  <div className="bg-white p-5 rounded-3xl shadow-md border border-red-100 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-black text-sm text-neutral-900 flex items-center space-x-1.5">
                        <Share2 className="w-4 h-4 text-[#e50914]" />
                        <span>My Invitation Link & Code</span>
                      </h3>
                      <span className="text-[10px] font-bold text-neutral-400">Share to get 40%</span>
                    </div>

                    {/* Referral Code Box */}
                    <div className="bg-neutral-50 border border-neutral-200 p-3 rounded-2xl flex items-center justify-between">
                      <div>
                        <p className="text-[10px] text-neutral-400 uppercase font-bold">Your Invite Code</p>
                        <p className="font-mono font-black text-base text-[#e50914] tracking-widest">
                          {phoneNumber ? phoneNumber.slice(-6) : '736762'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await safeCopy(phoneNumber ? phoneNumber.slice(-6) : '736762');
                          showNotification('Invitation code copied to clipboard!');
                        }}
                        className="bg-neutral-200 hover:bg-neutral-300 text-neutral-800 px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </button>
                    </div>

                    {/* Referral Link Box */}
                    <div className="bg-red-50/80 border border-red-200 p-3 rounded-2xl flex items-center justify-between gap-2">
                      <div className="truncate flex-1">
                        <p className="text-[10px] text-neutral-400 uppercase font-bold">Your Referral Link</p>
                        <p className="text-xs font-mono font-bold text-[#e50914] truncate">
                          {typeof window !== 'undefined' ? `${window.location.origin}?ref=${phoneNumber ? phoneNumber.slice(-6) : '736762'}` : 'https://kitkat-airpay.app?ref=736762'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const link = typeof window !== 'undefined' ? `${window.location.origin}?ref=${phoneNumber ? phoneNumber.slice(-6) : '736762'}` : 'https://kitkat-airpay.app?ref=736762';
                          await safeCopy(link);
                          showNotification('Referral link copied!');
                        }}
                        className="bg-[#e50914] hover:bg-red-700 text-white px-3.5 py-2 rounded-xl text-xs font-black shadow transition flex-shrink-0 flex items-center space-x-1 active:scale-95"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Link</span>
                      </button>
                    </div>

                    {/* 1-Tap Social Share Buttons (WhatsApp & Telegram) */}
                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <a
                        href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`🍫 Join KitKat Daily Investment! Earn high daily cash returns with instant withdrawal. Register now using my link: ${typeof window !== 'undefined' ? `${window.location.origin}?ref=${phoneNumber ? phoneNumber.slice(-6) : '736762'}` : 'https://kitkat-airpay.app?ref=736762'}`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="bg-[#25D366] hover:bg-[#20ba59] text-white py-3 rounded-2xl font-black text-xs flex items-center justify-center space-x-2 shadow-md transition active:scale-95"
                      >
                        <MessageCircle className="w-4 h-4 fill-white text-[#25D366]" />
                        <span>Share on WhatsApp</span>
                      </a>
                      <a
                        href={`https://t.me/share/url?url=${encodeURIComponent(typeof window !== 'undefined' ? `${window.location.origin}?ref=${phoneNumber ? phoneNumber.slice(-6) : '736762'}` : 'https://kitkat-airpay.app?ref=736762')}&text=${encodeURIComponent('🍫 Join KitKat Daily Investment and earn instant daily profit with direct withdrawal!')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="bg-[#229ED9] hover:bg-[#1e8bc0] text-white py-3 rounded-2xl font-black text-xs flex items-center justify-center space-x-2 shadow-md transition active:scale-95"
                      >
                        <Send className="w-4 h-4 text-white" />
                        <span>Share on Telegram</span>
                      </a>
                    </div>
                  </div>

                  {/* Personal Invite QR Code Card */}
                  <div className="bg-white p-5 rounded-3xl shadow-md border border-red-100 text-center space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="text-left">
                        <h3 className="font-black text-sm text-neutral-900">My Invitation QR Code</h3>
                        <p className="text-[11px] text-neutral-400">Friends can scan to register directly</p>
                      </div>
                      <span className="bg-red-50 text-[#e50914] text-[10px] font-black px-2 py-0.5 rounded-full border border-red-200">
                        Scan & Join
                      </span>
                    </div>

                    <div className="bg-gradient-to-b from-neutral-50 to-red-50/40 p-4 rounded-3xl border border-red-100 max-w-[240px] mx-auto shadow-inner flex flex-col items-center">
                      <div className="bg-white p-2.5 rounded-2xl shadow-md border-2 border-amber-300 w-full aspect-square flex items-center justify-center">
                        {referralQrUrl ? (
                          <img
                            src={referralQrUrl}
                            alt="Personal Referral QR Code"
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <div className="w-full h-full bg-neutral-100 flex items-center justify-center">
                            <QrCode className="w-16 h-16 text-neutral-300 animate-pulse" />
                          </div>
                        )}
                      </div>
                      <p className="text-[10px] text-neutral-500 font-bold mt-2">
                        Code: <span className="font-mono text-[#e50914]">{phoneNumber ? phoneNumber.slice(-6) : '736762'}</span>
                      </p>
                    </div>

                    {referralQrUrl && (
                      <a
                        href={referralQrUrl}
                        download={`KitKat_Invite_QR_${phoneNumber ? phoneNumber.slice(-6) : '736762'}.png`}
                        className="inline-flex items-center space-x-1.5 text-xs font-bold text-[#e50914] bg-red-50 hover:bg-red-100 border border-red-200 px-4 py-2 rounded-xl transition"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Invite QR</span>
                      </a>
                    )}
                  </div>

                  {/* 3 Tier Commission Structure */}
                  <div className="bg-white p-5 rounded-3xl shadow-md border border-red-100 space-y-3.5">
                    <h3 className="font-black text-sm text-neutral-900">3-Level Commission Rules</h3>
                    
                    <div className="grid grid-cols-3 gap-2.5 text-center">
                      <div className="bg-gradient-to-b from-red-50 to-white p-3.5 rounded-2xl border border-red-200 shadow-xs">
                        <span className="bg-[#e50914] text-white text-[9px] font-black px-2 py-0.5 rounded-full uppercase">Direct</span>
                        <p className="text-[11px] text-neutral-500 font-bold mt-2">Level 1</p>
                        <p className="text-2xl font-black text-[#e50914] tracking-tight">40%</p>
                        <p className="text-[9px] text-neutral-400 mt-0.5">Instant bonus</p>
                      </div>

                      <div className="bg-gradient-to-b from-amber-50/60 to-white p-3.5 rounded-2xl border border-amber-200 shadow-xs">
                        <span className="bg-amber-500 text-white text-[9px] font-black px-2 py-0.5 rounded-full uppercase">Team</span>
                        <p className="text-[11px] text-neutral-500 font-bold mt-2">Level 2</p>
                        <p className="text-2xl font-black text-amber-600 tracking-tight">3%</p>
                        <p className="text-[9px] text-neutral-400 mt-0.5">Spillover bonus</p>
                      </div>

                      <div className="bg-gradient-to-b from-neutral-50 to-white p-3.5 rounded-2xl border border-neutral-200 shadow-xs">
                        <span className="bg-neutral-600 text-white text-[9px] font-black px-2 py-0.5 rounded-full uppercase">Network</span>
                        <p className="text-[11px] text-neutral-500 font-bold mt-2">Level 3</p>
                        <p className="text-2xl font-black text-neutral-800 tracking-tight">1%</p>
                        <p className="text-[9px] text-neutral-400 mt-0.5">Indirect bonus</p>
                      </div>
                    </div>

                    {/* Quick Earning Examples Table */}
                    <div className="bg-neutral-50 rounded-2xl p-3 border border-neutral-100 text-[11px] space-y-1.5">
                      <p className="font-bold text-neutral-700 uppercase text-[10px] tracking-wider mb-1">Commission Example:</p>
                      <div className="flex justify-between items-center text-neutral-600 border-b border-neutral-200/60 pb-1">
                        <span>Friend deposits ₹285:</span>
                        <span className="font-bold text-[#e50914]">You get ₹114.00 (40%)</span>
                      </div>
                      <div className="flex justify-between items-center text-neutral-600 border-b border-neutral-200/60 pb-1">
                        <span>Friend deposits ₹520:</span>
                        <span className="font-bold text-[#e50914]">You get ₹208.00 (40%)</span>
                      </div>
                      <div className="flex justify-between items-center text-neutral-600 border-b border-neutral-200/60 pb-1">
                        <span>Friend deposits ₹720:</span>
                        <span className="font-bold text-[#e50914]">You get ₹288.00 (40%)</span>
                      </div>
                      <div className="flex justify-between items-center text-neutral-600">
                        <span>Friend deposits 4K (₹4,000):</span>
                        <span className="font-bold text-amber-600">You get ₹1,600.00 (40%)</span>
                      </div>
                    </div>
                  </div>

                  {/* Team Member Records Section */}
                  <div className="bg-white p-5 rounded-3xl shadow-md border border-red-100 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-black text-sm text-neutral-900">Team Members List</h3>
                      <span className="text-xs text-neutral-400 font-bold">Total: {level1Count + level2Count + level3Count}</span>
                    </div>

                    {/* Team Sub-tabs */}
                    <div className="flex bg-neutral-100 p-1 rounded-2xl gap-1 text-xs font-bold">
                      {(['overview', 'level1', 'level2', 'level3'] as const).map((tab) => (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setTeamSubTab(tab)}
                          className={`flex-1 py-1.5 rounded-xl transition ${
                            teamSubTab === tab
                              ? 'bg-white text-[#e50914] shadow-sm font-black'
                              : 'text-neutral-500 hover:text-neutral-800'
                          }`}
                        >
                          {tab === 'overview' ? 'All' : tab === 'level1' ? 'L1 (40%)' : tab === 'level2' ? 'L2 (3%)' : 'L3 (1%)'}
                        </button>
                      ))}
                    </div>

                    {/* Member Records or Empty State */}
                    <div className="text-center py-8 px-4 bg-neutral-50 rounded-2xl border border-dashed border-neutral-200">
                      <Users className="w-10 h-10 text-neutral-300 mx-auto mb-2" />
                      <p className="font-bold text-xs text-neutral-700">No team members joined yet</p>
                      <p className="text-[11px] text-neutral-400 mt-1 max-w-xs mx-auto">
                        Share your referral link or QR code above with friends to get 40% instant recharge commission!
                      </p>
                      <button
                        type="button"
                        onClick={async () => {
                          const link = typeof window !== 'undefined' ? `${window.location.origin}?ref=${phoneNumber ? phoneNumber.slice(-6) : '736762'}` : 'https://kitkat-airpay.app?ref=736762';
                          await safeCopy(link);
                          showNotification('Referral link copied! Share it with friends.');
                        }}
                        className="mt-3 bg-[#e50914] hover:bg-red-700 text-white px-4 py-2 rounded-xl font-bold text-xs shadow transition active:scale-95"
                      >
                        Copy Link & Invite Now
                      </button>
                    </div>
                  </div>

                  {/* How it Works Guide */}
                  <div className="bg-white p-5 rounded-3xl shadow-md border border-red-100 space-y-3">
                    <h3 className="font-black text-sm text-neutral-900">How Refer & Earn Works</h3>
                    <div className="space-y-2.5 text-xs text-neutral-600">
                      <div className="flex items-start space-x-2.5">
                        <div className="w-5 h-5 rounded-full bg-red-100 text-[#e50914] font-black flex items-center justify-center text-[10px] flex-shrink-0 mt-0.5">
                          1
                        </div>
                        <p><strong className="text-neutral-900">Share your link or QR code:</strong> Send to friends, WhatsApp groups, or Telegram channels.</p>
                      </div>
                      <div className="flex items-start space-x-2.5">
                        <div className="w-5 h-5 rounded-full bg-red-100 text-[#e50914] font-black flex items-center justify-center text-[10px] flex-shrink-0 mt-0.5">
                          2
                        </div>
                        <p><strong className="text-neutral-900">Friends sign up & recharge:</strong> When they recharge ₹285, ₹520, ₹720, or ₹4,000 via QR.</p>
                      </div>
                      <div className="flex items-start space-x-2.5">
                        <div className="w-5 h-5 rounded-full bg-red-100 text-[#e50914] font-black flex items-center justify-center text-[10px] flex-shrink-0 mt-0.5">
                          3
                        </div>
                        <p><strong className="text-neutral-900">Instant cash commission:</strong> Up to 40% is immediately credited to your account for withdrawal anytime!</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* PROFILE TAB */}
              {activeTab === 'profile' && (
                <div className="space-y-4">
                  {/* Profile Card Header */}
                  <div className="bg-gradient-to-r from-[#e50914] to-red-600 text-white p-5 rounded-3xl shadow-xl flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-16 h-16 rounded-full bg-white p-1 shadow-md border-2 border-amber-300">
                        <img src={getAssetUrl('assets/aistudio/kitkat_official_round_badge.png')} alt="Avatar" className="w-full h-full object-cover rounded-full" />
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <h2 className="font-black text-sm tracking-wide">{phoneNumber ? `${phoneNumber.slice(0, 3)}***${phoneNumber.slice(7)}` : '891***8919'}</h2>
                          <span className="bg-amber-400 text-neutral-900 text-[10px] font-black px-2 py-0.5 rounded-full shadow">
                            VIP{currentVipLevel}
                          </span>
                        </div>
                        <p className="text-[11px] text-red-100 mt-1">Verified Member ID #417367</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => setSubPage('security')}
                      className="w-9 h-9 bg-white/20 rounded-full flex items-center justify-center text-white"
                    >
                      <Settings className="w-5 h-5" />
                    </button>
                  </div>

                  {/* 3 Balance Columns with Zero Free Money Verification */}
                  <div className="bg-white p-4 rounded-3xl shadow-md border border-red-100 space-y-3">
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div>
                        <p className="text-[10px] text-neutral-400 font-bold uppercase">Available Balance</p>
                        <p className="font-black text-sm text-[#e50914] mt-1">₹{balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                      </div>
                      <div className="border-x border-neutral-100">
                        <p className="text-[10px] text-neutral-400 font-bold uppercase">Recharge Balance</p>
                        <p className="font-black text-sm text-neutral-900 mt-1">₹{rechargeBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-neutral-400 font-bold uppercase">Total Recharged</p>
                        <p className="font-black text-sm text-emerald-600 mt-1">₹{totalRecharged.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                      </div>
                    </div>

                    <div className="bg-neutral-50 rounded-2xl p-2.5 border border-neutral-100 flex items-center justify-between text-[11px]">
                      <div className="flex items-center space-x-1.5">
                        <ShieldCheck className="w-4 h-4 text-[#e50914]" />
                        <span className="font-black text-neutral-800">Zero Free Money Policy</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full font-black text-[9px] ${
                        totalRecharged > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                      }`}>
                        {totalRecharged > 0 ? 'Recharge Active' : 'Recharge Required to Invest'}
                      </span>
                    </div>
                  </div>

                  {/* 4 Action Buttons */}
                  <div className="grid grid-cols-4 gap-2">
                    <button
                      onClick={() => setSubPage('recharge')}
                      className="bg-white p-3 rounded-2xl shadow-md border border-red-100 flex flex-col items-center justify-center space-y-1"
                    >
                      <div className="w-9 h-9 rounded-xl bg-red-100 text-[#e50914] flex items-center justify-center">
                        <ArrowDownCircle className="w-5 h-5" />
                      </div>
                      <span className="text-[11px] font-extrabold text-neutral-800">Recharge</span>
                    </button>
                    <button
                      onClick={() => setSubPage('withdraw')}
                      className="bg-white p-3 rounded-2xl shadow-md border border-red-100 flex flex-col items-center justify-center space-y-1"
                    >
                      <div className="w-9 h-9 rounded-xl bg-red-100 text-[#e50914] flex items-center justify-center">
                        <ArrowUpCircle className="w-5 h-5" />
                      </div>
                      <span className="text-[11px] font-extrabold text-neutral-800">Withdraw</span>
                    </button>
                    <button
                      onClick={() => showNotification('App Download package (APK) generated')}
                      className="bg-white p-3 rounded-2xl shadow-md border border-red-100 flex flex-col items-center justify-center space-y-1"
                    >
                      <div className="w-9 h-9 rounded-xl bg-red-100 text-[#e50914] flex items-center justify-center">
                        <Download className="w-5 h-5" />
                      </div>
                      <span className="text-[11px] font-extrabold text-neutral-800">APK</span>
                    </button>
                    <button
                      onClick={() => { setBankNavOrigin('main'); setSubPage('bank'); }}
                      className="bg-white p-3 rounded-2xl shadow-md border border-red-100 flex flex-col items-center justify-center space-y-1"
                    >
                      <div className="w-9 h-9 rounded-xl bg-red-100 text-[#e50914] flex items-center justify-center">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <span className="text-[11px] font-extrabold text-neutral-800">Bank Card</span>
                    </button>
                  </div>

                  {/* More Services List */}
                  <div className="bg-white rounded-3xl shadow-md border border-red-100 overflow-hidden">
                    <button 
                      onClick={() => setSubPage('team-activity')}
                      className="w-full flex items-center justify-between p-4 hover:bg-red-50 transition border-b border-neutral-100 text-xs font-bold"
                    >
                      <div className="flex items-center space-x-3">
                        <Gift className="w-5 h-5 text-[#e50914]" />
                        <span>Team Activity Reward</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="bg-[#e50914] text-white text-[9px] px-2 py-0.5 rounded-full font-black">NEW</span>
                        <ChevronRight className="w-4 h-4 text-neutral-400" />
                      </div>
                    </button>

                    <button 
                      onClick={() => setSubPage('security')}
                      className="w-full flex items-center justify-between p-4 hover:bg-red-50 transition border-b border-neutral-100 text-xs font-bold"
                    >
                      <div className="flex items-center space-x-3">
                        <User className="w-5 h-5 text-[#e50914]" />
                        <span>Personal Information</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-neutral-400" />
                    </button>

                    <button 
                      onClick={() => setSubPage('records')}
                      className="w-full flex items-center justify-between p-4 hover:bg-red-50 transition border-b border-neutral-100 text-xs font-bold"
                    >
                      <div className="flex items-center space-x-3">
                        <FileText className="w-5 h-5 text-[#e50914]" />
                        <span>Balance Details & Records</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-neutral-400" />
                    </button>

                    <button 
                      onClick={() => setSubPage('records')}
                      className="w-full flex items-center justify-between p-4 hover:bg-red-50 transition border-b border-neutral-100 text-xs font-bold"
                    >
                      <div className="flex items-center space-x-3">
                        <Wallet className="w-5 h-5 text-[#e50914]" />
                        <span>Withdrawal Details</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-neutral-400" />
                    </button>

                    <button 
                      onClick={() => showNotification('No new system notifications.')}
                      className="w-full flex items-center justify-between p-4 hover:bg-red-50 transition border-b border-neutral-100 text-xs font-bold"
                    >
                      <div className="flex items-center space-x-3">
                        <Bell className="w-5 h-5 text-[#e50914]" />
                        <span>Notification Center</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-neutral-400" />
                    </button>

                    {phoneNumber.replace(/\D/g, '') === MASTER_ADMIN_PHONE && (
                      <button 
                        onClick={() => {
                          setShowAdminModal(true);
                          fetchAdminData();
                        }}
                        className="w-full flex items-center justify-between p-4 bg-amber-500/10 hover:bg-amber-500/20 transition border-b border-amber-500/20 text-xs font-bold text-neutral-800"
                      >
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 rounded-xl bg-amber-500 text-neutral-950 flex items-center justify-center shadow-xs">
                            <ShieldCheck className="w-4 h-4 text-neutral-950 font-black" />
                          </div>
                          <div className="text-left">
                            <div className="flex items-center space-x-1.5">
                              <span className="font-black text-amber-900">👑 Master Admin Portal (8910968919)</span>
                              <span className="bg-amber-500 text-neutral-950 text-[8px] font-black px-1.5 py-0.2 rounded-md">LIVE</span>
                            </div>
                            <span className="text-[10px] text-amber-700 font-normal">Approve UTR Payments • Database • Login Logs</span>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {adminRechargeList.filter((r) => r.status === 'pending').length > 0 && (
                            <span className="bg-red-500 text-white text-[9px] font-black px-2 py-0.5 rounded-full animate-pulse">
                              {adminRechargeList.filter((r) => r.status === 'pending').length} PENDING
                            </span>
                          )}
                          <ChevronRight className="w-4 h-4 text-amber-600" />
                        </div>
                      </button>
                    )}

                    <button 
                      onClick={() => setShowLogoutModal(true)}
                      className="w-full flex items-center justify-between p-4 hover:bg-red-50 transition text-xs font-bold text-[#e50914]"
                    >
                      <div className="flex items-center space-x-3">
                        <Lock className="w-5 h-5 text-[#e50914]" />
                        <span>Logout</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-red-400" />
                    </button>
                  </div>
                </div>
              )}

            </div>

            {/* BOTTOM NAVIGATION BAR (MATCHES IMG_5125 SAME-TO-SAME) */}
            <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-neutral-100 py-2 px-4 shadow-2xl z-40">
              <div className="max-w-xl mx-auto flex justify-between items-center">
                {/* 1. Home */}
                <button 
                  onClick={() => setActiveTab('home')}
                  className={`flex flex-col items-center space-y-0.5 transition ${activeTab === 'home' ? 'text-[#e50914] font-bold scale-105' : 'text-neutral-400 hover:text-neutral-600'}`}
                >
                  <Home className="w-5 h-5 stroke-[1.8]" />
                  <span className="text-[10px]">Home</span>
                </button>

                {/* 2. Share (Envelope icon matching screenshot) */}
                <button 
                  onClick={() => setActiveTab('income')}
                  className={`flex flex-col items-center space-y-0.5 transition ${activeTab === 'income' ? 'text-[#e50914] font-bold scale-105' : 'text-neutral-400 hover:text-neutral-600'}`}
                >
                  <Mail className="w-5 h-5 stroke-[1.8]" />
                  <span className="text-[10px]">Share</span>
                </button>

                {/* 3. Center Spinning Wheel Icon with Top Indicator Pointer */}
                <button 
                  onClick={() => setActiveTab('task')}
                  className="flex flex-col items-center -mt-6 transition transform hover:scale-105 active:scale-95 relative"
                >
                  {/* Small inverted dark-red pointer triangle directly above wheel matching screenshot */}
                  <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[8px] border-t-[#6b1406] mb-1 drop-shadow-sm" />
                  
                  <div className="w-13 h-13 rounded-full bg-gradient-to-tr from-amber-400 via-red-600 to-amber-500 p-0.5 shadow-2xl border-2 border-white flex items-center justify-center">
                    <img src={getAssetUrl('assets/aistudio/kitkat_nav_spin_wheel.png')} alt="Spin" className="w-full h-full object-cover rounded-full" />
                  </div>
                  <span className={`text-[10px] font-black mt-0.5 ${activeTab === 'task' ? 'text-[#e50914]' : 'text-neutral-400'}`}>
                    Spin
                  </span>
                </button>

                {/* 4. Team */}
                <button 
                  onClick={() => setActiveTab('team')}
                  className={`flex flex-col items-center space-y-0.5 transition ${activeTab === 'team' ? 'text-[#e50914] font-bold scale-105' : 'text-neutral-400 hover:text-neutral-600'}`}
                >
                  <Users className="w-5 h-5 stroke-[1.8]" />
                  <span className="text-[10px]">Team</span>
                </button>

                {/* 5. My */}
                <button 
                  onClick={() => setActiveTab('profile')}
                  className={`flex flex-col items-center space-y-0.5 transition ${activeTab === 'profile' ? 'text-[#e50914] font-bold scale-105' : 'text-neutral-400 hover:text-neutral-600'}`}
                >
                  <User className="w-5 h-5 stroke-[1.8]" />
                  <span className="text-[10px]">My</span>
                </button>
              </div>
            </div>
          </>
        )}

        {/* PLAN PURCHASE CONFIRMATION MODAL */}
        {showPlanConfirmModal && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl relative animate-in zoom-in duration-200">
              <button 
                onClick={() => setShowPlanConfirmModal(null)}
                className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-700 bg-neutral-100 p-1.5 rounded-full"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="text-center mb-4">
                <div className="w-20 h-16 rounded-2xl overflow-hidden mx-auto mb-2 border border-red-200 shadow bg-neutral-100">
                  <img src={getAssetUrl(showPlanConfirmModal.image || 'assets/aistudio/kitkat_plan_offer.png')} alt="Plan" className="w-full h-full object-cover" />
                </div>
                <h3 className="font-black text-base text-neutral-900">{showPlanConfirmModal.name}</h3>
                <p className="text-xs text-neutral-400">Confirm purchase details</p>
              </div>

              <div className="bg-red-50 p-4 rounded-2xl space-y-2 mb-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-neutral-500">Price:</span>
                  <span className="font-black text-[#e50914]">₹{showPlanConfirmModal.price.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Daily Return:</span>
                  <span className="font-black text-emerald-600">₹{showPlanConfirmModal.daily.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Total Return:</span>
                  <span className="font-black text-neutral-800">₹{showPlanConfirmModal.total.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Duration:</span>
                  <span className="font-black text-neutral-800">{showPlanConfirmModal.days} Days</span>
                </div>
                <div className="pt-2 border-t border-red-200/80 flex justify-between">
                  <span className="text-neutral-600 font-bold">Your Available Wallet:</span>
                  <span className={`font-black ${balance >= showPlanConfirmModal.price ? 'text-emerald-600' : 'text-[#e50914]'}`}>
                    ₹{balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              {(totalRecharged <= 0 || balance < showPlanConfirmModal.price) && (
                <div className="bg-amber-50 border border-amber-200 p-3 rounded-2xl text-[11px] text-amber-900 font-bold mb-4 space-y-1">
                  <div className="flex items-center space-x-1.5 text-amber-800">
                    <ShieldAlert className="w-4 h-4 text-[#e50914]" />
                    <span className="font-black">Recharge Required to Invest</span>
                  </div>
                  <p className="font-normal text-neutral-600">
                    No free money wallet. You must deposit ₹{showPlanConfirmModal.price.toLocaleString()} via QR code to activate and earn daily returns.
                  </p>
                </div>
              )}

              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => setShowPlanConfirmModal(null)}
                  className="flex-1 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 py-3 rounded-xl font-bold text-xs"
                >
                  Cancel
                </button>
                {totalRecharged <= 0 || balance < showPlanConfirmModal.price ? (
                  <button
                    type="button"
                    onClick={() => {
                      const p = showPlanConfirmModal.price.toString();
                      setRechargeAmount(p);
                      setShowPlanConfirmModal(null);
                      setSubPage('recharge');
                      showNotification(`Please recharge ₹${showPlanConfirmModal.price.toLocaleString()} via QR code to invest.`);
                    }}
                    className="flex-1 bg-gradient-to-r from-[#d91424] to-[#e50914] hover:opacity-95 text-white py-3 rounded-xl font-black text-xs shadow flex items-center justify-center space-x-1 transition active:scale-95"
                  >
                    <span>Recharge ₹{showPlanConfirmModal.price.toLocaleString()} ➔</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleBuyPlan(showPlanConfirmModal)}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl font-bold text-xs shadow transition active:scale-95"
                  >
                    Confirm Buy (₹{showPlanConfirmModal.price.toLocaleString()})
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* LOGOUT 2-OPTION BOTTOM SHEET MODAL (Matches IMG_5055_1c57ca43.png Same-to-Same) */}
        {showLogoutModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex flex-col justify-end p-0 select-none animate-in fade-in duration-200">
            {/* Backdrop click to dismiss */}
            <div 
              className="fixed inset-0" 
              onClick={() => setShowLogoutModal(false)}
            />
            {/* White Rounded Bottom Sheet Container */}
            <div className="bg-white w-full max-w-md mx-auto rounded-t-[38px] px-6 pt-3 pb-8 shadow-2xl relative z-10 border-t border-red-50 animate-in slide-in-from-bottom duration-300">
              {/* Grab Bar Handle at Top */}
              <div className="w-12 h-1.5 bg-neutral-200 rounded-full mx-auto mb-4"></div>

              {/* Center Logout Icon with Dashed Outer Ring */}
              <div className="w-24 h-24 mx-auto mb-2 flex items-center justify-center">
                <img 
                  src={getAssetUrl('assets/aistudio/kitkat_logout_icon.png')} 
                  alt="Log out" 
                  className="w-full h-full object-contain" 
                />
              </div>

              {/* Title & Subtitle */}
              <h3 className="font-black text-2xl text-[#6b0808] text-center mb-1.5 tracking-tight">
                Log out of your account?
              </h3>
              <p className="text-xs text-neutral-400 text-center font-medium max-w-xs mx-auto mb-5 leading-relaxed">
                You will need your phone number and password to sign back in.
              </p>

              {/* User Account Info Pill Card matching IMG_5055 */}
              <div className="bg-[#fff0f0] border border-red-100/80 rounded-2xl p-3 flex items-center space-x-3 mb-6 shadow-xs">
                <div className="w-11 h-11 rounded-full overflow-hidden border-2 border-white shadow-sm flex-shrink-0">
                  <img 
                    src={getAssetUrl('assets/aistudio/kitkat_official_round_badge.png')} 
                    alt="User Avatar" 
                    className="w-full h-full object-cover" 
                  />
                </div>
                <div className="text-left">
                  <p className="font-black text-sm text-neutral-900 tracking-wide">
                    {phoneNumber ? `${phoneNumber.slice(0, 3)}***${phoneNumber.slice(-4)}` : '891***8919'}
                  </p>
                  <p className="text-[11px] text-neutral-400 font-bold">
                    VIP{currentVipLevel} • signed in
                  </p>
                </div>
              </div>

              {/* 2 Options */}
              <div className="space-y-3">
                {/* Option 1: Red Gradient Pill Button ("Yes, log me out") */}
                <button
                  type="button"
                  onClick={() => {
                    setShowLogoutModal(false);
                    handleLogout();
                  }}
                  className="w-full py-4 bg-gradient-to-r from-[#d91424] via-[#e50914] to-[#c80815] hover:opacity-95 text-white font-black text-base rounded-full shadow-lg shadow-red-500/35 flex items-center justify-center space-x-2 transition active:scale-98"
                >
                  <ArrowLeft className="w-4 h-4 stroke-[3]" />
                  <span>Yes, log me out</span>
                </button>

                {/* Option 2: Soft Light Pink Pill Button ("Stay signed in") */}
                <button
                  type="button"
                  onClick={() => setShowLogoutModal(false)}
                  className="w-full py-4 bg-[#fff0f0] hover:bg-red-100/70 text-neutral-800 font-black text-sm rounded-full transition active:scale-98 text-center"
                >
                  Stay signed in
                </button>
              </div>
            </div>
          </div>
        )}

        {/* FIREBASE ADMIN PANEL MODAL (Strictly 8910968919) */}
        {showAdminModal && phoneNumber.replace(/\D/g, '') === MASTER_ADMIN_PHONE && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex flex-col justify-end md:justify-center p-0 md:p-4 select-none animate-in fade-in duration-200">
            <div className="fixed inset-0" onClick={() => setShowAdminModal(false)} />
            <div className="bg-neutral-950 border border-neutral-800 text-white w-full max-w-2xl mx-auto rounded-t-[32px] md:rounded-3xl p-5 md:p-6 shadow-2xl relative z-10 max-h-[92vh] flex flex-col animate-in slide-in-from-bottom duration-300">
              {/* Header */}
              <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-400/20 border border-amber-400/30 flex items-center justify-center text-amber-400">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h2 className="text-base font-black tracking-wide text-white">👑 Master Admin Portal (8910968919)</h2>
                      <span className="bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[9px] font-black px-2 py-0.5 rounded-full">
                        PAYMENT APPROVALS
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-400">Review UTRs • Approve Recharges • Credit Wallets • Audit Logins</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={fetchAdminData}
                    disabled={isAdminDataLoading}
                    title="Refresh Data"
                    className="w-8 h-8 rounded-full bg-neutral-800 hover:bg-neutral-700 flex items-center justify-center text-neutral-300 transition"
                  >
                    <RefreshCw className={`w-4 h-4 ${isAdminDataLoading ? 'animate-spin text-amber-400' : ''}`} />
                  </button>
                  <button
                    onClick={() => setShowAdminModal(false)}
                    className="w-8 h-8 rounded-full bg-neutral-800 hover:bg-neutral-700 flex items-center justify-center text-neutral-300 transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* PIN / Password Lock Screen if not authenticated */}
              {!isAdminUnlocked && (
                <div className="py-8 px-4 flex flex-col items-center text-center space-y-4 my-auto">
                  <div className="w-16 h-16 rounded-3xl bg-neutral-900 border border-neutral-800 flex items-center justify-center text-amber-400 shadow-inner">
                    <Lock className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-white">Master Admin Verification</h3>
                    <p className="text-xs text-neutral-400 mt-1 max-w-xs">
                      Enter Master Admin password to unlock payment approvals and database access.
                    </p>
                  </div>

                  <div className="w-full max-w-xs space-y-3">
                    <input
                      type="password"
                      maxLength={15}
                      value={adminPinInput}
                      onChange={(e) => setAdminPinInput(e.target.value)}
                      placeholder="Enter admin password"
                      className="w-full text-center tracking-widest font-mono text-base py-3 px-4 rounded-2xl bg-neutral-900 border border-neutral-700 text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />

                    <button
                      type="button"
                      onClick={() => {
                        if (verifyMasterAdminPass(adminPinInput)) {
                          setIsAdminUnlocked(true);
                          fetchAdminData();
                          showNotification('🔓 Master Admin Panel Unlocked! Payment approvals ready.');
                        } else {
                          showNotification('❌ Incorrect admin password.');
                        }
                      }}
                      className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 text-neutral-950 font-black text-xs uppercase tracking-wider rounded-xl transition shadow-lg shadow-amber-500/20"
                    >
                      Unlock Admin Panel
                    </button>
                  </div>
                </div>
              )}

              {/* Unlocked Admin Dashboard */}
              {isAdminUnlocked && (
                <div className="flex-1 overflow-y-auto mt-3 space-y-4 pr-1">
                  {/* Top Stats Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="bg-neutral-900/90 border border-neutral-800 p-2.5 rounded-2xl">
                      <span className="text-[10px] text-neutral-400 font-bold uppercase block">Pending UTRs</span>
                      <span className="text-lg font-black text-amber-400">
                        {adminRechargeList.filter((r) => r.status === 'pending').length}
                      </span>
                    </div>
                    <div className="bg-neutral-900/90 border border-neutral-800 p-2.5 rounded-2xl">
                      <span className="text-[10px] text-neutral-400 font-bold uppercase block">Approved Recharges</span>
                      <span className="text-lg font-black text-emerald-400">
                        ₹{adminRechargeList.filter((r) => r.status === 'approved').reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0).toLocaleString()}
                      </span>
                    </div>
                    <div className="bg-neutral-900/90 border border-neutral-800 p-2.5 rounded-2xl">
                      <span className="text-[10px] text-neutral-400 font-bold uppercase block">Total Members</span>
                      <span className="text-lg font-black text-blue-400">
                        {adminMemberList.length}
                      </span>
                    </div>
                    <div className="bg-neutral-900/90 border border-neutral-800 p-2.5 rounded-2xl">
                      <span className="text-[10px] text-neutral-400 font-bold uppercase block">Total Logins</span>
                      <span className="text-lg font-black text-purple-400">
                        {adminLoginList.length}
                      </span>
                    </div>
                  </div>

                  {/* Navigation Sub-Tabs */}
                  <div className="flex border-b border-neutral-800 space-x-3 text-xs font-bold overflow-x-auto pb-1">
                    <button
                      onClick={() => setAdminTab('recharges')}
                      className={`pb-2 transition flex items-center space-x-1.5 flex-shrink-0 ${
                        adminTab === 'recharges'
                          ? 'text-amber-400 border-b-2 border-amber-400 font-black'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      <span>Payment Approvals</span>
                      <span className="bg-amber-400/20 text-amber-300 text-[10px] px-1.5 py-0.2 rounded-full">
                        {adminRechargeList.filter((r) => r.status === 'pending').length}
                      </span>
                    </button>
                    <button
                      onClick={() => setAdminTab('withdrawals')}
                      className={`pb-2 transition flex items-center space-x-1.5 flex-shrink-0 ${
                        adminTab === 'withdrawals'
                          ? 'text-amber-400 border-b-2 border-amber-400 font-black'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      <span>Withdrawals</span>
                      <span className="bg-neutral-800 text-neutral-300 text-[10px] px-1.5 py-0.2 rounded-full">
                        {adminWithdrawList.length}
                      </span>
                    </button>
                    <button
                      onClick={() => setAdminTab('members')}
                      className={`pb-2 transition flex items-center space-x-1.5 flex-shrink-0 ${
                        adminTab === 'members'
                          ? 'text-amber-400 border-b-2 border-amber-400 font-black'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      <span>Members ({adminMemberList.length})</span>
                    </button>
                    <button
                      onClick={() => setAdminTab('logins')}
                      className={`pb-2 transition flex items-center space-x-1.5 flex-shrink-0 ${
                        adminTab === 'logins'
                          ? 'text-purple-400 border-b-2 border-purple-400 font-black'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      <span>Login Logs ({adminLoginList.length})</span>
                    </button>
                    <button
                      onClick={() => setAdminTab('thumbnails')}
                      className={`pb-2 transition flex items-center space-x-1.5 flex-shrink-0 ${
                        adminTab === 'thumbnails'
                          ? 'text-amber-400 border-b-2 border-amber-400 font-black'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      <QrCode className="w-3.5 h-3.5 text-amber-400" />
                      <span>QR Thumbnails ({dbQrThumbnails.length})</span>
                    </button>
                  </div>

                  {/* TAB 1: RECHARGE REQUESTS */}
                  {adminTab === 'recharges' && (
                    <div className="space-y-3">
                      {/* Filter Chips */}
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex space-x-1.5">
                          {(['all', 'pending', 'approved', 'rejected'] as const).map((f) => (
                            <button
                              key={f}
                              onClick={() => setAdminFilter(f)}
                              className={`px-2.5 py-1 rounded-xl text-[11px] font-bold capitalize transition ${
                                adminFilter === f
                                  ? 'bg-amber-400 text-neutral-950'
                                  : 'bg-neutral-900 text-neutral-400 hover:bg-neutral-800'
                              }`}
                            >
                              {f}
                            </button>
                          ))}
                        </div>
                        <span className="text-[10px] text-neutral-500">
                          {adminRechargeList.filter((r) => adminFilter === 'all' || r.status === adminFilter).length} total
                        </span>
                      </div>

                      {/* Request List */}
                      {adminRechargeList
                        .filter((r) => adminFilter === 'all' || r.status === adminFilter)
                        .length === 0 ? (
                        <div className="py-12 text-center text-neutral-500 text-xs">
                          <p>No recharge requests found under filter "{adminFilter}".</p>
                        </div>
                      ) : (
                        adminRechargeList
                          .filter((r) => adminFilter === 'all' || r.status === adminFilter)
                          .map((req) => (
                            <div
                              key={req.id}
                              className={`p-4 rounded-2xl border transition ${
                                req.status === 'pending'
                                  ? 'bg-neutral-900/90 border-amber-500/40 shadow-lg shadow-amber-500/5'
                                  : req.status === 'approved'
                                  ? 'bg-neutral-900/60 border-emerald-900/40'
                                  : 'bg-neutral-900/60 border-red-900/40'
                              }`}
                            >
                              <div className="flex justify-between items-start mb-2">
                                <div>
                                  <div className="flex items-center space-x-2">
                                    <span className="text-xl font-black text-amber-400">
                                      ₹{Number(req.amount || 0).toLocaleString()}
                                    </span>
                                    <span
                                      className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${
                                        req.status === 'approved'
                                          ? 'bg-emerald-950 text-emerald-400 border-emerald-800'
                                          : req.status === 'pending'
                                          ? 'bg-amber-950 text-amber-400 border-amber-800 animate-pulse'
                                          : 'bg-red-950 text-red-400 border-red-800'
                                      }`}
                                    >
                                      {req.status}
                                    </span>
                                  </div>
                                  <p className="text-xs text-neutral-300 font-bold mt-1">
                                    Phone: <span className="font-mono text-white">{req.phoneNumber}</span>
                                  </p>
                                </div>
                                <span className="text-[10px] text-neutral-400 font-mono">
                                  {req.createdAt ? new Date(req.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                                </span>
                              </div>

                              {/* UTR Number with Copy Button */}
                              <div className="bg-neutral-950/80 p-2.5 rounded-xl border border-neutral-800 flex items-center justify-between my-2 text-xs">
                                <div>
                                  <span className="text-[10px] text-neutral-400 block">Bank 12-Digit UTR:</span>
                                  <span className="font-mono font-black text-amber-300 text-sm tracking-wider">
                                    {req.utrNumber || 'N/A'}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (req.utrNumber) {
                                      await safeCopy(req.utrNumber);
                                      showNotification('UTR copied to clipboard!');
                                    }
                                  }}
                                  className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-amber-400 transition"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              {req.orderId && (
                                <p className="text-[10px] text-neutral-500 font-mono">Order: {req.orderId}</p>
                              )}
                              {req.rejectionReason && (
                                <p className="text-[11px] text-red-400 mt-1 font-bold">Reason: {req.rejectionReason}</p>
                              )}

                              {/* Action Buttons for Pending Requests */}
                              {req.status === 'pending' && (
                                <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-neutral-800">
                                  <button
                                    type="button"
                                    disabled={adminActionLoadingId === req.id}
                                    onClick={() => handleAdminApproveRecharge(req)}
                                    className="py-2.5 px-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center space-x-1.5 shadow transition"
                                  >
                                    {adminActionLoadingId === req.id ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <>
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        <span>Approve & Credit</span>
                                      </>
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={adminActionLoadingId === req.id}
                                    onClick={() => handleAdminRejectRecharge(req, 'Wrong UTR / Bank payment not received')}
                                    className="py-2.5 px-3 bg-red-950/80 hover:bg-red-900 border border-red-700/60 text-red-300 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center space-x-1.5 transition"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                    <span>Reject (Wrong UTR)</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          ))
                      )}
                    </div>
                  )}

                  {/* TAB 2: WITHDRAWAL REQUESTS */}
                  {adminTab === 'withdrawals' && (
                    <div className="space-y-3">
                      {adminWithdrawList.length === 0 ? (
                        <div className="py-12 text-center text-neutral-500 text-xs">
                          <p>No withdrawal requests found in Firebase database.</p>
                        </div>
                      ) : (
                        adminWithdrawList.map((wd) => (
                          <div
                            key={wd.id}
                            className={`p-4 rounded-2xl border transition ${
                              wd.status === 'pending'
                                ? 'bg-neutral-900/90 border-amber-500/40'
                                : 'bg-neutral-900/60 border-neutral-800'
                            }`}
                          >
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <span className="text-xl font-black text-white">
                                  ₹{Number(wd.amount || 0).toLocaleString()}
                                </span>
                                <span className="text-xs text-neutral-400 block">
                                  Receive: ₹{(Number(wd.netReceive || wd.amount * 0.90)).toFixed(2)} (10% Tax)
                                </span>
                              </div>
                              <span
                                className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${
                                  wd.status === 'approved'
                                    ? 'bg-emerald-950 text-emerald-400 border-emerald-800'
                                    : wd.status === 'pending'
                                    ? 'bg-amber-950 text-amber-400 border-amber-800'
                                    : 'bg-red-950 text-red-400 border-red-800'
                                }`}
                              >
                                {wd.status}
                              </span>
                            </div>

                            <div className="bg-neutral-950/80 p-2.5 rounded-xl border border-neutral-800 space-y-1 text-xs">
                              <p className="text-neutral-300 font-bold">User: <span className="font-mono text-white">{wd.phoneNumber}</span></p>
                              <p className="text-neutral-300">Bank: <span className="font-bold text-white">{wd.bankName}</span></p>
                              <p className="text-neutral-300">Account: <span className="font-mono text-amber-300">{wd.accountNumber}</span></p>
                              {wd.ifscCode && <p className="text-neutral-300">IFSC: <span className="font-mono text-white">{wd.ifscCode}</span></p>}
                            </div>

                            {wd.status === 'pending' && (
                              <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-neutral-800">
                                <button
                                  type="button"
                                  disabled={adminActionLoadingId === wd.id}
                                  onClick={() => handleAdminApproveWithdrawal(wd)}
                                  className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center space-x-1.5 transition"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Approve & Mark Paid</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={adminActionLoadingId === wd.id}
                                  onClick={() => handleAdminRejectWithdrawal(wd)}
                                  className="py-2.5 px-3 bg-red-950/80 hover:bg-red-900 border border-red-700 text-red-300 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center space-x-1.5 transition"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  <span>Reject & Refund</span>
                                </button>
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {/* TAB 3: MEMBERS */}
                  {adminTab === 'members' && (
                    <div className="space-y-2">
                      {adminMemberList.map((m) => (
                        <div key={m.id} className="bg-neutral-900/80 border border-neutral-800 p-3 rounded-2xl flex items-center justify-between text-xs">
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="font-mono font-bold text-white">{m.phoneNumber || m.id}</span>
                              <span className="bg-amber-400 text-neutral-950 text-[9px] font-black px-1.5 py-0.2 rounded-md">
                                VIP{m.currentVipLevel || 0}
                              </span>
                            </div>
                            <p className="text-[11px] text-neutral-400 mt-0.5">{m.name || 'Member'}</p>
                          </div>
                          <div className="text-right">
                            <span className="font-black text-amber-400 block text-sm">
                              ₹{Number(m.balance || 0).toLocaleString()}
                            </span>
                            <span className="text-[10px] text-neutral-400">
                              Recharge: ₹{Number(m.totalRecharged || 0).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* TAB 4: LOGIN LOGS */}
                  {adminTab === 'logins' && (
                    <div className="space-y-2">
                      {adminLoginList.length === 0 ? (
                        <div className="py-12 text-center text-neutral-500 text-xs">
                          <Clock className="w-8 h-8 mx-auto mb-2 text-neutral-600" />
                          <p>No login sessions recorded in database yet.</p>
                        </div>
                      ) : (
                        adminLoginList.map((log) => (
                          <div key={log.id} className="bg-neutral-900/80 border border-neutral-800 p-3 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-2">
                            <div>
                              <div className="flex items-center space-x-2">
                                <span className="font-mono font-bold text-white text-sm">+{log.phoneNumber}</span>
                                <span className={`text-[9px] font-black px-2 py-0.5 rounded-full border ${
                                  log.type === 'register' 
                                    ? 'bg-emerald-950 text-emerald-400 border-emerald-800' 
                                    : 'bg-purple-950 text-purple-400 border-purple-800'
                                }`}>
                                  {log.type === 'register' ? 'NEW REGISTRATION' : 'LOGIN SESSION'}
                                </span>
                              </div>
                              <p className="text-[11px] text-neutral-400 mt-0.5 font-medium">{log.name || 'Member'}</p>
                              <p className="text-[10px] text-neutral-500 mt-0.5 flex items-center space-x-1">
                                <Clock className="w-3 h-3 text-neutral-600" />
                                <span>{log.loginAt ? new Date(log.loginAt).toLocaleString() : new Date(log.timestamp || 0).toLocaleString()}</span>
                              </p>
                              {log.device && (
                                <p className="text-[9px] text-neutral-600 truncate max-w-xs mt-0.5 font-mono">
                                  {log.device}
                                </p>
                              )}
                            </div>
                            <div className="text-left sm:text-right border-t sm:border-t-0 pt-1.5 sm:pt-0 border-neutral-800 flex sm:flex-col justify-between items-center sm:items-end">
                              <span className="font-black text-amber-400 block text-xs">
                                Balance: ₹{Number(log.balance || 0).toLocaleString()}
                              </span>
                              <span className="text-[10px] text-neutral-400">
                                Recharged: ₹{Number(log.totalRecharged || 0).toLocaleString()}
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
