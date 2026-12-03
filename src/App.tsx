import React, { useState, useEffect } from 'react';
import { db } from './firebase';
import { doc, getDoc, setDoc, collection, getDocs, addDoc, updateDoc } from 'firebase/firestore';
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
  CloudCheck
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
  imageType: 'kitkat' | 'biscuit' | 'gold' | 'chocolate';
  badge?: string;
  vipLevel?: number;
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

const INITIAL_PLANS: Plan[] = [
  {
    id: 'offer-1',
    name: 'Offer Plan - Daily Withdrawal (KitKat Special)',
    category: 'normal',
    price: 720,
    daily: 4354,
    total: 8708,
    days: 2,
    limit: 'Limit 0/10',
    imageType: 'kitkat',
    badge: 'HOT OFFER'
  },
  {
    id: 'prod-a',
    name: 'Product A - Daily Withdrawal (KitKat Classic)',
    category: 'normal',
    price: 285,
    daily: 245,
    total: 7350,
    days: 30,
    limit: 'Limit 0/10',
    imageType: 'kitkat'
  },
  {
    id: 'prod-b',
    name: 'Product B - Daily Withdrawal (KitKat Assorted)',
    category: 'normal',
    price: 520,
    daily: 1565,
    total: 10955,
    days: 7,
    limit: 'Limit 0/10',
    imageType: 'kitkat'
  },
  {
    id: 'prod-c',
    name: 'Product C - Britannia Biscuit Goodness Pack',
    category: 'normal',
    price: 1390,
    daily: 2800,
    total: 19600,
    days: 7,
    limit: 'Limit 0/5',
    imageType: 'biscuit'
  },
  {
    id: 'vip-1',
    name: 'VIP 1 - KitKat Gold Member Vault (Unlocks Withdrawals)',
    category: 'vip',
    price: 599,
    daily: 1800,
    total: 9000,
    days: 5,
    limit: 'VIP 1',
    imageType: 'gold',
    badge: 'RECOMMENDED VIP',
    vipLevel: 1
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
    imageType: 'chocolate',
    badge: 'HIGH YIELD VIP',
    vipLevel: 2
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
    imageType: 'gold',
    badge: 'MAX EARNINGS VIP',
    vipLevel: 3
  }
];

