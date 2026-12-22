// The walk's props: what the hiker meets, plants, digs up or sails in. Shared by
// the walk after each answer (journey.js) and the run video (share-video.js).
// Unless noted, they're drawn in the hiker's units around the origin, which is
// on the ground or the water.

import { lerp, clamp, alpha } from './landscape.js';

const TAU = Math.PI * 2;
export const INK = '#3b2a1c';
// What tourists wear.
export const SHIRTS = ['#e4572e', '#2f74b5', '#f0b43c', '#4a9455', '#c9457a', '#7c4bb3'];

export const easeBack = (k) => {
  const x = clamp(k, 0, 1) - 1;
  return 1 + 2.7 * x * x * x + 1.7 * x * x;
};

/**
 * Props that draw on `ctx`. `time()` is the scene's clock in seconds,
 * `tone(color, near)` tints a colour for the time of day, `dir` is -1 when the
 * scene is mirrored, and `font` is the typeface for words.
 */
export function makeProps(ctx, { time, tone, dir = 1, font = 'sans-serif' }) {
  const near = (c) => tone(c, 1);

  /** Words, the right way round even when the walk is mirrored. */
  const words = (text, px, py, align = 'center') => {
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(dir, 1);
    ctx.textAlign = align === 'center' ? 'center' : (align === 'start') === dir > 0 ? 'left' : 'right';
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };
  const outlined = (fill, w = 1.8) => {
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = w;
    ctx.strokeStyle = tone(INK, 1);
    ctx.stroke();
  };

  /** A pennant that drops from the sky and quivers in the ground, `s` seconds after it's let go. */
  function flag(s, color, text) {
    if (s < 0) return;
    const T = time();
    const fall = clamp(s / 0.2, 0, 1);
    const drop = (1 - fall * fall) * -90;
    const wob = s > 0.2 ? Math.exp(-(s - 0.2) * 6) * Math.sin((s - 0.2) * 30) * 0.22 : 0;
    ctx.save();
    ctx.translate(0, drop);
    ctx.rotate(wob - 0.04);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const [lw, c] of [[6, near(INK)], [3.2, near('#c8a063')]]) {
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(0, -88);
      ctx.lineWidth = lw;
      ctx.strokeStyle = c;
      ctx.stroke();
    }
    const grow = easeBack(clamp((s - 0.12) / 0.4, 0, 1));
    const len = 47 * grow;
    const N = 10;
    const wave = (k) => Math.sin(T * 7 - k * 4.6) * 4.6 * k;
    const edge = (k, bottom) => [-len * k, (bottom ? -56 : -87) + wave(k) + (bottom ? -1 : 1) * k * 2.5];
    ctx.beginPath();
    for (let i = 0; i <= N; i++) ctx.lineTo(...edge(i / N, false));
    ctx.lineTo(-len * 0.8, -71.5 + wave(0.8));
    for (let i = N; i >= 0; i--) ctx.lineTo(...edge(i / N, true));
    ctx.closePath();
    outlined(color, 2);
    ctx.save();
    ctx.clip();
    for (let i = 0; i < N; i++) {
      const shade = Math.cos(T * 7 - ((i + 0.5) / N) * 4.6);
      ctx.fillStyle = shade > 0 ? `rgba(255,255,255,${(shade * 0.16).toFixed(3)})` : `rgba(0,0,0,${(-shade * 0.16).toFixed(3)})`;
      ctx.fillRect((-len * (i + 1)) / N, -100, len / N + 0.6, 60);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(0, -90, 4, 0, TAU);
    outlined('#f0b43c', 1.6);
    if (grow > 0.7) {
      ctx.translate(-len * 0.41, -71 + wave(0.42));
      ctx.rotate(-Math.cos(T * 7 - 0.42 * 4.6) * 0.16);
      ctx.font = `800 15px ${font}`;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(0,0,0,.28)';
      words(text, 0, 1.6);
      ctx.fillStyle = '#ffffff';
      words(text, 0, 0.5);
    }
    ctx.restore();
  }

  /** A buoy to stand things on at sea. */
  function buoy(shade = near) {
    ctx.beginPath();
    ctx.moveTo(-21, 6);
    ctx.quadraticCurveTo(-22, -13, -11, -15);
    ctx.lineTo(11, -15);
    ctx.quadraticCurveTo(22, -13, 21, 6);
    ctx.closePath();
    outlined(shade('#d8452f'));
    ctx.fillStyle = shade('#fffaf0');
    ctx.fillRect(-20.4, -7, 40.8, 6);
  }

  /** The X, freshly dug. */
  function cross() {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, 40, 8, 0, 0, TAU);
    ctx.fillStyle = near('#7a5b34');
    ctx.fill();
    ctx.lineCap = 'round';
    ctx.lineWidth = 5.4;
    ctx.strokeStyle = near('#d23a2a');
    ctx.beginPath();
    ctx.moveTo(-32, -5);
    ctx.lineTo(32, 5.4);
    ctx.moveTo(32, -5);
    ctx.lineTo(-32, 5.4);
    ctx.stroke();
    ctx.restore();
  }

  /** The treasure chest, its lid `open` from 0 to 1 (and a little past). */
  function chest(open) {
    ctx.save();
    ctx.lineJoin = 'round';
    const lid = open * 1.95;
    if (open > 0.05) {
      const g = ctx.createRadialGradient(0, -30, 4, 0, -30, 88);
      g.addColorStop(0, `rgba(255,236,150,${0.85 * clamp(open, 0, 1)})`);
      g.addColorStop(1, 'rgba(255,214,90,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-90, -118, 180, 176);
    }
    const drawLid = () => {
      ctx.save();
      ctx.translate(-29, -28);
      ctx.rotate(-lid);
      ctx.beginPath();
      ctx.moveTo(-1, 0);
      ctx.quadraticCurveTo(0, -19, 29, -20);
      ctx.quadraticCurveTo(58, -19, 59, 0);
      ctx.closePath();
      outlined(near('#a0652f'), 2);
      ctx.strokeStyle = near('#e0b13a');
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(9, -1);
      ctx.quadraticCurveTo(9.5, -13, 11, -15.4);
      ctx.moveTo(49, -1);
      ctx.quadraticCurveTo(48.5, -13, 47, -15.4);
      ctx.stroke();
      ctx.restore();
    };
    drawLid();
    if (open > 0.2) {
      // The gold, heaped over the rim.
      ctx.beginPath();
      ctx.moveTo(-26, -26);
      ctx.quadraticCurveTo(-14, -42, 2, -40);
      ctx.quadraticCurveTo(18, -44, 26, -26);
      ctx.closePath();
      outlined('#f3c94f', 1.8);
      for (const [a, b] of [[-14, -31], [-5, -36], [5, -33], [14, -35], [-1, -29], [19, -29], [-20, -28]]) {
        ctx.beginPath();
        ctx.arc(a, b, 4, 0, TAU);
        ctx.fillStyle = '#ffe48a';
        ctx.fill();
        ctx.strokeStyle = '#b8862b';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
    }
    ctx.beginPath();
    ctx.roundRect(-30, -28, 60, 30, 3);
    outlined(near('#a0652f'), 2);
    ctx.strokeStyle = 'rgba(60,30,8,.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-29, -18);
    ctx.lineTo(29, -18);
    ctx.moveTo(-29, -9);
    ctx.lineTo(29, -9);
    ctx.stroke();
    ctx.fillStyle = near('#e0b13a');
    ctx.fillRect(-22, -27, 5, 28);
    ctx.fillRect(17, -27, 5, 28);
    ctx.beginPath();
    ctx.roundRect(-5.4, -26, 10.8, 11.6, 2);
    outlined(near('#f1cf5f'), 1.5);
    ctx.beginPath();
    ctx.arc(0, -21.4, 1.8, 0, TAU);
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.restore();
  }

  /**
   * The hiker's sailing boat, floating at the origin at `v` units a second. The
   * mast and sail go behind the hiker, the hull in front.
   */
  function boat(hull, v) {
    const T = time();
    ctx.save();
    ctx.rotate(Math.sin(T * 1.9) * 0.035 + clamp(v / 6000, 0, 0.06) * -1);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (!hull) {
      // Mast and sail, behind the hiker.
      for (const [w, c] of [[6.4, INK], [3.6, '#9a6d3d']]) {
        ctx.beginPath();
        ctx.moveTo(34, 0);
        ctx.lineTo(34, -146);
        ctx.lineWidth = w;
        ctx.strokeStyle = near(c);
        ctx.stroke();
      }
      const puff = 9 + clamp(v / 30, 0, 12) + Math.sin(T * 2.2) * 1.6;
      ctx.beginPath();
      ctx.moveTo(33, -142);
      ctx.quadraticCurveTo(-20 - puff, -84, -40, -34);
      ctx.quadraticCurveTo(-4, -22, 33, -28);
      ctx.closePath();
      outlined(near('#fff4dc'), 2);
      ctx.save();
      ctx.clip();
      ctx.fillStyle = near('#e2603f');
      ctx.fillRect(-60, -74, 100, 16);
      ctx.fillStyle = 'rgba(90,60,30,.1)';
      ctx.fillRect(10, -150, 30, 130);
      ctx.restore();
      ctx.beginPath();
      ctx.moveTo(34, -146);
      ctx.quadraticCurveTo(20, -150 + Math.sin(T * 8) * 3, 8, -143 + Math.sin(T * 8 + 1) * 3);
      ctx.lineTo(34, -136);
      ctx.closePath();
      outlined(near('#f0b23a'), 1.6);
    } else {
      ctx.beginPath();
      ctx.moveTo(-52, -20);
      ctx.quadraticCurveTo(0, -9, 62, -26);
      ctx.quadraticCurveTo(54, 14, 26, 16);
      ctx.lineTo(-30, 16);
      ctx.quadraticCurveTo(-50, 12, -52, -20);
      ctx.closePath();
      outlined(near('#a0652f'), 2.2);
      ctx.save();
      ctx.clip();
      ctx.fillStyle = near('#2f8790');
      ctx.fillRect(-60, 3, 130, 20);
      ctx.restore();
      ctx.beginPath();
      ctx.moveTo(-50, -11);
      ctx.quadraticCurveTo(0, 0, 58, -16);
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = near('#e6c38a');
      ctx.stroke();
      const go = clamp(v / 260, 0, 1);
      if (go > 0.05) {
        // White water: curling off the bow, trailing from the stern.
        ctx.strokeStyle = `rgba(242,253,255,${0.85 * go})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(56, 3);
        ctx.quadraticCurveTo(66, -4 - go * 5, 74, 4);
        ctx.moveTo(48, 7);
        ctx.quadraticCurveTo(58, 2 - go * 3, 64, 8);
        ctx.stroke();
        for (let i = 0; i < 4; i++) {
          const k = (T * 1.7 + i / 4) % 1;
          ctx.globalAlpha = (1 - k) * go;
          ctx.lineWidth = 2.6 * (1 - k * 0.6);
          ctx.beginPath();
          ctx.moveTo(-48 - k * 92, 6 + (i % 2) * 5);
          ctx.quadraticCurveTo(-58 - k * 92, 1 + (i % 2) * 5, -70 - k * 104, 6 + (i % 2) * 5);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  /**
   * A tourist: walking (`c.walk`), or taking a photo of everything. `c.kind`
   * picks a look, `c.shirt` a colour and `c.back` how far off they are.
   */
  function person(c, px, py, kx, ky, step, afloat = false) {
    const T = time();
    const far = (col) => tone(col, c.back ? 0.8 : 1);
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(kx, ky);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (!afloat) {
      ctx.beginPath();
      ctx.ellipse(0, 1, 14, 3, 0, 0, TAU);
      ctx.fillStyle = 'rgba(40,26,8,.2)';
      ctx.fill();
    }
    const bob = c.walk ? Math.abs(Math.sin(step)) * -2 : Math.sin(T * 5 + c.kind) * 0.8;
    const line = far(INK);
    const limb = (pts, w, col) => {
      for (const [lw, cc] of [[w + 3, line], [w, far(col)]]) {
        ctx.beginPath();
        pts.forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q)));
        ctx.lineWidth = lw;
        ctx.strokeStyle = cc;
        ctx.stroke();
      }
    };
    const skin = ['#f2c69c', '#c98f63', '#8d5b3c', '#e8b184'][c.kind % 4];
    for (const q of [Math.PI, 0]) {
      const a = Math.sin(step + q) * (c.walk ? 12 : 0) + (c.walk ? 0 : q ? -4 : 4);
      const up = c.walk ? Math.max(0, Math.cos(step + q)) * 5 : 0;
      limb([[q ? -2 : 2, -34 + bob], [a * 0.5 + 1, -18], [a, -4 - up]], 5, skin);
      ctx.beginPath();
      ctx.roundRect(a - 4, -5 - up, 12, 6, 2.4);
      outlined(far('#5a4636'), 1.5);
    }
    ctx.beginPath();
    ctx.roundRect(-9.5, -43 + bob, 19, 15, 3);
    outlined(far('#d9c79c'), 1.7);
    if (c.walk) limb([[-3, -60 + bob], [-3 - Math.sin(step) * 8, -44 + bob]], 5, skin);
    ctx.beginPath();
    ctx.moveTo(-10.5, -39 + bob);
    ctx.lineTo(-9.5, -60 + bob);
    ctx.quadraticCurveTo(-8, -67 + bob, 0, -67 + bob);
    ctx.quadraticCurveTo(8, -67 + bob, 9.5, -60 + bob);
    ctx.lineTo(10.5, -39 + bob);
    ctx.closePath();
    outlined(far(c.shirt), 1.8);
    ctx.fillStyle = 'rgba(255,255,255,.42)';
    for (const [a, b] of [[-5, -58], [4, -54], [-3, -48], [5, -44]]) {
      ctx.beginPath();
      ctx.arc(a, b + bob, 1.7, 0, TAU);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(1, -77 + bob, 10.4, 0, TAU);
    outlined(far(skin), 1.7);
    // Sunglasses and a sun hat or cap.
    ctx.fillStyle = line;
    ctx.beginPath();
    ctx.roundRect(3.4, -80 + bob, 8.4, 4.6, 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(7, -72 + bob, 3, 0.2, Math.PI - 0.6);
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = line;
    ctx.stroke();
    ctx.beginPath();
    if (c.kind % 2) {
      ctx.ellipse(1, -83.4 + bob, 15, 3.4, -0.05, 0, TAU);
      outlined(far('#f6ead0'), 1.5);
      ctx.beginPath();
      ctx.moveTo(-8, -84 + bob);
      ctx.quadraticCurveTo(-7, -94 + bob, 1, -94 + bob);
      ctx.quadraticCurveTo(9, -94 + bob, 10, -84 + bob);
      ctx.closePath();
      outlined(far('#f6ead0'), 1.6);
    } else {
      ctx.moveTo(-9.6, -80 + bob);
      ctx.quadraticCurveTo(-9, -90 + bob, 1, -90 + bob);
      ctx.quadraticCurveTo(10, -90 + bob, 11, -82 + bob);
      ctx.lineTo(18, -81 + bob);
      ctx.lineTo(17, -79 + bob);
      ctx.closePath();
      outlined(far(c.shirt), 1.6);
    }
    if (c.walk) limb([[2, -60 + bob], [2 + Math.sin(step) * 9, -44 + bob]], 5, skin);
    else {
      limb([[-4, -58 + bob], [8, -56 + bob], [15, -69 + bob]], 5, skin);
      ctx.beginPath();
      ctx.roundRect(9, -80 + bob, 17, 12, 2.4);
      outlined(far('#3b3e46'), 1.6);
      ctx.beginPath();
      ctx.arc(20, -74 + bob, 3.7, 0, TAU);
      outlined(far('#9cc3cf'), 1.4);
      const f = (T - c.flash) % 1.9;
      if (f > 0 && f < 0.22) {
        const r = 34 * Math.sin((f / 0.22) * Math.PI);
        const g = ctx.createRadialGradient(24, -78, 0, 24, -78, Math.max(1, r));
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.3, 'rgba(255,255,255,.75)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(24 - r, -78 - r, r * 2, r * 2);
      }
    }
    ctx.restore();
  }

  /** Slowly turning rays, `r` long. */
  function rays(r, color, strength) {
    ctx.save();
    ctx.rotate(time() * 0.35);
    const g = ctx.createRadialGradient(0, 0, r / 15, 0, 0, r);
    g.addColorStop(0, alpha(color, 0.6 * strength));
    g.addColorStop(1, alpha(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    for (let i = 0; i < 14; i++) {
      const a = (TAU * i) / 14;
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.lineTo(Math.cos(a + 0.2) * r, Math.sin(a + 0.2) * r);
      ctx.closePath();
    }
    ctx.fill();
    ctx.restore();
  }

  /**
   * Here be dragons, `s` seconds into the flight, body rippling behind the head.
   * `at(s)` says where the head is on the stage, and `u` is the size of a unit.
   */
  function dragon(s, at, u) {
    if (s < 0) return;
    const N = 26;
    const body = [];
    for (let i = 0; i < N; i++) {
      // Each part passes where the head was a moment ago, with a ripple on top.
      const q = at(s - i * 0.031);
      body.push([q.x, q.y + Math.sin(s * 7 - i * 0.52) * i * 0.42 * u]);
    }
    if (body[N - 1][0] < -40 * u) return;
    const width = (i) => (i < 5 ? lerp(9, 13, i / 5) : i < 10 ? lerp(13, 14.5, (i - 5) / 5) : lerp(14.5, 2.4, ((i - 10) / (N - 11)) ** 0.8)) * u;
    const shade = (c) => tone(c, 0.8);
    const dark = shade('#2e1d4d');
    const angle = (i) => {
      const a = body[Math.max(0, i - 1)];
      const b = body[Math.min(N - 1, i + 1)];
      return Math.atan2(a[1] - b[1], a[0] - b[0]);
    };
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    /** A wing on a two-part bone, three fingers holding the skin. */
    const wing = (i, far) => {
      const [bx, by] = body[i];
      const flap = Math.sin(s * 10.5 + (far ? 0.5 : 0));
      ctx.save();
      ctx.translate(bx, by - 4 * u);
      ctx.scale(u, u);
      ctx.rotate(clamp(angle(i) + Math.PI, -0.5, 0.5) * 0.6);
      const up = lerp(0.52, -1.12, flap * 0.5 + 0.5);
      const elbow = [Math.cos(up) * 25 * (far ? 0.7 : 1) + 4, Math.sin(up) * 34];
      const out = up * 0.72 - (flap > 0 ? 0.12 : -0.2);
      const tip = [elbow[0] + Math.cos(out) * 50, elbow[1] + Math.sin(out) * 46];
      const mid = [elbow[0] + Math.cos(out + 0.55) * 44, elbow[1] + Math.sin(out + 0.55) * 40 + 6];
      const low = [elbow[0] + Math.cos(out + 1.15) * 34 + 2, elbow[1] + Math.sin(out + 1.15) * 32 + 9];
      const dip = (a, b) => ctx.quadraticCurveTo((a[0] + b[0]) / 2 - 6, (a[1] + b[1]) / 2 - 7, b[0], b[1]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(...elbow);
      ctx.lineTo(...tip);
      dip(tip, mid);
      dip(mid, low);
      dip(low, [26, 5]);
      ctx.closePath();
      ctx.fillStyle = shade(far ? '#6f4fae' : '#9d7be0');
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = dark;
      ctx.stroke();
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (const q of [mid, low]) {
        ctx.moveTo(...elbow);
        ctx.lineTo(...q);
      }
      ctx.stroke();
      ctx.restore();
    };
    wing(6, true);
    // Body: outline, scales, belly.
    const tube = (extra, color, dy = 0, from = 0, to = N - 1) => {
      ctx.strokeStyle = color;
      for (let i = to; i > from; i--) {
        ctx.beginPath();
        ctx.moveTo(body[i][0], body[i][1] + dy * width(i));
        ctx.lineTo(body[i - 1][0], body[i - 1][1] + dy * width(i));
        ctx.lineWidth = Math.max(1, width(i) + extra * u);
        ctx.stroke();
      }
    };
    // Fins along the back, and a leaf-shaped tail.
    ctx.fillStyle = shade('#f0a63a');
    ctx.strokeStyle = dark;
    ctx.lineWidth = 1.5 * u;
    for (let i = 2; i < N - 3; i += 2) {
      const [bx, by] = body[i];
      const w = width(i);
      ctx.beginPath();
      ctx.moveTo(bx - 5 * u, by - w * 0.4);
      ctx.lineTo(bx + 6 * u, by - w * 0.5 - (7 - i * 0.12) * u);
      ctx.lineTo(bx + 7 * u, by - w * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(...body[N - 1]);
    ctx.rotate(angle(N - 1) + Math.PI);
    ctx.scale(u, u);
    ctx.beginPath();
    ctx.moveTo(-3, 0);
    ctx.quadraticCurveTo(8, -11, 20, 0);
    ctx.quadraticCurveTo(8, 11, -3, 0);
    ctx.lineWidth = 1.6;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    tube(3.4, dark);
    tube(0, shade('#6a45a8'));
    tube(-7.5, shade('#c9a8f2'), 0.2, 1, 13);
    // Two small legs tucked under.
    for (const i of [7, 12]) {
      const [bx, by] = body[i];
      for (const [w, c] of [[6, dark], [3.4, shade('#6a45a8')]]) {
        ctx.beginPath();
        ctx.moveTo(bx, by + 4 * u);
        ctx.quadraticCurveTo(bx + 4 * u, by + 13 * u, bx + 12 * u, by + (12 + Math.sin(s * 7 + i) * 2) * u);
        ctx.lineWidth = w * u;
        ctx.strokeStyle = c;
        ctx.stroke();
      }
    }
    wing(5, false);
    // Head, jaw dropping for the fire.
    const open = clamp(Math.min(s - 0.75, 1.42 - s) * 6, 0, 1);
    ctx.translate(...body[0]);
    ctx.rotate(clamp(angle(0) + Math.PI, -0.45, 0.45) * 0.7);
    ctx.scale(u, u);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = dark;
    ctx.fillStyle = shade('#f0dca0');
    for (const [a, b] of [[4, -7], [9, -5]]) {
      ctx.beginPath();
      ctx.moveTo(a - 2, b);
      ctx.quadraticCurveTo(a + 8, b - 5, a + 17, b - 10);
      ctx.quadraticCurveTo(a + 10, b + 1, a + 3, b + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = shade('#5b3a93');
    ctx.save();
    ctx.rotate(-open * 0.42);
    ctx.beginPath();
    ctx.moveTo(6, 3);
    ctx.quadraticCurveTo(-8, 9, -23, 5);
    ctx.quadraticCurveTo(-10, 2, 4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = shade('#7b54bd');
    ctx.beginPath();
    ctx.moveTo(10, 4);
    ctx.quadraticCurveTo(13, -9, 1, -10);
    ctx.quadraticCurveTo(-7, -10.5, -12, -5);
    ctx.quadraticCurveTo(-19, -5.6, -26, -2);
    ctx.quadraticCurveTo(-27.5, 2.6, -21, 3);
    ctx.quadraticCurveTo(-8, 4.6, 10, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd54a';
    ctx.beginPath();
    ctx.ellipse(-5, -4.6, 3.1, 2.5, 0.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.ellipse(-5.8, -4.5, 0.9, 2.2, 0, 0, TAU);
    ctx.arc(-22.5, -0.8, 1, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  return { words, outlined, flag, buoy, cross, chest, boat, person, rays, dragon };
}
