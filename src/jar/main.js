// 手機 3D 養鳥道具箱控制器：
// 4 大養鳥互動：🌰 3D 堅果種子罐 / 🔔 逗鳥銅鈴 & BPM 節拍派對 / 🪶 撓頭摸摸板 / 💦 細霧洗澎澎

import { JAR_CONFIG, TREAT_TYPES } from '../shared/config.js';
import { initI18n } from '../shared/i18n.js';
import { JarAudioEngine } from '../shared/jar-audio.js';
import { AviaryLink } from '../shared/link.js';
import { MSG_TYPE, getOrCreateRoomCode, sanitizeRoomCode } from '../shared/protocol.js';
import { TreatJarPhysics } from './jar-physics.js';
import { TreatJarScene } from './jar-scene.js';
import { TiltInput } from './tilt-input.js';

const stageEl = document.getElementById('jar-stage');
const sensorBtn = document.getElementById('btn-sensor');
const sensorHint = document.getElementById('sensor-hint');
const fillBar = document.getElementById('fill-bar');
const angleReadout = document.getElementById('angle-readout');
const treatButtons = document.querySelectorAll('[data-treat]');
const toolButtons = document.querySelectorAll('[data-tool]');
const feedbackPill = document.getElementById('feedback-pill');
const tiltSlider = document.getElementById('tilt-slider');
const roomJoinBar = document.getElementById('room-join-bar');
const roomInput = document.getElementById('room-input');
const btnJoinRoom = document.getElementById('btn-join-room');

const bellOverlay = document.getElementById('bell-overlay');
const bellBtn = document.getElementById('btn-big-bell');
const bpmPill = document.getElementById('bpm-pill');

const scritchOverlay = document.getElementById('scritch-overlay');
const scritchPad = document.getElementById('scritch-pad');
const scritchDot = document.getElementById('scritch-dot');

const mistOverlay = document.getElementById('mist-overlay');
const mistBtn = document.getElementById('btn-big-mist');

const params = new URLSearchParams(window.location.search);
const isEmbedded = params.get('embedded') === '1';
if (isEmbedded) document.body.classList.add('embedded');

let roomCode = getOrCreateRoomCode('jar');
if (!isEmbedded && !roomCode) roomJoinBar.classList.add('visible');

const link = new AviaryLink('jar', { room: roomCode, embedded: isEmbedded });
const physics = new TreatJarPhysics();
const scene = new TreatJarScene(stageEl);

const jarAudio = new JarAudioEngine({
  enabled: !isEmbedded,
  defaultThrottleMs: 80,
  recipes: {
    bell: (s) => {
      const bpm = Number(s.bpm || 120);
      const base = 1318.5 + Math.min(280, Math.max(-120, (bpm - 110) * 2.5));
      return {
        throttleMs: 45,
        layers: [
          { type: 'tone', wave: 'sine', freq: base, freqEnd: base * 0.98, duration: 0.24, gain: 0.11, attack: 0.003, jitter: 0.02 },
          { type: 'tone', wave: 'sine', freq: base * 2, freqEnd: base * 1.96, duration: 0.16, gain: 0.045, attack: 0.003, jitter: 0.02 },
        ],
      };
    },
    scritch: (s) => ({
      throttleMs: 80,
      layers: [
        { type: 'noise', filter: 'bandpass', freq: 1800 + (s.xNorm ?? 0.5) * 900, q: 1.8, duration: 0.055, gain: 0.045 },
      ],
    }),
    chirp: {
      throttleMs: 80,
      layers: [
        { type: 'tone', wave: 'sine', freq: 1550, freqEnd: 2350, duration: 0.07, gain: 0.075, attack: 0.005, jitter: 0.06 },
        { type: 'tone', wave: 'sine', freq: 2100, freqEnd: 1750, duration: 0.065, delay: 0.06, gain: 0.06, attack: 0.005 },
      ],
    },
    borb: {
      throttleMs: 80,
      layers: [
        { type: 'tone', wave: 'triangle', freq: 320, freqEnd: 480, duration: 0.14, gain: 0.075, attack: 0.015 },
      ],
    },
  },
});
jarAudio.bindToggleButton(document.getElementById('btn-jar-sound'));

let currentTreatId = 'sunflower';
let currentTool = 'jar'; // 'jar' | 'bell' | 'scritch' | 'mist'
let pendingPourCount = 0;
let lastSendTime = 0;
let feedbackTimer = null;
const tapHistory = [];

