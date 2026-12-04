import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { BettingBoard } from './components/BettingBoard';
import { LedBillboardTitle } from './components/LedBillboardTitle';
import { RaceTrackCanvas } from './components/RaceTrackCanvas';
import type {
  GamePhase,
  PairKey,
  RaceHistoryEntry,
  RaceOutcome,
  RoundConfig,
} from './types/game';
import { generateRoundConfig, simulateRace } from './utils/raceEngine';
import { arcadeSound } from './utils/sound';

const INITIAL_COINS = 1000;
const MAX_HISTORY_ENTRIES = 30; // 3 pages x 10 entries/page rolling window
const STORAGE_KEYS = {
  COINS: 'xeng_dua_ngua_coins_v1',
  HISTORY: 'xeng_dua_ngua_history_v1',
  ROUND: 'xeng_dua_ngua_round_v1',
};

function loadStoredCoins(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.COINS);
    if (raw === null) return INITIAL_COINS;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed <= 0) return INITIAL_COINS;
    return Math.floor(parsed);
  } catch {
    return INITIAL_COINS;
  }
}

function loadStoredHistory(): RaceHistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_HISTORY_ENTRIES);
  } catch {
    return [];
  }
}

function loadStoredRound(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ROUND);
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 1;
  } catch {
    return 1;
  }
}

