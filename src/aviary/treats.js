// 鸚鵡 5 款專屬零食物理與霓虹線稿：
// 🌻 帶殼葵花籽（咔嚓嗑殼）、🌾 金黃小米穗、🍎 鮮果切塊（爆汁）、🌰 帶殼核桃（單腳抓食）、🌽 甜玉米粒

import { AVIARY_CONFIG, TREAT_TYPES } from '../shared/config.js';
import { neonCircle, neonDot, neonLine, neonStroke } from './neon-draw.js';

export class TreatSystem {
  constructor() {
    this.items = [];
    this.debris = []; // 嗑開的瓜子殼、核桃碎片、霓虹果汁微粒
  }

  spawn(x, count = 1, treatId = 'sunflower', habitat = null) {
    const spec = TREAT_TYPES[treatId] || TREAT_TYPES.sunflower;
    const w = habitat ? habitat.w : AVIARY_CONFIG.refWidth;
    const n = Math.max(1, Math.min(14, count));

    for (let i = 0; i < n; i++) {
      if (this.items.length >= 90) this.items.shift();
      const spread = spec.cluster ? 56 : 36;
      this.items.push({
        x: Math.max(24, Math.min(w - 24, x + (Math.random() - 0.5) * spread)),
        y: AVIARY_CONFIG.roofY + 12 + Math.random() * 14,
        vx: (Math.random() - 0.5) * 44,
        vy: 15 + Math.random() * 35,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 6,
        spec,
        radius: spec.size,
        grounded: false,
        claimedBy: null,
        age: 0,
      });
    }
  }

  // 鸚鵡嗑開瓜子／核桃或咬開水果時，噴出真實碎殼或果汁微粒！
  spawnCrackEffect(x, y, spec) {
    if (spec.cracksHull) {
      const pieces = spec.footHold ? 6 : 3;
      for (let i = 0; i < pieces; i++) {
        const dir = i % 2 === 0 ? 1 : -1;
        this.debris.push({
          kind: 'hull',
          x,
          y,
          vx: dir * (28 + Math.random() * 48),
          vy: -32 - Math.random() * 44,
          rot: Math.random() * Math.PI * 2,
          vRot: dir * (5 + Math.random() * 6),
          size: spec.footHold ? 4.2 : 2.8,
          core: spec.footHold ? '#e8b068' : '#d8dce8',
          glow: spec.glow,
          age: 0,
          maxAge: 5.0,
          settled: false,
        });
      }
    }
    if (spec.juicy) {
      for (let i = 0; i < 6; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 25 + Math.random() * 52;
        this.debris.push({
          kind: 'juice',
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 15,
          size: 1.6 + Math.random() * 1.4,
          core: spec.core,
          glow: spec.glow,
          age: 0,
          maxAge: 0.75,
          settled: false,
        });
      }
    }
  }

  update(dt, habitat) {
    const fY = habitat.floorY;
    const w = habitat.w;

    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.age += dt;
      if (it.age > 34) {
        this.items.splice(i, 1);
        continue;
      }

      if (!it.grounded) {
        it.vy += (it.spec.footHold ? 360 : 280) * dt;
        it.x += it.vx * dt;
        it.y += it.vy * dt;
        it.rot += it.vRot * dt;

        // 碰到左右牆反彈
        if (it.x < 18) { it.x = 18; it.vx = Math.abs(it.vx) * 0.6; }
        if (it.x > w - 18) { it.x = w - 18; it.vx = -Math.abs(it.vx) * 0.6; }

        // 落地彈跳並停在底盤或食碗附近
        const groundLevel = fY + 2 - it.radius * 0.4;
        if (it.y >= groundLevel) {
          it.y = groundLevel;
          if (Math.abs(it.vy) > 48) {
            it.vy = -it.vy * 0.34;
            it.vx *= 0.65;
          } else {
            it.vy = 0;
            it.vx = 0;
            it.vRot = 0;
            it.grounded = true;
          }
        }
      }
    }

    // 更新嗑開的碎殼與果汁微粒
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.age += dt;
      if (d.age >= d.maxAge) {
        this.debris.splice(i, 1);
        continue;
      }
      if (!d.settled) {
        d.vy += 260 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.rot += (d.vRot || 0) * dt;
        if (d.kind === 'hull' && d.y >= fY + 5) {
          d.y = fY + 5;
          d.vx *= 0.2;
          d.vy = 0;
          d.vRot = 0;
          d.settled = true;
        }
      }
    }
  }

  draw(ctx) {
    // 碎殼與果汁
    for (const d of this.debris) {
      const alpha = Math.max(0, 1 - d.age / d.maxAge);
      ctx.save();
      ctx.globalAlpha = alpha * (d.kind === 'hull' ? 0.72 : 0.9);
      if (d.kind === 'hull') {
        ctx.translate(d.x, d.y);
        ctx.rotate(d.rot);
        neonStroke(ctx, d.core, d.glow, 1.2, 4, () => {
          ctx.arc(0, 0, d.size, 0.2, Math.PI * 0.95);
        });
      } else {
        neonDot(ctx, d.x, d.y, d.size, d.core, d.glow, 6);
      }
      ctx.restore();
    }

    // 5 款零食霓虹線稿
    for (const it of this.items) {
      const { spec } = it;
      ctx.save();
      ctx.translate(it.x, it.y);
      ctx.rotate(it.rot);

      if (spec.id === 'sunflower') {
        // 帶條紋水滴狀葵花籽
        neonStroke(ctx, spec.core, spec.glow, 1.5, 8, () => {
          ctx.moveTo(0, -5);
          ctx.quadraticCurveTo(4, 0, 0, 5);
          ctx.quadraticCurveTo(-4, 0, 0, -5);
        });
        neonLine(ctx, 0, -3.5, 0, 3.5, '#ffffff', spec.glow, 0.9, 4);
      } else if (spec.id === 'millet') {
        // 三粒成串小米穗
        neonDot(ctx, -2.5, 1.5, 2.0, spec.core, spec.glow, 7);
        neonDot(ctx, 2.5, 1.5, 2.0, spec.core, spec.glow, 7);
        neonDot(ctx, 0, -2.2, 2.2, '#fff5b3', spec.glow, 8);
      } else if (spec.id === 'fruit') {
        // 切塊鮮果三角丁
        neonStroke(ctx, spec.core, spec.glow, 1.8, 10, () => {
          ctx.moveTo(0, -5.2);
          ctx.lineTo(5.2, 4.2);
          ctx.lineTo(-5.2, 4.2);
          ctx.closePath();
        });
      } else if (spec.id === 'walnut') {
        // 帶殼圓核桃（中縫線）
        neonCircle(ctx, 0, 0, 5.8, spec.core, spec.glow, 1.9, 10);
        neonLine(ctx, -4.8, 0, 4.8, 0, '#fff0cc', spec.glow, 1.2, 5);
      } else {
        // 甜玉米粒（飽滿圓梯形）
        neonStroke(ctx, spec.core, spec.glow, 1.7, 9, () => {
          ctx.moveTo(-3.5, -3.5);
          ctx.lineTo(3.5, -3.5);
          ctx.quadraticCurveTo(4.5, 3.5, 0, 4.8);
          ctx.quadraticCurveTo(-4.5, 3.5, -3.5, -3.5);
        });
      }

      ctx.restore();
    }
  }
}
