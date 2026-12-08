// 鸚鵡群體生態 AI（完全針對真實鸚鵡習性設計）：
// - 多層棲木站立、側身蟹步挪動 (Sidle)、拋物線撲翼飛行＋開尾煞車降落
// - 真實騎乘單擺盪鞦韆（降落衝量帶動鞦韆搖擺，還會主動蹬腳加速！）
// - 搖鈴節拍偵測 (BPM)：玄鳳／葵花／灰鸚／凱克齊齊開冠毛點頭蹦迪＋吹口哨和唱
// - 撓頭摸摸 (Scritches)：輕掃鳥頭 → 閉眼歪頭蓬成超圓「發光毛球 (Borb)」冒出小心心
// - 細霧花灑：張翼散尾原地洗澎澎抖水花（小太陽最狂熱！）
// - 品種彩蛋：凱克原地袋鼠連跳＋倒掛鞦韆、和尚撒嬌發抖 (Quaking)、牡丹貼貼蹭臉冒心心、
//             琉璃金剛／葵花／灰鸚單腳抓核桃啃、夜間自動飛上高枝單腳縮毛睡覺

import { PARROT_SPECIES, PARROT_SPECIES_MAP, drawParrot } from './species.js';

export class AviaryFlock {
  constructor(habitat, treatSystem, callbacks = {}) {
    this.habitat = habitat;
    this.treats = treatSystem;
    this.onChirp = callbacks.onChirp || (() => {});
    this.onBorb = callbacks.onBorb || (() => {});
    this.onParty = callbacks.onParty || (() => {});
    this.onCrack = callbacks.onCrack || (() => {});
    this.onWhistle = callbacks.onWhistle || (() => {});

    this.birds = [];
    this.totalEaten = 0;
    this.maxBirds = 12;

    // 預設精選首發陣容：包含和尚、凱克、小太陽，搭配玄鳳、虎皮、葵花！
    const starters = ['cockatiel', 'quaker', 'caique', 'conure', 'budgie', 'cockatoo'];
    for (const id of starters) {
      this._spawnById(id, true);
    }
  }

  _spawnById(speciesId, initial = false) {
    const sp = PARROT_SPECIES_MAP[speciesId] || PARROT_SPECIES[0];
    const perchIdx = Math.floor(Math.random() * this.habitat.perches.length);
    const perchU = 0.18 + Math.random() * 0.64;
    const pt = this.habitat.getPerchPoint(perchIdx, perchU);

    const b = {
      id: `${speciesId}-${Math.random().toString(36).slice(2, 7)}`,
      species: sp,
      x: initial ? pt.x : this.habitat.w * (0.2 + Math.random() * 0.6),
      y: initial ? pt.y : 68,
      vx: 0,
      vy: 0,
      facing: Math.random() < 0.5 ? 1 : -1,
      phase: Math.random() * Math.PI * 2,

      // 狀態機：'perch' | 'swing' | 'fly' | 'floor' | 'bath' | 'sleep'
      mode: initial ? 'perch' : 'fly',
      perchIdx,
      perchU,
      targetPerchU: perchU,
      swingU: 0,
      swingTilt: 0,
      upsideDown: false,

      // 飛行目標
      flyTarget: initial ? null : { kind: 'perch', perchIdx, perchU, x: pt.x, y: pt.y },
      landingBrake: false,

      // 動作與情緒計時器
      stateTimer: 1.5 + Math.random() * 4.0,
      borbAmount: 0,
      scritchTimer: 0,
      scritchReported: false,
      partyTimer: 0,
      partyPhase: 0,
      partyBob: 0,
      bathTimer: 0,
      singTimer: 0,
      quakeTimer: 0,
      holdTreatTimer: 0,
      pecking: false,
      headTilt: 0,
      crestLevel: 0.25,
      hopTimer: 0,
      hopOffsetY: 0,
      socialCooldown: 2 + Math.random() * 4,
      targetTreat: null,
    };

    this.birds.push(b);
    return b;
  }

  addSpecies(speciesId) {
    if (this.birds.length >= this.maxBirds) {
      return { ok: false, reason: `鳥舍已達上限（最多 ${this.maxBirds} 隻）` };
    }
    const b = this._spawnById(speciesId, false);
    this.onChirp({ species: b.species.name, action: '飛進鳥舍了！', pitch: b.species.pitch });
    return { ok: true, bird: b };
  }

