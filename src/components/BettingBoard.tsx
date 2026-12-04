import React, { useEffect, useRef, useState } from 'react';
import { Shuffle, Play, ChevronLeft, ChevronRight } from 'lucide-react';
import type { HorseId, PairKey, RaceHistoryEntry, RoundConfig } from '../types/game';
import { HORSES, makePairKey } from '../utils/raceEngine';
import {
  drawArcadeBush,
  drawArcadeFlowers,
  drawArcadeHorse,
  drawTrackTree,
} from './HorseSpriteRenderer';

interface BettingBoardProps {
  roundConfig: RoundConfig;
  bets: Partial<Record<PairKey, number>>;
  coins: number;
  chipSize: number;
  history: RaceHistoryEntry[];
  statusMessage: string | null;
  onSelectChip: (chip: number) => void;
  onCellClick: (pair: PairKey) => void;
  onShuffleRound: () => void;
  onStartRace: () => void;
}

const TOP_COLS: HorseId[] = [6, 5, 4, 3, 2];
const LEFT_ROWS: HorseId[] = [1, 2, 3, 4, 5];
const CHIP_OPTIONS = [
  { val: 1, ring: '#94A3B8', bg: '#1E293B', text: '#F8FAFC' },
  { val: 5, ring: '#EF4444', bg: '#7F1D1D', text: '#FEF2F2' },
  { val: 10, ring: '#38BDF8', bg: '#0C4A6E', text: '#F0F9FF' },
];
const HISTORY_PAGE_SIZE = 10;

