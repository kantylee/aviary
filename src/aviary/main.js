// 鸚鵡鳥舍主程式（寬屏 1:1 全景樹冠／澳洲晨曦、9 種真實習性鸚鵡、
// 逗鳥銅鈴 BPM 節拍蹦迪、滑鼠／手機撓頭變毛球、細霧洗澎澎、3D 堅果種子罐）

import { AVIARY_CONFIG, TREAT_TYPES, TREAT_TYPE_ORDER } from '../shared/config.js';
import { initI18n } from '../shared/i18n.js';
import { AviaryLink } from '../shared/link.js';
import { MSG_TYPE, generateRoomCode, getOrCreateRoomCode } from '../shared/protocol.js';
import { renderQRToCanvas } from '../shared/qrcode.js';
import { AviaryAudio } from './audio.js';
import { AviaryFlock } from './flock.js';
import { AviaryHabitat } from './habitat.js';
import { PARROT_SPECIES } from './species.js';
import { TreatSystem } from './treats.js';

const canvas = document.getElementById('aviary-canvas');
const ctx = canvas.getContext('2d');
const stageWrap = document.getElementById('stage-wrap');
const connBadge = document.getElementById('conn-badge');
const roomPill = document.getElementById('room-pill');
const statusBadge = document.getElementById('status-badge');
const statsLine = document.getElementById('stats-line');
const toastEl = document.getElementById('toast');

const modeButtons = document.querySelectorAll('.seg-btn');
const btnTheme = document.getElementById('btn-theme');
const btnNight = document.getElementById('btn-night');
const btnBell = document.getElementById('btn-bell');
const btnMist = document.getElementById('btn-mist');
const btnTreatType = document.getElementById('btn-treat-type');
const btnSpecies = document.getElementById('btn-species');
const btnSound = document.getElementById('btn-sound');
const btnInlineJar = document.getElementById('btn-inline-jar');
const btnQr = document.getElementById('btn-qr');

const speciesPanel = document.getElementById('species-panel');
const speciesListEl = document.getElementById('species-list');
const btnCloseSpecies = document.getElementById('btn-close-species');
const presetButtons = document.querySelectorAll('.preset-btn');

const inlineDrawer = document.getElementById('inline-jar-drawer');
const inlineIframe = document.getElementById('inline-jar-iframe');
const btnCloseDrawer = document.getElementById('btn-close-drawer');

const qrModal = document.getElementById('qr-modal');
const qrCanvas = document.getElementById('qr-canvas');
const qrUrlText = document.getElementById('qr-url-text');
const qrHint = document.getElementById('qr-hint');
const qrRoomCodeEl = document.getElementById('qr-room-code');
const qrModeToggle = document.getElementById('btn-qr-mode');
const linkOpenJar = document.getElementById('link-open-jar');
const btnCopyUrl = document.getElementById('btn-copy-url');
const btnNewRoom = document.getElementById('btn-new-room');
const btnCloseQr = document.getElementById('btn-close-qr');

let viewMode = 'wide';
let treatIdx = 0;
let roomCode = getOrCreateRoomCode('tank');
let localServerInfo = null;
let qrUseHttps = true;
let currentShareUrl = '';
let toastTimer = null;

// 連擊銅鈴 BPM 節拍器狀態
const tapTimes = [];

const audio = new AviaryAudio();
const habitat = new AviaryHabitat();
const treats = new TreatSystem();

function showToast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2300);
}

const link = new AviaryLink('tank', { room: roomCode });

const flock = new AviaryFlock(habitat, treats, {
  onChirp: (info) => {
    audio.playChirp(info.pitch || 1.0);
    link.send(MSG_TYPE.CHIRP, info, 'jar');
  },
  onBorb: (info) => {
    audio.playHappyCoo();
    showToast(`🪶 ${info.species}被撓得好舒服，蓬成一粒毛球了！`);
    link.send(MSG_TYPE.BORB, info, 'jar');
  },
  onParty: (info) => {
    link.send(MSG_TYPE.PARTY, info, 'jar');
  },
  onCrack: (heavy) => {
    audio.playCrack(heavy);
  },
  onWhistle: () => {
    setTimeout(() => audio.playCockatielWhistle(), 160);
  },
});