  removeSpecies(speciesId) {
    for (let i = this.birds.length - 1; i >= 0; i--) {
      if (this.birds[i].species.id === speciesId) {
        this.birds.splice(i, 1);
        return true;
      }
    }
    return false;
  }

  getSpeciesCounts() {
    const counts = {};
    for (const b of this.birds) {
      counts[b.species.id] = (counts[b.species.id] || 0) + 1;
    }
    return counts;
  }

  applyPreset(speciesIds) {
    this.birds = [];
    for (const id of speciesIds.slice(0, this.maxBirds)) {
      this._spawnById(id, true);
    }
  }

  // 搖鈴節拍事件：喚醒睡眠、展開羽冠、全場跟住 BPM 蹦迪＋唱歌！
  onBellRung(bpm = 120, intensity = 1.0) {
    let dancers = 0;
    for (const b of this.birds) {
      if (b.mode === 'sleep') {
        b.mode = 'perch';
      }
      b.crestLevel = 1.0;
      b.partyTimer = Math.max(b.partyTimer, bpm ? 6.5 : 3.2);
      b.singTimer = 0.7 + Math.random() * 0.6;
      dancers++;

      // 凱克一興奮就袋鼠連環彈跳！
      if (b.species.id === 'caique' && (b.mode === 'perch' || b.mode === 'floor')) {
        b.hopTimer = 2.4;
      }
      // 和尚一興奮就撒嬌發抖 Quaking！
      if (b.species.id === 'quaker') {
        b.quakeTimer = 1.8;
      }
      if (Math.random() < 0.65) {
        this.habitat.spawnFloatingIcon(b.x, b.y - 36 * b.species.size, Math.random() < 0.5 ? '♪' : '♫', b.species.palette.core);
      }
    }

    if (dancers > 0) {
      this.onParty({ bpm: Math.round(bpm || 120), dancers });
      if (this.birds.some((b) => b.species.id === 'cockatiel' || b.species.id === 'grey')) {
        this.onWhistle();
      }
    }
  }

  // 細霧花灑事件：喚醒並觸發鸚鵡超開心的「張翼洗澎澎」！
  onMistSprayed() {
    for (const b of this.birds) {
      if (b.mode === 'sleep') b.mode = 'perch';
      if (Math.random() < b.species.bathAffinity) {
        b.bathTimer = 2.6 + Math.random() * 1.8;
        b.crestLevel = 0.85;
        if (b.species.id === 'conure' && b.mode !== 'fly' && Math.random() < 0.65) {
          // 小太陽最愛衝去鮮水浴盆洗澎澎！
          this._launchFlyTo(b, {
            kind: 'bath',
            x: this.habitat.bathDish.x + (Math.random() - 0.5) * 26,
            y: this.habitat.bathDish.y - 2,
          });
        }
      }
    }
  }

  // 撓頭摸摸互動（從電腦滑鼠或手機撓頭板傳入）
  handleScritch(x, y, active) {
    this.habitat.setScritch(x, y, active);
    if (!active) return false;

    let hitBird = null;
    let bestD = 42;
    for (const b of this.birds) {
      if (b.mode === 'fly') continue;
      const headY = b.y - 28 * b.species.size;
      const d = Math.hypot(b.x - x, headY - y);
      if (d < bestD) {
        bestD = d;
        hitBird = b;
      }
    }

    if (hitBird) {
      if (hitBird.mode === 'sleep') hitBird.mode = 'perch';
      hitBird.scritchTimer = 0.65;
      hitBird.headTilt = hitBird.facing * 0.24;
      hitBird.borbAmount = Math.min(1, hitBird.borbAmount + 0.22);
      if (Math.random() < 0.16) {
        this.habitat.spawnFloatingIcon(
          hitBird.x + (Math.random() - 0.5) * 16,
          hitBird.y - 42 * hitBird.species.size,
          '♥',
          '#ff75c8'
        );
      }
      if (!hitBird.scritchReported) {
        hitBird.scritchReported = true;
        this.onBorb({ species: hitBird.species.name });
      }
      return true;
    }
    return false;
  }

  _launchFlyTo(b, target) {
    b.mode = 'fly';
    b.upsideDown = false;
    b.swingTilt = 0;
    b.flyTarget = target;
    b.landingBrake = false;
    b.targetTreat = target.treat || null;
    if (target.x !== b.x) b.facing = target.x >= b.x ? 1 : -1;
  }

