// 鸚鵡鳥舍立體棲地：
// - 純淨雙主題：🌿 熱帶樹冠 (canopy) 與 🌅 澳洲晨曦 (outback)（純淨無招牌）
// - ☀️ 日間 / 🌙 夜間眠木光線切換
// - 多層曲線天然棲木 ＋ 真實單擺物理「盪鞦韆」＋ 頂部發光「逗鳥銅鈴」
// - 地面鮮水浴盆（洗澎澎水波）、食碗、細霧花灑、S 型緩降發光羽毛與撓頭羽毛光暈

import { AVIARY_CONFIG, GLOW_PALETTE } from '../shared/config.js';
import { VerletRope } from '../shared/verlet-rope.js';
import { glowCircle, glowDot, glowLine, glowStroke } from './glow-draw.js';

export class AviaryHabitat {
  constructor() {
    this.w = AVIARY_CONFIG.refWidth;
    this.h = AVIARY_CONFIG.refHeight;
    this.theme = 'canopy'; // 'canopy' | 'outback'
    this.isNight = false;
    this.nightMix = 0; // 平滑過渡 0=日間, 1=夜間

    // 真實單擺盪鞦韆（含 Verlet 吊繩與彈性下沉）
    this.swing = {
      anchorX: this.w * 0.5,
      anchorY: AVIARY_CONFIG.roofY + 4,
      length: 158,
      barWidth: 78,
      angle: 0.08,
      angVel: 0,
      sag: 0,
      sagVel: 0,
    };
    this.swingRopeL = null;
    this.swingRopeR = null;
    this.vines = [];

    // 頂部逗鳥銅鈴
    this.bell = {
      x: this.w * 0.72,
      anchorY: AVIARY_CONFIG.roofY + 4,
      ropeLen: 36,
      angle: 0,
      angVel: 0,
      glow: 0,
    };

    // 節拍派對狀態（由搖鈴連拍觸發）
    this.partyTimer = 0;
    this.partyBpm = 120;
    this.partyPhase = 0;

    // 細霧與濕潤度（誘發鳥兒洗澎澎）
    this.mistTimer = 0;
    this.mistDrops = [];
    this.bellWaves = [];
    this.floatingIcons = []; // 音符 ♪ ♫ 與小心心 ♥
    this.feathers = [];      // 緩慢 S 型飄落的發光羽毛
    this.bathRipples = [];

    // 撓頭游標狀態（電腦滑鼠或手機撓頭板）
    this.scritch = { x: 0, y: 0, active: false, fade: 0 };

    // 氛圍微粒（樹冠孢子 / 草原花粉）
    this.motes = [];
    this.perches = [];
    this.foliage = [];
    this.bathDish = { x: 0, y: 0, rx: 46 };
    this.foodDish = { x: 0, y: 0, rx: 40 };

    this._rebuildGeometry();
    this._seedMotes();
  }

  get floorY() {
    return this.h - AVIARY_CONFIG.floorHeight;
  }

  resize(w, h) {
    const newW = Math.max(460, w);
    const newH = Math.max(360, h);
    if (Math.abs(newW - this.w) < 1 && Math.abs(newH - this.h) < 1) return;
    this.w = newW;
    this.h = newH;
    this._rebuildGeometry();
    this._seedMotes();
  }

  setTheme(theme) {
    this.theme = theme === 'outback' ? 'outback' : 'canopy';
    this._rebuildGeometry();
  }

  setNight(isNight) {
    this.isNight = Boolean(isNight);
  }

