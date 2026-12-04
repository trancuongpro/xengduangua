import type {
  HorseId,
  HorseMeta,
  PairKey,
  RaceOutcome,
  RaceTimelineFrame,
  RoundConfig,
  WaveStyleInfo,
} from '../types/game';

export const HORSE_IDS: HorseId[] = [1, 2, 3, 4, 5, 6];

export const ALL_PAIRS: PairKey[] = [
  '1-2',
  '1-3',
  '1-4',
  '1-5',
  '1-6',
  '2-3',
  '2-4',
  '2-5',
  '2-6',
  '3-4',
  '3-5',
  '3-6',
  '4-5',
  '4-6',
  '5-6',
];

// Realistic thoroughbred coat colors + high-contrast racing silks for #1 - #6
export const HORSES: Record<HorseId, HorseMeta> = {
  1: {
    id: 1,
    name: 'Bạch Mã',
    bodyColor: '#F1F5F9', // Thoroughbred Grey / White
    bodyShade: '#CBD5E1',
    maneColor: '#475569',
    jockeyColor: '#DC2626', // Crimson Silk
    jockeyShade: '#991B1B',
    saddleColor: '#FEF08A',
    saddleTextColor: '#000000',
  },
  2: {
    id: 2,
    name: 'Hồng Tiễn',
    bodyColor: '#B45309', // Golden Chestnut
    bodyShade: '#78350F',
    maneColor: '#451A03',
    jockeyColor: '#EC4899', // Magenta Silk
    jockeyShade: '#9D174D',
    saddleColor: '#FFFFFF',
    saddleTextColor: '#000000',
  },
  3: {
    id: 3,
    name: 'Xích Thố',
    bodyColor: '#7C2D12', // Rich Blood Bay
    bodyShade: '#431407',
    maneColor: '#1C1917',
    jockeyColor: '#06B6D4', // Cyan Silk
    jockeyShade: '#0E7490',
    saddleColor: '#FACC15',
    saddleTextColor: '#000000',
  },
  4: {
    id: 4,
    name: 'Thanh Phong',
    bodyColor: '#57534E', // Dark Dapple Steel
    bodyShade: '#292524',
    maneColor: '#0C0A09',
    jockeyColor: '#2563EB', // Royal Blue Silk
    jockeyShade: '#1E3A8A',
    saddleColor: '#FFFFFF',
    saddleTextColor: '#000000',
  },
  5: {
    id: 5,
    name: 'Hoàng Kim',
    bodyColor: '#D97706', // Palomino Amber
    bodyShade: '#92400E',
    maneColor: '#FEF3C7',
    jockeyColor: '#9333EA', // Royal Purple Silk
    jockeyShade: '#581C87',
    saddleColor: '#FDE047',
    saddleTextColor: '#000000',
  },
  6: {
    id: 6,
    name: 'Hắc Báo',
    bodyColor: '#1E293B', // Raven Black Thoroughbred
    bodyShade: '#090D16',
    maneColor: '#020617',
    jockeyColor: '#10B981', // Emerald Silk
    jockeyShade: '#047857',
    saddleColor: '#FFFFFF',
    saddleTextColor: '#000000',
  },
};

export const WAVE_STYLES: WaveStyleInfo[] = [
  {
    id: 'STANDARD',
    name: 'Đua Tiêu Chuẩn',
    description: 'Tỉ lệ chuẩn trường đua · Chọn cặp về Nhất - Nhì',
  },
  {
    id: 'SPRINT_SURGE',
    name: 'Đường Đua Nước Rút',
    description: 'Tăng thưởng các cặp cửa dưới · Bứt phá mạnh ở đoạn cuối',
  },
  {
    id: 'LUCKY_DOUBLE',
    name: 'Ô Vàng Nhân Đôi',
    description: 'Xuất hiện 1 cặp May Mắn được nhân đôi x2 tiền thưởng',
  },
  {
    id: 'SHARP_CORNER',
    name: 'Khúc Cua Kịch Tính',
    description: 'Tỉ lệ cân bằng · Nhiều cơ hội về cặp 8x đến 60x',
  },
  {
    id: 'JACKPOT_WAVE',
    name: 'Đợt Săn Xèng Lớn',
    description: 'Phóng đại tỉ lệ đột biến lên tới x1000 cho cặp ngựa khó',
  },
];

const CLASSIC_ODDS_LADDER = [3, 4, 5, 8, 10, 12, 15, 20, 25, 30, 40, 60, 80, 100, 125, 175, 250, 500, 1000];

export function makePairKey(a: HorseId, b: HorseId): PairKey {
  const min = Math.min(a, b) as HorseId;
  const max = Math.max(a, b) as HorseId;
  return `${min}-${max}` as PairKey;
}