export const BettingBoard: React.FC<BettingBoardProps> = ({
  roundConfig,
  bets,
  coins,
  chipSize,
  history,
  statusMessage,
  onSelectChip,
  onCellClick,
  onShuffleRound,
  onStartRace,
}) => {
  const bannerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [historyPage, setHistoryPage] = useState<number>(1);

  const totalPages = Math.max(1, Math.ceil(history.length / HISTORY_PAGE_SIZE));
  const safePage = Math.min(historyPage, totalPages);
  const pagedHistory = history.slice(
    (safePage - 1) * HISTORY_PAGE_SIZE,
    safePage * HISTORY_PAGE_SIZE
  );

  useEffect(() => {
    setHistoryPage(1);
  }, [history.length]);

  const totalBet = Object.values(bets).reduce((sum, val) => sum + (val || 0), 0);

  // Close-up luxury racecourse parade banner with larger thoroughbred
  useEffect(() => {
    const canvas = bannerCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastTime = performance.now();
    let horseX = 70;
    let stride = 0;
    const W = 560;
    const H = 116;

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      horseX += 62 * dt;
      if (horseX > W + 70) horseX = -70;
      stride += 8.4 * dt;

      // Sky & stadium lighting
      const sky = ctx.createLinearGradient(0, 0, 0, 42);
      sky.addColorStop(0, '#0F172A');
      sky.addColorStop(1, '#1E3A5F');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, 42);

      ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
      [110, 280, 450].forEach((lx) => {
        ctx.beginPath();
        ctx.arc(lx, 12, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(lx - 6, 8, 12, 4);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
      });

      // Mowed emerald turf stripes
      ctx.fillStyle = '#15803D';
      ctx.fillRect(0, 38, W, 38);
      ctx.fillStyle = '#166534';
      for (let x = 0; x < W; x += 48) {
        ctx.fillRect(x, 38, 24, 38);
      }

      // Landscaping
      [75, 205, 345, 490].forEach((tx) => drawTrackTree(ctx, tx, 38, 0.95));
      [40, 155, 275, 405, 520].forEach((bx) => drawArcadeBush(ctx, bx, 64, 0.9));
      [105, 235, 365, 465].forEach((fx) => drawArcadeFlowers(ctx, fx, 68));

      // White racecourse rail
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 68, W, 3);
      for (let px = 14; px < W; px += 44) {
        ctx.fillRect(px, 68, 2.5, 9);
      }

      // Dirt track
      const dirt = ctx.createLinearGradient(0, 74, 0, H);
      dirt.addColorStop(0, '#A8794B');
      dirt.addColorStop(0.5, '#C49464');
      dirt.addColorStop(1, '#9A6B3F');
      ctx.fillStyle = dirt;
      ctx.fillRect(0, 74, W, H - 74);

      // Larger, close-up thoroughbred & jockey
      const showcaseHorse = HORSES[roundConfig.showcaseHorseId];
      drawArcadeHorse(ctx, showcaseHorse, horseX, 82, 1.72, stride, true, 0, false);

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [roundConfig.showcaseHorseId]);

  const starterHorse = HORSES[roundConfig.starterId];
  const finisherHorse = HORSES[roundConfig.finisherId];
  const sprinterHorse = HORSES[roundConfig.sprinterId];

  return (
    <div className="w-full rounded-xl overflow-hidden border border-[#d4af37]/45 bg-gradient-to-b from-[#071510] via-[#07110e] to-[#06090f] shadow-[0_20px_60px_rgba(0,0,0,0.75)]">
      {/* Top Luxury Turf Showcase Banner */}
      <div className="relative border-b border-[#d4af37]/40 bg-[#071510]">
        <canvas
          ref={bannerCanvasRef}
          width={560}
          height={116}
          className="w-full h-[96px] sm:h-[116px] block object-cover"
        />
        <div className="absolute top-2.5 left-3 flex items-center gap-2 bg-black/75 backdrop-blur-xs border border-[#d4af37]/60 rounded-md px-3 py-1 text-xs font-arcade-mono">
          <span className="text-[#facc15] font-bold">ĐỢT #{roundConfig.roundNumber}</span>
          <span className="text-slate-500">·</span>
          <span className="text-emerald-300 font-semibold">{roundConfig.waveStyle.name}</span>
        </div>
      </div>

      {/* Main Split: Left Casino Betting Matrix + Right Paginated History */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT: VIP CASINO ODDS MATRIX */}
        <div className="lg:col-span-8 p-3.5 sm:p-5 border-b lg:border-b-0 lg:border-r border-[#d4af37]/30">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-baseline gap-2.5">
              <h2 className="text-[#facc15] font-arcade font-bold text-base sm:text-lg tracking-wide">
                BẢNG ĐẶT CƯỢC TRƯỜNG ĐUA
              </h2>
              <span className="text-xs text-emerald-200/70 hidden sm:inline">
                Chọn cặp 2 ngựa về Nhất - Nhì
              </span>
            </div>
            <button
              type="button"
              onClick={onShuffleRound}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#0f2920] hover:bg-[#14392c] text-amber-200 border border-[#d4af37]/50 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Đổi đợt tỉ lệ cược ngẫu nhiên"
            >
              <Shuffle className="w-3.5 h-3.5 text-amber-300" />
              <span>Đổi Tỉ Lệ</span>
            </button>
          </div>

          {/* 6x6 Triangular Matrix with "Bắt Đầu" placed inside the empty bottom-right corner */}
          <div className="overflow-x-auto pb-1">
            <div className="min-w-[330px] select-none rounded-lg overflow-hidden border border-[#d4af37]/35 bg-[#040c09] p-1.5">
              <div className="grid grid-cols-6 gap-1">
                {/* Row 1: Header corner + 6 5 4 3 2 */}
                <div className="col-start-1 row-start-1 h-10 sm:h-11 flex items-center justify-center text-xs font-arcade-mono font-bold text-amber-300/70">
                  CẶP SỐ
                </div>
                {TOP_COLS.map((colId, cIdx) => (
                  <div
                    key={colId}
                    style={{ gridColumnStart: cIdx + 2, gridRowStart: 1 }}
                    className="h-10 sm:h-11 rounded bg-[#0c231b] border border-[#d4af37]/35 flex items-center justify-center gap-1.5"
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-sm border border-white/40 shrink-0"
                      style={{ backgroundColor: HORSES[colId].jockeyColor }}
                    />
                    <span className="text-[#facc15] font-arcade-mono font-extrabold text-lg sm:text-xl leading-none">
                      {colId}
                    </span>
                  </div>
                ))}

                {/* Rows 2..6: Left Headers 1..5 + Triangular Cells */}
                {LEFT_ROWS.map((rowId, rIdx) => {
                  const gridRow = rIdx + 2;
                  return (
                    <React.Fragment key={rowId}>
                      {/* Row Header */}
                      <div
                        style={{ gridColumnStart: 1, gridRowStart: gridRow }}
                        className="h-15 sm:h-16 rounded bg-[#0c231b] border border-[#d4af37]/35 flex items-center justify-center gap-1.5"
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-sm border border-white/40 shrink-0"
                          style={{ backgroundColor: HORSES[rowId].jockeyColor }}
                        />
                        <span className="text-[#facc15] font-arcade-mono font-extrabold text-lg sm:text-xl leading-none">
                          {rowId}
                        </span>
                      </div>

                      {/* Bet Cells where colId > rowId */}
                      {TOP_COLS.map((colId, cIdx) => {
                        if (colId <= rowId) return null;
                        const gridCol = cIdx + 2;
                        const pair = makePairKey(rowId, colId);
                        const odds = roundConfig.oddsMap[pair];
                        const bet = bets[pair] || 0;
                        const isLucky = roundConfig.luckyPair === pair;

                        return (
                          <button
                            key={pair}
                            type="button"
                            onClick={() => onCellClick(pair)}
                            style={{ gridColumnStart: gridCol, gridRowStart: gridRow }}
                            aria-label={`Đặt cược cặp ${pair}, tỉ lệ nhân ${odds}, đang đặt ${bet} xèng`}
                            className={`relative h-15 sm:h-16 rounded-md border px-2 py-1.5 flex flex-col justify-between transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-yellow-300 ${
                              isLucky
                                ? 'border-yellow-400 bg-gradient-to-br from-amber-500/25 to-yellow-900/25 hover:from-amber-500/35'
                                : bet > 0
                                  ? 'border-emerald-400 bg-gradient-to-br from-[#0f3829] to-[#0a241b] shadow-[inset_0_0_12px_rgba(16,185,129,0.28)]'
                                  : 'border-[#1f4d3b] bg-[#071611] hover:bg-[#0d271e] hover:border-[#d4af37]/60'
                            }`}
                          >
                            <div className="w-full flex items-center justify-between">
                              <span className="font-arcade-mono font-extrabold text-sm sm:text-base text-white tracking-tight leading-none">
                                {pair}
                              </span>
                              {isLucky && (
                                <span className="text-[10px] font-arcade-mono font-extrabold text-yellow-300 leading-none">
                                  x2
                                </span>
                              )}
                            </div>

                            <div className="w-full flex items-end justify-between gap-1">
                              <span className="font-arcade-mono font-extrabold text-xs sm:text-sm leading-none text-[#facc15] tabular-nums">
                                x{odds}
                              </span>
                              {bet > 0 && (
                                <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white font-arcade-mono font-extrabold text-[11px] sm:text-xs leading-none tabular-nums shadow-xs">
                                  {bet}
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </React.Fragment>
                  );
                })}

                {/* "Bắt Đầu" button placed inside empty bottom-right space of the betting matrix */}
                <div className="col-start-4 col-end-7 row-start-5 row-end-7 p-1 flex items-center justify-center">
                  <button
                    type="button"
                    onClick={onStartRace}
                    className="w-full h-full min-h-[104px] flex flex-col sm:flex-row items-center justify-center gap-2 bg-gradient-to-r from-[#d4af37] via-[#facc15] to-[#eab308] hover:brightness-110 active:scale-[0.98] text-black font-arcade font-bold text-base sm:text-xl tracking-wide rounded-lg shadow-[0_6px_22px_rgba(250,204,21,0.35)] border-2 border-yellow-200 cursor-pointer transition-all"
                  >
                    <Play className="w-6 h-6 fill-current shrink-0" />
                    <span>Bắt Đầu</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Track Trait Hints & Legend */}
          <div className="mt-3 pt-3 border-t border-emerald-900/70 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
            <div className="flex flex-col justify-center gap-1">
              <div className="flex items-center gap-2 font-arcade-mono text-xs">
                <span className="text-white font-bold">SỐ TRẮNG: Cặp Ngựa</span>
                <span className="text-slate-600">·</span>
                <span className="text-[#facc15] font-bold">VÀNG: Tỉ Lệ</span>
              </div>
              <p className="text-xs text-emerald-200/70">
                Chạm ô cặp số để đặt thêm +{chipSize} xèng.
              </p>
            </div>

            <div className="space-y-1 text-xs font-arcade-mono bg-[#06120e] border border-emerald-900/60 rounded-md px-3 py-2">
              <div className="flex items-center justify-between">
                <span className="text-fuchsia-300 font-bold">XUẤT PHÁT MẠNH</span>
                <span className="text-white font-bold">
                  #{starterHorse.id} {starterHorse.name}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-rose-400 font-bold">NƯỚC RÚT CUỐI</span>
                <span className="text-white font-bold">
                  #{finisherHorse.id} {finisherHorse.name}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-amber-300 font-bold">BỨT TỐC GIỮA</span>
                <span className="text-white font-bold">
                  #{sprinterHorse.id} {sprinterHorse.name}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: 10-ROW PAGINATED HISTORY (MAX 3 PAGES = 30 RACES ROLLING) */}
        <div className="lg:col-span-4 p-3.5 sm:p-5 flex flex-col justify-between bg-[#050d0a]">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-[#facc15] font-arcade font-bold text-sm sm:text-base tracking-wide">
                  LỊCH SỬ KẾT QUẢ
                </h3>
                <p className="text-[11px] text-emerald-200/60">
                  10 ván / trang · Tự xoá cuốn chiếu 3 trang
                </p>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center gap-1 font-arcade-mono text-xs">
                  <button
                    type="button"
                    onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                    disabled={safePage === 1}
                    aria-label="Trang trước"
                    className="w-7 h-7 flex items-center justify-center rounded border border-[#d4af37]/40 bg-[#0b1f18] text-amber-200 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-1.5 text-amber-200 font-bold tabular-nums">
                    {safePage}/{totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setHistoryPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage === totalPages}
                    aria-label="Trang sau"
                    className="w-7 h-7 flex items-center justify-center rounded border border-[#d4af37]/40 bg-[#0b1f18] text-amber-200 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {pagedHistory.length === 0 ? (
              <div className="py-8 text-xs text-emerald-200/50 font-arcade border border-dashed border-emerald-900 rounded-lg px-3 text-center">
                Chưa có kết quả đua. Đặt xèng và nhấn Bắt Đầu!
              </div>
            ) : (
              <div className="space-y-1.5 font-arcade-mono">
                {pagedHistory.map((item, idx) => (
                  <div
                    key={`${item.roundNumber}-${idx}`}
                    className="flex items-center justify-between px-2.5 py-1.5 bg-[#0a1914] border border-emerald-900/60 rounded-md text-xs sm:text-sm"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-[11px] text-slate-400 min-w-[2.5ch]">
                        #{item.roundNumber}
                      </span>
                      <span className="text-white font-extrabold text-sm sm:text-base tracking-wider">
                        {item.pairKey}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      {item.wonAmount > 0 && (
                        <span className="text-emerald-400 text-xs font-bold tabular-nums">
                          +{item.wonAmount}
                        </span>
                      )}
                      <span className="text-[#facc15] font-extrabold text-sm min-w-[4ch] text-right tabular-nums">
                        x{item.odds}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {totalPages > 1 && (
              <div className="mt-2.5 flex items-center justify-center gap-1.5 font-arcade-mono">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
                  <button
                    key={pg}
                    type="button"
                    onClick={() => setHistoryPage(pg)}
                    className={`h-7 px-2.5 text-xs font-bold rounded border cursor-pointer transition-colors ${
                      safePage === pg
                        ? 'bg-[#d4af37] text-black border-yellow-200'
                        : 'bg-[#0a1914] text-amber-200/80 border-emerald-900 hover:border-[#d4af37]/50'
                    }`}
                  >
                    Trang {pg}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 6 Thoroughbred Roster */}
          <div className="mt-4 pt-3 border-t border-emerald-900/70">
            <div className="text-[11px] text-emerald-200/70 font-arcade mb-2">
              Danh Sách 6 Chiến Mã
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {([1, 2, 3, 4, 5, 6] as HorseId[]).map((id) => {
                const h = HORSES[id];
                return (
                  <div
                    key={id}
                    className="flex items-center gap-1.5 px-2 py-1 bg-[#0a1914] border border-emerald-900/60 rounded text-[11px]"
                  >
                    <span
                      className="w-4 h-4 rounded-xs flex items-center justify-center font-arcade-mono font-extrabold text-[10px] border border-white/30 shrink-0 text-white"
                      style={{ backgroundColor: h.jockeyColor }}
                    >
                      {id}
                    </span>
                    <span className="truncate text-slate-200">{h.name}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Simplified Bottom Bar: Chips 1 / 5 / 10 + ĐANG ĐẶT + XÈNG */}
      <div className="bg-[#040a08] border-t border-[#d4af37]/40 px-3.5 sm:px-5 py-3.5 space-y-2.5">
        {statusMessage && (
          <div className="px-3 py-2 bg-amber-500/15 border border-amber-400/50 text-amber-200 text-xs sm:text-sm font-semibold rounded-md text-center">
            {statusMessage}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          {/* Chips 1, 5, 10 */}
          <div className="flex items-center gap-2.5">
            <span className="text-xs text-amber-200/80 font-semibold whitespace-nowrap">
              Phỉnh cược:
            </span>
            {CHIP_OPTIONS.map((chip) => {
              const active = chipSize === chip.val;
              return (
                <button
                  key={chip.val}
                  type="button"
                  onClick={() => onSelectChip(chip.val)}
                  style={{
                    backgroundColor: chip.bg,
                    borderColor: active ? '#FACC15' : chip.ring,
                    color: chip.text,
                  }}
                  className={`w-10 h-10 rounded-full border-2 border-dashed font-arcade-mono font-extrabold text-xs flex items-center justify-center transition-transform cursor-pointer ${
                    active ? 'scale-110 ring-2 ring-yellow-300 shadow-lg' : 'opacity-85 hover:opacity-100'
                  }`}
                >
                  {chip.val}
                </button>
              );
            })}
          </div>

          {/* ĐANG ĐẶT & XÈNG (COINS) — THẮNG (WIN) removed */}
          <div className="flex items-center gap-6 sm:gap-8 font-arcade-mono self-end sm:self-auto">
            <div>
              <div className="text-[11px] font-bold text-rose-400">ĐANG ĐẶT</div>
              <div className="text-lg sm:text-2xl font-extrabold text-white tabular-nums">
                {totalBet}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-bold text-amber-300">XÈNG (COINS)</div>
              <div className="text-lg sm:text-2xl font-extrabold text-[#facc15] tabular-nums">
                {coins}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