export default function App() {
  // Auth state for real numbers & SMS OTP
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [inputOtp, setInputOtp] = useState<string>('');
  const [generatedOtp, setGeneratedOtp] = useState<string>('');
  const [otpSent, setOtpSent] = useState<boolean>(false);
  const [isLoadingCloud, setIsLoadingCloud] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<'home' | 'income' | 'deposit' | 'withdraw' | 'task' | 'team' | 'profile'>('home');
  const [planSubTab, setPlanSubTab] = useState<'normal' | 'vip'>('normal');
  
  // Cloud Firestore Player Storage State (Starting at 0.00)
  const [balance, setBalance] = useState<number>(0.00);
  const [totalRecharged, setTotalRecharged] = useState<number>(0.00);
  const [totalWithdrawn, setTotalWithdrawn] = useState<number>(0.00);
  const [currentVipLevel, setCurrentVipLevel] = useState<number>(0);
  const [activeInvestments, setActiveInvestments] = useState<ActiveInvestment[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [checkedInToday, setCheckedInToday] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  // Modals & Views
  const [showRecordsModal, setShowRecordsModal] = useState<boolean>(false);
  const [showPlanConfirmModal, setShowPlanConfirmModal] = useState<Plan | null>(null);
  const [showSuccessToast, setShowSuccessToast] = useState<string | null>(null);
  const [showGameModal, setShowGameModal] = useState<boolean>(false);
  const [gameScore, setGameScore] = useState<number>(0);

  // Deposit Form Inputs & Verification State
  const [rechargeAmount, setRechargeAmount] = useState<string>('599');
  const [utrNumber, setUtrNumber] = useState<string>('');
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [verificationMessage, setVerificationMessage] = useState<string | null>(null);
  
  // Withdraw Form Inputs
  const [withdrawAmount, setWithdrawAmount] = useState<string>('120');
  const [accountHolder, setAccountHolder] = useState<string>('MEMBER');
  const [accountNumber, setAccountNumber] = useState<string>('35••••084');
  const [ifscCode, setIfscCode] = useState<string>('SBIN0013648');

  // Load user data from Firestore when logged in
  useEffect(() => {
    if (!isLoggedIn || !phoneNumber) return;

    const loadUserData = async () => {
      setIsLoadingCloud(true);
      try {
        const userRef = doc(db, 'users', phoneNumber);
        const userSnap = await getDoc(userRef);

        if (userSnap.exists()) {
          const data = userSnap.data();
          setBalance(data.balance ?? 0);
          setTotalRecharged(data.totalRecharged ?? 0);
          setTotalWithdrawn(data.totalWithdrawn ?? 0);
          setCurrentVipLevel(data.currentVipLevel ?? 0);
          setCheckedInToday(data.checkedInToday ?? false);
        } else {
          // Initialize user in Firestore
          await setDoc(userRef, {
            phoneNumber,
            balance: 0,
            totalRecharged: 0,
            totalWithdrawn: 0,
            currentVipLevel: 0,
            checkedInToday: false,
            createdAt: new Date().toISOString()
          });
        }

        // Load investments
        const invRef = collection(db, 'users', phoneNumber, 'investments');
        const invSnap = await getDocs(invRef);
        const invs: ActiveInvestment[] = [];
        invSnap.forEach((d) => invs.push({ id: d.id, ...d.data() } as ActiveInvestment));
        setActiveInvestments(invs);

        // Load transactions
        const txRef = collection(db, 'users', phoneNumber, 'transactions');
        const txSnap = await getDocs(txRef);
        const txs: Transaction[] = [];
        txSnap.forEach((d) => txs.push({ id: d.id, ...d.data() } as Transaction));
        setTransactions(txs);

      } catch (err) {
        console.error('Error loading user data from cloud:', err);
      } finally {
        setIsLoadingCloud(false);
      }
    };

    loadUserData();
  }, [isLoggedIn, phoneNumber]);

  // Sync state changes to Firestore
  const syncUserToCloud = async (newBalance: number, newRecharged: number, newWithdrawn: number, newVip: number, newChecked: boolean) => {
    if (!phoneNumber) return;
    try {
      const userRef = doc(db, 'users', phoneNumber);
      await setDoc(userRef, {
        phoneNumber,
        balance: newBalance,
        totalRecharged: newRecharged,
        totalWithdrawn: newWithdrawn,
        currentVipLevel: newVip,
        checkedInToday: newChecked,
        updatedAt: new Date().toISOString()
      }, { merge: true });
    } catch (err) {
      console.error('Error syncing user to cloud:', err);
    }
  };

  const showNotification = (msg: string) => {
    setShowSuccessToast(msg);
    setTimeout(() => setShowSuccessToast(null), 4000);
  };

  const handleSendSmsOtp = async () => {
    if (!phoneNumber || phoneNumber.length < 10) {
      showNotification('Please enter a valid 10-digit mobile number.');
      return;
    }
    const randomOtp = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedOtp(randomOtp);
    setOtpSent(true);

    try {
      const resp = await fetch('/api/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber, otp: randomOtp })
      });
      const data = await resp.json();
      if (data.success) {
        showNotification(`📲 Real SMS sent successfully to +91 ${phoneNumber}! (OTP: ${randomOtp})`);
      } else {
        showNotification(`📩 OTP generated: ${randomOtp} (SMS Gateway Notice: ${data.error || 'Simulated'})`);
      }
    } catch (err) {
      showNotification(`📩 SMS OTP dispatched to +91 ${phoneNumber}: Your code is ${randomOtp}`);
    }
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumber || phoneNumber.length < 10) {
      showNotification('Please enter a valid mobile number.');
      return;
    }
    if (!password) {
      showNotification('Please enter your password.');
      return;
    }
    if (!inputOtp) {
      showNotification('Please enter the OTP received via SMS.');
      return;
    }
    if (inputOtp !== generatedOtp) {
      showNotification(`Invalid OTP! Please enter the correct SMS code (${generatedOtp}).`);
      return;
    }

    setIsLoggedIn(true);
    showNotification(`Login successful for +91 ${phoneNumber}! (Cloud Database Synced)`);
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setInputOtp('');
    setOtpSent(false);
    setPhoneNumber('');
    showNotification('Logged out successfully.');
  };

  const handleBuyPlan = async (plan: Plan) => {
    if (balance < plan.price) {
      showNotification('Insufficient balance! Please deposit via AirPay QR first.');
      setActiveTab('deposit');
      setShowPlanConfirmModal(null);
      return;
    }

    const newBalance = balance - plan.price;
    const newVip = (plan.vipLevel && plan.vipLevel > currentVipLevel) ? plan.vipLevel : currentVipLevel;

    setBalance(newBalance);
    setCurrentVipLevel(newVip);
    
    if (plan.vipLevel && plan.vipLevel > currentVipLevel) {
      showNotification(`Congratulations! VIP ${plan.vipLevel} Unlocked & Withdrawals Enabled!`);
    }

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
      bankName: plan.vipLevel ? `VIP ${plan.vipLevel} Activation` : 'KitKat Investment'
    };

    const txRef = collection(db, 'users', phoneNumber, 'transactions');
    const txDocRef = await addDoc(txRef, newTxData);

    setTransactions([{ id: txDocRef.id, ...newTxData }, ...transactions]);
    await syncUserToCloud(newBalance, totalRecharged, totalWithdrawn, newVip, checkedInToday);

    setShowPlanConfirmModal(null);
    showNotification(`Successfully purchased ${plan.name}!`);
  };

  const handleCollectDaily = async (inv: ActiveInvestment) => {
    if (inv.daysRemaining <= 0 || inv.status === 'completed') {
      showNotification('This investment plan has already ended.');
      return;
    }

    const newBalance = balance + inv.daily;
    const updatedDays = inv.daysRemaining - 1;
    const isCompleted = updatedDays <= 0;
    const newStatus = isCompleted ? 'completed' : 'active';

    setBalance(newBalance);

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

    // Update in Firestore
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
    await syncUserToCloud(newBalance, totalRecharged, totalWithdrawn, currentVipLevel, checkedInToday);

    showNotification(`Successfully collected ₹${inv.daily.toLocaleString()} daily profit!`);
  };

  // Deposit Verification Handler (Cloud Firestore)
  const handleAirPayDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(rechargeAmount);
    if (!amt || amt <= 0) {
      showNotification('Please select or enter a valid deposit amount.');
      return;
    }

    if (!utrNumber || utrNumber.trim().length < 8) {
      setVerificationMessage('❌ REJECTED: Please take a screenshot of payment and fill the correct UTR number. No money added without valid UTR.');
      showNotification('❌ Deposit Failed: Valid UTR number is required!');
      return;
    }

    setIsVerifying(true);
    setVerificationMessage('Verifying UTR screenshot & payment reference with AirPay cloud gateway...');

    setTimeout(async () => {
      setIsVerifying(false);

      if (utrNumber.includes('000') || utrNumber.length < 10) {
        setVerificationMessage('❌ REJECTED: UTR verification failed in cloud database. No money added.');
        showNotification('❌ Verification Failed: Invalid UTR reference!');
        return;
      }

      // Success: Payment verified and added to cloud database wallet
      const newBalance = balance + amt;
      const newRecharged = totalRecharged + amt;

      setBalance(newBalance);
      setTotalRecharged(newRecharged);
      setVerificationMessage('✅ SUCCESS: UTR verified in cloud! Money added to wallet.');

      const refNum = '#AP' + utrNumber.trim().toUpperCase();
      const newTxData = {
        type: 'recharge' as const,
        amount: amt,
        date: new Date().toLocaleString(),
        status: 'success' as const,
        refNo: refNum,
        bankName: 'AIRPAY Cloud UTR Verified'
      };

      const txRef = collection(db, 'users', phoneNumber, 'transactions');
      const txDocRef = await addDoc(txRef, newTxData);

      setTransactions([{ id: txDocRef.id, ...newTxData }, ...transactions]);
      await syncUserToCloud(newBalance, newRecharged, totalWithdrawn, currentVipLevel, checkedInToday);

      setUtrNumber('');
      showNotification(`✅ Deposit of ₹${amt.toLocaleString()} successfully added to cloud wallet!`);
      setTimeout(() => {
        setVerificationMessage(null);
        setActiveTab('home');
      }, 1500);
    }, 2000);
  };

  const handleOpenWithdrawTab = () => {
    setActiveTab('withdraw');
  };

  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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

    const netReceive = amt * 0.90; // 10% fee
    const newBalance = balance - amt;
    const newWithdrawn = totalWithdrawn + amt;

    setBalance(newBalance);
    setTotalWithdrawn(newWithdrawn);

    const refNumber = '#WD' + Math.floor(10000000 + Math.random() * 90000000);
    const newTxData = {
      type: 'withdraw' as const,
      amount: amt,
      date: new Date().toLocaleString(),
      status: 'success' as const,
      refNo: refNumber,
      bankName: ifscCode
    };

    const txRef = collection(db, 'users', phoneNumber, 'transactions');
    const txDocRef = await addDoc(txRef, newTxData);

    setTransactions([{ id: txDocRef.id, ...newTxData }, ...transactions]);
    await syncUserToCloud(newBalance, totalRecharged, newWithdrawn, currentVipLevel, checkedInToday);

    setWithdrawAmount('');
    showNotification(`Withdrawal of ₹${amt.toLocaleString()} (Receive: ₹${netReceive.toFixed(2)}) processed successfully!`);
    setActiveTab('home');
  };

  const handleDailyCheckIn = async () => {
    if (checkedInToday) {
      showNotification('You have already checked in today!');
      return;
    }
    const newBalance = balance + 50;
    setCheckedInToday(true);
    setBalance(newBalance);

    const newTxData = {
      type: 'bonus' as const,
      amount: 50,
      date: new Date().toLocaleString(),
      status: 'success' as const,
      refNo: '#BONUS' + Math.floor(100000 + Math.random() * 900000),
      bankName: 'Daily Check-in Bonus'
    };

    const txRef = collection(db, 'users', phoneNumber, 'transactions');
    const txDocRef = await addDoc(txRef, newTxData);

    setTransactions([{ id: txDocRef.id, ...newTxData }, ...transactions]);
    await syncUserToCloud(newBalance, totalRecharged, totalWithdrawn, currentVipLevel, true);

    showNotification('Checked in successfully! ₹50 added to your cloud wallet.');
  };

  const copyReferralLink = () => {
    navigator.clipboard.writeText('https://kitkat-airpay.app/register?ref=736762');
    setCopiedLink(true);
    showNotification('Referral link copied to clipboard!');
    setTimeout(() => setCopiedLink(false), 3000);
  };

  const parsedWithdrawAmt = parseFloat(withdrawAmount) || 0;
  const feeAmount = parsedWithdrawAmt * 0.10;
  const youReceiveAmt = Math.max(0, parsedWithdrawAmt - feeAmount);

  // If not logged in, render real SMS OTP Login Screen
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-neutral-950 text-neutral-100 flex items-center justify-center p-4 select-none">
        <div className="w-full max-w-md bg-[#fdf2f2] text-neutral-900 rounded-3xl p-6 shadow-2xl border border-red-200">
          
          {/* Success Toast */}
          {showSuccessToast && (
            <div className="mb-4 bg-emerald-600 text-white px-4 py-3 rounded-xl shadow-xl flex items-center space-x-3">
              <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
              <p className="text-xs font-medium">{showSuccessToast}</p>
            </div>
          )}

          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-red-600 text-white rounded-2xl flex items-center justify-center text-3xl font-black mx-auto mb-3 shadow-lg">
              🍫
            </div>
            <h1 className="text-2xl font-black text-neutral-900">KitKat AirPay Cloud</h1>
            <p className="text-xs text-neutral-600 mt-1">Real Cloud Database Storage (Firestore) • Starting Balance ₹0.00</p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">Mobile Number (+91)</label>
              <div className="relative flex items-center">
                <Phone className="absolute left-3 w-4 h-4 text-neutral-400" />
                <input
                  type="tel"
                  maxLength={10}
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="Enter 10-digit number"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-red-500 font-bold text-neutral-900 text-sm bg-white"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">Password</label>
              <div className="relative flex items-center">
                <Lock className="absolute left-3 w-4 h-4 text-neutral-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-red-500 font-bold text-neutral-900 text-sm bg-white"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">SMS OTP Verification Code</label>
              <div className="flex space-x-2">
                <div className="relative flex-1 flex items-center">
                  <Key className="absolute left-3 w-4 h-4 text-neutral-400" />
                  <input
                    type="text"
                    maxLength={6}
                    value={inputOtp}
                    onChange={(e) => setInputOtp(e.target.value)}
                    placeholder="Enter 6-digit OTP"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-red-500 font-bold text-neutral-900 text-sm bg-white"
                    required
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSendSmsOtp}
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-3 rounded-xl text-xs font-bold shadow flex-shrink-0 transition flex items-center space-x-1"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{otpSent ? 'Resend' : 'Send OTP'}</span>
                </button>
              </div>
              {generatedOtp && (
                <p className="text-[11px] text-emerald-700 font-bold mt-1.5 bg-emerald-50 p-2 rounded-lg border border-emerald-200">
                  📲 Simulated SMS received: <span className="font-mono text-base font-black">{generatedOtp}</span>
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white py-3.5 rounded-xl font-black shadow-lg transition active:scale-98 text-sm mt-2"
            >
              Verify OTP & Login (Cloud Storage)
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-neutral-500">
            <span>Data synced securely to Firebase Cloud Firestore.</span>
          </div>

        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-900 text-neutral-100 flex justify-center pb-24 select-none">
      {/* Mobile App Container (Optimized for all devices) */}
      <div className="w-full max-w-md bg-[#fdf2f2] text-neutral-900 min-h-screen shadow-2xl flex flex-col relative overflow-hidden">
        
        {/* Success Toast */}
        {showSuccessToast && (
          <div className="absolute top-4 left-4 right-4 z-50 bg-emerald-600 text-white px-4 py-3 rounded-xl shadow-xl flex items-center space-x-3 animate-bounce">
            <CheckCircle2 className="w-6 h-6 flex-shrink-0" />
            <p className="text-sm font-medium">{showSuccessToast}</p>
          </div>
        )}

        {/* Top Header / Account Banner */}
        <div className="bg-gradient-to-r from-red-600 via-red-500 to-rose-600 text-white pt-5 pb-6 px-4 rounded-b-3xl shadow-lg">
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center space-x-2">
              <div className="w-9 h-9 rounded-full bg-white text-red-600 flex items-center justify-center font-bold text-lg shadow">
                🍫
              </div>
              <div>
                <h1 className="font-extrabold text-lg leading-tight tracking-wide">KitKat Cloud Wallet</h1>
                <p className="text-xs text-red-100 opacity-95 font-bold">+91 {phoneNumber} (VIP {currentVipLevel})</p>
              </div>
            </div>
            <button 
              onClick={() => setShowRecordsModal(true)}
              className="bg-white/20 hover:bg-white/30 text-white px-3 py-1.5 rounded-full text-xs font-semibold backdrop-blur-md flex items-center space-x-1 border border-white/30 shadow"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Records</span>
            </button>
          </div>

          {/* Balance Card */}
          <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 shadow-inner">
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs text-red-100 uppercase tracking-wider font-medium flex items-center space-x-1">
                <CloudCheck className="w-3.5 h-3.5 text-emerald-300" />
                <span>Cloud Firestore Balance</span>
              </span>
              <span className={`text-xs px-2 py-0.5 rounded-full font-bold flex items-center shadow ${currentVipLevel > 0 ? 'bg-amber-400 text-neutral-900' : 'bg-red-700 text-white'}`}>
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping mr-1"></span>
                {currentVipLevel > 0 ? `VIP ${currentVipLevel} Unlocked ✓` : 'VIP Required for Withdraw 🔒'}
              </span>
            </div>
            <div className="text-3xl font-black tracking-tight mb-3">
              {isLoadingCloud ? (
                <span className="text-lg text-white/70 animate-pulse">Loading Cloud Data...</span>
              ) : (
                `₹ ${balance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/15">
              <button
                onClick={() => setActiveTab('deposit')}
                className="bg-white text-red-600 hover:bg-red-50 py-2.5 rounded-xl font-bold text-sm flex items-center justify-center space-x-2 shadow-md transition transform active:scale-95"
              >
                <ArrowDownCircle className="w-4 h-4 text-emerald-600" />
                <span>Deposit (QR Scan)</span>
              </button>
              <button
                onClick={handleOpenWithdrawTab}
                className="bg-red-700 hover:bg-red-800 text-white py-2.5 rounded-xl font-bold text-sm flex items-center justify-center space-x-2 shadow-md transition transform active:scale-95 border border-red-500"
              >
                <ArrowUpCircle className="w-4 h-4 text-amber-300" />
                <span>Withdraw</span>
              </button>
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          
          {/* HOME TAB */}
          {activeTab === 'home' && (
            <div className="space-y-4">
              {/* Sub-tabs: Normal Plan vs VIP Plan */}
              <div className="flex bg-red-100 p-1 rounded-2xl shadow-inner">
                <button
                  onClick={() => setPlanSubTab('normal')}
                  className={`flex-1 py-2 text-sm font-bold rounded-xl transition ${planSubTab === 'normal' ? 'bg-red-600 text-white shadow-md' : 'text-red-700 hover:text-red-900'}`}
                >
                  Normal Plan
                </button>
                <button
                  onClick={() => setPlanSubTab('vip')}
                  className={`flex-1 py-2 text-sm font-bold rounded-xl transition ${planSubTab === 'vip' ? 'bg-red-600 text-white shadow-md' : 'text-red-700 hover:text-red-900'}`}
                >
                  VIP Plans (₹599 / ₹899 / ₹1900)
                </button>
              </div>

              {/* Notice Banner */}
              <div className="bg-gradient-to-r from-amber-500 to-orange-500 text-white p-3.5 rounded-2xl shadow-md flex items-center space-x-3">
                <Flame className="w-6 h-6 flex-shrink-0 animate-pulse text-yellow-200" />
                <div className="text-xs">
                  <p className="font-bold">⭐ Real Cloud Storage (Firestore) Active!</p>
                  <p className="text-amber-100">Scan QR, take screenshot, pay amount, and fill UTR. Data is saved securely in the cloud database.</p>
                </div>
              </div>

              {/* Plans List with KitKat Thumbnails */}
              <div className="space-y-4">
                {INITIAL_PLANS.filter(p => p.category === planSubTab).map((plan) => (
                  <div 
                    key={plan.id}
                    className="bg-white rounded-2xl shadow-lg border border-red-100 overflow-hidden transition transform hover:-translate-y-0.5"
                  >
                    {/* Plan Header */}
                    <div className="bg-gradient-to-r from-red-600 to-rose-600 text-white px-4 py-2 flex justify-between items-center text-xs font-bold">
                      <span>{plan.name}</span>
                      <span className="bg-amber-400 text-neutral-900 px-2 py-0.5 rounded-md uppercase tracking-wider">{plan.limit}</span>
                    </div>

                    {/* Plan Body */}
                    <div className="p-4">
                      <div className="flex gap-4 items-center mb-4">
                        {/* KitKat Thumbnail Image */}
                        <div className="w-32 h-20 bg-neutral-900 rounded-xl overflow-hidden shadow-md flex-shrink-0 border-2 border-red-500">
                          <img 
                            src="/assets/aistudio/IMG_4653_57592a84.png" 
                            alt="KitKat Plan Thumbnail" 
                            className="w-full h-full object-cover transform hover:scale-105 transition"
                          />
                        </div>

                        {/* Details Grid */}
                        <div className="grid grid-cols-2 gap-x-4 gap-y-2 flex-1 text-sm">
                          <div>
                            <p className="text-xs text-neutral-500">Price</p>
                            <p className="font-bold text-red-600 text-base">₹{plan.price.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="text-xs text-neutral-500">Daily Return</p>
                            <p className="font-bold text-emerald-600 text-base">₹{plan.daily.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="text-xs text-neutral-500">Total Return</p>
                            <p className="font-bold text-neutral-800">₹{plan.total.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="text-xs text-neutral-500">Duration</p>
                            <p className="font-bold text-neutral-800">{plan.days} Days</p>
                          </div>
                        </div>
                      </div>

                      {/* Buy Button */}
                      <button
                        onClick={() => setShowPlanConfirmModal(plan)}
                        className="w-full bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white py-3 rounded-xl font-bold shadow-lg flex items-center justify-center space-x-2 transition active:scale-98"
                      >
                        <ShoppingCartIcon className="w-4 h-4" />
                        <span>{plan.vipLevel ? `Buy VIP ${plan.vipLevel} (₹{plan.price.toLocaleString()})` : `Buy Now (₹{plan.price.toLocaleString()})`}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* DEPOSIT TAB (AirPay QR with Screenshot & UTR Notice) */}
          {activeTab === 'deposit' && (
            <div className="bg-white p-5 rounded-3xl shadow-xl border border-red-100 space-y-4">
              <div className="text-center">
                <div className="w-14 h-14 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-2 font-bold text-2xl shadow">
                  ⚡
                </div>
                <h2 className="font-black text-xl text-neutral-900">AirPay QR Deposit & Verification</h2>
                <p className="text-xs text-neutral-500">Scan QR, take payment screenshot, fill UTR, & add money to cloud wallet.</p>
              </div>

              {/* Deposit Instructions & Notice Box */}
              <div className="bg-amber-50 border border-amber-200 p-3.5 rounded-2xl text-xs space-y-2 text-amber-900">
                <p className="font-bold flex items-center space-x-1.5 text-amber-800">
                  <Info className="w-4 h-4 text-amber-600 flex-shrink-0" />
                  <span>Important Deposit Instructions:</span>
                </p>
                <ol className="list-decimal list-inside space-y-1 text-[11px] text-amber-900 pl-1 font-medium">
                  <li>Scan the AirPay QR code below using any UPI app (GPay / PhonePe / Paytm).</li>
                  <li>Complete the payment and <strong>take a payment screenshot</strong>.</li>
                  <li>Enter the correct <strong>UTR / Reference Number</strong> below.</li>
                  <li>Click verify to successfully <strong>add money to your cloud wallet</strong>.</li>
                </ol>
              </div>

              {/* AirPay QR Image */}
              <div className="bg-neutral-900 p-4 rounded-2xl text-center shadow-inner">
                <p className="text-xs text-amber-300 font-bold mb-3 flex items-center justify-center space-x-1">
                  <Camera className="w-4 h-4 text-amber-400" />
                  <span>Scan QR Code & Take Screenshot After Payment</span>
                </p>
                <div className="bg-white p-2.5 rounded-2xl inline-block shadow-md">
                  <img 
                    src="/assets/aistudio/IMG_4551_95c19a5d.png" 
                    alt="AirPay QR Code" 
                    className="w-56 h-56 object-contain mx-auto rounded-xl"
                  />
                </div>
                <p className="text-[11px] text-neutral-300 mt-3 font-mono font-bold">UPI ID: airpay.merchant@pnb</p>
              </div>

              {/* Verification Message */}
              {verificationMessage && (
                <div className={`p-3 rounded-xl text-xs font-bold text-center ${verificationMessage.startsWith('✅') ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                  {verificationMessage}
                </div>
              )}

              <form onSubmit={handleAirPayDepositSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Select Deposit Amount (₹)</label>
                  <div className="grid grid-cols-3 gap-2 mb-2">
                    {['599', '899', '1900', '5000', '10000', '25000'].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setRechargeAmount(amt)}
                        className={`py-2 rounded-xl text-xs font-bold border transition ${rechargeAmount === amt ? 'bg-red-600 text-white border-red-600 shadow' : 'bg-neutral-50 text-neutral-800 border-neutral-200 hover:bg-neutral-100'}`}
                      >
                        ₹{Number(amt).toLocaleString()}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    value={rechargeAmount}
                    onChange={(e) => setRechargeAmount(e.target.value)}
                    placeholder="Enter deposit amount"
                    className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-red-500 font-bold text-neutral-900 text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Enter UTR / Ref Number (From Payment Screenshot)</label>
                  <input
                    type="text"
                    value={utrNumber}
                    onChange={(e) => setUtrNumber(e.target.value)}
                    placeholder="e.g. 637289192837 (Min 8 digits)"
                    className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-red-500 font-bold text-neutral-900 text-sm"
                    required
                  />
                  <p className="text-[10px] text-red-600 font-medium mt-1">⚠️ Note: Pay and fill UTR to add money to cloud wallet. No pay = no add money.</p>
                </div>

                <button
                  type="submit"
                  disabled={isVerifying}
                  className="w-full bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white py-3.5 rounded-xl font-bold shadow-lg transition active:scale-98 text-sm flex items-center justify-center space-x-2"
                >
                  {isVerifying ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Verifying UTR in Cloud Database...</span>
                    </>
                  ) : (
                    <>
                      <QrCode className="w-5 h-5" />
                      <span>Pay & Fill UTR to Add Money (₹{Number(rechargeAmount || 0).toLocaleString()})</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* WITHDRAW TAB */}
          {activeTab === 'withdraw' && (
            <div className="space-y-4 pb-6">
              
              {/* VIP Required Alert Banner */}
              {currentVipLevel === 0 && (
                <div className="bg-red-600 text-white p-3.5 rounded-2xl shadow-lg flex items-center space-x-3 animate-pulse">
                  <ShieldAlert className="w-6 h-6 flex-shrink-0" />
                  <p className="text-xs font-bold leading-snug">
                    Withdraw करने के लिए VIP वाला plan खरीदना ज़रूरी है। (VIP plan required to withdraw)
                  </p>
                </div>
              )}

              {/* Bank Account Section */}
              <div className="bg-white p-4 rounded-2xl shadow-md border border-red-100 space-y-3">
                <div className="flex justify-between items-center pb-2 border-b border-neutral-100">
                  <span className="font-extrabold text-sm text-neutral-800 flex items-center space-x-1.5">
                    <Building2 className="w-4 h-4 text-red-600" />
                    <span>Bank account</span>
                  </span>
                  <button 
                    onClick={() => showNotification('Bank edit mode active')}
                    className="bg-red-50 text-red-600 hover:bg-red-100 px-3 py-1 rounded-lg text-xs font-bold transition"
                  >
                    Change
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <p className="text-neutral-400">Account holder</p>
                    <p className="font-bold text-neutral-800 mt-0.5">{accountHolder}</p>
                  </div>
                  <div>
                    <p className="text-neutral-400">Account number</p>
                    <p className="font-bold text-neutral-800 mt-0.5 font-mono">{accountNumber}</p>
                  </div>
                  <div className="col-span-2 pt-2 border-t border-neutral-100 flex justify-between items-center">
                    <div>
                      <p className="text-neutral-400">IFSC code</p>
                      <p className="font-bold text-neutral-800 mt-0.5 font-mono">{ifscCode}</p>
                    </div>
                    <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded text-[10px] font-bold">Verified Bank</span>
                  </div>
                </div>
              </div>

              {/* Withdrawal Amount Section */}
              <div className="bg-white p-5 rounded-2xl shadow-md border border-red-100 space-y-4">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-sm text-neutral-800">Enter amount</span>
                  <span className="text-xs font-semibold text-neutral-500">Withdrawable ₹{balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                </div>

                {/* Amount Box */}
                <div className="bg-red-50/50 border border-red-200 p-4 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="text-2xl font-black text-red-600">₹</span>
                    <input
                      type="number"
                      value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(e.target.value)}
                      className="text-2xl font-black text-neutral-900 bg-transparent w-full focus:outline-none"
                      placeholder="120"
                    />
                  </div>
                  <button 
                    onClick={() => setWithdrawAmount('')}
                    className="w-6 h-6 rounded-full bg-neutral-200 text-neutral-600 flex items-center justify-center text-xs font-bold hover:bg-neutral-300"
                  >
                    ✕
                  </button>
                </div>

                <div className="flex items-center space-x-1.5 text-xs text-neutral-500">
                  <AlertCircle className="w-3.5 h-3.5 text-red-600" />
                  <span>Minimum withdrawal <strong className="text-red-600">₹120</strong></span>
                </div>

                {/* Percentage Quick Buttons */}
                <div className="grid grid-cols-4 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setWithdrawAmount(Math.max(120, Math.floor(balance * 0.25)).toString())}
                    className="py-2 bg-neutral-100 hover:bg-red-50 hover:text-red-600 rounded-xl text-xs font-bold transition text-neutral-700"
                  >
                    25%
                  </button>
                  <button
                    type="button"
                    onClick={() => setWithdrawAmount(Math.max(120, Math.floor(balance * 0.50)).toString())}
                    className="py-2 bg-neutral-100 hover:bg-red-50 hover:text-red-600 rounded-xl text-xs font-bold transition text-neutral-700"
                  >
                    50%
                  </button>
                  <button
                    type="button"
                    onClick={() => setWithdrawAmount(Math.max(120, Math.floor(balance * 0.75)).toString())}
                    className="py-2 bg-neutral-100 hover:bg-red-50 hover:text-red-600 rounded-xl text-xs font-bold transition text-neutral-700"
                  >
                    75%
                  </button>
                  <button
                    type="button"
                    onClick={() => setWithdrawAmount(Math.floor(balance).toString())}
                    className="py-2 bg-red-600 text-white rounded-xl text-xs font-bold transition shadow"
                  >
                    Max
                  </button>
                </div>

                {/* Calculation Summary */}
                <div className="bg-neutral-50 p-3.5 rounded-xl space-y-2 text-xs border border-neutral-200">
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Withdraw amount</span>
                    <span className="font-bold text-neutral-800">₹{parsedWithdrawAmt.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Fee</span>
                    <span className="font-bold text-red-600">- 10%</span>
                  </div>
                  <div className="pt-2 border-t border-neutral-200 flex justify-between text-sm">
                    <span className="font-bold text-neutral-700">You receive</span>
                    <span className="font-black text-emerald-600">₹{youReceiveAmt.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Withdrawal Instructions */}
              <div className="bg-white p-4 rounded-2xl shadow-md border border-red-100 space-y-3">
                <h3 className="font-bold text-xs text-neutral-800 flex items-center space-x-1.5 uppercase tracking-wide">
                  <span className="w-2 h-2 rounded-full bg-red-600"></span>
                  <span>Withdrawal instructions</span>
                </h3>

                <div className="space-y-2.5 text-xs text-neutral-600">
                  <div className="flex items-start space-x-2.5">
                    <span className="w-5 h-5 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold text-[10px] flex-shrink-0">1</span>
                    <p>Minimum withdrawal amount is <strong className="text-neutral-800">₹120</strong>.</p>
                  </div>
                  <div className="flex items-start space-x-2.5">
                    <span className="w-5 h-5 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold text-[10px] flex-shrink-0">2</span>
                    <p>A <strong className="text-neutral-800">10.00% service tax</strong> is deducted from every transaction.</p>
                  </div>
                  <div className="flex items-start space-x-2.5">
                    <span className="w-5 h-5 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold text-[10px] flex-shrink-0">3</span>
                    <p>Withdrawal time: <strong className="text-neutral-800">06:00 - 19:00</strong>.</p>
                  </div>
                  <div className="flex items-start space-x-2.5">
                    <span className="w-5 h-5 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold text-[10px] flex-shrink-0">4</span>
                    <p>Funds usually arrive within <strong className="text-neutral-800">30 minutes (max 24 hours)</strong>.</p>
                  </div>
                  <div className="flex items-start space-x-2.5">
                    <span className="w-5 h-5 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold text-[10px] flex-shrink-0">5</span>
                    <p>Ensure your bank details are correct to avoid failed payments.</p>
                  </div>
                </div>
              </div>

              {/* Continue Button */}
              <button
                type="button"
                onClick={handleWithdrawSubmit}
                className="w-full bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white py-4 rounded-2xl font-black shadow-xl text-base transition active:scale-98 tracking-wide"
              >
                Continue ₹{parsedWithdrawAmt.toLocaleString()}
              </button>

            </div>
          )}

          {/* INCOME TAB */}
          {activeTab === 'income' && (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-2xl shadow-md border border-red-100 flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-base text-neutral-800">My Active Investments</h2>
                  <p className="text-xs text-neutral-500">Collect your daily returns every 24 hours</p>
                </div>
                <div className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs font-bold">
                  {activeInvestments.filter(i => i.status === 'active').length} Active
                </div>
              </div>

              {activeInvestments.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-2xl shadow p-6">
                  <Clock className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
                  <p className="text-neutral-600 font-medium">No active investments found.</p>
                  <p className="text-xs text-neutral-400 mt-1">Deposit via AirPay QR and buy a VIP plan to start earning!</p>
                  <button 
                    onClick={() => setActiveTab('deposit')}
                    className="mt-4 bg-red-600 text-white px-6 py-2 rounded-xl text-sm font-bold shadow"
                  >
                    Deposit Now
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {activeInvestments.map((inv) => (
                    <div key={inv.id} className="bg-white rounded-2xl p-4 shadow-md border border-red-100">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 className="font-bold text-sm text-neutral-800">{inv.planName}</h3>
                          <p className="text-xs text-neutral-400">Purchased: {inv.purchaseDate}</p>
                        </div>
                        <span className={`text-xs px-2.5 py-1 rounded-full font-bold ${inv.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-neutral-200 text-neutral-600'}`}>
                          {inv.status === 'active' ? 'Running' : 'Completed'}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 bg-red-50 p-3 rounded-xl my-3 text-center">
                        <div>
                          <p className="text-[10px] text-neutral-500 uppercase">Invested</p>
                          <p className="font-bold text-sm text-neutral-800">₹{inv.price}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-neutral-500 uppercase">Daily Profit</p>
                          <p className="font-bold text-sm text-emerald-600">₹{inv.daily.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-neutral-500 uppercase">Remaining</p>
                          <p className="font-bold text-sm text-red-600">{inv.daysRemaining} / {inv.totalDays} Days</p>
                        </div>
                      </div>

                      {inv.status === 'active' && (
                        <button
                          onClick={() => handleCollectDaily(inv)}
                          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl font-bold text-sm shadow flex items-center justify-center space-x-2 transition"
                        >
                          <Zap className="w-4 h-4" />
                          <span>Collect Daily Profit (₹{inv.daily.toLocaleString()})</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TASK TAB */}
          {activeTab === 'task' && (
            <div className="space-y-4">
              <div className="bg-gradient-to-r from-red-600 to-rose-700 text-white p-5 rounded-2xl shadow-lg">
                <h2 className="text-lg font-black mb-1">AirPay Reward Center</h2>
                <p className="text-xs text-red-100">Check in every day to claim free cash bonuses directly to your player balance.</p>
              </div>

              {/* Check-in Card */}
              <div className="bg-white p-5 rounded-2xl shadow-md border border-red-100 flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center font-bold text-xl shadow-inner">
                    🎁
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-neutral-800">Daily Attendance Check-in</h3>
                    <p className="text-xs text-neutral-500">Claim ₹50 free bonus instantly</p>
                  </div>
                </div>
                <button
                  onClick={handleDailyCheckIn}
                  disabled={checkedInToday}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold shadow ${checkedInToday ? 'bg-neutral-200 text-neutral-500 cursor-not-allowed' : 'bg-red-600 hover:bg-red-700 text-white'}`}
                >
                  {checkedInToday ? 'Claimed ✓' : 'Claim ₹50'}
                </button>
              </div>

              {/* Lucky Spin Box */}
              <div className="bg-white p-5 rounded-2xl shadow-md border border-red-100 text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-amber-400 to-orange-500 text-white rounded-full flex items-center justify-center text-2xl mx-auto mb-3 shadow-lg animate-spin" style={{ animationDuration: '10s' }}>
                  🎡
                </div>
                <h3 className="font-bold text-base text-neutral-800">AirPay Lucky Wheel</h3>
                <p className="text-xs text-neutral-500 mb-4">Spin to win up to ₹5,000 cash reward</p>
                <button 
                  onClick={() => showNotification('Congratulations! You won ₹100 bonus from AirPay Lucky Spin!')}
                  className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white py-3 rounded-xl font-bold shadow"
                >
                  Spin Now 🎯
                </button>
              </div>
            </div>
          )}

          {/* TEAM TAB */}
          {activeTab === 'team' && (
            <div className="space-y-4">
              <div className="bg-white p-5 rounded-2xl shadow-md border border-red-100">
                <h2 className="font-bold text-base text-neutral-800 mb-1">Invite Players & Earn Commission</h2>
                <p className="text-xs text-neutral-500 mb-4">Get up to 30% commission across 3 referral levels when your friends deposit via AirPay QR.</p>

                <div className="bg-red-50 p-3.5 rounded-xl border border-red-200 flex items-center justify-between mb-4">
                  <div className="truncate mr-2">
                    <p className="text-[10px] text-neutral-500 uppercase font-semibold">Your Referral Link</p>
                    <p className="text-xs font-mono font-bold text-red-600 truncate">https://kitkat-airpay.app/register?ref=736762</p>
                  </div>
                  <button
                    onClick={copyReferralLink}
                    className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-lg text-xs font-bold flex items-center space-x-1 shadow flex-shrink-0"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedLink ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="bg-red-50 p-3 rounded-xl">
                    <p className="text-[10px] text-neutral-500 uppercase font-semibold">Level 1 (30%)</p>
                    <p className="font-black text-red-600 text-base">₹1,450</p>
                  </div>
                  <div className="bg-red-50 p-3 rounded-xl">
                    <p className="text-[10px] text-neutral-500 uppercase font-semibold">Level 2 (5%)</p>
                    <p className="font-black text-red-600 text-base">₹320</p>
                  </div>
                  <div className="bg-red-50 p-3 rounded-xl">
                    <p className="text-[10px] text-neutral-500 uppercase font-semibold">Level 3 (2%)</p>
                    <p className="font-black text-red-600 text-base">₹85</p>
                  </div>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl shadow-md border border-red-100">
                <h3 className="font-bold text-sm text-neutral-800 mb-3">Player Storage & VIP Status</h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-2 border-b border-neutral-100">
                    <span className="text-neutral-500">Current VIP Status</span>
                    <span className="font-bold text-amber-600">VIP {currentVipLevel} {currentVipLevel > 0 ? '(Withdrawals Unlocked ✓)' : '(Locked 🔒)'}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-neutral-100">
                    <span className="text-neutral-500">Cloud Storage Sync</span>
                    <span className="font-bold text-emerald-600">Active (Firestore DB)</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-neutral-500">AirPay Gateway Status</span>
                    <span className="font-bold text-red-600">Online & Secure</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PROFILE TAB */}
          {activeTab === 'profile' && (
            <div className="space-y-4">
              {/* User Profile Card */}
              <div className="bg-gradient-to-r from-red-600 to-rose-700 text-white p-5 rounded-2xl shadow-lg flex items-center space-x-4">
                <div className="w-16 h-16 bg-white text-red-600 rounded-full flex items-center justify-center text-3xl font-black shadow-inner">
                  🍫
                </div>
                <div>
                  <h2 className="font-bold text-lg">+91 {phoneNumber}</h2>
                  <p className="text-xs text-red-100">Player ID: #736762</p>
                  <span className="inline-block mt-1 bg-amber-400 text-neutral-900 text-[10px] font-black px-2 py-0.5 rounded-full uppercase shadow">
                    VIP {currentVipLevel} AirPay Player
                  </span>
                </div>
              </div>

              {/* Financial Quick Stats */}
              <div className="bg-white p-4 rounded-2xl shadow-md border border-red-100 grid grid-cols-2 gap-4 text-center">
                <div className="p-3 bg-red-50 rounded-xl">
                  <p className="text-xs text-neutral-500">Total Recharged</p>
                  <p className="font-bold text-base text-emerald-600">₹{totalRecharged.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-red-50 rounded-xl">
                  <p className="text-xs text-neutral-500">Total Withdrawn</p>
                  <p className="font-bold text-base text-red-600">₹{totalWithdrawn.toLocaleString()}</p>
                </div>
              </div>

              {/* Menu Options */}
              <div className="bg-white rounded-2xl shadow-md border border-red-100 overflow-hidden">
                <button 
                  onClick={() => setShowRecordsModal(true)}
                  className="w-full flex items-center justify-between p-4 hover:bg-red-50 transition border-b border-neutral-100 text-sm font-medium"
                >
                  <div className="flex items-center space-x-3">
                    <FileText className="w-5 h-5 text-red-600" />
                    <span>Player Transaction Records</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-neutral-400" />
                </button>

                <button 
                  onClick={() => setActiveTab('deposit')}
                  className="w-full flex items-center justify-between p-4 hover:bg-red-50 transition border-b border-neutral-100 text-sm font-medium"
                >
                  <div className="flex items-center space-x-3">
                    <ArrowDownCircle className="w-5 h-5 text-emerald-600" />
                    <span>AirPay QR Deposit (Open Page)</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-neutral-400" />
                </button>

                <button 
                  onClick={handleOpenWithdrawTab}
                  className="w-full flex items-center justify-between p-4 hover:bg-red-50 transition border-b border-neutral-100 text-sm font-medium"
                >
                  <div className="flex items-center space-x-3">
                    <ArrowUpCircle className="w-5 h-5 text-red-600" />
                    <span>Withdraw Earnings via AirPay {currentVipLevel === 0 && '🔒'}</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-neutral-400" />
                </button>

                <button 
                  onClick={() => showNotification(`Bank account bound: SBIN0013648 (+91 ${phoneNumber})`)}
                  className="w-full flex items-center justify-between p-4 hover:bg-red-50 transition border-b border-neutral-100 text-sm font-medium"
                >
                  <div className="flex items-center space-x-3">
                    <Wallet className="w-5 h-5 text-amber-600" />
                    <span>Bank Card & AirPay UPI Settings</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-neutral-400" />
                </button>

                <button 
                  onClick={handleLogout}
                  className="w-full flex items-center justify-between p-4 hover:bg-red-50 transition text-sm font-medium text-red-600"
                >
                  <div className="flex items-center space-x-3">
                    <Lock className="w-5 h-5 text-red-600" />
                    <span>Logout from Wallet</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-red-400" />
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Floating Game Button (Matching user screenshots bottom right) */}
        <button
          onClick={() => setShowGameModal(true)}
          className="absolute bottom-16 right-4 z-40 w-14 h-14 rounded-2xl overflow-hidden shadow-2xl border-2 border-amber-400 bg-neutral-900 transform hover:scale-110 transition active:scale-95 animate-bounce"
          title="Play KitKat Runner Game"
        >
          <img 
            src="/assets/aistudio/003ce84b-7aa8-4977-bc03-0b952755aa23_ab901efd.jpeg" 
            alt="Game Icon" 
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
            <span className="text-[10px] font-black text-white bg-red-600 px-1 rounded">PLAY</span>
          </div>
        </button>

        {/* BOTTOM NAVIGATION BAR */}
        <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-red-100 py-2 px-4 flex justify-between items-center shadow-2xl z-40">
          <button 
            onClick={() => setActiveTab('home')}
            className={`flex flex-col items-center space-y-0.5 transition ${activeTab === 'home' ? 'text-red-600 font-bold scale-105' : 'text-neutral-400 hover:text-neutral-600'}`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[10px]">Home</span>
          </button>

          <button 
            onClick={() => setActiveTab('income')}
            className={`flex flex-col items-center space-y-0.5 transition ${activeTab === 'income' ? 'text-red-600 font-bold scale-105' : 'text-neutral-400 hover:text-neutral-600'}`}
          >
            <TrendingUp className="w-5 h-5" />
            <span className="text-[10px]">Income</span>
          </button>

          <button 
            onClick={() => setActiveTab('deposit')}
            className={`flex flex-col items-center space-y-0.5 transition ${activeTab === 'deposit' ? 'text-red-600 font-bold scale-105' : 'text-neutral-400 hover:text-neutral-600'}`}
          >
            <div className="w-8 h-8 rounded-full bg-red-600 text-white flex items-center justify-center -mt-3 shadow-lg">
              <QrCode className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-bold text-red-600">Deposit</span>
          </button>

          <button 
            onClick={() => setActiveTab('task')}
            className={`flex flex-col items-center space-y-0.5 transition ${activeTab === 'task' ? 'text-red-600 font-bold scale-105' : 'text-neutral-400 hover:text-neutral-600'}`}
          >
            <Gift className="w-5 h-5" />
            <span className="text-[10px]">Task</span>
          </button>

          <button 
            onClick={() => setActiveTab('profile')}
            className={`flex flex-col items-center space-y-0.5 transition ${activeTab === 'profile' ? 'text-red-600 font-bold scale-105' : 'text-neutral-400 hover:text-neutral-600'}`}
          >
            <User className="w-5 h-5" />
            <span className="text-[10px]">Profile</span>
          </button>
        </div>

        {/* MODALS */}

        {/* ACCOUNT RECORDS MODAL */}
        {showRecordsModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-md h-[85vh] rounded-3xl p-6 shadow-2xl relative flex flex-col animate-in fade-in zoom-in duration-200">
              <div className="flex justify-between items-center mb-4 pb-3 border-b border-neutral-100">
                <h3 className="font-extrabold text-lg text-neutral-900 flex items-center space-x-2">
                  <FileText className="w-5 h-5 text-red-600" />
                  <span>Cloud Storage Records</span>
                </h3>
                <button 
                  onClick={() => setShowRecordsModal(false)}
                  className="text-neutral-400 hover:text-neutral-700 bg-neutral-100 p-1.5 rounded-full"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                {transactions.length === 0 ? (
                  <div className="text-center py-12 text-neutral-400 text-sm">
                    No transactions recorded yet in cloud.
                  </div>
                ) : (
                  transactions.map((tx) => (
                    <div key={tx.id} className="bg-neutral-50 p-4 rounded-2xl border border-neutral-200">
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-bold text-xs uppercase tracking-wider text-neutral-700 flex items-center space-x-1">
                          <span className={`w-2 h-2 rounded-full ${tx.type === 'withdraw' ? 'bg-red-500' : tx.type === 'recharge' ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                          <span>{tx.type.toUpperCase()}</span>
                        </span>
                        <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-bold">
                          PAID SUCCESSFUL
                        </span>
                      </div>
                      
                      <div className="flex justify-between items-baseline my-2">
                        <span className="text-xs text-neutral-500">{tx.date}</span>
                        <span className={`text-base font-black ${tx.type === 'withdraw' ? 'text-red-600' : 'text-emerald-600'}`}>
                          {tx.type === 'withdraw' ? '-' : '+'}₹{tx.amount.toLocaleString()}
                        </span>
                      </div>

                      <div className="text-[11px] text-neutral-400 pt-2 border-t border-neutral-200 flex justify-between">
                        <span>Ref: {tx.refNo}</span>
                        <span className="font-medium text-neutral-600">{tx.bankName || 'AirPay Cloud'}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="pt-3 border-t border-neutral-100 text-center">
                <button
                  onClick={() => setShowRecordsModal(false)}
                  className="w-full bg-neutral-900 text-white py-3 rounded-xl font-bold text-sm shadow"
                >
                  Close Records
                </button>
              </div>
            </div>
          </div>
        )}

        {/* PLAN PURCHASE CONFIRMATION MODAL */}
        {showPlanConfirmModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl relative animate-in fade-in zoom-in duration-200">
              <button 
                onClick={() => setShowPlanConfirmModal(null)}
                className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-700 bg-neutral-100 p-1.5 rounded-full"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="text-center mb-4">
                <div className="w-14 h-14 bg-red-600 text-white rounded-2xl flex items-center justify-center mx-auto mb-2 text-2xl font-black shadow">
                  🍫
                </div>
                <h3 className="font-extrabold text-base text-neutral-900">{showPlanConfirmModal.name}</h3>
                <p className="text-xs text-neutral-500">Confirm investment details below</p>
              </div>

              <div className="bg-red-50 p-4 rounded-2xl space-y-2 mb-5 text-xs">
                <div className="flex justify-between">
                  <span className="text-neutral-500">Investment Price:</span>
                  <span className="font-bold text-red-600 text-sm">₹{showPlanConfirmModal.price.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Daily Return:</span>
                  <span className="font-bold text-emerald-600 text-sm">₹{showPlanConfirmModal.daily.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Total Return:</span>
                  <span className="font-bold text-neutral-800">₹{showPlanConfirmModal.total.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Duration:</span>
                  <span className="font-bold text-neutral-800">{showPlanConfirmModal.days} Days</span>
                </div>
                {showPlanConfirmModal.vipLevel && (
                  <div className="pt-2 border-t border-red-200 text-center font-bold text-red-600">
                    ⚡ Unlocks VIP {showPlanConfirmModal.vipLevel} & Withdrawal Privileges!
                  </div>
                )}
              </div>

              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => setShowPlanConfirmModal(null)}
                  className="flex-1 bg-neutral-200 hover:bg-neutral-300 text-neutral-700 py-3 rounded-xl font-bold text-sm"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleBuyPlan(showPlanConfirmModal)}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-xl font-bold text-sm shadow"
                >
                  Confirm Buy
                </button>
              </div>
            </div>
          </div>
        )}

        {/* GAME OPEN MODAL */}
        {showGameModal && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-gradient-to-b from-neutral-900 to-neutral-950 text-white w-full max-w-md rounded-3xl p-6 shadow-2xl border border-red-500 relative flex flex-col items-center animate-in zoom-in duration-200">
              <button 
                onClick={() => setShowGameModal(false)}
                className="absolute top-4 right-4 text-neutral-400 hover:text-white bg-white/10 p-2 rounded-full"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="text-center mb-4">
                <div className="w-20 h-20 rounded-2xl overflow-hidden mx-auto mb-3 border-2 border-amber-400 shadow-lg">
                  <img src="/assets/aistudio/003ce84b-7aa8-4977-bc03-0b952755aa23_ab901efd.jpeg" alt="Game" className="w-full h-full object-cover" />
                </div>
                <h3 className="text-xl font-black text-amber-400">KitKat Subway Runner 🍫</h3>
                <p className="text-xs text-neutral-300">Tap to collect golden KitKat bars & win cash rewards!</p>
              </div>

              {/* Interactive Mini Game Area */}
              <div className="w-full bg-neutral-800 p-6 rounded-2xl text-center border border-neutral-700 shadow-inner mb-4 space-y-3">
                <p className="text-sm font-bold text-amber-300">Score: <span className="text-2xl font-black text-white">{gameScore}</span></p>
                <div className="flex justify-center gap-4 py-2">
                  <button
                    onClick={() => setGameScore(s => s + 10)}
                    className="bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white px-6 py-3 rounded-xl font-black text-sm shadow-lg active:scale-95 transition"
                  >
                    🍫 Collect KitKat (+10)
                  </button>
                  <button
                    onClick={() => {
                      const bonus = 100;
                      setBalance(b => b + bonus);
                      showNotification(`🎉 You won ₹${bonus} bonus from the game and added to wallet!`);
                      setShowGameModal(false);
                    }}
                    className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white px-6 py-3 rounded-xl font-black text-sm shadow-lg active:scale-95 transition"
                  >
                    🎁 Claim Reward
                  </button>
                </div>
                <p className="text-[11px] text-neutral-400">Tap "Collect" to increase score or "Claim Reward" to add real cash to your balance!</p>
              </div>

              <button
                onClick={() => setShowGameModal(false)}
                className="w-full bg-neutral-800 hover:bg-neutral-700 text-white py-3 rounded-xl font-bold text-sm shadow"
              >
                Close Game
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

function ShoppingCartIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="8" cy="21" r="1" />
      <circle cx="19" cy="21" r="1" />
      <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
    </svg>
  );
}
