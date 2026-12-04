import React, { useEffect, useRef, useState } from 'react';
import { Flag, RotateCcw, Trophy } from 'lucide-react';
import type { HorseId, PairKey, RaceOutcome, RoundConfig } from '../types/game';
import { HORSE_IDS, HORSES } from '../utils/raceEngine';
import { arcadeSound } from '../utils/sound';
import {
  drawArcadeBush,
  drawArcadeFlowers,
  drawArcadeHorse,
  drawGrandstand,
  drawStarterMarshal,
  drawTrackTree,
} from './HorseSpriteRenderer';

interface RaceTrackCanvasProps {
  roundConfig: RoundConfig;
  raceOutcome: RaceOutcome;
  bets: Partial<Record<PairKey, number>>;
  coins: number;
  wonAmount: number;
  showResult: boolean;
  onGunshotStart: () => void;
  onRaceFinished: () => void;
  onContinueBetting: () => void;
}

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

// Long stadium racecourse for a dramatic 20-second full run
const CX = 740;
const CY = 520;
const TURN_RX = 310;
const TURN_RY = 240;
const STRAIGHT_LEN = 1620;
const TRACK_HALF_W = 96;

const TURN_ARC_LEN = Math.PI * (0.5 * (TURN_RX + TURN_RY));
const FINISH_ARC_S = STRAIGHT_LEN + TURN_ARC_LEN + (STRAIGHT_LEN - 110);

function getTrackPosition(
  progress: number,
  laneOffset: number
): { x: number; y: number; tangentAngle: number; facingRight: boolean } {
  const s = Math.max(0, progress) * FINISH_ARC_S;

  if (s <= STRAIGHT_LEN) {
    const x = CX + STRAIGHT_LEN - s;
    const y = CY - TURN_RY - laneOffset;
    return { x, y, tangentAngle: Math.PI, facingRight: false };
  }

  if (s <= STRAIGHT_LEN + TURN_ARC_LEN) {
    const u = (s - STRAIGHT_LEN) / TURN_ARC_LEN;
    const theta = -Math.PI / 2 - u * Math.PI;
    const rx = TURN_RX + laneOffset;
    const ry = TURN_RY + laneOffset;
    const x = CX + rx * Math.cos(theta);
    const y = CY + ry * Math.sin(theta);
    const dx = rx * Math.sin(theta);
    const dy = -ry * Math.cos(theta);
    return { x, y, tangentAngle: Math.atan2(dy, dx), facingRight: dx >= 0 };
  }

  const hs = s - (STRAIGHT_LEN + TURN_ARC_LEN);
  const x = CX + hs;
  const y = CY + TURN_RY + laneOffset;
  return { x, y, tangentAngle: 0, facingRight: true };
}

function getStageLabel(
  countdownLeft: number | null,
  avgProgress: number,
  finished: boolean
): string {
  if (countdownLeft !== null) return `CHUẨN BỊ XUẤT PHÁT (${countdownLeft})...`;
  if (finished) return 'ĐÃ VỀ ĐÍCH!';
  if (avgProgress < 0.14) return 'XUẤT PHÁT!';
  if (avgProgress < 0.36) return 'ĐOẠN THẲNG ĐẦU';
  if (avgProgress < 0.62) return 'BO CUA QUẸO!';
  return 'TĂNG TỐC VỀ ĐÍCH!';
}