function snapToArcadeOdds(rawValue: number, allowExtreme: boolean): number {
  const ladder = allowExtreme ? CLASSIC_ODDS_LADDER : CLASSIC_ODDS_LADDER.slice(0, -1);
  let best = ladder[0];
  let bestDiff = Math.abs(rawValue - best);
  for (const val of ladder) {
    const diff = Math.abs(rawValue - val);
    if (diff < bestDiff) {
      best = val;
      bestDiff = diff;
    }
  }
  return best;
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function generateRoundConfig(roundNumber: number): RoundConfig {
  const waveStyle = WAVE_STYLES[Math.floor(Math.random() * WAVE_STYLES.length)];

  const rankedHorses = shuffleArray(HORSE_IDS);
  const strengthScore: Record<HorseId, number> = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 };
  const tierWeights =
    waveStyle.id === 'SHARP_CORNER'
      ? [26, 22, 18, 15, 11, 8]
      : waveStyle.id === 'JACKPOT_WAVE'
        ? [34, 26, 17, 11, 8, 4]
        : [30, 24, 18, 13, 9, 6];

  rankedHorses.forEach((h, idx) => {
    strengthScore[h] = tierWeights[idx] + Math.random() * 4;
  });

  const pairScores = ALL_PAIRS.map((pair) => {
    const [aStr, bStr] = pair.split('-');
    const a = Number(aStr) as HorseId;
    const b = Number(bStr) as HorseId;
    const combined = strengthScore[a] * strengthScore[b];
    return { pair, combined };
  }).sort((x, y) => y.combined - x.combined);

  const baseTemplate =
    waveStyle.id === 'JACKPOT_WAVE'
      ? [3, 4, 6, 10, 15, 25, 40, 60, 100, 125, 175, 250, 500, 750, 1000]
      : waveStyle.id === 'SPRINT_SURGE'
        ? [4, 5, 8, 12, 18, 25, 35, 50, 80, 100, 150, 200, 300, 500, 800]
        : waveStyle.id === 'SHARP_CORNER'
          ? [3, 4, 5, 6, 8, 10, 15, 20, 30, 40, 60, 80, 125, 200, 300]
          : [3, 4, 5, 8, 10, 20, 30, 60, 80, 100, 125, 175, 250, 500, 1000];

  const oddsMap = {} as Record<PairKey, number>;
  pairScores.forEach((entry, idx) => {
    const templateVal = baseTemplate[idx];
    const jitter = 0.88 + Math.random() * 0.28;
    const snapped = snapToArcadeOdds(templateVal * jitter, waveStyle.id === 'JACKPOT_WAVE' || idx >= 13);
    oddsMap[entry.pair] = idx === 14 && waveStyle.id === 'JACKPOT_WAVE' ? 1000 : snapped;
  });

  oddsMap[pairScores[0].pair] = Math.min(oddsMap[pairScores[0].pair], 4);
  oddsMap[pairScores[1].pair] = Math.min(oddsMap[pairScores[1].pair], 6);

  const traitPool = shuffleArray(HORSE_IDS);
  const starterId = traitPool[0];
  const sprinterId = traitPool[1];
  const finisherId = traitPool[2];

  let luckyPair: PairKey | null = null;
  let luckyMultiplier = 1;
  if (waveStyle.id === 'LUCKY_DOUBLE') {
    const midIndex = 3 + Math.floor(Math.random() * 8);
    luckyPair = pairScores[midIndex].pair;
    luckyMultiplier = 2;
  }

  return {
    roundNumber,
    oddsMap,
    starterId,
    sprinterId,
    finisherId,
    waveStyle,
    luckyPair,
    luckyMultiplier,
    showcaseHorseId: HORSE_IDS[Math.floor(Math.random() * HORSE_IDS.length)],
  };
}

function pickWeightedPair(oddsMap: Record<PairKey, number>): PairKey {
  // Odds <= 125 (3..125) hit much more regularly; odds > 125 (175, 250, 500, 1000) are rare jackpots
  const weights = ALL_PAIRS.map((pair) => {
    const odds = oddsMap[pair];
    if (odds <= 125) {
      return 1 / Math.pow(odds, 0.72);
    }
    return 0.16 / Math.pow(odds, 0.95);
  });
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  let roll = Math.random() * totalWeight;
  for (let i = 0; i < ALL_PAIRS.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return ALL_PAIRS[i];
  }
  return ALL_PAIRS[0];
}

/**
 * Simulates the 10-second race starting from gunshot (t = 0.00) to finish (t = 1.00).
 * Winner crosses progress = 1.000 at t = 0.94 (9.4s), remaining horses finish by t = 0.99,
 * with smooth post-finish gallop up to t = 1.00 (10.0s).
 */
