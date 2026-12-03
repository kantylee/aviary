// Neon Aviary 跨裝置通訊協議與房號工具

export const MSG_TYPE = {
  FEED: 'feed',         // 倒出堅果／種子／鮮果 ({ count, angleDeg, treatType })
  BELL: 'bell',         // 搖鈴／節拍敲擊 ({ bpm, intensity, xNorm })
  SCRITCH: 'scritch',   // 撓頭摸摸 ({ xNorm, yNorm, active })
  MIST: 'mist',         // 細霧花灑 ({ xNorm, strength })
  CHIRP: 'chirp',       // 鳥舍回饋：吃零食／唱歌／洗澎澎 ({ species, action })
  PARTY: 'party',       // 鳥舍回饋：全場跟住節拍蹦迪 ({ bpm, dancers })
  BORB: 'borb',         // 鳥舍回饋：被撓頭變毛球 ({ species })
};

const ROOM_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export function sanitizeRoomCode(raw) {
  if (!raw) return '';
  return String(raw).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export function generateRoomCode(len = 4) {
  let out = '';
  for (let i = 0; i < len; i++) {
    out += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
  }
  return out;
}

export function getOrCreateRoomCode(role) {
  const params = new URLSearchParams(window.location.search);
  const fromUrl = sanitizeRoomCode(params.get('room'));
  if (fromUrl) {
    try { sessionStorage.setItem('neon-aviary-room', fromUrl); } catch {}
    return fromUrl;
  }

  if (role === 'tank') {
    let saved = '';
    try { saved = sanitizeRoomCode(sessionStorage.getItem('neon-aviary-room')); } catch {}
    const code = saved || generateRoomCode(4);
    try {
      sessionStorage.setItem('neon-aviary-room', code);
      const url = new URL(window.location.href);
      url.searchParams.set('room', code);
      window.history.replaceState({}, '', url.toString());
    } catch {}
    return code;
  }

  return '';
}

export function tankPeerId(room) {
  return `neon-aviary-v1-${sanitizeRoomCode(room)}`;
}
