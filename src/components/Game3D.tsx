import React, { useState, useEffect } from 'react';
import { Sparkles, Trophy, Gift, Volume2, VolumeX, Send, ExternalLink } from 'lucide-react';

interface Game3DProps {
  spinsLeft: number;
  totalRecharged: number;
  onSpinUsed: (reward: number) => void;
  onBuyPlanClick: () => void;
}

// 8 Segments matching IMG_5125_17f2e848.png same-to-same
// Alternating between deep crimson red and crisp white
// Clockwise starting from segment right of top pointer (12 o'clock vertical divider line)
const SEGMENTS = [
  { prize: 200, label: '₹200', sub: 'Cash', bg: '#780c0d', text: '#ffffff', subText: '#ffffff', isRed: true },
  { prize: 250, label: '₹250', sub: 'Cash', bg: '#ffffff', text: '#1a1a1a', subText: '#555555', isRed: false },
  { prize: 300, label: '₹300', sub: 'Cash', bg: '#780c0d', text: '#ffffff', subText: '#ffffff', isRed: true },
  { prize: 350, label: '₹350', sub: 'Cash', bg: '#ffffff', text: '#1a1a1a', subText: '#555555', isRed: false },
  { prize: 400, label: '₹400', sub: 'Cash', bg: '#780c0d', text: '#ffffff', subText: '#ffffff', isRed: true },
  { prize: 250, label: '₹250', sub: 'Cash', bg: '#ffffff', text: '#1a1a1a', subText: '#555555', isRed: false },
  { prize: 300, label: '₹300', sub: 'Cash', bg: '#780c0d', text: '#ffffff', subText: '#ffffff', isRed: true },
  { prize: 200, label: '₹200', sub: 'Cash', bg: '#ffffff', text: '#1a1a1a', subText: '#555555', isRed: false },
];