  _rebuildGeometry() {
    const w = this.w;
    const fY = this.floorY;

    // 5 根高低分層天然棲木（二階貝茲曲線）
    this.perches = [
      // 0: 左上最高眠木
      { id: 0, tier: 'high', p0: { x: 10, y: 142 }, p1: { x: w * 0.17, y: 126 }, p2: { x: w * 0.34, y: 146 }, thick: 7 },
      // 1: 右上瞭望枝
      { id: 1, tier: 'high', p0: { x: w * 0.67, y: 158 }, p1: { x: w * 0.83, y: 138 }, p2: { x: w - 10, y: 152 }, thick: 7 },
      // 2: 左中主活動棲木
      { id: 2, tier: 'mid', p0: { x: 12, y: 268 }, p1: { x: w * 0.21, y: 248 }, p2: { x: w * 0.40, y: 274 }, thick: 8.5 },
      // 3: 右中主活動棲木
      { id: 3, tier: 'mid', p0: { x: w * 0.60, y: 284 }, p1: { x: w * 0.79, y: 262 }, p2: { x: w - 12, y: 278 }, thick: 8.5 },
      // 4: 中低互動站架
      { id: 4, tier: 'low', p0: { x: w * 0.31, y: fY - 76 }, p1: { x: w * 0.50, y: fY - 88 }, p2: { x: w * 0.69, y: fY - 74 }, thick: 6.5 },
    ];

    this.swing.anchorX = w * 0.50;
    this.swing.anchorY = AVIARY_CONFIG.roofY + 4;
    this.swing.length = Math.min(168, Math.max(132, (fY - AVIARY_CONFIG.roofY) * 0.38));

    const topL = this.swing.anchorX - this.swing.barWidth * 0.24;
    const topR = this.swing.anchorX + this.swing.barWidth * 0.24;
    const ropeSegLen = Math.hypot(this.swing.barWidth * 0.26, this.swing.length) / 6;
    this.swingRopeL = new VerletRope({
      x: topL,
      y: this.swing.anchorY,
      segments: 6,
      segLen: ropeSegLen,
      gravityY: 540,
      damping: 0.96,
      iterations: 6,
    });
    this.swingRopeR = new VerletRope({
      x: topR,
      y: this.swing.anchorY,
      segments: 6,
      segLen: ropeSegLen,
      gravityY: 540,
      damping: 0.96,
      iterations: 6,
    });

    // 樹冠／尤加利自然垂藤（Verlet 物理）
    const vineSpecs = [
      { x: w * 0.08, segs: 8, len: 14 },
      { x: w * 0.19, segs: 7, len: 13 },
      { x: w * 0.82, segs: 7, len: 13 },
      { x: w * 0.92, segs: 8, len: 14 },
    ];
    if (w >= 760) {
      vineSpecs.push({ x: w * 0.37, segs: 6, len: 12 });
    }
    this.vines = vineSpecs.map((v, idx) => ({
      phase: idx * 1.4,
      rope: new VerletRope({
        x: v.x,
        y: AVIARY_CONFIG.roofY + 4,
        segments: v.segs,
        segLen: v.len,
        gravityY: 520,
        damping: 0.975,
        stiffness: 0.012,
        iterations: 5,
      }),
    }));

    this.bell.x = w * 0.73;
    this.bell.anchorY = AVIARY_CONFIG.roofY + 4;

    this.bathDish = { x: w * 0.24, y: fY - 4, rx: 48 };
    this.foodDish = { x: w * 0.76, y: fY - 4, rx: 42 };

    // 背景葉片與枝影
    this.foliage = [];
    const leafCount = Math.max(8, Math.round(w / 75));
    for (let i = 0; i < leafCount; i++) {
      const side = i % 2 === 0 ? 'top' : 'side';
      this.foliage.push({
        x: (i + 0.4) * (w / leafCount),
        y: side === 'top' ? AVIARY_CONFIG.roofY + 4 : 90 + ((i * 59) % 190),
        len: 42 + ((i * 19) % 36),
        angle: (i % 2 === 0 ? 0.4 : -0.4) + Math.sin(i * 2.1) * 0.35,
        phase: i * 1.17,
      });
    }
  }