  _pickNextDestination(b) {
    // 夜間自動飛向最高眠木睡覺
    if (this.habitat.isNight) {
      const highPerches = this.habitat.perches.filter((p) => p.tier === 'high');
      const p = highPerches[Math.floor(Math.random() * highPerches.length)] || this.habitat.perches[0];
      const u = 0.18 + Math.random() * 0.64;
      const pt = this.habitat.getPerchPoint(p.id, u);
      this._launchFlyTo(b, { kind: 'sleep_perch', perchIdx: p.id, perchU: u, x: pt.x, y: pt.y });
      return;
    }

    // 若有未認領零食，優先飛去吃最愛的零食！
    const avail = this.treats.items.filter((it) => it.grounded && (!it.claimedBy || it.claimedBy === b.id));
    if (avail.length > 0 && b.holdTreatTimer <= 0) {
      let best = avail[0];
      let bestScore = -1e9;
      for (const it of avail) {
        const fav = it.spec.favorites.includes(b.species.id) ? 140 : 0;
        const dist = Math.hypot(it.x - b.x, it.y - b.y);
        const score = fav - dist;
        if (score > bestScore) { bestScore = score; best = it; }
      }
      best.claimedBy = b.id;
      this._launchFlyTo(b, { kind: 'treat', x: best.x, y: this.habitat.floorY, treat: best });
      return;
    }

    // 22% 機率飛去盪鞦韆（若鞦韆目前少於 2 隻鳥）
    const onSwing = this.birds.filter((o) => o.mode === 'swing').length;
    if (onSwing < 2 && Math.random() < (b.species.id === 'caique' ? 0.34 : 0.20)) {
      const su = onSwing === 0 ? (Math.random() - 0.5) * 0.5 : (Math.random() < 0.5 ? -0.55 : 0.55);
      const sp = this.habitat.getSwingPoint(su);
      this._launchFlyTo(b, { kind: 'swing', swingU: su, x: sp.x, y: sp.y });
      return;
    }

    // 10% 機率（小太陽 22%）去浴盆洗澎澎
    if (Math.random() < (b.species.id === 'conure' ? 0.22 : 0.08)) {
      this._launchFlyTo(b, {
        kind: 'bath',
        x: this.habitat.bathDish.x + (Math.random() - 0.5) * 32,
        y: this.habitat.bathDish.y - 2,
      });
      return;
    }

    // 隨機飛往其他棲木
    const pIdx = Math.floor(Math.random() * this.habitat.perches.length);
    const u = 0.14 + Math.random() * 0.72;
    const pt = this.habitat.getPerchPoint(pIdx, u);
    this._launchFlyTo(b, { kind: 'perch', perchIdx: pIdx, perchU: u, x: pt.x, y: pt.y });
  }