function syncRoomUI() {
  roomPill.textContent = `房號 ${roomCode}`;
  qrRoomCodeEl.textContent = roomCode;
  linkOpenJar.href = `./jar.html?room=${encodeURIComponent(roomCode)}`;
}
syncRoomUI();

function syncStatusBadge() {
  if (habitat.isNight) {
    statusBadge.textContent = '🌙 夜間眠木';
  } else if (habitat.partyTimer > 0) {
    statusBadge.textContent = `🪩 派對 ${Math.round(habitat.partyBpm)} BPM`;
  } else {
    statusBadge.textContent = habitat.theme === 'outback' ? '🌅 澳洲晨曦' : '🌿 熱帶樹冠';
  }
}

// ---------- 遠端手機道具箱訊號 ----------
link.on(MSG_TYPE.FEED, (data) => {
  const count = Math.max(1, Math.min(12, Number(data?.count) || 1));
  const angle = Number(data?.angleDeg) || 0;
  const treatId = data?.treatType || TREAT_TYPE_ORDER[treatIdx];
  const dropX = habitat.w * 0.5 + Math.max(-1, Math.min(1, angle / 75)) * (habitat.w * 0.34);
  treats.spawn(dropX, count, treatId, habitat);
  audio.playDrop();
});

link.on(MSG_TYPE.BELL, (data) => {
  const bpm = Number(data?.bpm) || null;
  const intensity = Number(data?.intensity) || 1.0;
  triggerBell(bpm, intensity);
});

link.on(MSG_TYPE.SCRITCH, (data) => {
  const active = Boolean(data?.active);
  const x = Math.max(0, Math.min(1, Number(data?.xNorm ?? 0.5))) * habitat.w;
  const y = Math.max(0, Math.min(1, Number(data?.yNorm ?? 0.5))) * habitat.h;
  const hit = flock.handleScritch(x, y, active);
  if (hit) audio.playHappyCoo();
});

link.on(MSG_TYPE.MIST, (data) => {
  const xNorm = Number(data?.xNorm ?? 0.5);
  const strength = Number(data?.strength ?? 1.0);
  habitat.sprayMist(xNorm, strength);
  flock.onMistSprayed();
  audio.playMist();
  showToast('💦 細霧花灑開啟，鸚鵡們張翼洗澎澎！');
});

link.on('presence', (p) => {
  const viaTag = p.transport === 'cf-ws' ? 'CF 全球即時' : (p.transport === 'sse' ? '區網' : 'P2P');
  if (p.remoteCount > 0) {
    connBadge.textContent = `已連線 ${p.remoteCount} 台手機 (${viaTag})`;
    connBadge.classList.add('online');
  } else if (p.hasLocalPeer) {
    connBadge.textContent = '內嵌 3D 道具箱已連動';
    connBadge.classList.add('online');
  } else if (p.wsConnected || p.p2pReady) {
    connBadge.textContent = `待命 ${viaTag} · 房號 ${p.room}`;
    connBadge.classList.remove('online');
  } else {
    connBadge.textContent = '單機試玩中';
    connBadge.classList.remove('online');
  }
});

// ---------- 頂部控制列 ----------
function triggerBell(explicitBpm = null, intensity = 1.0) {
  let bpm = explicitBpm;
  if (!bpm) {
    const now = performance.now();
    tapTimes.push(now);
    while (tapTimes.length > 6) tapTimes.shift();
    while (tapTimes.length > 1 && now - tapTimes[0] > 3200) tapTimes.shift();
    if (tapTimes.length >= 2) {
      let sum = 0;
      for (let i = 1; i < tapTimes.length; i++) sum += tapTimes[i] - tapTimes[i - 1];
      const avgMs = sum / (tapTimes.length - 1);
      bpm = Math.max(70, Math.min(180, Math.round(60000 / avgMs)));
    }
  }

  habitat.ringBell(bpm, intensity);
  flock.onBellRung(bpm || 120, intensity);
  audio.playBell(intensity);
  btnBell.classList.add('ringing');
  setTimeout(() => btnBell.classList.remove('ringing'), 140);
  if (bpm) {
    showToast(`🔔 叮噹！偵測節拍 ${bpm} BPM — 全場開冠毛蹦迪中！`);
  }
}

modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    viewMode = btn.dataset.mode;
    modeButtons.forEach((b) => b.classList.toggle('active', b === btn));
    stageWrap.classList.remove('mode-wide', 'mode-mini', 'mode-holo');
    stageWrap.classList.add(`mode-${viewMode}`);
    resizeCanvas();
  });
});

btnTheme.addEventListener('click', () => {
  const next = habitat.theme === 'canopy' ? 'outback' : 'canopy';
  habitat.setTheme(next);
  btnTheme.textContent = next === 'canopy' ? '🌿 熱帶樹冠' : '🌅 澳洲晨曦';
  syncStatusBadge();
  showToast(next === 'canopy' ? '🌿 已切換：熱帶樹冠鳥舍' : '🌅 已切換：澳洲草原晨曦');
});

btnNight.addEventListener('click', () => {
  habitat.setNight(!habitat.isNight);
  btnNight.textContent = habitat.isNight ? '🌙 夜間眠木' : '☀️ 日間';
  btnNight.classList.toggle('night-on', habitat.isNight);
  syncStatusBadge();
  showToast(habitat.isNight ? '🌙 關燈囉～鸚鵡飛上高枝單腳縮毛打瞌睡' : '☀️ 天亮了！鳥兒們醒來活動');
});

btnBell.addEventListener('click', () => triggerBell(null, 1.0));

btnMist.addEventListener('click', () => {
  habitat.sprayMist(0.25 + Math.random() * 0.5, 1.0);
  flock.onMistSprayed();
  audio.playMist();
  showToast('💦 噴出細緻微光水霧！小太陽與同伴開始洗澎澎');
});

btnTreatType.addEventListener('click', () => {
  treatIdx = (treatIdx + 1) % TREAT_TYPE_ORDER.length;
  const t = TREAT_TYPES[TREAT_TYPE_ORDER[treatIdx]];
  btnTreatType.textContent = `${t.icon} ${t.name}`;
  showToast(`已切換零食：${t.icon} ${t.name}`);
});

btnSound.addEventListener('click', () => {
  const on = audio.toggle();
  btnSound.textContent = on ? '🔊 音效：開' : '🔇 音效：關';
  btnSound.classList.toggle('active', on);
});

// 空白鍵也能輕鬆敲節拍搖鈴！
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && e.target === document.body) {
    e.preventDefault();
    triggerBell(null, 1.0);
  }
});

// 內嵌 3D 道具箱
let drawerOpen = false;
function toggleInlineDrawer(force) {
  drawerOpen = force !== undefined ? force : !drawerOpen;
  inlineDrawer.classList.toggle('open', drawerOpen);
  btnInlineJar.classList.toggle('active', drawerOpen);
  if (drawerOpen) {
    const targetSrc = `./jar.html?embedded=1&room=${encodeURIComponent(roomCode)}`;
    if (!inlineIframe.src || !inlineIframe.src.includes(`room=${roomCode}`)) {
      inlineIframe.src = targetSrc;
    }
  }
}
btnInlineJar.addEventListener('click', () => toggleInlineDrawer());
btnCloseDrawer.addEventListener('click', () => toggleInlineDrawer(false));

// ---------- 🦜 9 種鸚鵡圖鑑與快速編組 ----------
const PRESETS = {
  classic: {
    label: '🎭 人氣混養團（玄鳳＋和尚＋凱克＋小太陽＋虎皮＋葵花）',
    theme: 'canopy',
    ids: ['cockatiel', 'quaker', 'caique', 'conure', 'budgie', 'cockatoo'],
  },
  party: {
    label: '🪩 搖滾蹦迪派對（連按空白鍵或搖鈴睇佢哋齊齊甩頭！）',
    theme: 'outback',
    ids: ['cockatoo', 'cockatoo', 'cockatiel', 'cockatiel', 'caique', 'grey'],
  },
  borb: {
    label: '💕 療癒毛球屋（滑鼠掃過鳥頭撓頭變大毛球！）',
    theme: 'canopy',
    ids: ['conure', 'conure', 'lovebird', 'lovebird', 'quaker', 'budgie'],
  },
  giants: {
    label: '👑 霸氣大中鸚（投帶殼核桃睇單腳抓堅果！）',
    theme: 'outback',
    ids: ['macaw', 'macaw', 'cockatoo', 'grey', 'caique', 'quaker'],
  },
};

