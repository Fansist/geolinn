// The hiker: a jointed character drawn on a canvas. The walk is worked out from
// the ground up. Each foot follows a path that stays still on the ground while
// it carries weight, and the knees, hips and arms are solved from where the
// feet are, so the boots never slide. Speed turns a walk into a run.
//
// Units: the hiker stands about 126 tall with the origin on the ground under
// the hips, facing +x, with y pointing down. Callers scale the canvas.

const TAU = Math.PI * 2;
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (k) => {
  const x = clamp(k, 0, 1);
  return x * x * (3 - 2 * x);
};
const wrap01 = (v) => v - Math.floor(v);

// Older browsers have no roundRect.
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function roundRect(x, y, w, h, r = 0) {
    const q = Math.min(Array.isArray(r) ? r[0] : r, w / 2, h / 2);
    this.moveTo(x + q, y);
    this.arcTo(x + w, y, x + w, y + h, q);
    this.arcTo(x + w, y + h, x, y + h, q);
    this.arcTo(x, y + h, x, y, q);
    this.arcTo(x, y, x + w, y, q);
    this.closePath();
  };
}

const THIGH = 27;
const SHIN = 26;
const ANKLE = 6; // height of the ankle above the sole
const HIP = 57; // hip height when standing
const UPPER = 16;
const FORE = 15;
const SHOULDER = -27; // up the torso from the hips
const NECK = -33;

const COLORS = {
  line: '#3b2a1c',
  skin: '#f2c69c', skinShade: '#dca377', cheek: '#ee9c7c', hair: '#6b3f22',
  hat: '#dfba72', hatShade: '#c0954c', band: '#b8432c', feather: '#3f8f7a',
  jacket: '#2f8790', jacketShade: '#236871', jacketLight: '#58aab0', cuff: '#1f5a62',
  scarf: '#f0b23a', scarfShade: '#cf8f22',
  trouser: '#7d6344', trouserBack: '#5f4a32', sock: '#efe3c8',
  boot: '#8a4b26', bootBack: '#683719', sole: '#33241a',
  pack: '#cd5533', packShade: '#a53f22', strap: '#7a2f17', buckle: '#f1cf7a',
  roll: '#7d9d59', rollShade: '#5f7d40', rollEnd: '#dfe3b4',
  stick: '#9a6d3d', metal: '#aeb6b8', metalShade: '#7f898c', glass: '#ffe9a6', white: '#fffaf0',
};

// Shapes that are filled, shaded inside and outlined.
const JACKET = typeof Path2D === 'undefined' ? null : new Path2D('M-10 5C-11 -8 -12.4 -24 -7.4 -32Q0 -37 7 -32C12.6 -25 11.8 -8 11.4 5Q0 8.4 -10 5Z');
const CROWN = typeof Path2D === 'undefined' ? null : new Path2D('M-11.4 0C-12 -12 -8 -17 -2.6 -15.4Q1 -13.6 4.6 -15.6C10.6 -16.6 13 -9 12.8 0Z');

/**
 * Where a foot is, for a phase of the stride from 0 to 1. While it's down
 * (`ph` below the duty factor) it moves back at exactly the walking speed.
 */
function footAt(ph, run, stride) {
  const duty = lerp(0.62, 0.36, run);
  const len = duty * stride;
  const front = len * lerp(0.5, 0.47, run);
  const strike = lerp(-0.4, -0.12, run);
  const push = lerp(0.6, 0.95, run);
  if (ph < duty) {
    const u = ph / duty;
    const pitch = u < 0.16 ? lerp(strike, 0, u / 0.16) : u > 0.6 ? push * smooth((u - 0.6) / 0.4) : 0;
    return { x: front - len * u, lift: 0, pitch, down: 1 };
  }
  const u = (ph - duty) / (1 - duty);
  const back = front - len;
  const m = -len * ((1 - duty) / duty) * lerp(0.9, 0.45, run);
  const u2 = u * u;
  const u3 = u2 * u;
  const x = (2 * u3 - 3 * u2 + 1) * back + (u3 - 2 * u2 + u) * m + (-2 * u3 + 3 * u2) * front + (u3 - u2) * m;
  const lift = lerp(9, 27, run) * Math.sin(Math.PI * Math.pow(u, lerp(0.85, 0.72, run)));
  const pitch = u < 0.35 ? lerp(push, push * lerp(0.7, 1.15, run), u / 0.35) : lerp(push * lerp(0.7, 1.15, run), strike, smooth((u - 0.35) / 0.65));
  return { x, lift, pitch, down: 0 };
}

