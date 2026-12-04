import React, { useEffect, useState } from 'react';

const BULB_COLORS = ['#FACC15', '#EF4444', '#22C55E', '#38BDF8', '#FACC15', '#EF4444', '#22C55E', '#38BDF8', '#FACC15', '#EF4444', '#22C55E', '#38BDF8'];

type LedMode = 0 | 1 | 2 | 3;

export const LedBillboardTitle: React.FC = () => {
  const [mode, setMode] = useState<LedMode>(0);

  // Cycle continuously through 4 racetrack LED billboard display effects
  useEffect(() => {
    const id = window.setInterval(() => {
      setMode((m) => ((m + 1) % 4) as LedMode);
    }, 3200);
    return () => window.clearInterval(id);
  }, []);

  const textClass =
    mode === 0
      ? 'animate-led-marquee text-[#fde047] drop-shadow-[0_0_8px_rgba(250,204,21,0.85)]'
      : mode === 1
        ? 'animate-led-colors'
        : mode === 2
          ? 'animate-led-sweep'
          : 'animate-led-strobe';

  return (
    <div className="relative rounded-lg border-2 border-[#d4af37]/80 bg-[#05080b] px-3 py-1.5 shadow-[0_0_18px_rgba(250,204,21,0.22)] overflow-hidden min-w-[205px] sm:min-w-[250px]">
      {/* Top Chasing LED Bulbs */}
      <div className="flex items-center justify-between gap-1 mb-1">
        {BULB_COLORS.map((color, idx) => (
          <span
            key={`top-${idx}`}
            style={{ backgroundColor: color, boxShadow: `0 0 5px ${color}` }}
            className={`w-1.5 h-1.5 rounded-full ${
              idx % 2 === 0 ? 'animate-led-even' : 'animate-led-odd'
            }`}
          />
        ))}
      </div>

      {/* Dot-Matrix LED Screen */}
      <div className="led-matrix-bg rounded px-2 py-0.5 border border-white/10 overflow-hidden flex items-center justify-center">
        <h1
          className={`text-base sm:text-xl font-arcade font-extrabold tracking-wider uppercase whitespace-nowrap shrink-0 ${textClass}`}
        >
          Xèng Đua Ngựa
        </h1>
      </div>

      {/* Bottom Chasing LED Bulbs */}
      <div className="flex items-center justify-between gap-1 mt-1">
        {BULB_COLORS.map((color, idx) => (
          <span
            key={`bot-${idx}`}
            style={{ backgroundColor: color, boxShadow: `0 0 5px ${color}` }}
            className={`w-1.5 h-1.5 rounded-full ${
              idx % 2 === 1 ? 'animate-led-even' : 'animate-led-odd'
            }`}
          />
        ))}
      </div>
    </div>
  );
};
