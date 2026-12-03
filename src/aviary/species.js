// 9 種辨識度極高的原創霓虹線稿鸚鵡繪製引擎：
// 玄鳳、虎皮、葵花鳳頭、琉璃金剛、和尚、凱克、小太陽、牡丹、非洲灰
// 支援：撲翼飛行、煞車開尾、被撓頭蓬成超圓「毛球 (Borb)」＋瞇眼笑、
//       BPM 節拍開冠毛蹦迪、細霧張翼洗澎澎、單腳抓核桃啃、凱克袋鼠連跳／倒掛、夜間單腳收羽睡覺

import { NEON_PALETTE } from '../shared/config.js';
import { neonCircle, neonDot, neonLine, neonStroke } from './neon-draw.js';

export const PARROT_SPECIES = [
  {
    id: 'cockatiel',
    name: '玄鳳鸚鵡',
    tag: '口哨羽冠',
    palette: NEON_PALETTE.cockatiel,
    size: 1.0,
    crestType: 'spike',
    tailLen: 26,
    pitch: 1.12,
    danceAffinity: 1.0,
    bathAffinity: 0.7,
    borbAffinity: 0.9,
  },
  {
    id: 'quaker',
    name: '和尚鸚鵡',
    tag: '撒嬌發抖',
    palette: NEON_PALETTE.quaker,
    size: 1.02,
    crestType: 'none',
    tailLen: 22,
    pitch: 1.0,
    danceAffinity: 0.8,
    bathAffinity: 0.75,
    borbAffinity: 0.95,
  },
  {
    id: 'caique',
    name: '凱克鸚鵡',
    tag: '袋鼠彈跳',
    palette: NEON_PALETTE.caique,
    size: 1.04,
    crestType: 'none',
    tailLen: 14,
    pitch: 1.08,
    danceAffinity: 1.0,
    bathAffinity: 0.85,
    borbAffinity: 0.85,
  },
  {
    id: 'conure',
    name: '小太陽鸚鵡',
    tag: '毛球愛洗澡',
    palette: NEON_PALETTE.conure,
    size: 0.96,
    crestType: 'none',
    tailLen: 24,
    pitch: 1.15,
    danceAffinity: 0.85,
    bathAffinity: 1.0,
    borbAffinity: 1.0,
  },
  {
    id: 'budgie',
    name: '虎皮鸚鵡',
    tag: '群居理毛',
    palette: NEON_PALETTE.budgie,
    size: 0.82,
    crestType: 'none',
    tailLen: 24,
    pitch: 1.32,
    danceAffinity: 0.7,
    bathAffinity: 0.65,
    borbAffinity: 0.8,
  },
  {
    id: 'cockatoo',
    name: '葵花鳳頭',
    tag: '開冠蹦迪',
    palette: NEON_PALETTE.cockatoo,
    size: 1.24,
    crestType: 'fan',
    tailLen: 20,
    pitch: 0.82,
    danceAffinity: 1.0,
    bathAffinity: 0.8,
    borbAffinity: 0.95,
  },
  {
    id: 'macaw',
    name: '琉璃金剛',
    tag: '長尾抓核桃',
    palette: NEON_PALETTE.macaw,
    size: 1.36,
    crestType: 'none',
    tailLen: 44,
    pitch: 0.72,
    danceAffinity: 0.75,
    bathAffinity: 0.7,
    borbAffinity: 0.7,
  },
  {
    id: 'lovebird',
    name: '牡丹鸚鵡',
    tag: '貼貼互餵',
    palette: NEON_PALETTE.lovebird,
    size: 0.86,
    crestType: 'none',
    tailLen: 11,
    pitch: 1.25,
    danceAffinity: 0.75,
    bathAffinity: 0.8,
    borbAffinity: 0.9,
  },
  {
    id: 'grey',
    name: '非洲灰鸚鵡',
    tag: '學舌紅尾',
    palette: NEON_PALETTE.grey,
    size: 1.18,
    crestType: 'none',
    tailLen: 17,
    pitch: 0.88,
    danceAffinity: 0.9,
    bathAffinity: 0.65,
    borbAffinity: 0.85,
  },
];