export function simulateRace(config: RoundConfig): RaceOutcome {
  const winningPair = pickWeightedPair(config.oddsMap);
  const [aStr, bStr] = winningPair.split('-');
  const pairA = Number(aStr) as HorseId;
  const pairB = Number(bStr) as HorseId;

  const first: HorseId = Math.random() < 0.5 ? pairA : pairB;
  const second: HorseId = first === pairA ? pairB : pairA;

  const remaining = shuffleArray(HORSE_IDS.filter((id) => id !== first && id !== second));
  const finishOrder: HorseId[] = [first, second, ...remaining];

  const STEPS = 400;

  // Exact 20-second race timeline starting immediately on gunshot (t = 0)
  const finishTimes = {} as Record<HorseId, number>;
  const firstFinishT = 0.935;
  const photoFinishGap = 0.004 + Math.random() * 0.009;
  finishTimes[finishOrder[0]] = firstFinishT;
  finishTimes[finishOrder[1]] = firstFinishT + photoFinishGap;
  for (let i = 2; i < 6; i++) {
    const gap = 0.011 + Math.random() * 0.013;
    finishTimes[finishOrder[i]] = Math.min(0.992, finishTimes[finishOrder[i - 1]] + gap);
  }

  const horseCurveParams = {} as Record<
    HorseId,
    { earlyBias: number; midBias: number; lateBias: number; wobblePhase: number; wobbleAmp: number }
  >;

  HORSE_IDS.forEach((id) => {
    const rank = finishOrder.indexOf(id);
    const isStarter = id === config.starterId;
    const isSprinter = id === config.sprinterId;
    const isFinisher = id === config.finisherId;

    const earlyLeadBoost = rank >= 2 && Math.random() < 0.45 ? 0.25 : 0;
    const earlyBias = (isStarter ? 0.34 : 0) + earlyLeadBoost + (Math.random() - 0.5) * 0.18;
    const midBias = (isSprinter ? 0.28 : 0) + (Math.random() - 0.5) * 0.2;
    const lateBias = (isFinisher ? 0.3 : 0) + (5 - rank) * 0.085 + (Math.random() - 0.5) * 0.1;

    horseCurveParams[id] = {
      earlyBias,
      midBias,
      lateBias,
      wobblePhase: Math.random() * Math.PI * 2,
      wobbleAmp: 0.03 + Math.random() * 0.04,
    };
  });

  const rawCurves: Record<HorseId, number[]> = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
  const rawSpeeds: Record<HorseId, number[]> = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };

  HORSE_IDS.forEach((id) => {
    const p = horseCurveParams[id];
    const finishT = finishTimes[id];
    const rank = finishOrder.indexOf(id);
    const speeds: number[] = [];
    const cum: number[] = [0];

    for (let s = 0; s <= STEPS; s++) {
      const t = s / STEPS;
      const u = t / finishT;

      let spd = 1.0;
      if (u < 0.24) {
        const launchRamp = Math.min(1, u / 0.07);
        spd = (0.86 + p.earlyBias * 0.72) * (0.45 + 0.55 * launchRamp);
      } else if (u < 0.62) {
        const cornerBlend = (u - 0.24) / 0.38;
        spd = 0.96 + p.midBias * 0.6 + Math.sin(cornerBlend * Math.PI) * 0.12;
      } else {
        const sprintBlend = Math.min(1.25, (u - 0.62) / 0.38);
        const surgeCurve = Math.pow(Math.max(0, sprintBlend), 1.25);
        const rankBonus = (5 - rank) * 0.095;
        spd = 1.04 + p.lateBias * 0.65 + surgeCurve * (0.3 + rankBonus);
      }

      spd += Math.sin(u * Math.PI * 6 + p.wobblePhase) * p.wobbleAmp;
      spd = Math.max(0.28, spd);
      speeds.push(spd);
      if (s > 0) {
        cum.push(cum[s - 1] + spd);
      }
    }

    const finishIdx = Math.min(STEPS, Math.round(finishT * STEPS));
    const finishVal = cum[finishIdx] || 1;

    rawCurves[id] = cum.map((v) => v / finishVal);
    rawSpeeds[id] = speeds;
  });

  const timeline: RaceTimelineFrame[] = [];
  for (let s = 0; s <= STEPS; s++) {
    const t = s / STEPS;
    const progress = {} as Record<HorseId, number>;
    const speeds = {} as Record<HorseId, number>;
    HORSE_IDS.forEach((id) => {
      progress[id] = rawCurves[id][s];
      speeds[id] = rawSpeeds[id][s];
    });
    timeline.push({ t, progress, speeds });
  }

  const baseOdds = config.oddsMap[winningPair];
  const isLuckyHit = config.luckyPair === winningPair;
  const effectiveOdds = isLuckyHit ? baseOdds * config.luckyMultiplier : baseOdds;

  return {
    finishOrder,
    first,
    second,
    pairKey: winningPair,
    baseOdds,
    effectiveOdds,
    isLuckyHit,
    timeline,
    finishTimes,
  };
}
