import type { HorseMeta } from '../types/game';

/**
 * Lightweight yet lifelike 2D Canvas Thoroughbred Horse + Jockey renderer.
 * Uses smooth Bezier anatomy & continuous articulated gallop kinematics for 60fps on Android/iOS.
 */
export function drawArcadeHorse(
  ctx: CanvasRenderingContext2D,
  horse: HorseMeta,
  x: number,
  y: number,
  scale: number,
  stridePhase: number, // < 0 means standing poised in starting stall
  facingRight: boolean,
  tiltRad: number = 0,
  isSprinting: boolean = false
) {
  ctx.save();
  ctx.translate(x, y);
  if (!facingRight) {
    ctx.scale(-1, 1);
  }
  ctx.rotate(tiltRad);
  ctx.scale(scale, scale);

  const standing = stridePhase < 0;
  const phase = standing ? 0 : stridePhase * Math.PI * 0.5;
  const bobY = standing ? 0 : Math.sin(phase * 2) * 1.6;
  const headNod = standing ? 0 : Math.cos(phase * 2) * 1.4;

  // Soft turf/dirt ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 16, 20, 4.8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, bobY);

  // Articulated 2-segment thoroughbred leg drawer
  const drawArticulatedLeg = (
    hipX: number,
    hipY: number,
    upperAngle: number,
    kneeBend: number,
    color: string,
    isHind: boolean
  ) => {
    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(upperAngle);

    // Upper thigh / shoulder muscle (tapered polygon)
    ctx.fillStyle = color;
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(isHind ? -3.4 : -2.6, 0);
    ctx.lineTo(isHind ? 2.8 : 2.2, 0);
    ctx.lineTo(1.3, 8.2);
    ctx.lineTo(-1.5, 8.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Knee / Hock joint -> Cannon bone -> Fetlock -> Hoof
    ctx.translate(0, 8.0);
    ctx.rotate(kneeBend);

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-1.3, 0);
    ctx.lineTo(1.2, 0);
    ctx.lineTo(0.85, 7.2);
    ctx.lineTo(-0.95, 7.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // White sock / pastern subtle highlight on front/hind hooves
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(-1.2, 7.0);
    ctx.lineTo(1.5, 7.0);
    ctx.lineTo(2.1, 9.2);
    ctx.lineTo(-1.4, 9.2);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  };

  // Continuous 4-beat gallop phase angles
  const hFarA = standing ? 0.08 : Math.sin(phase + 0.2) * 0.65;
  const hFarK = standing ? 0.05 : Math.max(0, Math.cos(phase + 0.2)) * 0.72;

  const fFarA = standing ? -0.06 : Math.sin(phase + Math.PI * 0.85) * 0.7;
  const fFarK = standing ? -0.05 : -Math.max(0, -Math.cos(phase + Math.PI * 0.85)) * 0.85;

  const hNearA = standing ? -0.06 : Math.sin(phase + 0.75) * 0.68;
  const hNearK = standing ? 0.04 : Math.max(0, Math.cos(phase + 0.75)) * 0.75;

  const fNearA = standing ? 0.06 : Math.sin(phase + Math.PI * 1.25) * 0.74;
  const fNearK = standing ? -0.04 : -Math.max(0, -Math.cos(phase + Math.PI * 1.25)) * 0.88;

  // 1. Far legs (shaded for realistic 3D depth)
  drawArticulatedLeg(-11.5, 3.5, hFarA, hFarK, horse.bodyShade, true);
  drawArticulatedLeg(11.0, 3.2, fFarA, fFarK, horse.bodyShade, false);

  // 2. Flowing horse tail (curved multi-strand)
  const tailWave = standing ? 0 : Math.sin(phase * 1.5) * 2.8;
  ctx.fillStyle = horse.maneColor;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(-16.5, -3.5);
  ctx.quadraticCurveTo(-24, -4 + tailWave * 0.4, -30, 1.5 + tailWave);
  ctx.quadraticCurveTo(-24, 3.5 + tailWave * 0.6, -16, -0.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 3. Sculpted Thoroughbred Torso, Chest, Arched Neck & Refined Head
  ctx.save();
  ctx.fillStyle = horse.bodyColor;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.1;

  ctx.beginPath();
  // Croup & muscular back
  ctx.moveTo(-16.5, -3.5);
  ctx.bezierCurveTo(-13, -7.2, -5, -6.5, 3, -5.8);
  // Withers & arched neck rising forward (lowered in full gallop!)
  const neckReach = standing ? 0 : 2.2;
  ctx.bezierCurveTo(9, -6.2, 15 + neckReach, -12.5 + headNod * 0.5, 20 + neckReach, -16.2 + headNod);
  // Ears
  ctx.lineTo(20.6 + neckReach, -19.2 + headNod);
  ctx.lineTo(22.4 + neckReach, -16.5 + headNod);
  // Forehead down to tapered muzzle
  ctx.bezierCurveTo(25.5 + neckReach, -15.5 + headNod, 29.5 + neckReach, -12.8 + headNod, 30.8 + neckReach, -10.5 + headNod);
  ctx.lineTo(29.2 + neckReach, -8.3 + headNod);
  // Jaw & throatlatch
  ctx.bezierCurveTo(26 + neckReach, -8.5 + headNod, 23 + neckReach, -10.2 + headNod, 21.5 + neckReach, -9.8 + headNod);
  // Muscular chest & shoulder
  ctx.bezierCurveTo(18.5 + neckReach * 0.5, -5, 16.5, 1.5, 13.5, 5.2);
  // Ribcage & athletic tucked flank
  ctx.bezierCurveTo(5, 6.2, -6, 5.2, -13.5, 4.6);
  ctx.bezierCurveTo(-17.5, 3.5, -18.5, -0.5, -16.5, -3.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle muscle sheen / belly shadow
  ctx.fillStyle = horse.bodyShade;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.ellipse(-2, 3.2, 12, 2.2, -0.04, 0, Math.PI);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Flowing mane along neck crest
  ctx.fillStyle = horse.maneColor;
  ctx.beginPath();
  ctx.moveTo(8, -6.5);
  ctx.quadraticCurveTo(14 + neckReach * 0.5, -12, 19.5 + neckReach, -16.2 + headNod);
  ctx.lineTo(17.2 + neckReach, -14.2 + headNod);
  ctx.quadraticCurveTo(12, -9.5, 6.5, -5.8);
  ctx.closePath();
  ctx.fill();

  // Bridle, blinkers & eye
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(22.5 + neckReach, -14.2 + headNod);
  ctx.lineTo(28.5 + neckReach, -10.6 + headNod);
  ctx.stroke();
  // Eye
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(24.2 + neckReach, -13.3 + headNod, 0.95, 0, Math.PI * 2);
  ctx.fill();
  // Leather reins back to jockey's hands
  ctx.strokeStyle = '#451A03';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(27.5 + neckReach, -10.2 + headNod);
  ctx.quadraticCurveTo(16, -9.5, 8.5, -11.2);
  ctx.stroke();

  ctx.restore();

  // 4. Near legs
  drawArticulatedLeg(-11.8, 3.8, hNearA, hNearK, horse.bodyColor, true);
  drawArticulatedLeg(11.4, 3.6, fNearA, fNearK, horse.bodyColor, false);

  // 5. Leather Saddle + Numbered Saddle Cloth
  ctx.fillStyle = '#451A03';
  ctx.beginPath();
  ctx.ellipse(-1, -5.2, 6.8, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = horse.saddleColor;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.1;
  ctx.fillRect(-8.8, -5.6, 15.2, 11.4);
  ctx.strokeRect(-8.8, -5.6, 15.2, 11.4);

  // Large bold number kept upright even when horse is flipped left on backstretch
  ctx.save();
  ctx.translate(-1.2, 0.2);
  if (!facingRight) {
    ctx.scale(-1, 1);
  }
  ctx.fillStyle = horse.saddleTextColor;
  ctx.font = '800 10.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(horse.id), 0, 0.4);
  ctx.restore();

  // 6. Lifelike Jockey in aerodynamic racing crouch
  const crouch = isSprinting ? 2.4 : standing ? 0 : 1.3;
  ctx.save();
  ctx.translate(-1.2 + crouch, -6.8);

  // White racing breeches & bent knee
  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-2.5, -1.5);
  ctx.lineTo(3.2, -0.8);
  ctx.lineTo(1.2, 2.8);
  ctx.lineTo(-2.8, 1.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tall leather riding boot + tan cuff
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-1.8, 2.0, 2.8, 4.2);
  ctx.fillStyle = '#D97706';
  ctx.fillRect(-1.8, 2.0, 2.8, 1.0);
  // Stirrup iron
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 0.7;
  ctx.strokeRect(-1.4, 5.6, 2.4, 1.4);

  // Jockey torso (sleek racing silks with diagonal sash)
  ctx.fillStyle = horse.jockeyColor;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-5.8, -2.5);
  ctx.quadraticCurveTo(-1, -7.8, 6.2, -7.8);
  ctx.lineTo(8.8, -4.5);
  ctx.quadraticCurveTo(2.5, -1.5, -2.5, 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // White sash stripe on silks
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-1.2, -5.2);
  ctx.lineTo(4.2, -3.5);
  ctx.stroke();

  // Jockey extended arm gripping reins + riding crop
  ctx.strokeStyle = horse.jockeyColor;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(5.2, -5.5);
  ctx.lineTo(10.5, -4.2);
  ctx.stroke();
  // Gloved hand
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.arc(10.6, -4.2, 1.3, 0, Math.PI * 2);
  ctx.fill();

  if (isSprinting && !standing) {
    const whipAngle = Math.sin(phase * 2.2) * 0.5;
    ctx.save();
    ctx.translate(4.5, -6.2);
    ctx.rotate(whipAngle);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-9, -6.5);
    ctx.stroke();
    ctx.restore();
  }

  // Jockey head, goggles & silk helmet
  ctx.fillStyle = '#FDBA74'; // face
  ctx.beginPath();
  ctx.arc(8.5, -9.2, 2.5, 0, Math.PI * 2);
  ctx.fill();
  // Goggles
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(9.2, -10.0, 2.2, 1.3);
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(9.5, -9.8, 1.6, 0.9);
  // Racing Helmet + peak
  ctx.fillStyle = horse.jockeyColor;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(8.3, -10.2, 2.9, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(10.5, -10.6, 2.4, 0.9);

  ctx.restore();
  ctx.restore();
}

/**
 * Draw the Race Starter Official standing on a podium with a starting pistol!
 * When `flashIntensity > 0`, draws bright muzzle flash and rising gunsmoke puff.
 */
export function drawStarterMarshal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  armRaise: number, // 0..1 (0 = lowered, 1 = raised high ready to fire)
  flashIntensity: number, // 0..1 (decays right after gunshot)
  scale: number = 1.35
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Raised Wooden/Steel Starter Podium
  ctx.fillStyle = '#334155';
  ctx.fillRect(-14, 10, 28, 8);
  ctx.fillStyle = '#D4AF37';
  ctx.fillRect(-15, 9, 30, 2);

  // Marshal shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 9, 8, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs / Trousers
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-4.5, -4, 3.8, 13);
  ctx.fillRect(0.7, -4, 3.8, 13);

  // Torso (Crisp Dark Blazer + White Shirt + Red Tie)
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(-6, -19, 12, 16, 2);
  ctx.fill();
  ctx.stroke();

  // White shirt V + red tie
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(-2.5, -19);
  ctx.lineTo(2.5, -19);
  ctx.lineTo(0, -12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(-0.8, -18, 1.6, 6);

  // Head & Official Peaked Cap
  ctx.fillStyle = '#FDBA74';
  ctx.beginPath();
  ctx.arc(0, -23.5, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(0, -25.2, 4.5, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#D4AF37';
  ctx.fillRect(-4.6, -25.5, 9.2, 1.4);
  ctx.fillStyle = '#020617';
  ctx.fillRect(-5.8, -24.4, 4, 1.2);

  // Left arm resting on side
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(5.5, -17);
  ctx.lineTo(7.5, -8);
  ctx.stroke();

  // Right arm holding the Starting Pistol (raises smoothly up!)
  const armAngle = -0.3 - armRaise * 1.15; // points straight up when armRaise = 1
  ctx.save();
  ctx.translate(-5.5, -16.5);
  ctx.rotate(armAngle);

  // Arm sleeve
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-10, -4);
  ctx.stroke();

  // Hand
  ctx.fillStyle = '#FDBA74';
  ctx.beginPath();
  ctx.arc(-10.5, -4.2, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Starting Pistol (metallic silver/black)
  ctx.fillStyle = '#94A3B8';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 0.8;
  ctx.fillRect(-17, -7.2, 7.5, 2.6);
  ctx.strokeRect(-17, -7.2, 7.5, 2.6);
  ctx.fillStyle = '#334155';
  ctx.fillRect(-12, -5.0, 2.5, 3.8);

  // Muzzle Flash & Gunsmoke!
  if (flashIntensity > 0) {
    const barrelX = -18.5;
    const barrelY = -6.0;

    if (flashIntensity > 0.55) {
      const fScale = (flashIntensity - 0.55) / 0.45;
      ctx.save();
      ctx.translate(barrelX, barrelY);
      ctx.fillStyle = `rgba(254, 240, 138, ${fScale.toFixed(2)})`;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const r = i % 2 === 0 ? 12 * fScale : 4 * fScale;
        if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
        else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
      }
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = `rgba(249, 115, 22, ${(fScale * 0.85).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(0, 0, 5 * fScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Rising white gunsmoke puff
    const smokeProgress = 1 - flashIntensity;
    const smokeAlpha = Math.max(0, 0.78 * flashIntensity);
    ctx.fillStyle = `rgba(241, 245, 249, ${smokeAlpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(barrelX - smokeProgress * 12, barrelY - smokeProgress * 18, 4 + smokeProgress * 12, 0, Math.PI * 2);
    ctx.arc(barrelX - smokeProgress * 5, barrelY - smokeProgress * 26, 3 + smokeProgress * 9, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  ctx.restore();
}

/**
 * Draw Luxury Racecourse Grandstand along the Homestretch
 */
export function drawGrandstand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  animTime: number
) {
  ctx.save();
  ctx.translate(x, y);

  // Base concrete terrace
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, 0, width, 54);
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, width, 8);

  // Tiered spectator dots cheering gently
  const colors = ['#F8FAFC', '#FACC15', '#EF4444', '#38BDF8', '#EC4899', '#10B981'];
  for (let row = 0; row < 3; row++) {
    for (let sx = 12; sx < width - 10; sx += 11) {
      const bounce = Math.sin(animTime * 6 + sx * 0.3 + row) * 1.4;
      ctx.fillStyle = colors[(sx + row * 7) % colors.length];
      ctx.fillRect(sx, 14 + row * 11 + bounce, 5, 6);
      ctx.fillStyle = '#FDBA74';
      ctx.fillRect(sx + 1, 11 + row * 11 + bounce, 3, 3);
    }
  }

  // Luxury Emerald & Gold Grandstand Canopy Roof
  ctx.fillStyle = '#064E3B';
  ctx.beginPath();
  ctx.moveTo(-10, 6);
  ctx.lineTo(width + 10, 6);
  ctx.lineTo(width + 2, -16);
  ctx.lineTo(-2, -16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Vertical support pillars
  ctx.fillStyle = '#D4AF37';
  for (let px = 14; px < width; px += 76) {
    ctx.fillRect(px, 6, 3.5, 48);
  }

  ctx.restore();
}

/**
 * Draw sculpted trackside tree
 */
export function drawTrackTree(ctx: CanvasRenderingContext2D, x: number, y: number, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#5C3A21';
  ctx.fillRect(-3, 0, 6, 12);

  ctx.fillStyle = '#14532D';
  ctx.beginPath();
  ctx.arc(0, -6, 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#15803D';
  ctx.beginPath();
  ctx.arc(-4, -9, 9, 0, Math.PI * 2);
  ctx.arc(5, -7, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#22C55E';
  ctx.beginPath();
  ctx.arc(-2, -12, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draw sculpted manicured hedge bush
 */
export function drawArcadeBush(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(6, 46, 25, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 15, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#14532D';
  ctx.beginPath();
  ctx.ellipse(-6, 0, 8, 7, 0, 0, Math.PI * 2);
  ctx.ellipse(6, 0, 8, 7, 0, 0, Math.PI * 2);
  ctx.ellipse(0, -3, 9, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#16A34A';
  ctx.beginPath();
  ctx.ellipse(-4, -2, 6.5, 5.5, 0, 0, Math.PI * 2);
  ctx.ellipse(4, -2, 6, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#4ADE80';
  ctx.beginPath();
  ctx.ellipse(-2, -5.5, 5, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draw landscaped flower cluster
 */
export function drawArcadeFlowers(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#15803D';
  ctx.beginPath();
  ctx.ellipse(0, 0, 12, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F43F5E';
  ctx.beginPath();
  ctx.arc(-6, -1, 2.2, 0, Math.PI * 2);
  ctx.arc(0, -2, 2.2, 0, Math.PI * 2);
  ctx.arc(6, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.arc(-3, 1, 1.8, 0, Math.PI * 2);
  ctx.arc(3.5, -1.5, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