  _seedMotes() {
    this.motes = [];
    const n = Math.max(22, Math.round(this.w / 26));
    for (let i = 0; i < n; i++) {
      this.motes.push({
        x: Math.random() * this.w,
        y: AVIARY_CONFIG.roofY + 20 + Math.random() * (this.floorY - 60),
        vx: (Math.random() - 0.5) * 9,
        vy: -3 - Math.random() * 6,
        r: 1.0 + Math.random() * 1.8,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  // 計算第 idx 根棲木在參數 u ∈ [0.08, 0.92] 處的座標
  getPerchPoint(idx, u) {
    const p = this.perches[idx] || this.perches[0];
    const t = Math.max(0.06, Math.min(0.94, u));
    const mt = 1 - t;
    return {
      x: mt * mt * p.p0.x + 2 * mt * t * p.p1.x + t * t * p.p2.x,
      y: mt * mt * p.p0.y + 2 * mt * t * p.p1.y + t * t * p.p2.y - p.thick * 0.45,
      tier: p.tier,
    };
  }

  // 計算真實單擺鞦韆橫桿上 offsetU ∈ [-0.75, 0.75] 處的世界座標
  getSwingPoint(offsetU = 0) {
    const s = this.swing;
    const cx = s.anchorX + Math.sin(s.angle) * s.length;
    const cy = s.anchorY + Math.cos(s.angle) * s.length + (s.sag || 0);
    const half = s.barWidth * 0.5 * Math.max(-0.8, Math.min(0.8, offsetU));
    return {
      x: cx + Math.cos(s.angle) * half,
      y: cy - Math.sin(s.angle) * half - 3,
      angle: s.angle,
      cx,
      cy,
    };
  }

  impulseSwing(deltaVel, weightPush = 0) {
    this.swing.angVel = Math.max(-3.6, Math.min(3.6, this.swing.angVel + deltaVel));
    const push = weightPush || Math.abs(deltaVel) * 14;
    this.swing.sagVel = Math.max(-90, Math.min(90, (this.swing.sagVel || 0) + push));
  }

  disturbAir(x, y, vx = 0, vy = 0, radius = 64) {
    const fx = Math.max(-2.2, Math.min(2.2, vx * 0.008));
    const fy = Math.max(-2.2, Math.min(2.2, vy * 0.008));
    for (const v of this.vines) {
      v.rope.applyImpulse(x, y, radius, fx, fy);
    }
    if (this.swingRopeL) this.swingRopeL.applyImpulse(x, y, radius, fx * 0.5, fy * 0.5);
    if (this.swingRopeR) this.swingRopeR.applyImpulse(x, y, radius, fx * 0.5, fy * 0.5);
  }

  // 搖響逗鳥銅鈴 & 觸發節拍派對
  ringBell(bpm = null, intensity = 1.0) {
    const pushDir = this.bell.angle >= 0 ? -1 : 1;
    const kick = (3.4 + Math.min(1.5, intensity) * 2.2) * pushDir;
    this.bell.angVel = Math.max(-6.8, Math.min(6.8, this.bell.angVel * 0.45 + kick));
    this.bell.glow = 1.0;

    const bx = this.bell.x + Math.sin(this.bell.angle) * this.bell.ropeLen;
    const by = this.bell.anchorY + Math.cos(this.bell.angle) * this.bell.ropeLen + 14;
    this.bellWaves.push({ x: bx, y: by, r: 8, maxR: 150 + intensity * 70, alpha: 0.95 });
    this.spawnFloatingIcon(bx + (Math.random() - 0.5) * 26, by + 10, Math.random() < 0.5 ? '♪' : '♫', '#ffe566');
    this.disturbAir(bx, by, pushDir * 120, 30, 140);

    if (bpm && bpm >= 65 && bpm <= 190) {
      this.partyBpm = bpm;
      this.partyTimer = Math.max(this.partyTimer, 6.5);
    } else {
      this.partyTimer = Math.max(this.partyTimer, 2.8);
    }
  }

  // 細霧花灑
  sprayMist(xNorm = 0.5, strength = 1.0) {
    const cx = Math.max(40, Math.min(this.w - 40, xNorm * this.w));
    const count = Math.round(32 * strength);
    for (let i = 0; i < count; i++) {
      this.mistDrops.push({
        x: cx + (Math.random() - 0.5) * 145,
        y: AVIARY_CONFIG.roofY + 8 + Math.random() * 24,
        vx: (Math.random() - 0.5) * 32,
        vy: 42 + Math.random() * 68,
        r: 1.0 + Math.random() * 1.5,
        life: 1.4 + Math.random() * 1.1,
      });
    }
    this.mistTimer = Math.min(8.0, this.mistTimer + 3.2);
    this.disturbAir(cx, AVIARY_CONFIG.roofY + 55, (Math.random() - 0.5) * 90, 110 * strength, 150);
  }

  addBathSplash(x, y) {
    this.bathRipples.push({ x, y, r: 6, maxR: 38, alpha: 0.85 });
    for (let i = 0; i < 6; i++) {
      this.mistDrops.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y - 4,
        vx: (Math.random() - 0.5) * 60,
        vy: -38 - Math.random() * 44,
        r: 1.2 + Math.random() * 1.1,
        life: 0.55 + Math.random() * 0.3,
      });
    }
  }

  spawnFloatingIcon(x, y, glyph, color) {
    if (this.floatingIcons.length > 36) this.floatingIcons.shift();
    this.floatingIcons.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 16,
      vy: -24 - Math.random() * 16,
      glyph,
      color,
      life: 1.45,
      maxLife: 1.45,
      phase: Math.random() * Math.PI * 2,
    });
  }