export const Game3D: React.FC<Game3DProps> = ({ spinsLeft, totalRecharged, onSpinUsed, onBuyPlanClick }) => {
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [wonPrize, setWonPrize] = useState<number | null>(null);
  const [showWinModal, setShowWinModal] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [pointerDeflect, setPointerDeflect] = useState(0);

  // Web Audio Synthesizer for tactile feedback
  const playSound = (type: 'tick' | 'win') => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') ctx.resume();
      const now = ctx.currentTime;

      if (type === 'tick') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(950 + Math.random() * 150, now);
        osc.frequency.exponentialRampToValueAtTime(70, now + 0.035);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.04);
      } else if (type === 'win') {
        const notes = [523.25, 659.25, 783.99, 1046.50];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + idx * 0.09);
          gain.gain.setValueAtTime(0.25, now + idx * 0.09);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.45);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * 0.09);
          osc.stop(now + idx * 0.09 + 0.5);
        });
      }
    } catch {
      // AudioContext unavailable
    }
  };

  // Spinning ticker loop
  useEffect(() => {
    if (!isSpinning) return;
    const interval = setInterval(() => {
      playSound('tick');
      setPointerDeflect((prev) => (prev === 0 ? (Math.random() > 0.5 ? 9 : -9) : 0));
    }, 85);
    return () => clearInterval(interval);
  }, [isSpinning, soundEnabled]);

  const handleSpinClick = () => {
    if (isSpinning) return;
    // Strict Rule: No recharge = No free play!
    if (totalRecharged <= 0 || spinsLeft <= 0) {
      onBuyPlanClick();
      return;
    }

    setIsSpinning(true);
    setShowWinModal(false);

    // Pick random target slice index (0 to 7)
    const targetIndex = Math.floor(Math.random() * SEGMENTS.length);
    const chosenPrize = SEGMENTS[targetIndex].prize;
    setWonPrize(chosenPrize);

    // 8 segments = 45 deg per segment
    const segmentCenter = targetIndex * 45 + 22.5;
    const extraSpins = 360 * (6 + Math.floor(Math.random() * 3));
    const currentModulo = rotation % 360;
    const targetModulo = (360 - segmentCenter + 360) % 360;
    const delta = (targetModulo - currentModulo + 360) % 360;
    const totalRotation = rotation + extraSpins + delta;

    setRotation(totalRotation);

    setTimeout(() => {
      setIsSpinning(false);
      setPointerDeflect(0);
      playSound('win');
      setShowWinModal(true);
      onSpinUsed(chosenPrize);

      if ('vibrate' in navigator) {
        try {
          navigator.vibrate([100, 50, 150]);
        } catch {}
      }
    }, 4500);
  };

  return (
    <div className="w-full pb-8 select-none">
      {/* RED SUNBURST CANOPY SECTION (Matches IMG_5125_17f2e848.png Same-to-Same) */}
      <div 
        className="w-full relative pt-4 pb-16 px-4 rounded-b-[48px] overflow-hidden text-center shadow-xl"
        style={{
          background: 'radial-gradient(circle at 50% 45%, #b91517 0%, #88090b 60%, #580305 100%)'
        }}
      >
        {/* Repeating Conic Sunburst Ray Lines matching screenshot background */}
        <div 
          className="absolute inset-0 pointer-events-none opacity-25"
          style={{
            background: 'repeating-conic-gradient(from 0deg at 50% 48%, rgba(255,255,255,0.12) 0deg 7.5deg, transparent 7.5deg 15deg)'
          }}
        />

        {/* Game Help Support Telegram Link (Top-Left) */}
        <a
          href="https://t.me/kitkat134"
          target="_blank"
          rel="noopener noreferrer"
          className="absolute top-4 left-4 z-20 flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-black/40 hover:bg-black/60 text-white text-xs font-bold border border-white/20 transition active:scale-95 shadow-md"
          title="Game Help & Support (Telegram)"
        >
          <Send className="w-3.5 h-3.5 text-sky-400 fill-sky-400" />
          <span>Help</span>
        </a>

        {/* Audio Mute Toggle (Top-Right) */}
        <button
          type="button"
          onClick={() => setSoundEnabled(!soundEnabled)}
          className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-black/30 hover:bg-black/50 text-white/80 flex items-center justify-center transition border border-white/20 active:scale-95"
          title="Toggle Sound"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4 text-amber-300" /> : <VolumeX className="w-4 h-4 text-neutral-400" />}
        </button>

        {/* Header Title: "Lucky Spin" */}
        <h1 className="relative z-10 text-xl font-bold tracking-tight text-white mb-4">
          Lucky Spin
        </h1>

        {/* 3D WHEEL WRAPPER WITH TOP PIN POINTER */}
        <div className="relative w-[310px] h-[310px] mx-auto select-none">
          
          {/* Top Indicator Pin Pointer (Matches Screenshot Map-Pin Pointer) */}
          <div
            className="absolute -top-3 left-1/2 -translate-x-1/2 z-30 transition-transform duration-75"
            style={{
              transform: `translateX(-50%) rotate(${pointerDeflect}deg)`,
              transformOrigin: 'top center',
            }}
          >
            <svg width="28" height="40" viewBox="0 0 28 40" className="drop-shadow-[0_5px_8px_rgba(0,0,0,0.6)]">
              {/* Outer Dark Red Pin Body */}
              <path
                d="M14 0 C6.3 0 0 6.3 0 14 C0 24.5 14 40 14 40 C14 24.5 28 14 28 14 C28 6.3 21.7 0 14 0 Z"
                fill="#780c0d"
                stroke="#4a0506"
                strokeWidth="1.2"
              />
              {/* White Ring Disc inside Pin */}
              <circle cx="14" cy="14" r="6.5" fill="#ffffff" />
              {/* Red Center Dot */}
              <circle cx="14" cy="14" r="3.2" fill="#780c0d" />
            </svg>
          </div>

          {/* Golden Outer Ring with 12 Bulb Dots (Matching Screenshot) */}
          <div className="absolute inset-0 rounded-full border-[10px] border-[#eab308] ring-4 ring-[#a16207] shadow-[0_15px_35px_rgba(0,0,0,0.6),inset_0_3px_8px_rgba(255,255,255,0.4)] bg-gradient-to-tr from-[#ca8a04] via-[#facc15] to-[#854d0e] p-2 relative flex items-center justify-center">
            
            {/* 12 Yellow Dots Around Circumference */}
            {Array.from({ length: 12 }).map((_, i) => {
              const angle = i * 30 * (Math.PI / 180);
              const radius = 143; // px from center (155, 155)
              const x = 155 + radius * Math.cos(angle) - 5;
              const y = 155 + radius * Math.sin(angle) - 5;
              return (
                <div
                  key={i}
                  className="absolute w-2.5 h-2.5 rounded-full bg-[#fef08a] border border-[#a16207] shadow-[0_0_5px_#facc15] z-20"
                  style={{ left: `${x}px`, top: `${y}px` }}
                />
              );
            })}

            {/* ROTATING WHEEL DISC */}
            <div
              className="w-full h-full rounded-full overflow-hidden shadow-2xl relative"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: isSpinning ? 'transform 4500ms cubic-bezier(0.12, 0.8, 0.2, 1)' : 'none',
              }}
            >
              {/* SVG Rendered Wheel Segments matching IMG_5125 */}
              <svg viewBox="0 0 300 300" className="w-full h-full">
                <defs>
                  <radialGradient id="wheelCenterDepth" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="transparent" stopOpacity="0" />
                    <stop offset="85%" stopColor="#000" stopOpacity="0.1" />
                    <stop offset="100%" stopColor="#000" stopOpacity="0.35" />
                  </radialGradient>
                </defs>

                {SEGMENTS.map((seg, idx) => {
                  const startAngle = idx * 45;
                  const endAngle = (idx + 1) * 45;
                  // Start at top (subtract 90 deg for standard 12 o'clock start)
                  const radStart = (startAngle - 90) * (Math.PI / 180);
                  const radEnd = (endAngle - 90) * (Math.PI / 180);
                  const x1 = 150 + 150 * Math.cos(radStart);
                  const y1 = 150 + 150 * Math.sin(radStart);
                  const x2 = 150 + 150 * Math.cos(radEnd);
                  const y2 = 150 + 150 * Math.sin(radEnd);

                  const midAngle = startAngle + 22.5;

                  return (
                    <g key={idx}>
                      {/* Segment Slice */}
                      <path
                        d={`M 150 150 L ${x1} ${y1} A 150 150 0 0 1 ${x2} ${y2} Z`}
                        fill={seg.bg}
                        stroke="#d4af37"
                        strokeWidth="1.2"
                      />

                      {/* Content Oriented Radially in the Slice */}
                      <g transform={`rotate(${midAngle}, 150, 150)`}>
                        {/* Cash Amount Text (e.g. ₹200) */}
                        <text
                          x="150"
                          y="42"
                          textAnchor="middle"
                          fill={seg.text}
                          fontSize="16"
                          fontWeight="900"
                          fontFamily="system-ui, -apple-system, sans-serif"
                        >
                          {seg.label}
                        </text>

                        {/* "Cash" Subtext */}
                        <text
                          x="150"
                          y="55"
                          textAnchor="middle"
                          fill={seg.subText}
                          fontSize="10"
                          fontWeight="700"
                          fontFamily="system-ui, -apple-system, sans-serif"
                        >
                          {seg.sub}
                        </text>

                        {/* Gift Box Icon Graphic matching Screenshot */}
                        {seg.isRed ? (
                          // White gift box on red slice
                          <g transform="translate(142, 63)">
                            <rect x="0" y="3" width="16" height="12" rx="2" fill="#ffffff" />
                            <rect x="-1" y="0" width="18" height="3.5" rx="1" fill="#ffffff" />
                            <line x1="8" y1="0" x2="8" y2="15" stroke="#780c0d" strokeWidth="1.8" />
                            <line x1="0" y1="7.5" x2="16" y2="7.5" stroke="#780c0d" strokeWidth="1.8" />
                            <path d="M4,0 C4,-3 7,-3 8,0 C9,-3 12,-3 12,0" fill="none" stroke="#ffffff" strokeWidth="1.2" />
                          </g>
                        ) : (
                          // Red gift box on white slice
                          <g transform="translate(142, 63)">
                            <rect x="0" y="3" width="16" height="12" rx="2" fill="#780c0d" />
                            <rect x="-1" y="0" width="18" height="3.5" rx="1" fill="#780c0d" />
                            <line x1="8" y1="0" x2="8" y2="15" stroke="#ffffff" strokeWidth="1.8" />
                            <line x1="0" y1="7.5" x2="16" y2="7.5" stroke="#ffffff" strokeWidth="1.8" />
                            <path d="M4,0 C4,-3 7,-3 8,0 C9,-3 12,-3 12,0" fill="none" stroke="#780c0d" strokeWidth="1.2" />
                          </g>
                        )}
                      </g>
                    </g>
                  );
                })}

                {/* Soft Vignette / Depth on Wheel */}
                <circle cx="150" cy="150" r="149" fill="url(#wheelCenterDepth)" />
              </svg>
            </div>

            {/* CENTER "SPIN GO" BUTTON (SET IN EXACT MIDDLE OF WHEEL) */}
            <button
              type="button"
              onClick={handleSpinClick}
              disabled={isSpinning}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[86px] h-[86px] rounded-full bg-[#270b07] border-2 border-white/90 shadow-[0_8px_24px_rgba(0,0,0,0.8),inset_0_2px_6px_rgba(255,255,255,0.3)] flex flex-col items-center justify-center cursor-pointer transition active:scale-95 group z-30 select-none"
              title="Spin Wheel"
            >
              <span className="text-base font-black text-white tracking-widest leading-none drop-shadow">
                SPIN
              </span>
              <span className="text-xs font-black text-white/95 tracking-wider mt-1 drop-shadow">
                GO
              </span>
              {spinsLeft > 0 && !isSpinning && (
                <div className="absolute inset-0 rounded-full border border-amber-300 animate-ping opacity-40 pointer-events-none" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* FLOATING WHITE CARD ("0 Spins left" / "No free play") - Matches IMG_5125 */}
      <div className="bg-white rounded-[28px] p-4 mx-4 shadow-[0_12px_32px_rgba(0,0,0,0.08)] border border-neutral-100 flex items-center justify-between -mt-8 relative z-20">
        <div className="flex items-center space-x-3.5">
          {/* Soft Pink Rounded Box with Dark Red $ Coin */}
          <div className="w-13 h-13 rounded-2xl bg-[#fbe7e7] flex items-center justify-center flex-shrink-0 shadow-xs">
            <div className="w-7 h-7 rounded-full bg-[#a84444] text-white flex items-center justify-center font-black text-sm shadow-inner">
              $
            </div>
          </div>
          {/* Spins Counter */}
          <div className="text-left">
            <p className="text-3xl font-black text-neutral-900 leading-none">{totalRecharged <= 0 ? 0 : spinsLeft}</p>
            <p className="text-[11px] font-bold text-neutral-400 mt-1">
              {totalRecharged <= 0 ? 'Recharge required' : 'Spins left'}
            </p>
          </div>
        </div>

        {/* Action Button: Recharge Required or Spin Now */}
        {totalRecharged > 0 && spinsLeft > 0 ? (
          <button
            type="button"
            onClick={handleSpinClick}
            disabled={isSpinning}
            className="bg-gradient-to-r from-[#d91424] to-[#e50914] hover:opacity-95 text-white font-black text-sm px-6 py-3.5 rounded-2xl shadow-lg shadow-red-500/30 active:scale-95 transition disabled:opacity-75"
          >
            {isSpinning ? 'Spinning...' : 'Spin Now 🎯'}
          </button>
        ) : (
          <button
            type="button"
            onClick={onBuyPlanClick}
            className="bg-[#d91424] hover:bg-[#b80e1a] text-white font-bold text-xs px-5 py-3.5 rounded-2xl shadow-md transition active:scale-98 flex items-center space-x-1.5"
          >
            <span>{totalRecharged <= 0 ? 'No Free Play • Recharge First' : 'Recharge to unlock spin'}</span>
            <span>➔</span>
          </button>
        )}
      </div>

      {/* Centered Notice text matching No Free Money / No Free Play Policy */}
      <div className="text-center py-3.5 px-4">
        <p className="text-xs text-neutral-800 font-black flex items-center justify-center space-x-1.5">
          <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse"></span>
          <span>NO FREE PLAY: Recharge your wallet via QR code to unlock Lucky Spin</span>
        </p>
      </div>

      {/* "HOW IT WORKS" CARD (Matches IMG_5125 Same-to-Same) */}
      <div className="bg-white rounded-[32px] p-6 mx-4 shadow-sm border border-neutral-100 mb-8 space-y-4">
        <div>
          <h3 className="font-black text-base text-neutral-900 mb-0.5">How it works</h3>
          <p className="text-xs text-neutral-500 font-medium">Recharge to invest, unlock daily spins, and collect cash rewards</p>
        </div>

        <div className="space-y-4 pt-1">
          {/* Step 1 */}
          <div className="flex items-start space-x-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#fae8e8] flex items-center justify-center relative flex-shrink-0 shadow-xs">
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-neutral-900 text-white text-[9px] font-black flex items-center justify-center">
                1
              </span>
              <Gift className="w-5 h-5 text-[#a84444]" />
            </div>
            <p className="text-xs text-neutral-600 leading-relaxed pt-1">
              <strong className="text-neutral-900 font-black">1. Recharge Wallet (No Free Money)</strong>: Deposit ₹285+ via QR code to activate wallet and unlock spins.
            </p>
          </div>

          {/* Step 2 */}
          <div className="flex items-start space-x-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#fae8e8] flex items-center justify-center relative flex-shrink-0 shadow-xs">
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-neutral-900 text-white text-[9px] font-black flex items-center justify-center">
                2
              </span>
              <Sparkles className="w-5 h-5 text-[#a84444]" />
            </div>
            <p className="text-xs text-neutral-600 leading-relaxed pt-1">
              <strong className="text-neutral-900 font-black">2. Invest & Spin Daily</strong>: Recharged members invest in high-yield plans and spin to win cash rewards.
            </p>
          </div>

          {/* Step 3 */}
          <div className="flex items-start space-x-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#fae8e8] flex items-center justify-center relative flex-shrink-0 shadow-xs">
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-neutral-900 text-white text-[9px] font-black flex items-center justify-center">
                3
              </span>
              <Trophy className="w-5 h-5 text-[#a84444]" />
            </div>
            <p className="text-xs text-neutral-600 leading-relaxed pt-1">
              <strong className="text-neutral-900 font-black">3. Collect Rewards & Withdraw</strong>: Daily investment profits and spin prizes land directly in your wallet.
            </p>
          </div>
        </div>

        {/* Game Help & Support Box (Opens https://t.me/kitkat134) */}
        <div className="mt-5 pt-4 border-t border-neutral-100 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center border border-sky-100 shadow-xs">
              <Send className="w-4 h-4 fill-sky-500 text-sky-500" />
            </div>
            <div>
              <p className="text-xs font-black text-neutral-800">Game Help & Support</p>
              <p className="text-[10px] text-neutral-400 font-medium">Official Telegram 24/7 Channel</p>
            </div>
          </div>
          <a
            href="https://t.me/kitkat134"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 bg-gradient-to-r from-sky-500 to-blue-600 hover:opacity-95 text-white font-black text-xs rounded-xl shadow-md flex items-center space-x-1.5 transition active:scale-95"
          >
            <span>Open Telegram</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Win Modal Popup with Celebration Chime */}
      {showWinModal && wonPrize && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 select-none">
          <div className="bg-gradient-to-b from-neutral-900 to-neutral-950 border-2 border-amber-400 w-full max-w-xs rounded-3xl p-6 text-center shadow-2xl relative animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-amber-400 to-yellow-300 mx-auto -mt-12 flex items-center justify-center shadow-xl border-4 border-neutral-900">
              <Trophy className="w-8 h-8 text-neutral-950" />
            </div>
            <h3 className="text-xl font-black text-white mt-3">CONGRATULATIONS!</h3>
            <p className="text-xs text-neutral-400 font-medium mt-1">You won cash reward from Lucky Spin</p>

            <div className="my-4 bg-amber-400/10 border border-amber-400/40 rounded-2xl py-3 px-4">
              <span className="text-3xl font-black text-amber-300">₹{wonPrize.toLocaleString()}</span>
              <p className="text-[10px] text-amber-200 uppercase font-bold tracking-wider mt-0.5">Credited to Balance</p>
            </div>

            <button
              type="button"
              onClick={() => setShowWinModal(false)}
              className="w-full bg-gradient-to-r from-[#d91424] to-[#e50914] text-white py-3.5 rounded-xl font-black text-sm shadow-xl hover:from-red-700 hover:to-red-800 transition active:scale-95"
            >
              Collect Cash Reward 💰
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
