// 零外部音檔的鸚鵡鳥舍合成音效器：
// 逗鳥銅鈴清脆泛音、玄鳳雙音口哨、虎皮碎念顫音、小太陽啾鳴、嗑瓜子／核桃脆響、細霧花灑、撓頭撒嬌咕咕聲

export class AviaryAudio {
  constructor() {
    this.enabled = false;
    this.ctx = null;
    this._lastDrop = 0;
    this._lastCoo = 0;
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this._ensureCtx();
      this.playCockatielWhistle();
    }
    return this.enabled;
  }

  _ensureCtx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  // 清脆逗鳥銅鈴（泛音疊加）
  playBell(intensity = 1.0) {
    if (!this.enabled) return;
    this._ensureCtx();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const base = 1320 + Math.random() * 70;
    const partials = [
      { mult: 1.0, gain: 0.08 * intensity, dur: 0.55 },
      { mult: 2.756, gain: 0.04 * intensity, dur: 0.28 },
      { mult: 5.4, gain: 0.018 * intensity, dur: 0.14 },
    ];
    for (const p of partials) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * p.mult, t);
      g.gain.setValueAtTime(p.gain, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + p.dur);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + p.dur + 0.02);
    }
  }

  // 玄鳳經典雙音口哨（啾～嗚！）
  playCockatielWhistle() {
    if (!this.enabled) return;
    this._ensureCtx();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const notes = [
      { off: 0.0, f0: 1450, f1: 2150, dur: 0.13 },
      { off: 0.16, f0: 1750, f1: 2650, dur: 0.19 },
    ];
    for (const n of notes) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.f0, t + n.off);
      osc.frequency.exponentialRampToValueAtTime(n.f1, t + n.off + n.dur);
      g.gain.setValueAtTime(0.001, t + n.off);
      g.gain.linearRampToValueAtTime(0.06, t + n.off + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + n.off + n.dur);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t + n.off);
      osc.stop(t + n.off + n.dur + 0.02);
    }
  }

  // 虎皮／小太陽活潑啁啾
  playChirp(pitchScale = 1.0) {
    if (!this.enabled) return;
    this._ensureCtx();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    const f = (1600 + Math.random() * 500) * pitchScale;
    osc.frequency.setValueAtTime(f, t);
    osc.frequency.exponentialRampToValueAtTime(f * 1.38, t + 0.045);
    osc.frequency.exponentialRampToValueAtTime(f * 0.92, t + 0.095);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.045, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.10);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.11);
  }

  // 嗑瓜子／咬裂核桃脆響
  playCrack(heavy = false) {
    if (!this.enabled) return;
    this._ensureCtx();
    if (!this.ctx) return;

    const dur = heavy ? 0.085 : 0.045;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = heavy ? 1150 : 2600;
    filter.Q.value = 1.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(heavy ? 0.11 : 0.07, this.ctx.currentTime);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.ctx.destination);
    src.start();
  }

  // 灑堅果／種子輕聲
  playDrop() {
    if (!this.enabled) return;
    const now = performance.now();
    if (now - this._lastDrop < 75) return;
    this._lastDrop = now;
    this._ensureCtx();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640 + Math.random() * 180, t);
    osc.frequency.exponentialRampToValueAtTime(320, t + 0.045);
    g.gain.setValueAtTime(0.038, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.055);
  }

  // 細霧花灑嘶嘶聲
  playMist() {
    if (!this.enabled) return;
    this._ensureCtx();
    if (!this.ctx) return;

    const dur = 0.28;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 3800;
    filter.Q.value = 0.85;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.08, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.ctx.destination);
    src.start();
  }

  // 被撓頭時舒服的輕輕撒嬌咕嚕聲
  playHappyCoo() {
    if (!this.enabled) return;
    const now = performance.now();
    if (now - this._lastCoo < 420) return;
    this._lastCoo = now;
    this._ensureCtx();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, t);
    osc.frequency.linearRampToValueAtTime(780, t + 0.09);
    osc.frequency.linearRampToValueAtTime(690, t + 0.16);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.042, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.18);
  }
}
