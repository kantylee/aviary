// Neon Aviary 共用常數與鳥類食譜／色盤設定

export const AVIARY_CONFIG = {
  refWidth: 640,
  refHeight: 480,
  m5Width: 320,
  m5Height: 240,
  roofY: 22,
  floorHeight: 46,
};

export const NEON_PALETTE = {
  bgRainforestTop: '#030d0b',
  bgRainforestBot: '#071a14',
  bgOutbackTop: '#140905',
  bgOutbackBot: '#211007',
  bgNightTop: '#030510',
  bgNightBot: '#070a1c',

  canopyGreen: '#4eff91',
  eucalyptusGold: '#ffc966',
  perchWood: '#d9a46c',
  swingGold: '#ffe27a',
  bellBrass: '#ffd54f',
  mistCyan: '#72f8ff',
  heartPink: '#ff70c8',

  // 9 種鸚鵡主色盤
  cockatiel: { core: '#fff176', glow: '#ffd54f', accent: '#ff5c47', cheek: '#ff5233' },
  budgie:    { core: '#54e8ff', glow: '#00b8e6', accent: '#c4ff6e' },
  cockatoo:  { core: '#f6fbff', glow: '#b8e4ff', accent: '#ffe642' },
  macaw:     { core: '#38b6ff', glow: '#0077ff', accent: '#ffcf33' },
  quaker:    { core: '#6dff7e', glow: '#1edb56', accent: '#cfd8e3' },
  caique:    { core: '#ffffff', glow: '#6bff8a', accent: '#ff9a2e', cap: '#405060', wing: '#4eff76' },
  conure:    { core: '#5ef278', glow: '#16c952', accent: '#ff496c', chest: '#ffd26b' },
  lovebird:  { core: '#68ff84', glow: '#20db58', accent: '#ff6ba8' },
  grey:      { core: '#d0dce8', glow: '#8ea8c2', accent: '#ff384f' },
};

// 5 款純天然鸚鵡專屬零食（無幻想藥水，還原真實養鳥嗑殼、抓核桃、搶小米穗！）
export const TREAT_TYPES = {
  sunflower: {
    id: 'sunflower',
    name: '帶殼葵花籽',
    shortName: '葵花籽',
    icon: '🌻',
    core: '#ffe47a',
    glow: '#ffb703',
    hex: 0xffe47a,
    emissive: 0x7a5000,
    size: 4.0,
    cracksHull: true,
    favorites: ['cockatiel', 'quaker', 'cockatoo', 'grey', 'budgie'],
  },
  millet: {
    id: 'millet',
    name: '金黃小米穗',
    shortName: '小米穗',
    icon: '🌾',
    core: '#ffdd55',
    glow: '#ff9e00',
    hex: 0xffdd55,
    emissive: 0x805500,
    size: 3.1,
    cluster: true,
    favorites: ['budgie', 'cockatiel', 'lovebird', 'conure'],
  },
  fruit: {
    id: 'fruit',
    name: '鮮果切塊',
    shortName: '鮮果丁',
    icon: '🍎',
    core: '#ff5e84',
    glow: '#ff2a6d',
    hex: 0xff5e84,
    emissive: 0x880834,
    size: 4.8,
    juicy: true,
    favorites: ['conure', 'caique', 'lovebird', 'macaw'],
  },
  walnut: {
    id: 'walnut',
    name: '帶殼核桃',
    shortName: '大核桃',
    icon: '🌰',
    core: '#f4b860',
    glow: '#d4822a',
    hex: 0xf4b860,
    emissive: 0x6b3a08,
    size: 6.2,
    footHold: true,
    cracksHull: true,
    favorites: ['macaw', 'cockatoo', 'grey', 'caique'],
  },
  corn: {
    id: 'corn',
    name: '甜玉米粒',
    shortName: '甜玉米',
    icon: '🌽',
    core: '#fff066',
    glow: '#ffd000',
    hex: 0xfff066,
    emissive: 0x826c00,
    size: 4.3,
    juicy: true,
    favorites: ['quaker', 'conure', 'caique', 'cockatiel', 'macaw'],
  },
};

export const TREAT_TYPE_ORDER = ['sunflower', 'millet', 'fruit', 'walnut', 'corn'];

export const JAR_CONFIG = {
  particleCount: 150,
  pourAngleDeg: 30,
  maxTiltDeg: 105,
  sendIntervalMs: 110,
};