function joinEnteredRoom() {
  const code = sanitizeRoomCode(roomInput.value);
  if (!code) return;
  roomCode = code;
  roomJoinBar.classList.remove('visible');
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('room', code);
    window.history.replaceState({}, '', url.toString());
  } catch {}
  link.setRoom(code);
  scene.setLabelInfo(`○ 連線房號 ${code}…`, '請確認電腦已開鸚鵡鳥舍');
}
btnJoinRoom.addEventListener('click', joinEnteredRoom);
roomInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') joinEnteredRoom(); });

// 🔔 搖鈴／節拍發送（同時支援點按與手機搖一搖）
function triggerPhoneBell(intensity = 1.0) {
  const now = performance.now();
  tapHistory.push(now);
  while (tapHistory.length > 6) tapHistory.shift();
  while (tapHistory.length > 1 && now - tapHistory[0] > 3200) tapHistory.shift();

  let bpm = null;
  if (tapHistory.length >= 2) {
    let sum = 0;
    for (let i = 1; i < tapHistory.length; i++) sum += tapHistory[i] - tapHistory[i - 1];
    bpm = Math.max(70, Math.min(180, Math.round(60000 / (sum / (tapHistory.length - 1)))));
  }

  link.send(MSG_TYPE.BELL, { bpm, intensity }, 'tank');
  bellBtn.classList.add('pulse');
  setTimeout(() => bellBtn.classList.remove('pulse'), 140);
  if (navigator.vibrate) navigator.vibrate(18);
  jarAudio.play('bell', { bpm, intensity });
  bpmPill.textContent = bpm ? `🪩 節拍：${bpm} BPM（全場蹦迪中！）` : '🔔 叮噹！繼續連拍或搖晃偵測 BPM';
}

const tiltInput = new TiltInput(
  (msg) => { sensorHint.textContent = msg; },
  (strength) => {
    if (currentTool === 'bell') triggerPhoneBell(strength);
  }
);
tiltInput.attachDragElement(stageEl);

tiltSlider.addEventListener('input', () => {
  tiltInput.isDragging = true;
  tiltInput.setManualAngle(Number(tiltSlider.value));
});
tiltSlider.addEventListener('change', () => {
  tiltInput.isDragging = false;
  tiltSlider.value = '0';
});

sensorBtn.addEventListener('click', async () => {
  const ok = await tiltInput.enableSensor();
  if (ok) {
    sensorBtn.textContent = '🧭 陀螺儀運作中';
    sensorBtn.classList.add('active');
  }
});

if (!isEmbedded && window.isSecureContext && !tiltInput.needsIosPermission) {
  tiltInput.enableSensor().then((ok) => {
    if (ok) {
      sensorBtn.textContent = '🧭 陀螺儀運作中';
      sensorBtn.classList.add('active');
    }
  });
}

// 切換 5 款天然鸚鵡零食
treatButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const id = btn.dataset.treat;
    const spec = TREAT_TYPES[id];
    if (!spec) return;
    currentTreatId = id;
    treatButtons.forEach((b) => b.classList.toggle('active', b.dataset.treat === id));
    scene.setTreatType(spec);
    const gScale = id === 'walnut' ? 1.42 : (id === 'fruit' ? 1.15 : (id === 'millet' ? 0.85 : 1.0));
    physics.setGrainScale(gScale);
    physics.resetFull();
    jarAudio.play('uiTap');
  });
});

// 切換 4 大養鳥互動道具
function setTool(tool) {
  currentTool = tool;
  toolButtons.forEach((b) => b.classList.toggle('active', b.dataset.tool === tool));
  bellOverlay.classList.toggle('active', tool === 'bell');
  scritchOverlay.classList.toggle('active', tool === 'scritch');
  mistOverlay.classList.toggle('active', tool === 'mist');
  jarAudio.play('uiTap');
}
toolButtons.forEach((btn) => btn.addEventListener('click', () => setTool(btn.dataset.tool)));

// 🔔 搖鈴按鈕
bellBtn.addEventListener('pointerdown', () => triggerPhoneBell(1.0));

