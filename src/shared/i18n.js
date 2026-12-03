// 中英文雙語切換引擎（Aviary）— 支援自動翻譯動態 DOM、3D 罐標籤與跨 iframe 即時同步

const STORAGE_KEY = 'pet-ecosystem-lang';
const origTextMap = new WeakMap();
const origAttrMap = new WeakMap();
const appliedTextMap = new WeakMap();

const EXACT_MAP = {
  '鸚鵡鳥舍 Aviary · 跨屏互動生態': 'Interactive Parrot Aviary',
  '3D 流光養鳥道具箱 · 3D Parrot Toolbox': '3D Parrot Toolbox · Aviary',
  '單機模式': 'Solo Mode',
  '單機試玩中': 'Solo Mode',
  '內嵌 3D 道具箱已連動': 'Inline 3D Box Linked',
  '☀️ 日間樹冠': '☀️ Day Canopy',
  '🌿 熱帶樹冠': '🌿 Canopy',
  '🌅 澳洲晨曦': '🌅 Outback',
  '☀️ 日間': '☀️ Day',
  '🌙 夜間眠木': '🌙 Night',
  '寬屏全景': 'Widescreen',
  '迷你畫框': 'Mini Frame',
  '全息鏡像': 'Holo Mirror',
  '🔔 搖鈴節拍': '🔔 Ring Bell',
  '💦 細霧洗澎澎': '💦 Bath Mist',
  '🌻 帶殼葵花籽': '🌻 Sunflower',
  '🌾 金黃小米穗': '🌾 Millet',
  '🍎 鮮果切塊': '🍎 Fresh Fruit',
  '🌰 帶殼核桃': '🌰 Walnut',
  '🌽 甜玉米粒': '🌽 Sweet Corn',
  '🦜 鸚鵡種類': '🦜 Parrots',
  '🔇 音效：關': '🔇 Sound: Off',
  '🔊 音效：開': '🔊 Sound: On',
  '🌰 內嵌 3D 道具箱': '🌰 3D Toolbox',
  '📱 手機配對': '📱 Phone QR',
  '全息倒像模式：放上透明壓克力三角錐即可看到懸浮流光鸚鵡': 'Holo Mirror Mode: place a clear acrylic pyramid to view floating parrots',
  '🦜 鸚鵡鳥舍圖鑑與編組': '🦜 Parrot Species & Flock',
  '自由增減 9 種流光鸚鵡（最多 12 隻），即時飛進鳥舍互動': 'Add or remove 9 parrot species (max 12) live',
  '🎭 人氣混養團': '🎭 Favorite Mix',
  '🪩 蹦迪派對': '🪩 Party Flock',
  '💕 療癒毛球屋': '💕 Borb Cuddles',
  '👑 霸氣大中鸚': '👑 Big Parrots',
  '🌰 3D 養鳥道具箱（即時連動）': '🌰 3D Parrot Toolbox (Live)',
  '點鳥舍灑零食 · 滑鼠在鳥頭輕掃可撓頭變毛球 · 連點頂部銅鈴或按空白鍵帶動蹦迪！': 'Click to drop treats · Brush over heads for scritches · Tap bell or Spacebar for BPM dance!',
  '📱 手機掃碼開啟 3D 養鳥道具箱': '📱 Scan QR for 3D Parrot Toolbox',
  '目前鳥舍房號': 'Aviary Room Code',
  '換新房號': 'New Room',
  '複製連結': 'Copy Link',
  '切換 HTTPS / HTTP': 'Switch HTTPS / HTTP',
  '切換 HTTPS': 'Switch HTTPS',
  '切換 HTTP': 'Switch HTTP',
  '新分頁開 3D 道具箱': 'Open 3D Box in Tab',
  '🧭 啟用陀螺儀': '🧭 Enable Gyro',
  '🧭 陀螺儀運作中': '🧭 Gyro Active',
  '輸入鳥舍 4 碼房號': 'Enter 4-char Room Code',
  '連線': 'Join',
  '開鳥舍 →': 'Open Aviary →',
  '等待節拍… 連按或搖手機！': 'Tap or shake to set BPM!',
  '按出節拍 / 搖晃手機': 'Tap Rhythm / Shake Phone',
  '玄鳳、葵花、凱克會跟住你的節奏開冠毛蹦迪！': 'Cockatiels, Cockatoos & Caiques dance to your beat!',
  '在這裡輕輕滑動手指「幫鸚鵡撓頭」': 'Rub softly here to scritch your parrots',
  '掃到棲木上的鳥頭，牠會瞇眼蓬成一粒超圓毛球！': 'Brush over a perched head to puff them into a round borb!',
  '按壓噴出細霧花灑': 'Press for Fine Bath Mist',
  '小太陽與同伴最愛張開雙翼洗澎澎！': 'Conures & friends love opening wings for a mist bath!',
  '歪斜手機或左右拖曳罐子倒堅果（立起自動補滿）': 'Tilt phone or drag jar to pour treats (upright to refill)',
  '◀ 左倒': '◀ Left',
  '右倒 ▶': 'Right ▶',
  '🌻 葵花籽': '🌻 Seeds',
  '🌾 小米穗': '🌾 Millet',
  '🍎 鮮果丁': '🍎 Fruit',
  '🌰 大核桃': '🌰 Walnut',
  '🌽 甜玉米': '🌽 Corn',
  '🌰 堅果罐': '🌰 Treat Jar',
  '🔔 搖鈴': '🔔 Bell',
  '🪶 撓頭': '🪶 Scritch',
  '💦 洗澎澎': '💦 Bath Mist',
  '連線中…': 'Connecting…',
  '歪斜手機把堅果倒進鳥舍': 'Tilt phone to pour treats',
  '拖曳或拉滑桿倒零食': 'Drag or slide to pour treats',
  '歪手機把堅果倒進去': 'Tilt phone to pour treats',
  '歪斜或拖曳測試物理': 'Tilt or drag to test physics',
  '○ 尚未配對房號': '○ No Room Paired',
  '請在上方輸入 4 碼房號': 'Enter 4-char room code above',
  '○ 離線試玩': '○ Offline Demo',
  '請確認電腦已開鸚鵡鳥舍': 'Make sure aviary is open on PC',
  '請確認電腦已開啟同房號鳥舍': 'Ensure PC aviary uses same room code',
  '葵花籽': 'Seeds',
  '小米穗': 'Millet',
  '鮮果丁': 'Fruit',
  '大核桃': 'Walnut',
  '甜玉米': 'Corn',
  '帶殼葵花籽': 'Sunflower Seeds',
  '金黃小米穗': 'Millet Spray',
  '鮮果切塊': 'Fresh Fruit',
  '帶殼核桃': 'Whole Walnut',
  '甜玉米粒': 'Sweet Corn',
  '玄鳳鸚鵡': 'Cockatiel',
  '和尚鸚鵡': 'Quaker Parrot',
  '凱克鸚鵡': 'Caique',
  '小太陽鸚鵡': 'Green-Cheek Conure',
  '虎皮鸚鵡': 'Budgie',
  '葵花鳳頭': 'Cockatoo',
  '琉璃金剛': 'Blue & Gold Macaw',
  '牡丹鸚鵡': 'Lovebird',
  '非洲灰鸚鵡': 'African Grey',
  '口哨羽冠': 'Whistler',
  '撒嬌發抖': 'Quaking',
  '袋鼠彈跳': 'Hopper',
  '毛球愛洗澡': 'Borb & Bath',
  '群居理毛': 'Social',
  '開冠蹦迪': 'Headbanger',
  '長尾抓核桃': 'Foot-Hold',
  '貼貼互餵': 'Snuggler',
  '學舌紅尾': 'Mimic',
  '關閉': 'Close',
  '點擊複製手機配對連結': 'Click to copy phone link',
  '連續節奏點擊可帶動全場蹦迪！': 'Tap rhythmically to start a party dance!',
  '零食存量': 'Treat level',
  '傾斜角度': 'Tilt angle',
  '3D 鸚鵡道具箱': '3D Parrot Toolbox',
  'Cloudflare Workers 全球即時連線': 'Cloudflare Workers Live Relay',
  'GitHub Pages 純靜態 P2P': 'GitHub Pages Static P2P',
  '本機區網 HTTPS': 'Local LAN HTTPS',
  '本機區網 HTTP': 'Local LAN HTTP',
  '：正式 HTTPS，手機掃碼就能歪罐倒堅果、搖鈴蹦迪、撓頭摸摸與噴霧！': ': Trusted HTTPS — scan to pour treats, ring the bell, scritch parrots & mist!',
  '：正式 HTTPS，不同 Wi-Fi 的朋友也能掃碼一起嚕鳥餵瓜子！': ': Trusted HTTPS — friends on any network can scan and play with the flock together!',
  '：確保手機與電腦連同一 Wi-Fi；首次開啟點「進階 → 繼續前往」即可用陀螺儀與搖一搖。': ': Connect phone & PC to same Wi-Fi; tap Advanced → Proceed to enable gyro & shake.',
  '：免憑證確認，支援手指拖曳倒堅果與點按搖鈴。': ': No cert prompt; supports drag pouring & bell tapping.',
};