  update(dt, timeSec) {
    const hab = this.habitat;

    for (const b of this.birds) {
      // 計時器遞減
      if (b.scritchTimer > 0) {
        b.scritchTimer = Math.max(0, b.scritchTimer - dt);
      } else {
        b.scritchReported = false;
        // 若不在睡覺也不是毛球滿足中，緩慢收回毛球
        const targetBorb = b.mode === 'sleep' ? 0.65 : (b.bathTimer > 0 ? 0.3 : 0);
        b.borbAmount += (targetBorb - b.borbAmount) * Math.min(1, dt * 1.8);
        b.headTilt *= Math.max(0, 1 - dt * 4);
      }

      if (b.bathTimer > 0) {
        b.bathTimer = Math.max(0, b.bathTimer - dt);
        if (Math.random() < dt * 2.5) {
          hab.addBathSplash(b.x, b.y);
        }
      }
      if (b.singTimer > 0) b.singTimer = Math.max(0, b.singTimer - dt);
      if (b.quakeTimer > 0) b.quakeTimer = Math.max(0, b.quakeTimer - dt);
      if (b.holdTreatTimer > 0) {
        b.holdTreatTimer = Math.max(0, b.holdTreatTimer - dt);
        b.pecking = Math.sin(timeSec * 14 + b.phase) > 0.3;
      } else {
        b.pecking = false;
      }
      if (b.socialCooldown > 0) b.socialCooldown = Math.max(0, b.socialCooldown - dt);

      // BPM 節拍蹦迪計算
      if (b.partyTimer > 0) {
        b.partyTimer = Math.max(0, b.partyTimer - dt);
        b.partyPhase = hab.partyPhase + b.phase * 0.15;
        const amp = b.species.danceAffinity * 5.2;
        b.partyBob = Math.sin(b.partyPhase) * amp;
        b.crestLevel = Math.min(1, b.crestLevel + dt * 3);
      } else {
        b.partyBob *= Math.max(0, 1 - dt * 6);
        b.crestLevel += (0.28 - b.crestLevel) * Math.min(1, dt * 1.6);
      }

      // 凱克袋鼠連環彈跳動畫
      if (b.hopTimer > 0) {
        b.hopTimer = Math.max(0, b.hopTimer - dt);
        b.hopOffsetY = -Math.abs(Math.sin(timeSec * 14 + b.phase)) * 14;
      } else {
        b.hopOffsetY *= Math.max(0, 1 - dt * 10);
      }

      // 偶爾自然掉落一根飄飄羽毛
      if (Math.random() < dt * 0.025) {
        hab.spawnFeather(b.x, b.y - 14, b.species.palette.core);
      }

      // 夜間強制準備上高枝睡覺
      if (hab.isNight && b.mode !== 'sleep' && b.mode !== 'fly' && b.partyTimer <= 0 && b.scritchTimer <= 0) {
        this._pickNextDestination(b);
      }
      if (!hab.isNight && b.mode === 'sleep') {
        b.mode = 'perch';
        b.stateTimer = 1.0 + Math.random() * 2.5;
      }

      // 若地面剛掉下零食，在棲木上的鳥會立刻被吸引！
      if ((b.mode === 'perch' || b.mode === 'swing') && !hab.isNight && b.scritchTimer <= 0 && b.holdTreatTimer <= 0) {
        const anyTreat = this.treats.items.find((it) => it.grounded && !it.claimedBy);
        if (anyTreat && Math.random() < dt * 1.4) {
          this._pickNextDestination(b);
        }
      }

      // ---------- 狀態更新 ----------
      if (b.mode === 'fly') {
        this._updateFlight(b, dt);
      } else if (b.mode === 'perch') {
        this._updatePerch(b, dt);
      } else if (b.mode === 'swing') {
        this._updateSwing(b, dt, timeSec);
      } else if (b.mode === 'floor') {
        this._updateFloor(b, dt);
      } else if (b.mode === 'bath') {
        this._updateBath(b, dt);
      } else if (b.mode === 'sleep') {
        const pt = hab.getPerchPoint(b.perchIdx, b.perchU);
        b.x = pt.x;
        b.y = pt.y;
        if (Math.random() < dt * 0.25) {
          hab.spawnFloatingIcon(b.x + 8, b.y - 34 * b.species.size, 'z', '#9ec8ff');
        }
      }
    }

    // 鳥兒之間的自然社交（牡丹貼貼冒心心、虎皮靠攏理毛、非洲灰鸚學舌吹口哨）
    this._updateSocial(dt);
  }

  _updateFlight(b, dt) {
    const t = b.flyTarget;
    if (!t) { b.mode = 'perch'; return; }

    // 若目標是鞦韆，即時追蹤擺動中的橫桿位置
    if (t.kind === 'swing') {
      const sp = this.habitat.getSwingPoint(t.swingU);
      t.x = sp.x;
      t.y = sp.y;
    }

    const dx = t.x - b.x;
    const dy = t.y - b.y;
    const dist = Math.hypot(dx, dy);

    b.landingBrake = dist < 58;
    const speed = b.species.id === 'budgie' ? 235 : (b.species.id === 'macaw' ? 185 : 205);

    if (dist < 10) {
      b.x = t.x;
      b.y = t.y;
      b.vx = 0;
      b.vy = 0;
      b.landingBrake = false;
      this._onLanded(b, t);
      return;
    }

    const dirX = dx / dist;
    const dirY = dy / dist;
    // 帶點輕微拋物線上拱，像真實鳥兒飛越
    const arcLift = dist > 70 ? -24 : 0;
    const desiredVx = dirX * speed;
    const desiredVy = dirY * speed + arcLift;

    b.vx += (desiredVx - b.vx) * Math.min(1, dt * 6.5);
    b.vy += (desiredVy - b.vy) * Math.min(1, dt * 6.5);
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (Math.abs(b.vx) > 8) b.facing = b.vx > 0 ? 1 : -1;
    this.habitat.disturbAir(b.x, b.y, b.vx, b.vy, 58);
  }