/** The middle joint of a two-part limb. `bend` is 1 for elbows, -1 for knees. */
function joint(ax, ay, bx, by, l1, l2, bend) {
  let dx = bx - ax;
  let dy = by - ay;
  let d = Math.hypot(dx, dy) || 0.001;
  const max = (l1 + l2) * 0.999;
  if (d > max) {
    dx *= max / d;
    dy *= max / d;
    d = max;
  }
  d = Math.max(d, Math.abs(l1 - l2) + 0.5);
  const a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const dir = Math.atan2(dy, dx) + a * bend;
  return { x: ax + Math.cos(dir) * l1, y: ay + Math.sin(dir) * l1, ex: ax + dx, ey: ay + dy };
}

/** Hands, measured from the shoulder in the torso's frame, for each pose. */
const POSES = {
  idle: (t) => ({ f: [17, 11 + Math.sin(t * 2) * 0.5], b: [-3, 29], stick: 'plant' }),
  sail: (t) => ({ f: [21, -3 + Math.sin(t * 1.7) * 1.2], b: [-17, 17], stick: 'none' }),
  cheer: (t) => ({ f: [20 + Math.sin(t * 13) * 3, -22], b: [-17 - Math.sin(t * 13) * 3, -24], stick: 'raise', lean: -0.07 }),
  look: (t) => ({ f: [15, -12 + Math.sin(t * 1.3) * 0.4], b: [-6, 25], stick: 'none', lean: 0.07 }),
  shrug: (t) => ({ f: [23, 6 - Math.max(0, Math.sin(t * 2.4)) * 5], b: [15, 5 - Math.max(0, Math.sin(t * 2.4)) * 5], stick: 'none' }),
  startled: (t) => ({ f: [13 + Math.sin(t * 30) * 0.5, -7], b: [9, -8], stick: 'none', lean: -0.1 }),
  // The hands follow the shovel, see `shovel()`.
  dig: (t, digAt) => ({ f: [18, 14], b: [10, 0], stick: 'shovel', lean: 0.2 + 0.2 * Math.sin(Math.min(1, digAt / 0.8) * Math.PI) }),
};