  spawnFeather(x, y, color) {
    if (this.feathers.length > 14) this.feathers.shift();
    this.feathers.push({
      x,
      y,
      color,
      phase: Math.random() * Math.PI * 2,
      swayAmp: 18 + Math.random() * 14,
      fallSpeed: 16 + Math.random() * 10,
      age: 0,
      settled: false,
    });
  }

  setScritch(x, y, active) {
    this.scritch.x = x;
    this.scritch.y = y;
    this.scritch.active = active;
    if (active) this.scritch.fade = 1.0;
  }

  isNearBell(x, y) {
    const bx = this.bell.x + Math.sin(this.bell.angle) * this.bell.ropeLen;
    const by = this.bell.anchorY + Math.cos(this.bell.angle) * this.bell.ropeLen + 10;
    return Math.hypot(x - bx, y - by) < 38;
  }

  update(dt, timeSec) {
    // 日夜平滑過渡
    const targetNight = this.isNight ? 1 : 0;
    this.nightMix += (targetNight - this.nightMix) * Math.min(1, dt * 3.0);

    // 單擺鞦韆物理（限制最大擺角，避免翻轉）
    const s = this.swing;
    const gOverL = 13.5;
    const acc = -gOverL * Math.sin(s.angle) - 0.42 * s.angVel;
    s.angVel += acc * dt;
    s.angle += s.angVel * dt;
    if (s.angle > 0.85) { s.angle = 0.85; s.angVel *= -0.35; }
    else if (s.angle < -0.85) { s.angle = -0.85; s.angVel *= -0.35; }
    // 微小自然呼吸微擺
    if (Math.abs(s.angVel) < 0.02 && Math.abs(s.angle) < 0.02) {
      s.angVel += Math.sin(timeSec * 0.9) * 0.012 * dt;
    }

    // 鞦韆垂直承重彈性下沉與回彈
    const sagAcc = -95 * s.sag - 8.5 * s.sagVel;
    s.sagVel += sagAcc * dt;
    s.sag = Math.max(-8, Math.min(14, s.sag + s.sagVel * dt));

    // 更新 Verlet 鞦韆雙吊繩
    if (this.swingRopeL && this.swingRopeR) {
      const leftPt = this.getSwingPoint(-1.0);
      const rightPt = this.getSwingPoint(1.0);
      const topL = s.anchorX - s.barWidth * 0.24;
      const topR = s.anchorX + s.barWidth * 0.24;
      this.swingRopeL.setAnchor(topL, s.anchorY);
      this.swingRopeR.setAnchor(topR, s.anchorY);
      this.swingRopeL.pinEnd(leftPt.x, leftPt.y + 3);
      this.swingRopeR.pinEnd(rightPt.x, rightPt.y + 3);
      this.swingRopeL.step(dt);
      this.swingRopeR.step(dt);
    }

    // 更新 Verlet 樹冠垂藤
    for (const v of this.vines) {
      v.rope.applyWaveForce(timeSec, 11, 1.35, v.phase);
      v.rope.step(dt);
    }

    // 逗鳥銅鈴物理（線性回正彈簧＋角度上限，狂點再多次都能穩穩回正！）
    const b = this.bell;
    const bAcc = -32 * b.angle - 3.4 * b.angVel;
    b.angVel = Math.max(-7.5, Math.min(7.5, b.angVel + bAcc * dt));
    b.angle += b.angVel * dt;
    if (b.angle > 0.95) { b.angle = 0.95; b.angVel *= -0.4; }
    else if (b.angle < -0.95) { b.angle = -0.95; b.angVel *= -0.4; }
    if (Math.abs(b.angle) < 0.002 && Math.abs(b.angVel) < 0.005) {
      b.angle = 0;
      b.angVel = 0;
    }
    b.glow = Math.max(0, b.glow - dt * 1.4);

    // 派對節拍推進
    if (this.partyTimer > 0) {
      this.partyTimer = Math.max(0, this.partyTimer - dt);
      const beatsPerSec = this.partyBpm / 60;
      this.partyPhase += dt * beatsPerSec * Math.PI * 2;
    }

    if (this.mistTimer > 0) this.mistTimer = Math.max(0, this.mistTimer - dt);

    // 撓頭羽毛淡出
    if (!this.scritch.active) {
      this.scritch.fade = Math.max(0, this.scritch.fade - dt * 3.5);
    }

    // 更新水霧
    for (let i = this.mistDrops.length - 1; i >= 0; i--) {
      const m = this.mistDrops[i];
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.vy += 26 * dt;
      m.life -= dt;
      if (m.life <= 0 || m.y > this.floorY + 6) this.mistDrops.splice(i, 1);
    }

    // 更新鈴聲聲波
    for (let i = this.bellWaves.length - 1; i >= 0; i--) {
      const wv = this.bellWaves[i];
      wv.r += 170 * dt;
      wv.alpha = Math.max(0, 1 - wv.r / wv.maxR);
      if (wv.r >= wv.maxR) this.bellWaves.splice(i, 1);
    }

    // 更新浴盆水波
    for (let i = this.bathRipples.length - 1; i >= 0; i--) {
      const r = this.bathRipples[i];
      r.r += 48 * dt;
      r.alpha = Math.max(0, 1 - r.r / r.maxR);
      if (r.r >= r.maxR) this.bathRipples.splice(i, 1);
    }

    // 更新音符與心心
    for (let i = this.floatingIcons.length - 1; i >= 0; i--) {
      const ic = this.floatingIcons[i];
      ic.life -= dt;
      ic.x += (ic.vx + Math.sin(timeSec * 4 + ic.phase) * 14) * dt;
      ic.y += ic.vy * dt;
      if (ic.life <= 0) this.floatingIcons.splice(i, 1);
    }

    // 更新 S 型飄落羽毛
    for (let i = this.feathers.length - 1; i >= 0; i--) {
      const f = this.feathers[i];
      f.age += dt;
      if (!f.settled) {
        f.y += f.fallSpeed * dt;
        f.x += Math.cos(f.age * 2.2 + f.phase) * f.swayAmp * dt;
        if (f.y >= this.floorY + 4) {
          f.y = this.floorY + 4;
          f.settled = true;
        }
      }
      if (f.age > 11) this.feathers.splice(i, 1);
    }

    // 更新背景微粒
    for (const m of this.motes) {
      m.x += (m.vx + Math.sin(timeSec + m.phase) * 5) * dt;
      m.y += m.vy * dt;
      if (m.y < AVIARY_CONFIG.roofY + 8) {
        m.y = this.floorY - 6;
        m.x = Math.random() * this.w;
      }
      if (m.x < 0) m.x = this.w;
      if (m.x > this.w) m.x = 0;
    }
  }