const speciesRowRefs = new Map();
let speciesPanelOpen = false;

function buildSpeciesPanel() {
  speciesListEl.innerHTML = '';
  speciesRowRefs.clear();

  for (const s of PARROT_SPECIES) {
    const row = document.createElement('div');
    row.className = 'species-row';

    const meta = document.createElement('div');
    meta.className = 'species-meta';

    const swatch = document.createElement('span');
    swatch.className = 'species-swatch';
    swatch.style.background = s.palette.core;
    swatch.style.boxShadow = `0 0 8px ${s.palette.core}`;

    const name = document.createElement('span');
    name.className = 'species-name';
    name.textContent = s.name;

    if (s.tag) {
      const tag = document.createElement('span');
      tag.className = 'species-tag';
      tag.textContent = s.tag;
      name.appendChild(tag);
    }
    meta.append(swatch, name);

    const stepper = document.createElement('div');
    stepper.className = 'species-stepper';

    const btnMinus = document.createElement('button');
    btnMinus.className = 'step-btn';
    btnMinus.textContent = '−';

    const countEl = document.createElement('span');
    countEl.className = 'step-count';
    countEl.textContent = '0';

    const btnPlus = document.createElement('button');
    btnPlus.className = 'step-btn';
    btnPlus.textContent = '+';

    btnMinus.addEventListener('click', () => {
      if (flock.removeSpecies(s.id)) refreshSpeciesCounts();
    });

    btnPlus.addEventListener('click', () => {
      const res = flock.addSpecies(s.id);
      if (!res.ok) { showToast(`⚠️ ${res.reason}`); return; }
      showToast(`🦜 飛進來一隻 ${s.name}！`);
      refreshSpeciesCounts();
    });

    stepper.append(btnMinus, countEl, btnPlus);
    row.append(meta, stepper);
    speciesListEl.appendChild(row);
    speciesRowRefs.set(s.id, { row, countEl, btnMinus });
  }
  refreshSpeciesCounts();
}

function refreshSpeciesCounts() {
  const counts = flock.getSpeciesCounts();
  for (const [id, ref] of speciesRowRefs.entries()) {
    const n = counts[id] || 0;
    ref.countEl.textContent = String(n);
    ref.row.classList.toggle('present', n > 0);
    ref.btnMinus.disabled = n === 0;
  }
}

function toggleSpeciesPanel(force) {
  speciesPanelOpen = force !== undefined ? force : !speciesPanelOpen;
  speciesPanel.classList.toggle('open', speciesPanelOpen);
  btnSpecies.classList.toggle('active', speciesPanelOpen);
  if (speciesPanelOpen) refreshSpeciesCounts();
}

btnSpecies.addEventListener('click', () => toggleSpeciesPanel());
btnCloseSpecies.addEventListener('click', () => toggleSpeciesPanel(false));

presetButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const p = PRESETS[btn.dataset.preset];
    if (!p) return;
    habitat.setTheme(p.theme);
    btnTheme.textContent = p.theme === 'canopy' ? '🌿 熱帶樹冠' : '🌅 澳洲晨曦';
    flock.applyPreset(p.ids);
    refreshSpeciesCounts();
    syncStatusBadge();
    showToast(p.label);
  });
});

buildSpeciesPanel();

// ---------- QR Code 手機配對 ----------
function isLocalHostname(host) {
  return host === 'localhost' || host === '127.0.0.1';
}

async function probeLocalServerInfo() {
  if (!isLocalHostname(window.location.hostname)) return null;
  try {
    const res = await fetch('/api/info', { cache: 'no-store' });
    if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
      return await res.json();
    }
  } catch {}
  return null;
}