// 🪶 撓頭觸控板
let scritching = false;
let lastScritchSent = 0;
function sendScritch(ev, active) {
  const rect = scritchPad.getBoundingClientRect();
  const xNorm = Math.max(0.03, Math.min(0.97, (ev.clientX - rect.left) / rect.width));
  const yNorm = Math.max(0.06, Math.min(0.94, (ev.clientY - rect.top) / rect.height));
  scritchDot.style.left = `${xNorm * 100}%`;
  scritchDot.style.top = `${yNorm * 100}%`;
  scritchDot.classList.toggle('active', active);

  const now = performance.now();
  if (!active || now - lastScritchSent > 35) {
    lastScritchSent = now;
    link.send(MSG_TYPE.SCRITCH, { xNorm, yNorm, active }, 'tank');
    if (active) jarAudio.play('scritch', { xNorm, yNorm });
  }
}
scritchPad.addEventListener('pointerdown', (ev) => {
  scritching = true;
  scritchPad.setPointerCapture?.(ev.pointerId);
  sendScritch(ev, true);
});
scritchPad.addEventListener('pointermove', (ev) => { if (scritching) sendScritch(ev, true); });
scritchPad.addEventListener('pointerup', (ev) => { scritching = false; sendScritch(ev, false); });
scritchPad.addEventListener('pointercancel', (ev) => { scritching = false; sendScritch(ev, false); });

// 💦 細霧花灑
mistBtn.addEventListener('pointerdown', () => {
  link.send(MSG_TYPE.MIST, { xNorm: 0.25 + Math.random() * 0.5, strength: 1.0 }, 'tank');
  mistBtn.classList.add('pulse');
  setTimeout(() => mistBtn.classList.remove('pulse'), 180);
  if (navigator.vibrate) navigator.vibrate([12, 20, 12]);
  jarAudio.play('mist');
  showFeedback('💦 噴出細霧花灑！鳥兒開始洗澎澎');
});

// 雙向回饋通知
function showFeedback(text) {
  feedbackPill.textContent = text;
  feedbackPill.classList.add('show');
  scene.setLabelInfo(null, text);
  clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => feedbackPill.classList.remove('show'), 2100);
}

link.on(MSG_TYPE.CHIRP, (data) => {
  if (navigator.vibrate) navigator.vibrate(12);
  jarAudio.play('chirp');
  showFeedback(`🦜 ${data.species || '鸚鵡'}${data.action || '很開心！'}`);
});

link.on(MSG_TYPE.BORB, (data) => {
  if (navigator.vibrate) navigator.vibrate([15, 25, 15]);
  jarAudio.play('borb');
  showFeedback(`🪶 ${data.species}被撓成一粒超圓毛球！`);
});

link.on(MSG_TYPE.PARTY, (data) => {
  jarAudio.play('celebrate');
  showFeedback(`🪩 ${data.dancers} 隻鸚鵡跟住 ${data.bpm} BPM 蹦迪中！`);
});

link.on('presence', (p) => {
  const tag = p.room ? `房號 ${p.room}` : '鳥舍';
  if (p.hasRemotePeer) {
    scene.setLabelInfo(`● 已連線 ${tag}`, isEmbedded ? '拖曳或拉滑桿倒零食' : '歪手機把堅果倒進去');
  } else if (p.room && (p.wsConnected || p.p2pState === 'connecting' || p.p2pReady)) {
    scene.setLabelInfo(`○ 尋找 ${tag}…`, '請確認電腦已開啟同房號鳥舍');
  } else if (!p.room && !isEmbedded) {
    scene.setLabelInfo('○ 尚未配對房號', '請在上方輸入 4 碼房號');
  } else {
    scene.setLabelInfo('○ 離線試玩', '歪斜或拖曳測試物理');
  }
});

let lastFrame = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  const timeSec = now / 1000;

  const tiltDeg = currentTool === 'jar' ? tiltInput.update(dt) : 0;
  const poured = physics.step(dt, tiltDeg);
  if (poured > 0) {
    pendingPourCount += poured;
    jarAudio.play('pour', {
      tiltDeg,
      fillRatio: physics.fillRatio,
      pitchScale: currentTreatId === 'walnut' ? 0.8 : (currentTreatId === 'millet' ? 1.18 : 1.0),
    });
  }

  if (pendingPourCount > 0 && now - lastSendTime >= JAR_CONFIG.sendIntervalMs) {
    const batch = pendingPourCount;
    pendingPourCount = 0;
    lastSendTime = now;
    link.send(MSG_TYPE.FEED, { count: batch, angleDeg: Math.round(tiltDeg), treatType: currentTreatId }, 'tank');
  }

  fillBar.style.width = `${Math.round(physics.fillRatio * 100)}%`;
  angleReadout.textContent = `${Math.round(tiltDeg)}°`;

  scene.render(physics, tiltDeg, timeSec);
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

initI18n();