  _onLanded(b, t) {
    if (t.kind === 'swing') {
      b.mode = 'swing';
      b.swingU = t.swingU;
      // 降落動量給單擺鞦韆真實推力與下沉承重感！
      this.habitat.impulseSwing(b.facing * (0.65 + b.species.size * 0.45), 18 + b.species.size * 22);
      b.upsideDown = b.species.id === 'caique' && Math.random() < 0.45;
      b.stateTimer = 4.5 + Math.random() * 5.0;
    } else if (t.kind === 'bath') {
      b.mode = 'bath';
      b.bathTimer = 3.2 + Math.random() * 2.0;
      b.stateTimer = b.bathTimer + 0.6;
      this.habitat.addBathSplash(b.x, b.y);
      this.onChirp({ species: b.species.name, action: '在浴盆開心洗澎澎！', pitch: b.species.pitch });
    } else if (t.kind === 'treat') {
      b.mode = 'floor';
      b.stateTimer = 2.0 + Math.random() * 2.0;
      this._consumeTreat(b, t.treat);
    } else if (t.kind === 'sleep_perch') {
      b.mode = 'sleep';
      b.perchIdx = t.perchIdx;
      b.perchU = t.perchU;
      b.targetPerchU = t.perchU;
    } else {
      b.mode = 'perch';
      b.perchIdx = t.perchIdx;
      b.perchU = t.perchU;
      b.targetPerchU = t.perchU;
      b.upsideDown = b.species.id === 'caique' && Math.random() < 0.18;
      b.stateTimer = 2.8 + Math.random() * 4.5;
    }
    b.flyTarget = null;
  }

  _consumeTreat(b, treat) {
    const idx = this.treats.items.indexOf(treat);
    if (idx === -1) return;
    const spec = treat.spec;
    this.treats.items.splice(idx, 1);
    this.totalEaten++;

    this.treats.spawnCrackEffect(b.x + b.facing * 8, b.y - 12, spec);
    if (spec.cracksHull) this.onCrack(Boolean(spec.footHold));

    // 大型堅果（核桃）：中大型鸚鵡會抓起帶回棲木上單腳啃！
    if (spec.footHold && ['macaw', 'cockatoo', 'grey', 'caique', 'quaker'].includes(b.species.id)) {
      b.holdTreatTimer = 3.2;
      this.onChirp({ species: b.species.name, action: `單腳抓起${spec.shortName}咔嚓啃食！`, pitch: b.species.pitch });
    } else {
      const verb = spec.cracksHull ? `咔嚓嗑開${spec.shortName}` : `津津有味吃掉${spec.shortName}`;
      this.onChirp({ species: b.species.name, action: verb, pitch: b.species.pitch });
      b.singTimer = 0.5;
    }

    // 吃飽開心微微蓬毛
    b.borbAmount = Math.min(0.65, b.borbAmount + 0.25);
    this.habitat.spawnFloatingIcon(b.x, b.y - 34 * b.species.size, spec.icon || '♪', spec.core);
  }

  _updatePerch(b, dt) {
    // 沿著棲木側身蟹步挪動 (Sidle)
    if (Math.abs(b.targetPerchU - b.perchU) > 0.008) {
      const dir = b.targetPerchU > b.perchU ? 1 : -1;
      b.perchU += dir * dt * 0.12;
      b.facing = dir;
    } else if (Math.random() < dt * 0.35 && b.scritchTimer <= 0) {
      b.targetPerchU = Math.max(0.12, Math.min(0.88, b.perchU + (Math.random() - 0.5) * 0.26));
    }

    const pt = this.habitat.getPerchPoint(b.perchIdx, b.perchU);
    b.x = pt.x;
    b.y = pt.y;

    // 凱克偶爾自己開心在棲木上原地彈跳！
    if (b.species.id === 'caique' && b.hopTimer <= 0 && !b.upsideDown && Math.random() < dt * 0.16) {
      b.hopTimer = 1.4;
    }
    // 和尚偶爾開心撒嬌發抖
    if (b.species.id === 'quaker' && b.quakeTimer <= 0 && Math.random() < dt * 0.14) {
      b.quakeTimer = 1.1;
    }
    // 非洲灰鸚鵡偶爾歪頭觀察
    if (b.species.id === 'grey' && b.scritchTimer <= 0 && Math.random() < dt * 0.22) {
      b.headTilt = (Math.random() - 0.5) * 0.45;
    }

    b.stateTimer -= dt;
    if (b.stateTimer <= 0 && b.scritchTimer <= 0) {
      this._pickNextDestination(b);
    }
  }