export default function App() {
  const [coins, setCoins] = useState<number>(() => loadStoredCoins());
  const [roundNumber, setRoundNumber] = useState<number>(() => loadStoredRound());
  const [history, setHistory] = useState<RaceHistoryEntry[]>(() => loadStoredHistory());
  const [roundConfig, setRoundConfig] = useState<RoundConfig>(() =>
    generateRoundConfig(loadStoredRound())
  );

  const [phase, setPhase] = useState<GamePhase>('BETTING');
  const [bets, setBets] = useState<Partial<Record<PairKey, number>>>({});
  const [chipSize, setChipSize] = useState<number>(10);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [muted, setMuted] = useState<boolean>(false);

  const [raceOutcome, setRaceOutcome] = useState<RaceOutcome | null>(null);
  const [currentRaceWin, setCurrentRaceWin] = useState<number>(0);
  const gunshotMusicTimerRef = useRef<number | null>(null);

  // Immediately start cheerful multi-instrument betting music on load (with instant gesture resume fallback if browser suspends audio)
  useEffect(() => {
    arcadeSound.playMusic('BETTING');

    const wakeAudio = () => {
      arcadeSound.unlock();
      if (phase === 'BETTING') {
        arcadeSound.playMusic('BETTING');
      }
    };
    window.addEventListener('pointerdown', wakeAudio, { passive: true });
    window.addEventListener('touchstart', wakeAudio, { passive: true });
    window.addEventListener('keydown', wakeAudio, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', wakeAudio);
      window.removeEventListener('touchstart', wakeAudio);
      window.removeEventListener('keydown', wakeAudio);
    };
  }, [phase]);

  // Persist coins, rolling 30-item history, and round number
  useEffect(() => {
    try {
      const committedBets =
        phase === 'BETTING'
          ? Object.values(bets).reduce((sum, v) => sum + (v || 0), 0)
          : 0;
      localStorage.setItem(STORAGE_KEYS.COINS, String(coins + committedBets));
    } catch {
      // Ignore storage quota errors
    }
  }, [coins, bets, phase]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.HISTORY,
        JSON.stringify(history.slice(0, MAX_HISTORY_ENTRIES))
      );
    } catch {
      // Ignore storage errors
    }
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ROUND, String(roundNumber));
    } catch {
      // Ignore storage errors
    }
  }, [roundNumber]);

  const handleToggleMute = () => {
    arcadeSound.unlock();
    const next = !muted;
    setMuted(next);
    arcadeSound.setMuted(next);
    if (!next && phase === 'BETTING') {
      arcadeSound.playMusic('BETTING');
    }
  };

  const handleCellClick = (pair: PairKey) => {
    if (phase !== 'BETTING') return;
    arcadeSound.unlock();
    arcadeSound.playMusic('BETTING');
    setStatusMessage(null);

    if (coins <= 0) {
      setStatusMessage('Bạn đã dùng hết xèng hiện có cho lượt đặt này!');
      return;
    }
    const addAmount = Math.min(chipSize, coins);
    setCoins((c) => c - addAmount);
    setBets((prev) => ({
      ...prev,
      [pair]: (prev[pair] || 0) + addAmount,
    }));
    arcadeSound.playCoin();
  };

  const handleShuffleRound = () => {
    if (phase !== 'BETTING') return;
    arcadeSound.unlock();
    arcadeSound.playMusic('BETTING');
    const refund = Object.values(bets).reduce((sum, val) => sum + (val || 0), 0);
    if (refund > 0) {
      setCoins((c) => c + refund);
      setBets({});
    }
    setRoundConfig(generateRoundConfig(roundNumber));
    setStatusMessage('Đã đổi sang đợt tỉ lệ cược mới!');
    arcadeSound.playShuffleOdds();
  };

  const handleStartRace = () => {
    if (phase !== 'BETTING') return;
    arcadeSound.unlock();
    const totalBet = Object.values(bets).reduce((sum, val) => sum + (val || 0), 0);
    if (totalBet <= 0) {
      setStatusMessage('Hãy chọn ít nhất 1 cặp số trên bảng để đặt xèng trước khi Bắt Đầu!');
      return;
    }

    // Immediately stop betting music during countdown; music resumes only after gunshot
    if (gunshotMusicTimerRef.current !== null) {
      window.clearTimeout(gunshotMusicTimerRef.current);
      gunshotMusicTimerRef.current = null;
    }
    arcadeSound.stopMusic();
    setStatusMessage(null);
    const outcome = simulateRace(roundConfig);
    setRaceOutcome(outcome);
    setCurrentRaceWin(0);
    setPhase('RACING');
  };

  const handleGunshotStart = useCallback(() => {
    // Let the starting pistol shot ring clearly, then ignite energetic racing music
    if (gunshotMusicTimerRef.current !== null) {
      window.clearTimeout(gunshotMusicTimerRef.current);
    }
    gunshotMusicTimerRef.current = window.setTimeout(() => {
      arcadeSound.playMusic('RACING');
      gunshotMusicTimerRef.current = null;
    }, 220);
  }, []);

  const handleRaceFinished = useCallback(() => {
    if (!raceOutcome) return;
    if (gunshotMusicTimerRef.current !== null) {
      window.clearTimeout(gunshotMusicTimerRef.current);
      gunshotMusicTimerRef.current = null;
    }
    arcadeSound.stopMusic();

    const winningBet = bets[raceOutcome.pairKey] || 0;
    const payout = winningBet * raceOutcome.effectiveOdds;
    const totalBet = Object.values(bets).reduce((sum, val) => sum + (val || 0), 0);

    if (payout > 0) {
      setCoins((c) => c + payout);
      setCurrentRaceWin(payout);
      arcadeSound.playWinFanfare();
    } else {
      setCurrentRaceWin(0);
      arcadeSound.playLoseTone();
    }

    setHistory((prev) =>
      [
        {
          roundNumber: roundConfig.roundNumber,
          pairKey: raceOutcome.pairKey,
          odds: raceOutcome.effectiveOdds,
          wonAmount: payout,
          betAmount: totalBet,
        },
        ...prev,
      ].slice(0, MAX_HISTORY_ENTRIES)
    );

    setPhase('RESULT');
  }, [bets, raceOutcome, roundConfig.roundNumber]);

  const handleContinueBetting = () => {
    const nextRound = roundNumber + 1;
    setRoundNumber(nextRound);
    setRoundConfig(generateRoundConfig(nextRound));
    setBets({});
    setRaceOutcome(null);
    setPhase('BETTING');
    arcadeSound.playMusic('BETTING');

    if (coins <= 0) {
      setCoins(INITIAL_COINS);
      setStatusMessage('Hết xèng rồi! Hệ thống đã hoàn lại 1.000 xèng để bạn chơi tiếp!');
      arcadeSound.playRefill();
    } else {
      setStatusMessage(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-[#040b08] via-[#06120d] to-[#030706] text-white">
      {/* Top Bar: Racetrack LED Billboard Title at Top-Left + Sound Toggle */}
      <header className="w-full border-b border-[#d4af37]/30 bg-[#040a07]/95 backdrop-blur-xs">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 py-2 flex items-center justify-between gap-3">
          <LedBillboardTitle />

          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            className="h-9 px-3.5 flex items-center gap-2 text-xs font-semibold bg-[#0b1f18] hover:bg-[#123227] text-amber-100 border border-[#d4af37]/40 rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            )}
            <span>{muted ? 'Tắt tiếng' : 'Âm thanh'}</span>
          </button>
        </div>
      </header>

      {/* Main Luxury Casino Racetrack Viewport */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-2.5 sm:px-6 py-4 sm:py-6 flex flex-col justify-center">
        {phase === 'BETTING' ? (
          <BettingBoard
            roundConfig={roundConfig}
            bets={bets}
            coins={coins}
            chipSize={chipSize}
            history={history}
            statusMessage={statusMessage}
            onSelectChip={setChipSize}
            onCellClick={handleCellClick}
            onShuffleRound={handleShuffleRound}
            onStartRace={handleStartRace}
          />
        ) : (
          raceOutcome && (
            <RaceTrackCanvas
              roundConfig={roundConfig}
              raceOutcome={raceOutcome}
              bets={bets}
              coins={coins}
              wonAmount={currentRaceWin}
              showResult={phase === 'RESULT'}
              onGunshotStart={handleGunshotStart}
              onRaceFinished={handleRaceFinished}
              onContinueBetting={handleContinueBetting}
            />
          )
        )}
      </main>

      {/* Required Footer */}
      <footer className="w-full border-t border-[#d4af37]/25 bg-[#030806] py-3 px-4 text-center">
        <p className="text-xs sm:text-sm text-amber-100/70 font-arcade">
          Thiết Kế Trần Cường - Zalo 0907860662
        </p>
      </footer>
    </div>
  );
}