export class Hiker {
  /** `tint` maps each colour (for the dark theme); `night` lights the lantern. */
  constructor({ tint = (c) => c, night = false } = {}) {
    this.c = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, tint(v)]));
    this.glow = COLORS.glass;
    this.night = night;
    this.t = 0;
    this.phase = 0.05;
    this.run = 0;
    this.move = 0; // 0 standing, 1 walking
    this.speed = 0;
    this.lean = 0;
    this.air = 0; // how high off the ground, for hops
    this.squash = 0;
    this.pose = 'idle';
    this.hold = 1; // how far the arms have moved from the gait to the pose
    this.hand = { fx: 17, fy: 11, bx: -3, by: 29 };
    this.stickMode = 'plant';
    this.stickAngle = null;
    this.look = 0; // turns the head up (+) or down (-)
    this.happy = 0;
    this.digAt = 0; // 0 to 1 through one stroke of the shovel
    this.bounce = { y: 0, v: 0 }; // the pack's lag behind the body
    this.swing = { a: 0, v: 0 }; // the lantern on its hook
    this.lastHip = 0;
    this.lastSpeed = 0;
    this.scarf = null;
    this.step = 0; // counts footfalls
    this.footX = 0; // where the last one landed
    this.lantern = { x: -30, y: -78 };
    this.poleTop = { x: -20, y: -100 };
    this.head = -126;
  }

  /** Move on by `dt` seconds at `v` units per second. Returns 1 when a foot lands. */
  update(dt, { v = 0, slope = 0, wind = 0 } = {}) {
    this.t += dt;
    const k = (rate) => 1 - Math.exp(-dt * rate);
    this.speed = v;
    this.run += (smooth((v - 175) / 150) - this.run) * k(7);
    this.move += (clamp(v / 60, 0, 1) - this.move) * k(v > 20 ? 12 : 9);
    this.stride = lerp(clamp(52 + v * 0.22, 56, 84), clamp(92 + v * 0.25, 120, 226), this.run);
    const before = this.phase;
    this.phase = wrap01(before + (v * dt) / this.stride);
    let landed = 0;
    if (v > 8) {
      for (const at of [0, 0.5]) if (before > this.phase ? at >= before || at < this.phase : at >= before && at < this.phase) landed = 1;
    }
    if (landed) {
      this.step++;
      this.footX = footAt(0, this.run, this.stride).x;
    }
    const accel = clamp((v - this.lastSpeed) / Math.max(dt, 0.001), -900, 900);
    this.lastSpeed = v;
    const p = (POSES[this.pose] || POSES.idle)(this.t, this.digAt);
    const lean = lerp(0.05, 0.2, this.run) * this.move + slope * 0.45 + clamp(accel / 3600, -0.16, 0.14) + (p.lean || 0) * this.hold;
    this.lean += (lean - this.lean) * k(8);
    // Arms ease between the gait and the pose.
    const posed = this.move > 0.25 && this.pose === 'idle' ? 0 : 1;
    this.hold += (posed - this.hold) * k(posed ? 9 : 14);
    const kh = k(13);
    this.hand.fx += (p.f[0] - this.hand.fx) * kh;
    this.hand.fy += (p.f[1] - this.hand.fy) * kh;
    this.hand.bx += (p.b[0] - this.hand.bx) * kh;
    this.hand.by += (p.b[1] - this.hand.by) * kh;
    this.stickMode = p.stick;
    // The pack and the lantern are on springs.
    const hip = this.hipY();
    const kick = clamp((hip - this.lastHip) / Math.max(dt, 0.001), -320, 320);
    this.lastHip = hip;
    const b = this.bounce;
    b.v += (-b.y * 260 - b.v * 16 - kick * 1.5) * dt;
    b.y = clamp(b.y + b.v * dt, -5, 5);
    const s = this.swing;
    s.v += (-s.a * 70 - s.v * 3.2 - accel * 0.035 + kick * 0.02 + wind * 2) * dt;
    s.a = clamp(s.a + s.v * dt, -1.1, 1.1);
    this.updateScarf(dt, v, wind);
    return landed;
  }

  hipY() {
    const { run, move, phase } = this;
    const mid = lerp(0.31, 0.18, run);
    const wave = Math.cos(TAU * 2 * (phase - mid));
    const bob = lerp(1.7 * wave, -4.6 * wave, run) * move;
    const breathe = Math.sin(this.t * 2.1) * 0.5 * (1 - move);
    return -(lerp(HIP, lerp(HIP - 2.2, HIP - 5, run), move) + bob + breathe) - this.air + this.squash * 16;
  }

  /** A point in the torso's frame, as hiker units. */
  torso(x, y) {
    const a = this.lean;
    return { x: x * Math.cos(a) - y * Math.sin(a), y: this.hipY() + x * Math.sin(a) + y * Math.cos(a) };
  }

  updateScarf(dt, v, wind) {
    const a = this.torso(-7, NECK - 1);
    if (!this.scarf) this.scarf = Array.from({ length: 9 }, (_, i) => ({ x: a.x - i * 3.5, y: a.y + i * 5, px: a.x - i * 3.5, py: a.y + i * 5 }));
    const n = this.scarf;
    const steps = Math.max(1, Math.min(4, Math.round(dt * 120)));
    const h = dt / steps;
    for (let q = 0; q < steps; q++) {
      for (let i = 1; i < n.length; i++) {
        const p = n[i];
        const vx = (p.x - p.px) * 0.955;
        const vy = (p.y - p.py) * 0.955;
        p.px = p.x;
        p.py = p.y;
        const flutter = Math.sin(this.t * (9 + v * 0.02) - i * 0.95);
        const blow = v * 6.4 + 130 + wind * 260;
        p.x += vx + (-blow + flutter * 60) * h * h;
        p.y += vy + (640 + flutter * (190 + v * 3.2)) * h * h;
      }
      for (let r = 0; r < 3; r++) {
        n[0].x = a.x;
        n[0].y = a.y;
        for (let i = 1; i < n.length; i++) {
          const p = n[i - 1];
          const o = n[i];
          const dx = o.x - p.x;
          const dy = o.y - p.y;
          const d = Math.hypot(dx, dy) || 0.001;
          const f = (d - 6.6) / d;
          if (i === 1) {
            o.x -= dx * f;
            o.y -= dy * f;
          } else {
            p.x += dx * f * 0.5;
            p.y += dy * f * 0.5;
            o.x -= dx * f * 0.5;
            o.y -= dy * f * 0.5;
          }
        }
      }
    }
  }

  /** One leg: where its ankle, knee and hip are. `ground(x)` is the slope under it. */
  leg(front, ground) {
    const f = footAt(wrap01(this.phase + (front ? 0 : 0.5)), this.run, this.stride || 60);
    const m = this.move;
    const stand = front ? 7 : -7;
    const tuck = smooth(this.air / 26) * (1 - m * 0.6);
    let x = lerp(stand, f.x, m);
    let lift = f.lift * m;
    let pitch = f.pitch * m;
    if (this.pose === 'dig') x = front ? 13 : -12;
    x = lerp(x, front ? 11 : -13, tuck);
    lift += tuck * (front ? 6 : 2);
    pitch = lerp(pitch, front ? 0.25 : 0.7, tuck);
    // The heel comes up around the toe, and down around the heel.
    const heel = Math.max(0, Math.sin(pitch)) * 12;
    const ax = x + (pitch > 0 && f.down ? (1 - Math.cos(pitch)) * 12 : 0);
    const ay = -ANKLE - lift - (f.down || tuck ? heel : heel * 0.4) - this.air + ground(x);
    const hx = front ? 1.5 : -1.5;
    const hy = this.hipY();
    const j = joint(hx, hy, ax, ay, THIGH, SHIN, -1);
    return { hx, hy, kx: j.x, ky: j.y, ax: j.ex, ay: j.ey, pitch: pitch + (f.down ? Math.atan((ground(x + 6) - ground(x - 6)) / 12) : 0) };
  }

  drawLeg(ctx, g, back) {
    const c = this.c;
    const cloth = back ? c.trouserBack : c.trouser;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Boot first, so the trouser leg covers its top.
    ctx.save();
    ctx.translate(g.ax, g.ay);
    ctx.rotate(g.pitch);
    ctx.beginPath();
    ctx.moveTo(-5.4, -9);
    ctx.lineTo(4.6, -9);
    ctx.lineTo(5.4, -3.4);
    ctx.quadraticCurveTo(13.6, -3.2, 14, 2.2);
    ctx.lineTo(14, 4);
    ctx.lineTo(-6.4, 4);
    ctx.quadraticCurveTo(-7, -2, -5.4, -9);
    ctx.closePath();
    ctx.fillStyle = back ? c.bootBack : c.boot;
    ctx.fill();
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = c.line;
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-7, 3.2, 21.6, 3.1, 1.3);
    ctx.fillStyle = c.sole;
    ctx.fill();
    if (!back) {
      ctx.beginPath();
      ctx.moveTo(1.6, -7);
      ctx.lineTo(4.4, -6);
      ctx.moveTo(2.6, -3.8);
      ctx.lineTo(6, -2.6);
      ctx.strokeStyle = c.buckle;
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.roundRect(-6.2, -11.6, 11.6, 4.4, 2);
    ctx.fillStyle = c.sock;
    ctx.fill();
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.restore();
    // Thigh and shin, drawn as one tapering limb.
    const sx = lerp(g.kx, g.ax, 0.66);
    const sy = lerp(g.ky, g.ay, 0.66);
    const limb = (extra, color) => {
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(g.kx, g.ky);
      ctx.lineTo(sx, sy);
      ctx.lineWidth = 10.4 + extra;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(g.hx, g.hy);
      ctx.lineTo(g.kx, g.ky);
      ctx.lineWidth = 12.6 + extra;
      ctx.stroke();
    };
    limb(3, c.line);
    limb(0, cloth);
  }

  /** Where a hand is, in hiker units: the gait's swing blended with the pose. */
  handAt(front) {
    const amp = lerp(0.52, 1.02, this.run) * this.move;
    const bend = lerp(0.35, 1.55, this.run * this.move);
    // Each arm swings with the opposite leg.
    const swing = Math.cos(TAU * (this.phase + (front ? 0.5 : 0) - lerp(0.02, 0.0, this.run))) * amp + lerp(0.02, -0.12, this.run);
    const e = bend + Math.max(0, swing) * 0.4;
    const gx = Math.sin(swing) * UPPER + Math.sin(swing + e) * FORE;
    const gy = Math.cos(swing) * UPPER + Math.cos(swing + e) * FORE;
    const px = front ? this.hand.fx : this.hand.bx;
    const py = front ? this.hand.fy : this.hand.by;
    const x = lerp(gx, px, this.hold);
    const y = lerp(gy, py, this.hold);
    return this.torso(x + (front ? 1.5 : -1.5), SHOULDER + y);
  }

  drawArm(ctx, front, target) {
    const c = this.c;
    const s = this.torso(front ? 1.5 : -1.5, SHOULDER);
    const j = joint(s.x, s.y, target.x, target.y, UPPER, FORE, 1);
    const wx = lerp(j.x, j.ex, 0.7);
    const wy = lerp(j.y, j.ey, 0.7);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.arc(j.ex, j.ey, 4.6, 0, TAU);
    ctx.fillStyle = front ? c.skin : c.skinShade;
    ctx.fill();
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const limb = (extra, color) => {
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(j.x, j.y);
      ctx.lineTo(wx, wy);
      ctx.strokeStyle = color;
      ctx.lineWidth = 8.6 + extra;
      ctx.stroke();
    };
    limb(3, c.line);
    limb(0, front ? c.jacket : c.jacketShade);
    ctx.beginPath();
    ctx.moveTo(lerp(j.x, j.ex, 0.66), lerp(j.y, j.ey, 0.66));
    ctx.lineTo(lerp(j.x, j.ex, 0.74), lerp(j.y, j.ey, 0.74));
    ctx.strokeStyle = c.cuff;
    ctx.lineWidth = 9.4;
    ctx.lineCap = 'butt';
    ctx.stroke();
    return { x: j.ex, y: j.ey };
  }

  drawStick(ctx, hand, ground) {
    const c = this.c;
    if (this.stickMode === 'none' && this.hold > 0.5) return;
    if (this.stickMode === 'shovel') return;
    // Walking: the tip plants with the opposite foot. Running: carried level.
    const f = footAt(wrap01(this.phase + 0.5), this.run, this.stride || 60);
    const px = lerp(24, f.x + 17, this.move);
    let ax = px - hand.x;
    let ay = -f.lift * this.move * 0.8 - this.air + ground(px) - hand.y;
    const carry = this.run * this.move;
    ax = lerp(ax, 24, carry);
    ay = lerp(ay, -2.5, carry);
    if (this.stickMode === 'raise') {
      const r = this.hold;
      ax = lerp(ax, -30, r);
      ay = lerp(ay, 16, r);
    }
    const d = Math.hypot(ax, ay) || 1;
    ax /= d;
    ay /= d;
    const down = this.stickMode === 'raise' ? lerp(d, 30, this.hold) : lerp(d, 32, carry);
    const up = lerp(17, 34, Math.max(carry, this.stickMode === 'raise' ? this.hold : 0));
    ctx.lineCap = 'round';
    for (const [w, col] of [[5, c.line], [2.7, c.stick]]) {
      ctx.beginPath();
      ctx.moveTo(hand.x + ax * down, hand.y + ay * down);
      ctx.lineTo(hand.x - ax * up, hand.y - ay * up);
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(hand.x - ax * up, hand.y - ay * up, 2.9, 0, TAU);
    ctx.fillStyle = c.stick;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = c.line;
    ctx.stroke();
  }

  /** The shovel's two hand positions and blade, for the current stroke. */
  shovel() {
    const u = this.digAt;
    const down = u < 0.4 ? smooth(u / 0.4) : 1 - smooth((u - 0.4) / 0.6);
    const toss = u > 0.45 ? Math.sin(((u - 0.45) / 0.55) * Math.PI) : 0;
    const bx = lerp(34, 40, down) + toss * 6;
    const by = lerp(-26, 7, down) - toss * 16;
    const a = lerp(-2.25, -2.05, down) + toss * 0.35;
    const at = (d) => ({ x: bx + Math.cos(a) * d, y: by + Math.sin(a) * d });
    return { blade: { x: bx, y: by, a }, low: at(27), high: at(50), end: at(58), loaded: u > 0.42 && u < 0.72 };
  }

  drawShovel(ctx, s) {
    const c = this.c;
    ctx.lineCap = 'round';
    for (const [w, col] of [[5.4, c.line], [3, c.stick]]) {
      ctx.beginPath();
      ctx.moveTo(s.blade.x, s.blade.y);
      ctx.lineTo(s.end.x, s.end.y);
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(s.blade.x, s.blade.y);
    ctx.rotate(s.blade.a - Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(-6, -2);
    ctx.lineTo(6, -2);
    ctx.lineTo(6, 8);
    ctx.quadraticCurveTo(4, 15, 0, 17);
    ctx.quadraticCurveTo(-4, 15, -6, 8);
    ctx.closePath();
    ctx.fillStyle = c.metal;
    ctx.fill();
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    if (s.loaded) {
      ctx.beginPath();
      ctx.ellipse(0, 6, 8, 5.4, 0, 0, TAU);
      ctx.fillStyle = c.trouserBack;
      ctx.fill();
    }
    ctx.restore();
  }

  drawPack(ctx) {
    const c = this.c;
    ctx.save();
    const hip = this.torso(0, 0);
    ctx.translate(hip.x, hip.y + this.bounce.y);
    ctx.rotate(this.lean - this.bounce.y * 0.012);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = c.line;
    // Bedroll on top.
    ctx.beginPath();
    ctx.roundRect(-30, -47, 25, 11, 5);
    ctx.fillStyle = c.roll;
    ctx.fill();
    ctx.lineWidth = 1.7;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-24.6, -41.5, 4.9, 0, TAU);
    ctx.fillStyle = c.rollEnd;
    ctx.fill();
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-24.6, -41.5, 2.2, 0.4, TAU);
    ctx.strokeStyle = c.rollShade;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-13.6, -47);
    ctx.lineTo(-13.6, -36);
    ctx.strokeStyle = c.strap;
    ctx.lineWidth = 2;
    ctx.stroke();
    // The bag.
    ctx.strokeStyle = c.line;
    ctx.beginPath();
    ctx.moveTo(-6, -36);
    ctx.lineTo(-22, -36);
    ctx.quadraticCurveTo(-31, -35, -31, -25);
    ctx.lineTo(-31.6, -9);
    ctx.quadraticCurveTo(-31, -2, -23, -2);
    ctx.lineTo(-6, -2);
    ctx.closePath();
    ctx.fillStyle = c.pack;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = c.packShade;
    ctx.fillRect(-34, -8, 30, 8);
    ctx.fillRect(-12, -38, 8, 38);
    ctx.restore();
    ctx.lineWidth = 1.8;
    ctx.stroke();
    // Flap and pocket.
    ctx.beginPath();
    ctx.moveTo(-6, -37);
    ctx.lineTo(-23, -37);
    ctx.quadraticCurveTo(-32.6, -36, -32.4, -24);
    ctx.quadraticCurveTo(-20, -20, -6, -23);
    ctx.closePath();
    ctx.fillStyle = c.pack;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-29.4, -16.6, 15, 10.4, 2.6);
    ctx.fillStyle = c.pack;
    ctx.fill();
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-21.8, -24);
    ctx.lineTo(-21.8, -13);
    ctx.strokeStyle = c.strap;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.fillStyle = c.buckle;
    ctx.fillRect(-23.6, -20, 3.6, 3.6);
    ctx.restore();

    // The lantern on its hook, behind the bag.
    const hook = this.torso(-33, -29 + this.bounce.y);
    const a = this.swing.a;
    const lx = hook.x + Math.sin(a) * 9;
    const ly = hook.y + Math.cos(a) * 9;
    this.lantern = { x: lx, y: ly + 5 };
    ctx.save();
    ctx.beginPath();
    const base = this.torso(-28, -31 + this.bounce.y);
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(hook.x, hook.y);
    ctx.lineTo(lx, ly);
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 1.7;
    ctx.stroke();
    ctx.translate(lx, ly);
    ctx.rotate(-a);
    ctx.beginPath();
    ctx.roundRect(-4.4, 1.4, 8.8, 10, 1.8);
    ctx.fillStyle = this.night ? this.glow : c.glass;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = c.metalShade;
    ctx.beginPath();
    ctx.roundRect(-5.2, -0.6, 10.4, 3, 1.2);
    ctx.roundRect(-5.2, 10.2, 10.4, 3, 1.2);
    ctx.fill();
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();
  }

  drawTorso(ctx) {
    const c = this.c;
    const hip = this.torso(0, 0);
    ctx.save();
    ctx.translate(hip.x, hip.y);
    ctx.rotate(this.lean);
    ctx.lineJoin = 'round';
    ctx.fillStyle = c.jacket;
    ctx.fill(JACKET);
    ctx.save();
    ctx.clip(JACKET);
    ctx.fillStyle = c.jacketShade;
    ctx.beginPath();
    ctx.moveTo(-14, 10);
    ctx.lineTo(-14, -36);
    ctx.lineTo(-5, -36);
    ctx.quadraticCurveTo(-8.6, -16, -3.6, 10);
    ctx.fill();
    ctx.fillStyle = c.cuff;
    ctx.fillRect(-14, -3.6, 28, 3.8);
    ctx.fillStyle = c.buckle;
    ctx.fillRect(5.2, -4.4, 4.6, 5.2);
    ctx.restore();
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 1.8;
    ctx.stroke(JACKET);
    // Zip and the pack's shoulder strap.
    ctx.beginPath();
    ctx.moveTo(8.2, -29);
    ctx.quadraticCurveTo(10.4, -16, 8.8, -5);
    ctx.strokeStyle = c.jacketLight;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-2.6, -33);
    ctx.bezierCurveTo(6.6, -27, 5.2, -15, -8.6, -9);
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = c.strap;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  drawScarfTail(ctx) {
    const n = this.scarf;
    if (!n) return;
    const c = this.c;
    const left = [];
    const right = [];
    for (let i = 0; i < n.length; i++) {
      const a = n[Math.max(0, i - 1)];
      const b = n[Math.min(n.length - 1, i + 1)];
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const w = lerp(3.4, 4.6, i / (n.length - 1));
      left.push([n[i].x + ((b.y - a.y) / d) * w, n[i].y - ((b.x - a.x) / d) * w]);
      right.push([n[i].x - ((b.y - a.y) / d) * w, n[i].y + ((b.x - a.x) / d) * w]);
    }
    const ribbon = () => {
      ctx.beginPath();
      ctx.moveTo(...left[0]);
      for (let i = 1; i < left.length; i++) {
        const mx = (left[i - 1][0] + left[i][0]) / 2;
        const my = (left[i - 1][1] + left[i][1]) / 2;
        ctx.quadraticCurveTo(left[i - 1][0], left[i - 1][1], mx, my);
      }
      ctx.lineTo(...left[left.length - 1]);
      for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(...right[i]);
      ctx.closePath();
    };
    ribbon();
    ctx.fillStyle = c.scarf;
    ctx.fill();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.strokeStyle = c.band;
    ctx.lineWidth = 2;
    ctx.lineCap = 'butt';
    for (const i of [5, 7]) {
      ctx.beginPath();
      ctx.moveTo(...left[i]);
      ctx.lineTo(...right[i]);
      ctx.stroke();
    }
  }

  drawHead(ctx) {
    const c = this.c;
    const neck = this.torso(1, NECK);
    ctx.save();
    ctx.translate(neck.x, neck.y);
    // The head stays level while the body leans.
    const nod = Math.sin(TAU * 2 * this.phase) * 0.02 * this.move;
    ctx.rotate(this.lean * 0.35 - this.look * 0.32 + nod);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = c.line;
    // Hair at the back.
    ctx.beginPath();
    ctx.ellipse(-4.6, -14, 11, 11.6, 0.2, 0, TAU);
    ctx.fillStyle = c.hair;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Face.
    ctx.beginPath();
    ctx.moveTo(-5, -22);
    ctx.bezierCurveTo(4, -28, 16, -25, 16.4, -16);
    ctx.quadraticCurveTo(20.4, -14.4, 19.4, -11.6);
    ctx.quadraticCurveTo(18, -10, 15.6, -10.4);
    ctx.bezierCurveTo(15, -2.4, 7, 0.8, 1, -0.6);
    ctx.bezierCurveTo(-5.4, -2.4, -8, -9, -7, -15);
    ctx.closePath();
    ctx.fillStyle = c.skin;
    ctx.fill();
    ctx.stroke();
    // Ear, cheek, eye, mouth.
    ctx.beginPath();
    ctx.ellipse(-3.2, -11.4, 3, 3.9, 0, 0, TAU);
    ctx.fillStyle = c.skin;
    ctx.fill();
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(8.6, -8, 3, 2, 0, 0, TAU);
    ctx.fillStyle = c.cheek;
    ctx.globalAlpha *= 0.55;
    ctx.fill();
    ctx.globalAlpha /= 0.55;
    const blink = this.t % 3.4 < 0.12 ? 0.12 : 1;
    ctx.fillStyle = c.line;
    ctx.beginPath();
    if (this.happy > 0.5) {
      ctx.arc(11, -13, 2.6, Math.PI * 1.08, Math.PI * 1.92);
      ctx.lineWidth = 1.9;
      ctx.stroke();
    } else {
      ctx.ellipse(11, -13.6, 1.8, (this.pose === 'startled' ? 3.2 : 2.5) * blink, 0, 0, TAU);
      ctx.fill();
      if (blink === 1) {
        ctx.beginPath();
        ctx.arc(11.6, -14.6, 0.7, 0, TAU);
        ctx.fillStyle = c.white;
        ctx.fill();
      }
    }
    ctx.beginPath();
    if (this.pose === 'startled') {
      ctx.ellipse(11.4, -5, 1.9, 2.4, 0, 0, TAU);
      ctx.fillStyle = c.line;
      ctx.fill();
    } else if (this.happy > 0.5 || (this.run > 0.6 && this.move > 0.6)) {
      ctx.moveTo(7.4, -6.4);
      ctx.quadraticCurveTo(11, -1.4, 14, -6.4);
      ctx.closePath();
      ctx.fillStyle = c.line;
      ctx.fill();
    } else if (this.pose === 'shrug') {
      ctx.moveTo(9, -4.6);
      ctx.lineTo(13.4, -5.4);
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      ctx.moveTo(8.4, -5.8);
      ctx.quadraticCurveTo(11, -3.4, 14, -6);
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    // The wrapped part of the scarf.
    ctx.beginPath();
    ctx.moveTo(-8.6, -2.2);
    ctx.quadraticCurveTo(1, 3, 11.4, -2.6);
    ctx.quadraticCurveTo(13, 1.6, 10, 4);
    ctx.quadraticCurveTo(0, 8.2, -8.4, 4.4);
    ctx.quadraticCurveTo(-10.8, 1, -8.6, -2.2);
    ctx.closePath();
    ctx.fillStyle = c.scarf;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Hat: crown, band, brim. It lifts a little when the hiker hops.
    ctx.translate(2.6, -20.6 - clamp(this.bounce.y * -0.5, 0, 3));
    ctx.rotate(-0.07);
    ctx.fillStyle = c.hat;
    ctx.fill(CROWN);
    ctx.save();
    ctx.clip(CROWN);
    ctx.fillStyle = c.hatShade;
    ctx.beginPath();
    ctx.ellipse(-12, -6, 8, 14, 0.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = c.band;
    ctx.fillRect(-14, -5.4, 30, 4.2);
    ctx.restore();
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = c.line;
    ctx.stroke(CROWN);
    ctx.beginPath();
    ctx.moveTo(-7.4, -2.4);
    ctx.bezierCurveTo(-13.6, -7, -17.4, -13, -20.4, -21);
    ctx.bezierCurveTo(-12, -18.6, -6.4, -11.6, -4.6, -3);
    ctx.closePath();
    ctx.fillStyle = c.feather;
    ctx.fill();
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6.4, -3.4);
    ctx.quadraticCurveTo(-12, -10, -17.6, -18);
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-20, -1.6);
    ctx.quadraticCurveTo(-10, 3.4, 1, 2.6);
    ctx.quadraticCurveTo(14, 2.6, 22.6, -2.2);
    ctx.quadraticCurveTo(24.4, 1.6, 20, 3.4);
    ctx.quadraticCurveTo(1, 9, -18, 3);
    ctx.quadraticCurveTo(-22, 1, -20, -1.6);
    ctx.closePath();
    ctx.fillStyle = c.hat;
    ctx.fill();
    ctx.lineWidth = 1.7;
    ctx.stroke();
    ctx.restore();
  }

  /** Draw the hiker. `ground(x)` gives the height of the ground around the feet. */
  draw(ctx, ground = () => 0) {
    ctx.save();
    if (this.squash) ctx.scale(1 + this.squash * 0.35, 1 - this.squash * 0.3);
    const sh = this.stickMode === 'shovel' ? this.shovel() : null;
    const back = sh ? sh.high : this.handAt(false);
    if (!sh) this.drawArm(ctx, false, back);
    this.drawLeg(ctx, this.leg(false, ground), true);
    this.drawLeg(ctx, this.leg(true, ground), false);
    this.drawPack(ctx);
    this.drawScarfTail(ctx);
    this.drawTorso(ctx);
    this.drawHead(ctx);
    if (sh) {
      this.drawArm(ctx, false, sh.high);
      this.drawShovel(ctx, sh);
      this.drawArm(ctx, true, sh.low);
    } else {
      const hand = this.handAt(true);
      this.drawStick(ctx, hand, ground);
      this.drawArm(ctx, true, hand);
    }
    ctx.restore();
    const top = this.torso(1, NECK);
    this.head = top.y - 40;
    this.poleTop = this.torso(-14, -45 + this.bounce.y);
  }
}
