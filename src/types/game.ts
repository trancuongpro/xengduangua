export type HorseId = 1 | 2 | 3 | 4 | 5 | 6;

export type PairKey =
  | '1-2'
  | '1-3'
  | '1-4'
  | '1-5'
  | '1-6'
  | '2-3'
  | '2-4'
  | '2-5'
  | '2-6'
  | '3-4'
  | '3-5'
  | '3-6'
  | '4-5'
  | '4-6'
  | '5-6';

export type GamePhase = 'BETTING' | 'RACING' | 'RESULT';

export type WaveStyleId =
  | 'STANDARD'
  | 'SPRINT_SURGE'
  | 'LUCKY_DOUBLE'
  | 'SHARP_CORNER'
  | 'JACKPOT_WAVE';

export interface WaveStyleInfo {
  id: WaveStyleId;
  name: string;
  description: string;
}

export interface HorseMeta {
  id: HorseId;
  name: string;
  bodyColor: string;
  bodyShade: string;
  maneColor: string;
  jockeyColor: string;
  jockeyShade: string;
  saddleColor: string;
  saddleTextColor: string;
}

export interface RoundConfig {
  roundNumber: number;
  oddsMap: Record<PairKey, number>;
  starterId: HorseId;
  sprinterId: HorseId;
  finisherId: HorseId;
  waveStyle: WaveStyleInfo;
  luckyPair: PairKey | null;
  luckyMultiplier: number;
  showcaseHorseId: HorseId;
}

export interface RaceTimelineFrame {
  t: number; // normalized 0..1
  progress: Record<HorseId, number>; // track distance 0..1.05
  speeds: Record<HorseId, number>;
}

export interface RaceOutcome {
  finishOrder: HorseId[]; // index 0 = 1st, index 1 = 2nd, etc.
  first: HorseId;
  second: HorseId;
  pairKey: PairKey;
  baseOdds: number;
  effectiveOdds: number;
  isLuckyHit: boolean;
  timeline: RaceTimelineFrame[];
  finishTimes: Record<HorseId, number>; // normalized t when crossing 1.0
}

export interface RaceHistoryEntry {
  roundNumber: number;
  pairKey: PairKey;
  odds: number;
  wonAmount: number;
  betAmount: number;
}