const PHRASE_RULES = [
  [/^房號\s+(.+)$/, 'Room $1'],
  [/^● 已連線\s+房號\s+(.+)$/, '● Connected Room $1'],
  [/^● 已連線\s+(.+)$/, '● Connected $1'],
  [/^○ 尋找\s+房號\s+(.+)…$/, '○ Finding Room $1…'],
  [/^○ 連線房號\s+(.+)…$/, '○ Joining Room $1…'],
  [/^🪩 派對 (\d+) BPM$/, '🪩 Party $1 BPM'],
  [/已連線 (\d+) 台手機 \((.+)\)/, 'Connected $1 Phone ($2)'],
  [/待命 (.+) · 房號 (.+)/, 'Ready $1 · Room $2'],
  [/CF 全球即時/, 'CF Live'],
  [/區網/, 'LAN'],
  [/鸚鵡 (\d+) · 零食 (\d+) · 嗑食 (\d+)( · 🪩 蹦迪中)?/, (_, a, b, c, d) => `Parrots ${a} · Treats ${b} · Eaten ${c}${d ? ' · 🪩 Dancing' : ''}`],
  [/已切換零食：/, 'Treat: '],
  [/飛進來一隻 (.+)！/, '$1 flew in!'],
  [/已切換：熱帶樹冠鳥舍/, 'Theme: Tropical Canopy'],
  [/已切換：澳洲草原晨曦/, 'Theme: Outback Sunrise'],
  [/關燈囉～鸚鵡飛上高枝單腳縮毛打瞌睡/, 'Lights out! Parrots tuck up on high perches to sleep'],
  [/天亮了！鳥兒們醒來活動/, 'Good morning! The flock is awake'],
  [/叮噹！偵測節拍 (\d+) BPM — 全場開冠毛蹦迪中！/, 'Ding! $1 BPM — Party Parrot mode!'],
  [/叮噹！繼續連拍或搖晃偵測 BPM/, 'Ding! Keep tapping or shaking for BPM'],
  [/節拍：(\d+) BPM（全場蹦迪中！）/, 'Beat: $1 BPM (Party Mode!)'],
  [/(\d+) 隻鸚鵡跟住 (\d+) BPM 蹦迪中！/, '$1 parrots dancing at $2 BPM!'],
  [/被撓得好舒服，蓬成一粒毛球了！/, ' puffed into a happy round borb!'],
  [/被撓成一粒超圓毛球！/, ' puffed into a round borb!'],
  [/噴出細緻微光水霧！小太陽與同伴開始洗澎澎/, 'Misting! Conures & friends start bath dancing'],
  [/噴出細霧花灑！鳥兒開始洗澎澎/, 'Fine mist! Parrots are bath dancing'],
  [/細霧花灑開啟，鸚鵡們張翼洗澎澎！/, 'Bath mist on! Parrots spread wings to bathe'],
  [/單腳抓起(.+)咔嚓啃食！/, ' foot-holds and cracks $1!'],
  [/咔嚓嗑開(.+)/, ' cracked open $1'],
  [/津津有味吃掉(.+)/, ' munched on $1'],
  [/在浴盆開心洗澎澎！/, ' is splashing in the bath!'],
  [/飛進鳥舍了！/, ' joined the aviary!'],
  [/已切換到新房間：/, 'Switched to room: '],
  [/已複製手機連結！/, 'Phone link copied!'],
  [/已複製房號 (\S+) 手機連結！/, 'Room $1 link copied!'],
  [/陀螺儀＋搖一搖已啟用！歪手機倒堅果、搖手機搖銅鈴/, 'Gyro + Shake active! Tilt to pour, shake for bell'],
  [/帶殼葵花籽/g, 'Sunflower Seeds'],
  [/金黃小米穗/g, 'Millet Spray'],
  [/鮮果切塊/g, 'Fresh Fruit'],
  [/帶殼核桃/g, 'Whole Walnut'],
  [/甜玉米粒/g, 'Sweet Corn'],
  [/葵花籽/g, 'Seeds'],
  [/小米穗/g, 'Millet'],
  [/鮮果丁/g, 'Fruit'],
  [/大核桃/g, 'Walnut'],
  [/甜玉米/g, 'Corn'],
  [/玄鳳鸚鵡/g, 'Cockatiel'],
  [/和尚鸚鵡/g, 'Quaker'],
  [/凱克鸚鵡/g, 'Caique'],
  [/小太陽鸚鵡/g, 'Conure'],
  [/虎皮鸚鵡/g, 'Budgie'],
  [/葵花鳳頭/g, 'Cockatoo'],
  [/琉璃金剛/g, 'Macaw'],
  [/牡丹鸚鵡/g, 'Lovebird'],
  [/非洲灰鸚鵡/g, 'African Grey'],
];