  _updateSwing(b, dt, timeSec) {
    const sp = this.habitat.getSwingPoint(b.swingU);
    b.x = sp.x;
    b.y = sp.y;
    b.swingTilt = sp.angle;

    // 站在鞦韆上偶爾蹬腳加速擺盪！
    if (Math.abs(this.habitat.swing.angle) < 0.08 && Math.random() < dt * 0.85) {
      this.habitat.impulseSwing((Math.random() < 0.5 ? -1 : 1) * 0.75);
    }

    b.stateTimer -= dt;
    if (b.stateTimer <= 0 && b.scritchTimer <= 0) {
      this._pickNextDestination(b);
    }
  }

  _updateFloor(b, dt) {
    // 吃完後看旁邊還有沒有零食可以走過去啃
    const near = this.treats.items.find((it) => it.grounded && Math.hypot(it.x - b.x, it.y - b.y) < 95);
    if (near && b.holdTreatTimer <= 0) {
      const dx = near.x - b.x;
      if (Math.abs(dx) > 12) {
        const stepDir = dx > 0 ? 1 : -1;
        b.facing = stepDir;
        b.x += stepDir * (b.species.id === 'caique' ? 62 : 42) * dt;
        if (b.species.id === 'caique' && b.hopTimer <= 0) b.hopTimer = 0.6;
      } else {
        this._consumeTreat(b, near);
      }
      return;
    }

    b.stateTimer -= dt;
    if (b.stateTimer <= 0) {
      this._pickNextDestination(b);
    }
  }

  _updateBath(b, dt) {
    b.stateTimer -= dt;
    if (b.stateTimer <= 0) {
      this._pickNextDestination(b);
    }
  }

  _updateSocial(dt) {
    for (let i = 0; i < this.birds.length; i++) {
      const a = this.birds[i];
      if (a.mode !== 'perch' || a.socialCooldown > 0) continue;
      for (let j = i + 1; j < this.birds.length; j++) {
        const b = this.birds[j];
        if (b.mode !== 'perch' || b.perchIdx !== a.perchIdx || b.socialCooldown > 0) continue;
        if (Math.abs(a.x - b.x) < 42) {
          a.facing = b.x >= a.x ? 1 : -1;
          b.facing = a.x >= b.x ? 1 : -1;
          a.socialCooldown = 7.0;
          b.socialCooldown = 7.0;

          // 牡丹鸚鵡（愛情鳥）相遇貼貼冒心心！
          if (a.species.id === 'lovebird' || b.species.id === 'lovebird') {
            a.borbAmount = Math.max(a.borbAmount, 0.55);
            b.borbAmount = Math.max(b.borbAmount, 0.55);
            this.habitat.spawnFloatingIcon((a.x + b.x) * 0.5, a.y - 36, '♥', '#ff70c8');
          } else {
            // 虎皮／玄鳳／和尚互相理毛啁啾
            a.singTimer = 0.5;
            b.singTimer = 0.5;
            this.habitat.spawnFloatingIcon((a.x + b.x) * 0.5, a.y - 36, '♪', a.species.palette.core);
          }
        }
      }
    }
  }

  getStats() {
    const dancing = this.birds.filter((b) => b.partyTimer > 0).length;
    return {
      birds: this.birds.length,
      treatCount: this.treats.items.length,
      totalEaten: this.totalEaten,
      dancing,
      isNight: this.habitat.isNight,
    };
  }

  draw(ctx, timeSec) {
    // 先畫後排（棲木上），再畫飛行中（讓飛鳥浮在前景）
    for (const b of this.birds) {
      if (b.mode !== 'fly') drawParrot(ctx, b, timeSec);
    }
    for (const b of this.birds) {
      if (b.mode === 'fly') drawParrot(ctx, b, timeSec);
    }
  }
}