export const RaceTrackCanvas: React.FC<RaceTrackCanvasProps> = ({
  roundConfig,
  raceOutcome,
  bets,
  coins,
  wonAmount,
  showResult,
  onGunshotStart,
  onRaceFinished,
  onContinueBetting,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stageText, setStageText] = useState<string>('CHUẨN BỊ XUẤT PHÁT...');
  const [liveTop3, setLiveTop3] = useState<HorseId[]>([1, 2, 3]);
  const [leaderProgress, setLeaderProgress] = useState<number>(0);
  const [raceClockSec, setRaceClockSec] = useState<string>('00.0');

  const totalBet = Object.values(bets).reduce((sum, val) => sum + (val || 0), 0);

  const backedHorses = new Set<HorseId>();
  (Object.keys(bets) as PairKey[]).forEach((pair) => {
    if ((bets[pair] || 0) > 0) {
      const [a, b] = pair.split('-').map(Number) as [HorseId, HorseId];
      backedHorses.add(a);
      backedHorses.add(b);
    }
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const VIEW_W = 540;
    const VIEW_H = 310;
    const COUNTDOWN_MS = 2700; // 3 (0-0.9s), 2 (0.9-1.8s), 1 (1.8-2.7s)
    const RACE_DURATION_MS = 20000; // Exact 20.0s race after gunshot!

    let animId = 0;
    const startTime = performance.now();
    let beep3 = false;
    let beep2 = false;
    let beep1 = false;
    let gunshotFired = false;
    let cornerCheerPlayed = false;
    let sprintCuePlayed = false;
    let finalCheerPlayed = false;
    let finishCuePlayed = false;
    let resultTriggered = false;
    let lastHoofSound = 0;
    let lastHudUpdate = 0;
    arcadeSound.stopMusic();
    const dust: DustParticle[] = [];

    // Precompute rich landscaping
    const outerBushes: Array<{ x: number; y: number }> = [];
    const innerBushes: Array<{ x: number; y: number }> = [];
    const flowers: Array<{ x: number; y: number }> = [];
    const trees: Array<{ x: number; y: number }> = [];

    for (let x = CX + 40; x <= CX + STRAIGHT_LEN + 60; x += 110) {
      outerBushes.push({ x, y: CY - TURN_RY - TRACK_HALF_W - 24 });
      innerBushes.push({ x, y: CY - TURN_RY + TRACK_HALF_W + 22 });
      outerBushes.push({ x, y: CY + TURN_RY + TRACK_HALF_W + 24 });
      innerBushes.push({ x, y: CY + TURN_RY - TRACK_HALF_W - 22 });
      flowers.push({ x: x + 52, y: CY - TURN_RY - TRACK_HALF_W - 44 });
      flowers.push({ x: x + 40, y: CY + TURN_RY + TRACK_HALF_W + 46 });
      if (x % 220 < 110) {
        trees.push({ x: x + 20, y: CY - TURN_RY - TRACK_HALF_W - 68 });
      }
    }
    for (let a = 0.14; a <= Math.PI - 0.14; a += 0.3) {
      const theta = -Math.PI / 2 - a;
      outerBushes.push({
        x: CX + (TURN_RX + TRACK_HALF_W + 25) * Math.cos(theta),
        y: CY + (TURN_RY + TRACK_HALF_W + 25) * Math.sin(theta),
      });
      innerBushes.push({
        x: CX + (TURN_RX - TRACK_HALF_W - 22) * Math.cos(theta),
        y: CY + (TURN_RY - TRACK_HALF_W - 22) * Math.sin(theta),
      });
      if (Math.round(a * 10) % 4 === 0) {
        trees.push({
          x: CX + (TURN_RX + TRACK_HALF_W + 64) * Math.cos(theta),
          y: CY + (TURN_RY + TRACK_HALF_W + 64) * Math.sin(theta),
        });
      }
    }

    // Frame camera on starting gate + starter marshal initially
    const startGatePos = getTrackPosition(0, 0);
    let camX = startGatePos.x - VIEW_W * 0.56;
    let camY = startGatePos.y - VIEW_H * 0.5;

    const laneOffsets: Record<HorseId, number> = {
      1: -62,
      2: -37,
      3: -13,
      4: 13,
      5: 37,
      6: 62,
    };

    const drawStaticWorld = (gateOpenRatio: number, nowSec: number) => {
      // 1. Rich manicured emerald grass base + mowed lawn stripes
      ctx.fillStyle = '#15803D';
      ctx.fillRect(0, 0, 2900, 1150);

      ctx.fillStyle = '#166534';
      for (let x = 0; x < 2900; x += 64) {
        ctx.fillRect(x, 0, 32, 1150);
      }

      // 2. Infield ornamental lake & fountain shimmer
      ctx.fillStyle = '#0369A1';
      ctx.beginPath();
      ctx.ellipse(CX + 680, CY - 10, 210, 62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0EA5E9';
      ctx.beginPath();
      ctx.ellipse(CX + 675, CY - 14, 195, 52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 3;
      ctx.stroke();

      // 3. Luxury Grandstands along the Homestretch (above the homestretch rail)
      drawGrandstand(ctx, CX + 450, CY + TURN_RY - TRACK_HALF_W - 86, 460, nowSec);
      drawGrandstand(ctx, CX + 980, CY + TURN_RY - TRACK_HALF_W - 86, 520, nowSec);

      // 4. Sandy Dirt Track Ribbon with realistic gravel edge & outer border
      const drawTrackRibbon = (strokeStyle: string, width: number) => {
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(CX + STRAIGHT_LEN + 180, CY - TURN_RY);
        ctx.lineTo(CX, CY - TURN_RY);
        ctx.ellipse(CX, CY, TURN_RX, TURN_RY, 0, -Math.PI / 2, -Math.PI * 1.5, true);
        ctx.lineTo(CX + STRAIGHT_LEN + 240, CY + TURN_RY);
        ctx.stroke();
      };

      drawTrackRibbon('#573B22', TRACK_HALF_W * 2 + 16);
      drawTrackRibbon('#B88858', TRACK_HALF_W * 2);
      drawTrackRibbon('#C29364', TRACK_HALF_W * 1.35);

      // White inner & outer racecourse safety rails
      const drawRail = (offset: number) => {
        ctx.strokeStyle = '#F8FAFC';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(CX + STRAIGHT_LEN + 140, CY - TURN_RY - offset);
        ctx.lineTo(CX, CY - TURN_RY - offset);
        ctx.ellipse(
          CX,
          CY,
          TURN_RX + offset,
          TURN_RY + offset,
          0,
          -Math.PI / 2,
          -Math.PI * 1.5,
          true
        );
        ctx.lineTo(CX + STRAIGHT_LEN + 200, CY + TURN_RY + offset);
        ctx.stroke();
      };
      drawRail(TRACK_HALF_W + 4);
      drawRail(-TRACK_HALF_W - 4);

      // Subtle lane lines on straights
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([18, 22]);
      [-22, 0, 22].forEach((offset) => {
        ctx.beginPath();
        ctx.moveTo(CX + STRAIGHT_LEN, CY - TURN_RY + offset);
        ctx.lineTo(CX, CY - TURN_RY + offset);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(CX, CY + TURN_RY + offset);
        ctx.lineTo(CX + STRAIGHT_LEN + 120, CY + TURN_RY + offset);
        ctx.stroke();
      });
      ctx.setLineDash([]);

      // 5. Starting Gate Stalls (Backstretch x = CX + STRAIGHT_LEN)
      const gx = CX + STRAIGHT_LEN;
      const gyTop = CY - TURN_RY - TRACK_HALF_W + 4;
      const gateH = TRACK_HALF_W * 2 - 8;

      // White starting strip
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(gx - 3, gyTop, 6, gateH);

      // Steel starting gate canopy & numbered stalls 1..6
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(gx - 18, gyTop - 18, 38, 18);
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(gx - 18, gyTop - 18, 38, 18);
      ctx.fillStyle = '#FACC15';
      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('XUẤT PHÁT', gx + 1, gyTop - 6);

      for (let i = 0; i <= 6; i++) {
        const sy = gyTop + (gateH / 6) * i;
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(gx - 18, sy);
        ctx.lineTo(gx + 18, sy);
        ctx.stroke();

        // Swinging gate doors on front of each stall (pointing left -X)
        if (i < 6) {
          const stallMidY = sy + gateH / 12;
          const doorSwing = gateOpenRatio * 1.1;
          ctx.strokeStyle = '#EF4444';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(gx - 18, sy + 2);
          ctx.lineTo(gx - 18 - Math.sin(doorSwing) * 12, stallMidY - 2 * gateOpenRatio);
          ctx.stroke();
        }
      }

      // 6. Furlong Distance Poles on Home Stretch
      const markers = [
        { p: 0.65, label: '600M' },
        { p: 0.75, label: '400M' },
        { p: 0.84, label: '200M' },
        { p: 0.92, label: '100M' },
      ];
      markers.forEach((m) => {
        const pt = getTrackPosition(m.p, -TRACK_HALF_W - 15);
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(pt.x - 19, pt.y - 17, 38, 14);
        ctx.strokeStyle = '#D4AF37';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(pt.x - 19, pt.y - 17, 38, 14);
        ctx.fillStyle = '#FACC15';
        ctx.font = 'bold 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(m.label, pt.x, pt.y - 7);
      });

      // 7. Checkered Finish Line & Luxury Gold/Crimson Finish Arch
      const finishPt = getTrackPosition(1.0, 0);
      const fx = finishPt.x;
      const fyTop = CY + TURN_RY - TRACK_HALF_W;
      const sq = 8;
      const rows = Math.floor((TRACK_HALF_W * 2) / sq);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < 2; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#FFFFFF' : '#0F172A';
          ctx.fillRect(fx - sq + c * sq, fyTop + r * sq, sq, sq);
        }
      }
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(fx - 4, fyTop - 42, 8, 42);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(fx - 30, fyTop - 48, 60, 18);
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2;
      ctx.strokeRect(fx - 30, fyTop - 48, 60, 18);
      ctx.fillStyle = '#FACC15';
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('ĐÍCH', fx, fyTop - 35);

      // 8. Trees, hedges & flowers
      outerBushes.forEach((b) => drawArcadeBush(ctx, b.x, b.y, 1.05));
      innerBushes.forEach((b) => drawArcadeBush(ctx, b.x, b.y, 0.95));
      flowers.forEach((f) => drawArcadeFlowers(ctx, f.x, f.y));
      trees.forEach((t) => drawTrackTree(ctx, t.x, t.y, 1.15));
    };

    const render = (now: number) => {
      const totalElapsed = now - startTime;
      const inCountdown = totalElapsed < COUNTDOWN_MS;
      const raceElapsed = Math.max(0, totalElapsed - COUNTDOWN_MS);
      const tNorm = Math.min(1, raceElapsed / RACE_DURATION_MS);

      // --- Countdown 3 - 2 - 1 + Starter Gunshot Sequence ---
      let countdownNum: 3 | 2 | 1 | null = null;
      if (inCountdown) {
        if (totalElapsed < 900) {
          countdownNum = 3;
          if (!beep3) {
            beep3 = true;
            arcadeSound.playCountdownBeep(3);
          }
        } else if (totalElapsed < 1800) {
          countdownNum = 2;
          if (!beep2) {
            beep2 = true;
            arcadeSound.playCountdownBeep(2);
          }
        } else {
          countdownNum = 1;
          if (!beep1) {
            beep1 = true;
            arcadeSound.playCountdownBeep(1);
          }
        }
      } else if (!gunshotFired) {
        gunshotFired = true;
        arcadeSound.playGunshot();
        onGunshotStart();
      }

      // Racing audio milestones during the 20s run
      if (!inCountdown) {
        // Rounding the corner into the home stretch -> stadium crowd cheers loudly!
        if (tNorm >= 0.45 && !cornerCheerPlayed) {
          cornerCheerPlayed = true;
          arcadeSound.playCrowdCheer(3.4, 1.0);
        }
        if (tNorm >= 0.62 && !sprintCuePlayed) {
          sprintCuePlayed = true;
          arcadeSound.playSprintCue();
        }
        // Final sprint toward the finish line -> peak crowd roar!
        if (tNorm >= 0.78 && !finalCheerPlayed) {
          finalCheerPlayed = true;
          arcadeSound.playCrowdCheer(3.4, 1.25);
        }
        if (tNorm >= 0.93 && !finishCuePlayed) {
          finishCuePlayed = true;
          arcadeSound.playPhotoFinish();
        }
        if (tNorm > 0.02 && tNorm < 0.97 && now - lastHoofSound > (tNorm > 0.65 ? 125 : 170)) {
          lastHoofSound = now;
          arcadeSound.playHoofTick(tNorm > 0.65 ? 1.2 : 1.0);
        }
      }

      // Interpolate 10s race timeline
      const timeline = raceOutcome.timeline;
      const floatIdx = tNorm * (timeline.length - 1);
      const idx0 = Math.floor(floatIdx);
      const idx1 = Math.min(timeline.length - 1, idx0 + 1);
      const frac = floatIdx - idx0;
      const f0 = timeline[idx0];
      const f1 = timeline[idx1];

      const currentProgress = {} as Record<HorseId, number>;
      const currentSpeed = {} as Record<HorseId, number>;
      HORSE_IDS.forEach((id) => {
        currentProgress[id] = inCountdown
          ? 0
          : f0.progress[id] + (f1.progress[id] - f0.progress[id]) * frac;
        currentSpeed[id] = inCountdown
          ? 0
          : f0.speeds[id] + (f1.speeds[id] - f0.speeds[id]) * frac;
      });

      const sortedIds = [...HORSE_IDS].sort((a, b) => currentProgress[b] - currentProgress[a]);
      const leaderProg = currentProgress[sortedIds[0]];
      const avgProg = HORSE_IDS.reduce((s, id) => s + currentProgress[id], 0) / 6;

      if (now - lastHudUpdate > 90) {
        lastHudUpdate = now;
        setLiveTop3(sortedIds.slice(0, 3));
        setLeaderProgress(Math.min(1, leaderProg));
        setStageText(getStageLabel(countdownNum, avgProg, leaderProg >= 1));
        setRaceClockSec((Math.min(20000, raceElapsed) / 1000).toFixed(1).padStart(4, '0'));
      }

      const horseRenderList = HORSE_IDS.map((id) => {
        const p = currentProgress[id];
        const pos = getTrackPosition(p, laneOffsets[id]);
        const isSprinting = !inCountdown && p > 0.63 && p < 1.04;

        let tilt = 0;
        if (pos.facingRight) {
          tilt = Math.max(-0.45, Math.min(0.45, pos.tangentAngle * 0.55));
        } else {
          const rel = Math.atan2(
            Math.sin(pos.tangentAngle - Math.PI),
            Math.cos(pos.tangentAngle - Math.PI)
          );
          tilt = Math.max(-0.45, Math.min(0.45, -rel * 0.55));
        }

        if (!inCountdown && p < 1.03 && Math.random() < (isSprinting ? 0.6 : 0.35)) {
          dust.push({
            x: pos.x + (pos.facingRight ? -19 : 19),
            y: pos.y + 13 + (Math.random() - 0.5) * 4,
            vx: (pos.facingRight ? -1 : 1) * (18 + Math.random() * 24),
            vy: -9 - Math.random() * 14,
            life: 0,
            maxLife: 0.34,
          });
        }

        return {
          id,
          p,
          spd: currentSpeed[id],
          ...pos,
          tilt,
          isSprinting,
        };
      });

      // Smooth camera tracking
      const leaderPos = getTrackPosition(Math.min(1.01, leaderProg), 0);
      const packPos = getTrackPosition(Math.min(1.01, avgProg), 0);
      const focusX = inCountdown ? startGatePos.x - 40 : leaderPos.x * 0.58 + packPos.x * 0.42;
      const focusY = inCountdown ? startGatePos.y - 10 : leaderPos.y * 0.58 + packPos.y * 0.42;

      const targetCamX = focusX - VIEW_W * 0.5;
      const targetCamY = focusY - VIEW_H * 0.52;
      camX += (targetCamX - camX) * 0.14;
      camY += (targetCamY - camY) * 0.14;

      ctx.save();
      ctx.clearRect(0, 0, VIEW_W, VIEW_H);
      ctx.translate(-Math.round(camX), -Math.round(camY));

      const gateOpenRatio = inCountdown ? 0 : Math.min(1, raceElapsed / 350);
      drawStaticWorld(gateOpenRatio, now / 1000);

      // Starter Marshal standing on podium beside the starting gate with pistol!
      const marshalArmRaise = inCountdown
        ? Math.min(1, totalElapsed / 2200)
        : Math.max(0, 1 - raceElapsed / 1400);
      const flashIntensity =
        !inCountdown && raceElapsed < 900 ? Math.max(0, 1 - raceElapsed / 900) : 0;

      drawStarterMarshal(
        ctx,
        CX + STRAIGHT_LEN - 46,
        CY - TURN_RY - TRACK_HALF_W - 24,
        marshalArmRaise,
        flashIntensity,
        1.45
      );

      // Dirt dust particles
      for (let i = dust.length - 1; i >= 0; i--) {
        const d = dust[i];
        d.life += 0.016;
        if (d.life >= d.maxLife) {
          dust.splice(i, 1);
          continue;
        }
        d.x += d.vx * 0.016;
        d.y += d.vy * 0.016;
        const alpha = (1 - d.life / d.maxLife) * 0.52;
        ctx.fillStyle = `rgba(120, 82, 48, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Painter's algorithm Y sort
      horseRenderList.sort((a, b) => a.y - b.y);

      horseRenderList.forEach((hr) => {
        const stridePhase = inCountdown ? -1 : (raceElapsed / 1000) * (10 + hr.spd * 4.8);
        drawArcadeHorse(
          ctx,
          HORSES[hr.id],
          hr.x,
          hr.y,
          1.64,
          stridePhase,
          hr.facingRight,
          hr.tilt,
          hr.isSprinting
        );

        // Gold indicator triangle above backed horses
        if (backedHorses.has(hr.id)) {
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.moveTo(hr.x, hr.y - 41);
          ctx.lineTo(hr.x - 5.5, hr.y - 50);
          ctx.lineTo(hr.x + 5.5, hr.y - 50);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      });

      ctx.restore();

      // Sprint speed streaks on screen edges
      if (!inCountdown && avgProg > 0.64 && leaderProg < 1.0) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
        for (let i = 0; i < 6; i++) {
          const sy = ((i * 67 + Math.floor(raceElapsed * 0.2)) % (VIEW_H - 40)) + 20;
          const sx = VIEW_W - ((raceElapsed * 1.5 + i * 140) % (VIEW_W + 90));
          ctx.fillRect(sx, sy, 42, 2);
        }
      }

      // Dramatic 3 - 2 - 1 Countdown Overlay & Gunshot Flash Banner
      if (countdownNum !== null) {
        const subProgress = (totalElapsed % 900) / 900;
        const pulseScale = 1 + (1 - subProgress) * 0.25;

        ctx.save();
        ctx.translate(VIEW_W / 2, 72);
        ctx.scale(pulseScale, pulseScale);

        ctx.fillStyle = 'rgba(4, 12, 9, 0.85)';
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = countdownNum === 1 ? '#EF4444' : '#FACC15';
        ctx.font = 'bold 34px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(countdownNum), 0, 2);
        ctx.restore();
      } else if (raceElapsed < 850) {
        // Brief "PẰNG! XUẤT PHÁT!" banner on gunshot
        const alpha = Math.max(0, 1 - raceElapsed / 850);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(4, 12, 9, 0.88)';
        ctx.fillRect(VIEW_W / 2 - 115, 22, 230, 42);
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(VIEW_W / 2 - 115, 22, 230, 42);
        ctx.fillStyle = '#4ADE80';
        ctx.font = 'bold 20px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('PẰNG! XUẤT PHÁT!', VIEW_W / 2, 50);
        ctx.restore();
      }

      if (tNorm >= 1 && !resultTriggered) {
        resultTriggered = true;
        onRaceFinished();
      }

      if (tNorm < 1) {
        animId = requestAnimationFrame(render);
      }
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raceOutcome]);

  const firstHorse = HORSES[raceOutcome.first];
  const secondHorse = HORSES[raceOutcome.second];

  return (
    <div className="w-full rounded-xl overflow-hidden border border-[#d4af37]/50 bg-[#050d0a] shadow-[0_20px_60px_rgba(0,0,0,0.8)]">
      {/* Top Luxury Race HUD */}
      <div className="bg-[#06130e] border-b border-[#d4af37]/30 px-3.5 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Flag className="w-4 h-4 text-[#facc15] shrink-0" />
          <span className="font-arcade-mono font-extrabold text-xs sm:text-sm text-[#facc15]">
            {stageText}
          </span>
          <span className="text-slate-600">·</span>
          <span className="text-xs font-arcade-mono text-emerald-300 font-bold tabular-nums">
            {raceClockSec}s / 20.0s
          </span>
        </div>

        {/* Live Top 3 */}
        <div className="flex items-center gap-2 font-arcade-mono text-xs">
          <span className="text-emerald-200/70">DẪN ĐẦU:</span>
          {liveTop3.map((id, idx) => {
            const h = HORSES[id];
            return (
              <span
                key={id}
                className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-[#0b1f18] border border-[#d4af37]/35 rounded"
              >
                <span className="text-amber-300 font-bold">{idx + 1}.</span>
                <span
                  className="w-2.5 h-2.5 rounded-xs border border-white/40"
                  style={{ backgroundColor: h.jockeyColor }}
                />
                <span className="text-white font-bold">#{id}</span>
              </span>
            );
          })}
        </div>
      </div>

      {/* Progress Gauge */}
      <div className="bg-[#040a08] px-3.5 sm:px-5 py-1.5 border-b border-emerald-950 flex items-center gap-3 text-[11px] font-arcade-mono text-emerald-200/70">
        <span className="whitespace-nowrap">XUẤT PHÁT</span>
        <div className="relative flex-1 h-2 bg-[#0b1f18] rounded-full overflow-hidden border border-[#d4af37]/25">
          <div
            className="h-full bg-gradient-to-r from-emerald-400 via-[#facc15] to-amber-500 transition-[width] duration-75"
            style={{ width: `${Math.round(leaderProgress * 100)}%` }}
          />
        </div>
        <span className="whitespace-nowrap text-[#facc15] font-bold">ĐÍCH</span>
      </div>

      {/* Main Race Canvas + Luxury Result Overlay */}
      <div className="relative bg-[#15803D]">
        <canvas
          ref={canvasRef}
          width={540}
          height={310}
          className="w-full h-auto block"
        />

        {showResult && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
            <div className="w-full max-w-md bg-gradient-to-b from-[#0a1c15] to-[#050c09] border-2 border-[#d4af37] rounded-xl p-4 sm:p-6 shadow-2xl text-center">
              <div className="flex items-center justify-center gap-2 text-[#facc15] font-arcade-mono font-bold text-xs sm:text-sm tracking-widest mb-1.5">
                <Trophy className="w-4 h-4 text-yellow-400" />
                <span>KẾT QUẢ CUỘC ĐUA · ĐỢT #{roundConfig.roundNumber}</span>
              </div>

              <div className="my-2.5 py-3 bg-[#06120e] border border-[#d4af37]/40 rounded-lg">
                <div className="text-xs text-emerald-300 font-arcade mb-1">
                  CẶP NGỰA VỀ ĐÍCH (NHẤT - NHÌ)
                </div>
                <div className="flex items-center justify-center gap-4 font-arcade-mono">
                  <span className="text-3xl sm:text-4xl font-extrabold text-white tracking-wider">
                    {raceOutcome.pairKey}
                  </span>
                  <span className="text-2xl sm:text-3xl font-extrabold text-[#facc15]">
                    x{raceOutcome.effectiveOdds}
                  </span>
                </div>
                {raceOutcome.isLuckyHit && (
                  <div className="mt-1 text-xs font-bold text-yellow-300">
                    TRÚNG Ô VÀNG MAY MẮN NHÂN ĐÔI x2!
                  </div>
                )}
                <div className="mt-2 flex items-center justify-center gap-3 text-xs text-slate-300">
                  <span>
                    Nhất:{' '}
                    <strong className="text-[#facc15]">
                      #{firstHorse.id} {firstHorse.name}
                    </strong>
                  </span>
                  <span className="text-slate-600">·</span>
                  <span>
                    Nhì:{' '}
                    <strong className="text-emerald-300">
                      #{secondHorse.id} {secondHorse.name}
                    </strong>
                  </span>
                </div>
              </div>

              {/* Full Finish Order 1..6 */}
              <div className="grid grid-cols-6 gap-1.5 my-3 text-[11px] font-arcade-mono">
                {raceOutcome.finishOrder.map((hId, idx) => {
                  const h = HORSES[hId];
                  return (
                    <div
                      key={hId}
                      className={`py-1.5 px-0.5 rounded border ${
                        idx < 2
                          ? 'border-[#d4af37] bg-amber-400/15 text-yellow-200'
                          : 'border-emerald-950 bg-[#07120e] text-slate-400'
                      }`}
                    >
                      <div className="text-[10px]">Hạng {idx + 1}</div>
                      <div className="font-extrabold flex items-center justify-center gap-1 mt-0.5">
                        <span
                          className="w-2.5 h-2.5 rounded-xs border border-white/30"
                          style={{ backgroundColor: h.jockeyColor }}
                        />
                        <span>#{hId}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="my-3">
                {wonAmount > 0 ? (
                  <div className="text-xl sm:text-2xl font-arcade-mono font-extrabold text-emerald-400">
                    CHÚC MỪNG! +{wonAmount} XÈNG
                  </div>
                ) : (
                  <div className="text-base sm:text-lg font-arcade font-bold text-slate-300">
                    Trật rồi hi hi · Chúc bạn may mắn ván sau!
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={onContinueBetting}
                className="w-full h-11 flex items-center justify-center gap-2 bg-gradient-to-r from-[#d4af37] via-[#facc15] to-[#eab308] hover:brightness-110 text-black font-arcade font-bold text-base rounded-lg cursor-pointer transition-all"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Đặt Cược Ván Tiếp Theo</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Casino Status Strip */}
      <div className="bg-[#040a08] border-t border-[#d4af37]/35 px-4 py-2.5 flex items-center justify-between font-arcade-mono">
        <div>
          <span className="text-xs font-bold text-rose-400 mr-2">ĐANG ĐẶT:</span>
          <span className="text-base sm:text-lg font-extrabold text-white tabular-nums">
            {totalBet}
          </span>
        </div>
        <div>
          <span className="text-xs font-bold text-amber-300 mr-2">XÈNG:</span>
          <span className="text-base sm:text-lg font-extrabold text-[#facc15] tabular-nums">
            {coins}
          </span>
        </div>
      </div>
    </div>
  );
};