function buildJarShareUrl() {
  if (localServerInfo && localServerInfo.lanIp && isLocalHostname(window.location.hostname)) {
    const useHttps = qrUseHttps && localServerInfo.httpsEnabled && localServerInfo.httpsPort;
    const proto = useHttps ? 'https' : 'http';
    const port = useHttps ? localServerInfo.httpsPort : localServerInfo.httpPort;
    return `${proto}://${localServerInfo.lanIp}:${port}/jar.html?room=${encodeURIComponent(roomCode)}`;
  }
  const url = new URL('./jar.html', window.location.href);
  url.search = `?room=${encodeURIComponent(roomCode)}`;
  return url.href;
}

function updateQrModal() {
  currentShareUrl = buildJarShareUrl();
  qrUrlText.textContent = currentShareUrl;

  if (localServerInfo && isLocalHostname(window.location.hostname)) {
    const useHttps = qrUseHttps && localServerInfo.httpsEnabled && localServerInfo.httpsPort;
    qrHint.innerHTML = useHttps
      ? '🏠 <strong>本機區網 HTTPS</strong>：確保手機與電腦連同一 Wi-Fi；首次開啟點「進階 → 繼續前往」即可用陀螺儀與搖一搖。'
      : '⚡ <strong>本機區網 HTTP</strong>：免憑證確認，支援手指拖曳倒堅果與點按搖鈴。';
    qrModeToggle.textContent = useHttps ? '切換 HTTP' : '切換 HTTPS';
    qrModeToggle.style.display = localServerInfo.httpsEnabled ? '' : 'none';
  } else if (link.transport === 'cf-ws') {
    qrHint.innerHTML = '⚡ <strong>Cloudflare Workers 全球即時連線</strong>：正式 HTTPS，手機掃碼就能歪罐倒堅果、搖鈴蹦迪、撓頭摸摸與噴霧！';
    qrModeToggle.style.display = 'none';
  } else {
    qrHint.innerHTML = '🌐 <strong>GitHub Pages 純靜態 P2P</strong>：正式 HTTPS，不同 Wi-Fi 的朋友也能掃碼一起嚕鳥餵瓜子！';
    qrModeToggle.style.display = 'none';
  }

  try {
    renderQRToCanvas(qrCanvas, currentShareUrl, { dark: '#04120c', light: '#f5fff9', pixelSize: 210 });
  } catch (err) {
    console.error('QR render failed:', err);
  }
}

async function openQrModal() {
  localServerInfo = await probeLocalServerInfo();
  qrUseHttps = Boolean(localServerInfo?.httpsEnabled);
  updateQrModal();
  qrModal.classList.add('open');
}

btnQr.addEventListener('click', openQrModal);
roomPill.addEventListener('click', async () => {
  localServerInfo = await probeLocalServerInfo();
  const url = buildJarShareUrl();
  try {
    await navigator.clipboard.writeText(url);
    showToast(`📋 已複製房號 ${roomCode} 手機連結！`);
  } catch { openQrModal(); }
});
btnCopyUrl.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(currentShareUrl); showToast('📋 已複製手機連結！'); }
  catch { showToast('請手動複製上方網址'); }
});
btnNewRoom.addEventListener('click', () => {
  roomCode = generateRoomCode(4);
  try {
    sessionStorage.setItem('aviary-room', roomCode);
    const url = new URL(window.location.href);
    url.searchParams.set('room', roomCode);
    window.history.replaceState({}, '', url.toString());
  } catch {}
  syncRoomUI();
  link.setRoom(roomCode);
  if (drawerOpen) inlineIframe.src = `./jar.html?embedded=1&room=${encodeURIComponent(roomCode)}`;
  updateQrModal();
  showToast(`🎲 已切換到新房間：${roomCode}`);
});
qrModeToggle.addEventListener('click', () => { qrUseHttps = !qrUseHttps; updateQrModal(); });
btnCloseQr.addEventListener('click', () => qrModal.classList.remove('open'));
qrModal.addEventListener('click', (e) => { if (e.target === qrModal) qrModal.classList.remove('open'); });