export const PARROT_SPECIES_MAP = Object.fromEntries(PARROT_SPECIES.map((s) => [s.id, s]));

export function drawParrot(ctx, b, timeSec) {
  const sp = b.species;
  const pal = sp.palette;
  const scale = sp.size;

  const isFlying = b.mode === 'fly';
  const isSleeping = b.mode === 'sleep';
  const isUpsideDown = b.upsideDown && !isFlying && !isSleeping;
  const borb = b.borbAmount || 0; // 0..1 毛球蓬鬆度

  // 節拍點頭 + 和尚撒嬌發抖 + 洗澎澎抖水
  const danceBobY = b.partyBob || 0;
  const quakeX = b.quakeTimer > 0 ? Math.sin(timeSec * 44 + b.phase) * 2.2 : 0;
  const bathShake = b.bathTimer > 0 ? Math.sin(timeSec * 36 + b.phase) * 0.14 : 0;
  const hopY = b.hopOffsetY || 0;

  ctx.save();
  ctx.translate(b.x + quakeX, b.y + hopY);
  if (b.swingTilt && !isFlying) {
    ctx.rotate(b.swingTilt * 0.65);
  }
  if (isUpsideDown) {
    ctx.translate(0, 14 * scale);
    ctx.scale(1, -1);
  }
  ctx.scale(b.facing * scale, scale);
  if (isFlying) {
    const pitch = Math.max(-0.42, Math.min(0.42, b.vy / 260));
    ctx.rotate(pitch);
  } else {
    ctx.rotate(bathShake);
  }

  // ---------- 1. 雙爪（或單腳收羽打瞌睡 / 單腳抓核桃） ----------
  const footColor = sp.id === 'caique' ? '#ff9a2e' : '#f0c690';
  if (!isFlying) {
    if (isSleeping) {
      // 單腳站立，另一隻腳收進蓬鬆肚毛裡
      neonStroke(ctx, footColor, pal.glow, 1.5, 5, () => {
        ctx.moveTo(0, -1);
        ctx.lineTo(-2, 3);
        ctx.moveTo(0, -1);
        ctx.lineTo(3, 3);
      });
    } else {
      // 左爪與右爪扣住棲木
      const holdFoot = b.holdTreatTimer > 0;
      neonStroke(ctx, footColor, pal.glow, 1.5, 5, () => {
        // 支撐腳
        ctx.moveTo(-4, -2);
        ctx.lineTo(-6, 3);
        ctx.moveTo(-4, -2);
        ctx.lineTo(-1, 3);
        // 第二隻腳：若正在抓核桃就舉高到嘴邊！
        if (!holdFoot) {
          ctx.moveTo(4, -2);
          ctx.lineTo(2, 3);
          ctx.moveTo(4, -2);
          ctx.lineTo(7, 3);
        }
      });

      // 凱克招牌橘黃小短褲（大腿絨毛）
      if (sp.id === 'caique') {
        neonStroke(ctx, pal.accent, '#ff6600', 2.4, 8, () => {
          ctx.moveTo(-5, -7);
          ctx.lineTo(-4, -2);
          ctx.moveTo(4, -7);
          ctx.lineTo(4, -2);
        });
      }
    }
  }

  // ---------- 2. 尾羽 ----------
  const tailColor = (sp.id === 'conure' || sp.id === 'grey')
    ? pal.accent
    : (sp.id === 'macaw' ? pal.core : pal.core);
  const tailGlow = (sp.id === 'conure' || sp.id === 'grey') ? pal.accent : pal.glow;
  const tailSpread = (isFlying && b.landingBrake) || b.bathTimer > 0 ? 0.34 : 0.08;
  const tailWag = Math.sin(timeSec * 3.5 + b.phase) * 0.06;
  const tLen = sp.tailLen;

  ctx.save();
  ctx.translate(-9, -11);
  ctx.rotate((isFlying ? 0.25 : 0.72) + tailWag);
  neonStroke(ctx, tailColor, tailGlow, sp.id === 'macaw' ? 2.2 : 1.7, 9, () => {
    ctx.moveTo(0, 0);
    ctx.lineTo(-tLen, 3);
    ctx.moveTo(0, -1);
    ctx.lineTo(-tLen * 0.92, -3 - tailSpread * 16);
    ctx.moveTo(0, 2);
    ctx.lineTo(-tLen * 0.88, 6 + tailSpread * 14);
  });
  if (sp.id === 'macaw') {
    // 琉璃金剛尾羽內側金光線
    neonLine(ctx, -2, 1, -tLen * 0.82, 4, pal.accent, '#ff9900', 1.2, 6);
  }
  ctx.restore();

  // ---------- 3. 身體輪廓（支援毛球膨脹 borb 0..1） ----------
  const bodyRx = 11.5 + borb * 4.5 + (isSleeping ? 2.2 : 0);
  const bodyRy = 14.5 - borb * 1.4;
  const bodyCy = -16 + borb * 2.2 + danceBobY * 0.45;

  // 身體半透明微發光底色，增加毛絨立體感
  ctx.save();
  ctx.fillStyle = pal.glow;
  ctx.globalAlpha = 0.10 + borb * 0.08;
  ctx.beginPath();
  ctx.ellipse(0, bodyCy, bodyRx, bodyRy, isFlying ? 0.75 : -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 主體線稿
  const bodyCore = sp.id === 'macaw' ? pal.accent : pal.core;
  neonStroke(ctx, bodyCore, pal.glow, 1.9, 10, () => {
    ctx.ellipse(0, bodyCy, bodyRx, bodyRy, isFlying ? 0.75 : -0.18, 0, Math.PI * 2);
  });

  // 各品種專屬胸羽／腹羽特徵
  if (sp.id === 'quaker') {
    // 和尚鸚鵡：銀灰絨毛前胸圍兜
    neonStroke(ctx, pal.accent, '#9fb6cc', 1.8, 7, () => {
      ctx.arc(4, bodyCy - 2, 8.5 + borb * 2, -0.9, 1.25);
    });
  } else if (sp.id === 'conure') {
    // 小太陽鸚鵡：暖金黃腹胸色塊線條
    neonStroke(ctx, pal.chest, '#ffaa00', 1.8, 8, () => {
      ctx.arc(4.5, bodyCy + 1, 7.5 + borb * 1.8, -0.7, 1.35);
    });
  } else if (sp.id === 'caique') {
    // 凱克：雪白圓滾肚皮高光
    neonStroke(ctx, '#ffffff', '#b8ffd0', 1.6, 8, () => {
      ctx.arc(4.2, bodyCy + 1, 8.2 + borb * 2, -0.8, 1.35);
    });
  }

  // ---------- 4. 翅膀（飛行全幅撲翼 / 洗澎澎張翼抖水 / 棲息收翼） ----------
  const wingColor = sp.id === 'caique' ? pal.wing : pal.core;
  if (isFlying) {
    const flap = Math.sin(timeSec * 24 + b.phase);
    const wingY = -22 + flap * 22;
    // 後翼
    neonStroke(ctx, pal.accent || wingColor, pal.glow, 1.6, 8, () => {
      ctx.moveTo(-2, bodyCy - 4);
      ctx.quadraticCurveTo(-12, wingY - 6, -24, wingY + 4);
      ctx.quadraticCurveTo(-12, bodyCy + 2, -2, bodyCy + 2);
    });
    // 主翼
    neonStroke(ctx, wingColor, pal.glow, 2.0, 12, () => {
      ctx.moveTo(2, bodyCy - 3);
      ctx.quadraticCurveTo(-8, wingY - 12, -28, wingY);
      ctx.quadraticCurveTo(-14, bodyCy + 4, 2, bodyCy + 4);
    });
  } else if (b.bathTimer > 0) {
    // 洗澎澎張翼抖水舞！
    const flutter = Math.sin(timeSec * 32 + b.phase) * 7;
    neonStroke(ctx, wingColor, pal.glow, 1.9, 11, () => {
      ctx.moveTo(-2, bodyCy - 4);
      ctx.quadraticCurveTo(-20, bodyCy - 14 + flutter, -26, bodyCy + 2 + flutter);
      ctx.quadraticCurveTo(-14, bodyCy + 6, -2, bodyCy + 3);
      ctx.moveTo(4, bodyCy - 5);
      ctx.quadraticCurveTo(18, bodyCy - 15 - flutter, 22, bodyCy - flutter);
    });
  } else {
    // 收攏的流線側翼
    const wingLift = b.partyTimer > 0 ? Math.abs(Math.sin(b.partyPhase)) * 3.5 : 0;
    neonStroke(ctx, wingColor, pal.glow, 1.8, 9, () => {
      ctx.moveTo(-1, bodyCy - 7);
      ctx.quadraticCurveTo(-13 - borb * 2, bodyCy - 2 - wingLift, -10 - borb, bodyCy + 11);
      ctx.quadraticCurveTo(-1, bodyCy + 9, 3, bodyCy - 1);
    });
    // 虎皮招牌波浪背紋
    if (sp.id === 'budgie') {
      neonLine(ctx, -8, bodyCy - 2, -2, bodyCy - 4, '#ffffff', pal.glow, 1.0, 4);
      neonLine(ctx, -9, bodyCy + 2, -3, bodyCy, '#ffffff', pal.glow, 1.0, 4);
      neonLine(ctx, -8, bodyCy + 6, -3, bodyCy + 4, '#ffffff', pal.glow, 1.0, 4);
    }
  }

  // ---------- 5. 頭部、招牌冠毛、彎喙與表情眼神 ----------
  const headX = isFlying ? 11 : (isSleeping ? -2 : 4.5);
  const headY = (isFlying ? -22 : -30 + borb * 3.8) + danceBobY;
  const headTilt = isSleeping ? -0.55 : (b.headTilt || 0);

  ctx.save();
  ctx.translate(headX, headY);
  ctx.rotate(headTilt);

  // 頭輪廓
  let headCore = pal.core;
  if (sp.id === 'lovebird') headCore = pal.accent; // 牡丹桃紅面
  else if (sp.id === 'budgie') headCore = pal.accent; // 虎皮檸檬黃面
  else if (sp.id === 'caique') headCore = pal.accent; // 金橘側臉

  neonCircle(ctx, 0, 0, 8.2 + borb * 1.1, headCore, pal.glow, 1.9, 10);

  // 凱克招牌黑／深藍頂冠帽
  if (sp.id === 'caique') {
    neonStroke(ctx, '#9ad0ff', '#2b5580', 2.2, 6, () => {
      ctx.arc(0, -1.5, 7.6, Math.PI * 1.08, Math.PI * 1.95);
    });
  }
  // 和尚鸚鵡銀灰前額
  if (sp.id === 'quaker') {
    neonStroke(ctx, pal.accent, '#a8c0d8', 1.6, 5, () => {
      ctx.arc(2.5, 0, 6.2, -0.9, 0.9);
    });
  }

  // 羽冠（玄鳳高翹細羽冠 / 葵花大扇形黃冠！）
  const crestFlare = Math.max(
    b.crestLevel || 0.25,
    b.partyTimer > 0 ? 0.95 : 0,
    b.scritchTimer > 0 ? 0.85 : 0
  );
  if (sp.crestType === 'spike') {
    // 玄鳳活動高羽冠：放鬆往後平、興奮高高翹起
    const lift = -0.35 - crestFlare * 0.85;
    neonStroke(ctx, pal.core, pal.glow, 1.7, 9, () => {
      ctx.moveTo(1, -7.5);
      ctx.quadraticCurveTo(2 + lift * 4, -17 - crestFlare * 6, -6 - (1 - crestFlare) * 6, -15 - crestFlare * 7);
      ctx.moveTo(-1, -7.5);
      ctx.quadraticCurveTo(-2, -14 - crestFlare * 5, -9 - (1 - crestFlare) * 5, -12 - crestFlare * 5);
    });
  } else if (sp.crestType === 'fan') {
    // 葵花鳳頭大扇形黃羽冠！
    const rays = 5;
    for (let i = 0; i < rays; i++) {
      const t = i / (rays - 1);
      const ang = -Math.PI * 0.55 - (1 - crestFlare) * 0.45 + (t - 0.5) * (0.45 + crestFlare * 1.15);
      const len = 10 + crestFlare * 9 + (i === 2 ? 3 : 0);
      neonStroke(ctx, pal.accent, '#ffae00', 1.8, 10, () => {
        ctx.moveTo(0, -7);
        ctx.quadraticCurveTo(Math.cos(ang) * len * 0.6, -7 + Math.sin(ang) * len * 0.8,
          Math.cos(ang) * len, -7 + Math.sin(ang) * len);
      });
    }
  }

  // 玄鳳招牌橘紅圓腮紅
  if (sp.id === 'cockatiel') {
    neonDot(ctx, 1.5, 2.5, 2.7, pal.cheek, '#ff2a00', 10);
  }

  // 經典鸚鵡彎喙（上喙鉤狀＋下喙，唱歌／啃食時會張嘴！）
  const beakOpen = b.singTimer > 0 ? Math.abs(Math.sin(timeSec * 18 + b.phase)) * 3.2 : (b.pecking ? 2.5 : 0);
  const beakColor = (sp.id === 'macaw' || sp.id === 'grey') ? '#e8eef5' : '#ffe39e';
  neonStroke(ctx, beakColor, '#ffaa33', 1.8, 7, () => {
    // 上彎喙
    ctx.moveTo(7, -2.5);
    ctx.quadraticCurveTo(13.5, -2.2, 12.2, 3.6);
    ctx.quadraticCurveTo(9.5, 1.6, 7, 1.0);
    // 下喙
    ctx.moveTo(7, 1.2 + beakOpen * 0.4);
    ctx.quadraticCurveTo(10.5, 3.8 + beakOpen, 7.5, 4.4 + beakOpen);
  });

  // 單腳舉起抓核桃啃（金剛／葵花／灰鸚／凱克專屬超萌細節！）
  if (b.holdTreatTimer > 0 && !isFlying && !isSleeping) {
    neonStroke(ctx, footColor, pal.glow, 1.5, 5, () => {
      ctx.moveTo(4, 15);
      ctx.lineTo(10, 7);
    });
    neonCircle(ctx, 12, 5.5, 4.2, '#f4b860', '#d4822a', 1.6, 8);
  }

  // 眼睛（睡覺／被撓頭爽到變毛球時：彎彎的開心瞇眼 `^`！）
  if (isSleeping || b.scritchTimer > 0 || borb > 0.55) {
    neonStroke(ctx, '#ffffff', pal.glow, 1.5, 6, () => {
      if (isSleeping) {
        ctx.arc(3.2, -1.0, 2.3, 0.15, Math.PI - 0.15);
      } else {
        ctx.arc(3.2, -0.5, 2.4, Math.PI + 0.25, Math.PI * 2 - 0.25);
      }
    });
  } else {
    // 小太陽與灰鸚白眼圈
    if (sp.id === 'conure' || sp.id === 'grey') {
      neonCircle(ctx, 3.2, -1.6, 2.8, '#ffffff', pal.glow, 1.0, 4);
    }
    neonDot(ctx, 3.2, -1.6, 1.7, '#ffffff', pal.glow, 5);
  }

  ctx.restore();
  ctx.restore();
}
