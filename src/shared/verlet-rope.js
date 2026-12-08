// 純數學 2D Verlet 繩索／水草／垂藤物理模組（零 DOM / Three.js 依賴，未來可直接直譯 C++ 移植至 ESP32）

export class VerletRope {
  constructor(options = {}) {
    const x = Number(options.x) || 0;
    const y = Number(options.y) || 0;
    this.segments = Math.max(2, Math.round(options.segments || 8));
    this.segLen = Math.max(2, Number(options.segLen) || 18);
    this.gravityX = Number(options.gravityX) || 0;
    this.gravityY = options.gravityY !== undefined ? Number(options.gravityY) : 680;
    this.damping = options.damping !== undefined ? Number(options.damping) : 0.985;
    this.stiffness = Math.max(0, Math.min(1, Number(options.stiffness) || 0));
    this.iterations = Math.max(1, Math.round(options.iterations || 5));
    this.angle = options.angle !== undefined ? Number(options.angle) : Math.PI / 2;

    this.points = [];
    this.endPin = null;

    const dx = Math.cos(this.angle) * this.segLen;
    const dy = Math.sin(this.angle) * this.segLen;
    for (let i = 0; i <= this.segments; i++) {
      const px = x + dx * i;
      const py = y + dy * i;
      this.points.push({
        x: px,
        y: py,
        oldX: px,
        oldY: py,
        restDx: dx * i,
        restDy: dy * i,
        pinned: i === 0,
      });
    }
  }

  setAnchor(x, y) {
    const root = this.points[0];
    if (!root) return;
    const dx = x - root.x;
    const dy = y - root.y;
    root.x = x;
    root.y = y;
    root.oldX = x;
    root.oldY = y;
    if (Math.abs(dx) > 40 || Math.abs(dy) > 40) {
      for (let i = 1; i < this.points.length; i++) {
        const p = this.points[i];
        p.x += dx;
        p.y += dy;
        p.oldX += dx;
        p.oldY += dy;
      }
    }
  }

  pinEnd(x, y) {
    const last = this.points[this.points.length - 1];
    if (!last) return;
    last.pinned = true;
    last.x = x;
    last.y = y;
    last.oldX = x;
    last.oldY = y;
    this.endPin = { x, y };
  }

  unpinEnd() {
    const last = this.points[this.points.length - 1];
    if (last) last.pinned = false;
    this.endPin = null;
  }

  applyImpulse(cx, cy, radius, fx, fy) {
    if (!Number.isFinite(cx) || !Number.isFinite(cy) || radius <= 0) return;
    if (!Number.isFinite(fx) || !Number.isFinite(fy)) return;

    const rSq = radius * radius;
    const maxDelta = this.segLen * 0.75;
    for (let i = 1; i < this.points.length; i++) {
      const p = this.points[i];
      if (p.pinned) continue;
      const dx = p.x - cx;
      const dy = p.y - cy;
      const dSq = dx * dx + dy * dy;
      if (dSq >= rSq) continue;

      const dist = Math.sqrt(dSq);
      const weight = 1 - dist / radius;
      let ix = fx * weight;
      let iy = fy * weight;
      const mag = Math.hypot(ix, iy);
      if (mag > maxDelta && mag > 0) {
        const s = maxDelta / mag;
        ix *= s;
        iy *= s;
      }
      p.oldX -= ix;
      p.oldY -= iy;
    }
  }

  applyWaveForce(time, ampX = 18, freq = 1.6, phaseOffset = 0) {
    const n = this.points.length - 1;
    if (n <= 0) return;
    for (let i = 1; i <= n; i++) {
      const p = this.points[i];
      if (p.pinned) continue;
      const ratio = i / n;
      const wave = Math.sin(time * freq + phaseOffset + ratio * 2.2) * ampX * ratio;
      p.oldX -= wave * 0.016;
    }
  }

  step(dt) {
    const safeDt = Math.max(0, Math.min(0.033, Number(dt) || 0));
    if (safeDt <= 0) return;
    const dtSq = safeDt * safeDt;
    const root = this.points[0];
    const maxStep = this.segLen * 1.1;

    // 1. Verlet 積分
    for (let i = 0; i < this.points.length; i++) {
      const p = this.points[i];
      if (p.pinned) {
        p.oldX = p.x;
        p.oldY = p.y;
        continue;
      }

      let vx = (p.x - p.oldX) * this.damping;
      let vy = (p.y - p.oldY) * this.damping;
      const speed = Math.hypot(vx, vy);
      if (speed > maxStep && speed > 0) {
        const s = maxStep / speed;
        vx *= s;
        vy *= s;
      }

      p.oldX = p.x;
      p.oldY = p.y;

      let ax = this.gravityX;
      let ay = this.gravityY;
      if (this.stiffness > 0 && root) {
        const targetX = root.x + p.restDx;
        const targetY = root.y + p.restDy;
        const pull = this.stiffness * 2400;
        ax += (targetX - p.x) * pull * 0.016;
        ay += (targetY - p.y) * pull * 0.016;
      }

      p.x += vx + ax * dtSq;
      p.y += vy + ay * dtSq;

      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) {
        p.x = (root?.x || 0) + p.restDx;
        p.y = (root?.y || 0) + p.restDy;
        p.oldX = p.x;
        p.oldY = p.y;
      }
    }

    // 2. 距離約束迭代求解
    for (let iter = 0; iter < this.iterations; iter++) {
      for (let i = 0; i < this.points.length - 1; i++) {
        const a = this.points[i];
        const b = this.points[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 1e-6) continue;
        const diff = (this.segLen - dist) / dist;

        if (a.pinned && b.pinned) {
          continue;
        } else if (a.pinned) {
          b.x += dx * diff;
          b.y += dy * diff;
        } else if (b.pinned) {
          a.x -= dx * diff;
          a.y -= dy * diff;
        } else {
          const half = diff * 0.5;
          a.x -= dx * half;
          a.y -= dy * half;
          b.x += dx * half;
          b.y += dy * half;
        }
      }
    }
  }
}