// ---------- 畫布直覺互動：點銅鈴搖鈴、滑鼠掃鳥頭自動撓頭變毛球、點空位灑零食 ----------
function getWorldCoords(ev) {
  const rect = canvas.getBoundingClientRect();
  let nx = (ev.clientX - rect.left) / rect.width;
  const ny = (ev.clientY - rect.top) / rect.height;
  if (viewMode === 'holo') nx = 1 - nx;
  return { x: nx * habitat.w, y: ny * habitat.h };
}

let scritchDragging = false;

canvas.addEventListener('pointerdown', (ev) => {
  const { x, y } = getWorldCoords(ev);
  if (habitat.isNearBell(x, y)) {
    triggerBell(null, 1.0);
    return;
  }
  // 若剛好點在停棲中的鸚鵡頭上 → 開始撓頭摸摸！
  if (flock.handleScritch(x, y, true)) {
    scritchDragging = true;
    audio.playHappyCoo();
    return;
  }
  // 否則投放目前選擇的鸚鵡零食
  treats.spawn(x, 3, TREAT_TYPE_ORDER[treatIdx], habitat);
  audio.playDrop();
});

canvas.addEventListener('pointermove', (ev) => {
  const { x, y } = getWorldCoords(ev);
  // 滑鼠輕輕掃過停棲中的鳥頭就會溫柔撓頭！
  const hit = flock.handleScritch(x, y, scritchDragging || ev.pointerType === 'mouse');
  if (hit && scritchDragging) {
    audio.playHappyCoo();
  } else if (!hit && !scritchDragging) {
    habitat.setScritch(x, y, false);
  }
});

canvas.addEventListener('pointerup', () => {
  scritchDragging = false;
  habitat.setScritch(0, 0, false);
});
canvas.addEventListener('pointerleave', () => {
  scritchDragging = false;
  habitat.setScritch(0, 0, false);
});
canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

// 1:1 等比例縮放（寬屏自動展開全景鳥舍，零拉伸！）
let renderScale = 1;
function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (viewMode === 'mini') {
    canvas.width = AVIARY_CONFIG.miniWidth;
    canvas.height = AVIARY_CONFIG.miniHeight;
    renderScale = AVIARY_CONFIG.miniWidth / AVIARY_CONFIG.refWidth;
    habitat.resize(AVIARY_CONFIG.refWidth, AVIARY_CONFIG.refHeight);
  } else {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width * dpr));
    const h = Math.max(240, Math.round(rect.height * dpr));
    canvas.width = w;
    canvas.height = h;
    renderScale = Math.min(h / AVIARY_CONFIG.refHeight, w / 460);
    habitat.resize(w / renderScale, h / renderScale);
  }
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

let lastTime = performance.now();
let fpsAcc = 0;
let fpsFrames = 0;
let currentFps = 60;
let statTimer = 0;

function tick(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const timeSec = now / 1000;

  fpsAcc += dt;
  fpsFrames++;
  if (fpsAcc >= 0.5) {
    currentFps = Math.round(fpsFrames / fpsAcc);
    fpsAcc = 0;
    fpsFrames = 0;
  }

  habitat.update(dt, timeSec);
  treats.update(dt, habitat);
  flock.update(dt, timeSec);

  ctx.save();
  if (viewMode === 'holo') {
    ctx.translate(canvas.width, 0);
    ctx.scale(-renderScale, renderScale);
  } else {
    ctx.scale(renderScale, renderScale);
  }

  habitat.drawBack(ctx, timeSec, viewMode === 'holo');
  treats.draw(ctx);
  flock.draw(ctx, timeSec);
  habitat.drawFront(ctx, timeSec);
  ctx.restore();

  statTimer += dt;
  if (statTimer >= 0.4) {
    statTimer = 0;
    const st = flock.getStats();
    syncStatusBadge();
    statsLine.textContent = `${currentFps} FPS · 鸚鵡 ${st.birds} · 零食 ${st.treatCount} · 嗑食 ${st.totalEaten}`
      + (st.dancing > 0 ? ` · 🪩 蹦迪中` : '');
    if (speciesPanelOpen) refreshSpeciesCounts();
  }

  requestAnimationFrame(tick);
}

requestAnimationFrame(tick);

initI18n();