let currentLang = detectInitialLang();
let isApplying = false;
let observer = null;

function detectInitialLang() {
  try {
    const p = new URLSearchParams(window.location.search).get('lang');
    if (p === 'en' || p === 'zh') {
      localStorage.setItem(STORAGE_KEY, p);
      return p;
    }
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'zh') return saved;
  } catch {}
  return 'zh';
}

export function getLang() {
  return currentLang;
}

export function translateText(raw) {
  if (currentLang === 'zh' || !raw) return raw;
  const trimmed = raw.trim();
  if (!trimmed) return raw;
  if (EXACT_MAP[trimmed]) return raw.replace(trimmed, EXACT_MAP[trimmed]);
  let out = raw;
  for (const [re, rep] of PHRASE_RULES) {
    out = out.replace(re, rep);
  }
  return out;
}

function isInsideSkipped(node) {
  let el = node.nodeType === 1 ? node : node.parentElement;
  while (el) {
    if (el.dataset?.noI18n === '1' || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') return true;
    el = el.parentElement;
  }
  return false;
}

function applyNode(node) {
  if (isInsideSkipped(node)) return;
  if (node.nodeType === 3) {
    const val = node.nodeValue;
    if (!val || !val.trim()) return;
    if (!origTextMap.has(node)) origTextMap.set(node, val);
    const base = origTextMap.get(node);
    const target = currentLang === 'en' ? translateText(base) : base;
    if (node.nodeValue !== target) {
      node.nodeValue = target;
      appliedTextMap.set(node, target);
    }
  } else if (node.nodeType === 1) {
    for (const attr of ['placeholder', 'title']) {
      if (node.hasAttribute(attr)) {
        let store = origAttrMap.get(node);
        if (!store) { store = {}; origAttrMap.set(node, store); }
        if (!(attr in store)) store[attr] = node.getAttribute(attr);
        const base = store[attr];
        const target = currentLang === 'en' ? translateText(base) : base;
        if (node.getAttribute(attr) !== target) node.setAttribute(attr, target);
      }
    }
    for (const child of node.childNodes) applyNode(child);
  }
}

let origDocTitle = '';
function applyAll() {
  isApplying = true;
  try {
    if (!origDocTitle) origDocTitle = document.title;
    document.title = currentLang === 'en' ? translateText(origDocTitle) : origDocTitle;
    document.documentElement.lang = currentLang === 'en' ? 'en' : 'zh-Hant';
    if (document.body) applyNode(document.body);
    const btn = document.getElementById('btn-lang');
    if (btn) btn.textContent = currentLang === 'zh' ? '🌐 EN' : '🌐 中文';
  } finally {
    // 清除本次翻譯自己觸發的 Mutation 記錄，避免異步回呼覆寫原本的中文快取！
    if (observer) observer.takeRecords();
    isApplying = false;
  }
}

export function setLang(lang, broadcast = true) {
  const next = lang === 'en' ? 'en' : 'zh';
  currentLang = next;
  try { localStorage.setItem(STORAGE_KEY, next); } catch {}
  applyAll();
  window.dispatchEvent(new CustomEvent('i18n:change', { detail: { lang: next } }));
  if (broadcast) {
    document.querySelectorAll('iframe').forEach((f) => {
      try { f.contentWindow?.postMessage({ type: 'set-lang', lang: next }, '*'); } catch {}
    });
  }
}

export function toggleLang() {
  setLang(currentLang === 'zh' ? 'en' : 'zh');
}

export function initI18n() {
  const btn = document.getElementById('btn-lang');
  if (btn) {
    btn.dataset.noI18n = '1';
    btn.addEventListener('click', () => toggleLang());
  }

  applyAll();

  if (!observer && document.body) {
    observer = new MutationObserver((mutations) => {
      if (isApplying) return;
      isApplying = true;
      try {
        for (const m of mutations) {
          if (m.type === 'characterData') {
            if (!isInsideSkipped(m.target)) {
              const cur = m.target.nodeValue;
              // 忽略由本模組寫入的翻譯字串，只在應用程式寫入新中文時更新原文快取
              if (appliedTextMap.get(m.target) === cur) continue;
              origTextMap.set(m.target, cur);
              if (currentLang === 'en') applyNode(m.target);
            }
          } else if (m.type === 'childList') {
            for (const n of m.addedNodes) {
              if (!isInsideSkipped(n)) {
                if (n.nodeType === 3) {
                  if (appliedTextMap.get(n) !== n.nodeValue) origTextMap.set(n, n.nodeValue);
                }
                if (currentLang === 'en') applyNode(n);
              }
            }
          }
        }
      } finally {
        observer.takeRecords();
        isApplying = false;
      }
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  window.addEventListener('message', (ev) => {
    if (ev.data?.type === 'set-lang' && (ev.data.lang === 'en' || ev.data.lang === 'zh')) {
      if (ev.data.lang !== currentLang) setLang(ev.data.lang, false);
    }
  });

  window.addEventListener('storage', (ev) => {
    if (ev.key === STORAGE_KEY && (ev.newValue === 'en' || ev.newValue === 'zh')) {
      if (ev.newValue !== currentLang) setLang(ev.newValue, false);
    }
  });
}