  drawBack(ctx, timeSec, isHolo = false) {
    const w = this.w;
    const h = this.h;
    const fY = this.floorY;
    const isOutback = this.theme === 'outback';

    if (isHolo) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      if (this.nightMix > 0.5) {
        grad.addColorStop(0, GLOW_PALETTE.bgNightTop);
        grad.addColorStop(1, GLOW_PALETTE.bgNightBot);
      } else if (isOutback) {
        grad.addColorStop(0, GLOW_PALETTE.bgOutbackTop);
        grad.addColorStop(1, GLOW_PALETTE.bgOutbackBot);
      } else {
        grad.addColorStop(0, GLOW_PALETTE.bgRainforestTop);
        grad.addColorStop(1, GLOW_PALETTE.bgRainforestBot);
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // 日間柔和晨光束 / 夜間柔和月光
    ctx.save();
    if (this.nightMix < 0.85) {
      const beamAlpha = (1 - this.nightMix) * (isOutback ? 0.14 : 0.09);
      const beamColor = isOutback ? '255, 184, 77' : '114, 255, 196';
      for (let i = 0; i < 3; i++) {
        const bx = w * (0.18 + i * 0.30) + Math.sin(timeSec * 0.25 + i) * 12;
        const g = ctx.createLinearGradient(bx, AVIARY_CONFIG.roofY, bx + 90, fY);
        g.addColorStop(0, `rgba(${beamColor}, ${beamAlpha})`);
        g.addColorStop(1, `rgba(${beamColor}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(bx - 26, AVIARY_CONFIG.roofY);
        ctx.lineTo(bx + 36, AVIARY_CONFIG.roofY);
        ctx.lineTo(bx + 125, fY);
        ctx.lineTo(bx + 15, fY);
        ctx.closePath();
        ctx.fill();
      }
    }
    if (this.nightMix > 0.1) {
      // 溫柔彎月光暈
      const mx = w * 0.16;
      const my = 72;
      const mg = ctx.createRadialGradient(mx, my, 4, mx, my, 92);
      mg.addColorStop(0, `rgba(170, 210, 255, ${0.22 * this.nightMix})`);
      mg.addColorStop(1, 'rgba(120, 160, 255, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, 92, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.8 * this.nightMix;
      glowStroke(ctx, '#b8dcff', '#5e9cff', 1.8, 10, () => {
        ctx.arc(mx, my, 16, 0.4, Math.PI * 1.75);
      });
    }
    ctx.restore();

    // 細膩鳥舍背網線（極淡，營造立體鳥舍景深）
    ctx.save();
    ctx.strokeStyle = isOutback ? 'rgba(255, 190, 110, 0.045)' : 'rgba(90, 255, 170, 0.045)';
    ctx.lineWidth = 1;
    for (let x = 44; x < w; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, AVIARY_CONFIG.roofY);
      ctx.lineTo(x, fY);
      ctx.stroke();
    }
    ctx.restore();

    // 背景葉影／尤加利枝葉
    const leafCore = isOutback ? '#ffb85c' : '#3ee687';
    const leafGlow = isOutback ? '#b85a12' : '#0b6633';
    for (const lf of this.foliage) {
      const sway = Math.sin(timeSec * 0.9 + lf.phase) * 0.08;
      ctx.save();
      ctx.globalAlpha = 0.34 * (1 - this.nightMix * 0.45);
      ctx.translate(lf.x, lf.y);
      ctx.rotate(lf.angle + sway);
      glowStroke(ctx, leafCore, leafGlow, 1.3, 6, () => {
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(lf.len * 0.4, -lf.len * 0.25, lf.len, 0);
        ctx.quadraticCurveTo(lf.len * 0.4, lf.len * 0.25, 0, 0);
      });
      ctx.restore();
    }

    // 氛圍微粒
    for (const m of this.motes) {
      const a = 0.25 + 0.35 * Math.sin(timeSec * 1.8 + m.phase);
      ctx.save();
      ctx.globalAlpha = a;
      glowDot(ctx, m.x, m.y, m.r, isOutback ? '#ffd280' : '#8cffc1', isOutback ? '#ff9900' : '#1aff80', 6);
      ctx.restore();
    }

    // 鳥舍頂框
    glowLine(ctx, 10, AVIARY_CONFIG.roofY, w - 10, AVIARY_CONFIG.roofY,
      isOutback ? '#ffc978' : '#72ffb0', isOutback ? '#cc6600' : '#10a352', 2, 10);

    // 繪製 5 根天然棲木
    const perchCore = isOutback ? '#e8b478' : '#c99d6b';
    const perchGlow = isOutback ? '#8f4d14' : '#5e4320';
    for (const p of this.perches) {
      glowStroke(ctx, perchCore, perchGlow, p.thick * 0.65, 9, () => {
        ctx.moveTo(p.p0.x, p.p0.y);
        ctx.quadraticCurveTo(p.p1.x, p.p1.y, p.p2.x, p.p2.y);
      });
      // 高光細線讓棲木有圓柱立體感
      ctx.save();
      ctx.globalAlpha = 0.42;
      glowStroke(ctx, '#fff0d4', perchCore, 1.2, 4, () => {
        ctx.moveTo(p.p0.x, p.p0.y - 2);
        ctx.quadraticCurveTo(p.p1.x, p.p1.y - 2, p.p2.x, p.p2.y - 2);
      });
      ctx.restore();
    }

    // 繪製 Verlet 物理樹冠垂藤
    const vineCore = isOutback ? '#e8a64c' : '#4ce890';
    const vineGlow = isOutback ? '#8f4d14' : '#0b6633';
    for (const v of this.vines) {
      const pts = v.rope.points;
      if (!pts || pts.length < 2) continue;
      ctx.save();
      ctx.globalAlpha = 0.72 * (1 - this.nightMix * 0.35);
      glowStroke(ctx, vineCore, vineGlow, 1.5, 7, () => {
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length - 1; i++) {
          const mx = (pts[i].x + pts[i + 1].x) * 0.5;
          const my = (pts[i].y + pts[i + 1].y) * 0.5;
          ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
        }
        const last = pts[pts.length - 1];
        ctx.lineTo(last.x, last.y);
      });
      for (let i = 2; i < pts.length; i += 2) {
        const p = pts[i];
        const prev = pts[i - 1];
        const ang = Math.atan2(p.y - prev.y, p.x - prev.x);
        const side = i % 4 === 0 ? 1 : -1;
        const leafAng = ang + side * 0.65;
        const tipX = p.x + Math.cos(leafAng) * 11;
        const tipY = p.y + Math.sin(leafAng) * 11;
        glowStroke(ctx, vineCore, vineGlow, 1.1, 5, () => {
          ctx.moveTo(p.x, p.y);
          ctx.quadraticCurveTo(
            p.x + Math.cos(leafAng - side * 0.3) * 6,
            p.y + Math.sin(leafAng - side * 0.3) * 6,
            tipX,
            tipY
          );
        });
      }
      ctx.restore();
    }

    // 繪製真實單擺物理盪鞦韆
    this._drawSwing(ctx);

    // 繪製頂部逗鳥銅鈴
    this._drawBell(ctx);

    // 鳥舍底盤線與鋪料微紋
    glowLine(ctx, 10, fY + 4, w - 10, fY + 4,
      isOutback ? '#e6a86a' : '#52d692', isOutback ? '#994d00' : '#0d6638', 1.8, 8);

    // 左下：鮮水浴盆（洗澎澎用）
    this._drawBathDish(ctx, timeSec);
    // 右下：原木食碗
    this._drawFoodDish(ctx);
  }

  _drawSwing(ctx) {
    const s = this.swing;
    const leftPt = this.getSwingPoint(-1.0);
    const rightPt = this.getSwingPoint(1.0);
    const topL = s.anchorX - s.barWidth * 0.24;
    const topR = s.anchorX + s.barWidth * 0.24;

    // 兩根 Verlet 彈性吊繩（隨擺動自然甩出慣性弧線）
    if (this.swingRopeL && this.swingRopeR) {
      const drawRope = (pts) => {
        glowStroke(ctx, '#ffe999', '#a67c00', 1.5, 6, () => {
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length - 1; i++) {
            const mx = (pts[i].x + pts[i + 1].x) * 0.5;
            const my = (pts[i].y + pts[i + 1].y) * 0.5;
            ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
          }
          const last = pts[pts.length - 1];
          ctx.lineTo(last.x, last.y);
        });
      };
      drawRope(this.swingRopeL.points);
      drawRope(this.swingRopeR.points);
    } else {
      glowLine(ctx, topL, s.anchorY, leftPt.x, leftPt.y + 3, '#ffe999', '#a67c00', 1.5, 6);
      glowLine(ctx, topR, s.anchorY, rightPt.x, rightPt.y + 3, '#ffe999', '#a67c00', 1.5, 6);
    }

    // 頂部掛環
    glowCircle(ctx, topL, s.anchorY + 2, 3, '#ffe27a', '#ffae00', 1.4, 6);
    glowCircle(ctx, topR, s.anchorY + 2, 3, '#ffe27a', '#ffae00', 1.4, 6);

    // 彩珠裝飾（掛在 Verlet 繩結中段，會跟著繩索甩動）
    const beadL = this.swingRopeL?.points[3] || { x: (topL + leftPt.x) * 0.5, y: (s.anchorY + leftPt.y) * 0.5 };
    const beadR = this.swingRopeR?.points[3] || { x: (topR + rightPt.x) * 0.5, y: (s.anchorY + rightPt.y) * 0.5 };
    glowDot(ctx, beadL.x, beadL.y, 3.5, '#ff75c3', '#ff1f8f', 8);
    glowDot(ctx, beadR.x, beadR.y, 3.5, '#66f2ff', '#00b7ff', 8);

    // 鞦韆木橫桿
    glowLine(ctx, leftPt.x, leftPt.y + 3, rightPt.x, rightPt.y + 3, '#ffd980', '#c97b18', 5.2, 12);
  }

  _drawBell(ctx) {
    const b = this.bell;
    const bx = b.x + Math.sin(b.angle) * b.ropeLen;
    const by = b.anchorY + Math.cos(b.angle) * b.ropeLen;

    glowLine(ctx, b.x, b.anchorY, bx, by, '#ffe89e', '#c78c00', 1.6, 6);

    ctx.save();
    ctx.translate(bx, by);
    const inertiaLag = Math.max(-0.22, Math.min(0.22, -b.angVel * 0.035));
    ctx.rotate(-b.angle + inertiaLag);
    const glow = 10 + b.glow * 18;
    const core = b.glow > 0.2 ? '#fff8b8' : '#ffd54f';
    glowStroke(ctx, core, '#ff9800', 2.0, glow, () => {
      ctx.moveTo(-10, 14);
      ctx.quadraticCurveTo(-9, 0, 0, -2);
      ctx.quadraticCurveTo(9, 0, 10, 14);
      ctx.closePath();
    });
    // 鈴舌
    const clapperX = Math.max(-4.5, Math.min(4.5, Math.sin(b.angle * 2) * 3.5));
    glowDot(ctx, clapperX, 16, 2.8, '#fff7cc', '#ffae00', 8);
    ctx.restore();
  }

  _drawBathDish(ctx, timeSec) {
    const d = this.bathDish;
    // 淺盆外框
    glowStroke(ctx, '#66f0ff', '#0099cc', 2.0, 10, () => {
      ctx.ellipse(d.x, d.y + 2, d.rx, 9, 0, 0, Math.PI * 2);
    });
    // 水面微光
    ctx.save();
    ctx.fillStyle = 'rgba(72, 236, 255, 0.16)';
    ctx.beginPath();
    ctx.ellipse(d.x, d.y + 2, d.rx - 4, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // 微波紋
    ctx.globalAlpha = 0.5;
    const shimmer = Math.sin(timeSec * 2.5) * 6;
    glowLine(ctx, d.x - 16 + shimmer, d.y + 2, d.x + 12 + shimmer, d.y + 2, '#b8fbff', '#00d4ff', 1.1, 4);
    ctx.restore();

    for (const r of this.bathRipples) {
      ctx.save();
      ctx.globalAlpha = r.alpha;
      glowStroke(ctx, '#a8fcff', '#00e1ff', 1.3, 6, () => {
        ctx.ellipse(r.x, r.y, r.r, r.r * 0.25, 0, 0, Math.PI * 2);
      });
      ctx.restore();
    }
  }

  _drawFoodDish(ctx) {
    const d = this.foodDish;
    glowStroke(ctx, '#ffd280', '#b86814', 2.0, 8, () => {
      ctx.ellipse(d.x, d.y + 2, d.rx, 8, 0, 0, Math.PI * 2);
    });
  }

  drawFront(ctx, timeSec) {
    // 緩降羽毛
    for (const f of this.feathers) {
      const fade = f.age > 8 ? Math.max(0, 1 - (f.age - 8) / 3) : 0.82;
      const tilt = f.settled ? 0.1 : Math.sin(f.age * 2.2 + f.phase) * 0.55;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(f.x, f.y);
      ctx.rotate(tilt);
      glowStroke(ctx, f.color, f.color, 1.3, 7, () => {
        ctx.moveTo(-7, 0);
        ctx.quadraticCurveTo(0, -4.5, 7, 0);
        ctx.quadraticCurveTo(0, 3.2, -7, 0);
      });
      ctx.restore();
    }

    // 細霧水滴
    for (const m of this.mistDrops) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.8, m.life * 0.7);
      glowDot(ctx, m.x, m.y, m.r, '#b8fcff', '#00e5ff', 6);
      ctx.restore();
    }

    // 鈴聲擴散聲波
    for (const wv of this.bellWaves) {
      ctx.save();
      ctx.globalAlpha = wv.alpha * 0.7;
      glowCircle(ctx, wv.x, wv.y, wv.r, '#ffe880', '#ffaa00', 1.6, 10);
      ctx.restore();
    }

    // 浮動音符 ♪ ♫ 與小心心 ♥
    for (const ic of this.floatingIcons) {
      const alpha = Math.max(0, ic.life / ic.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '700 15px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = ic.color;
      ctx.shadowBlur = 10;
      ctx.fillStyle = ic.color;
      ctx.fillText(ic.glyph, ic.x, ic.y);
      ctx.restore();
    }

    // 撓頭羽毛光暈游標
    if (this.scritch.fade > 0.02) {
      const { x, y, fade } = this.scritch;
      ctx.save();
      ctx.globalAlpha = fade * 0.9;
      const r = 13 + Math.sin(timeSec * 12) * 2.5;
      glowCircle(ctx, x, y, r, '#ffb8ec', '#ff47b8', 1.5, 12);
      // 小羽毛圖標線稿
      ctx.translate(x, y);
      ctx.rotate(-0.6 + Math.sin(timeSec * 14) * 0.18);
      glowStroke(ctx, '#fff0fa', '#ff66cc', 1.6, 8, () => {
        ctx.moveTo(-7, 6);
        ctx.quadraticCurveTo(0, -6, 9, -8);
        ctx.quadraticCurveTo(4, 2, -7, 6);
      });
      ctx.restore();
    }
  }
}
