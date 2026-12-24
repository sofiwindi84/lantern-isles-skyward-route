// All drawing lives here: sky and day cycle, floating islands and their
// bridges, landmark buildings, the keeper and islanders, creatures, and
// the lantern glow that carries the scene through the night.

import { ISLANDS, BRIDGES, LANDMARKS, islandById, landmarkPos } from "./world.js";
import { koiPos } from "./actors.js";

const DAY_KEYS = [
  { at: 0.0,  top: "#7fb2e0", low: "#f6c98b", dark: 0.08, name: "Dawn" },
  { at: 0.22, top: "#5db9e8", low: "#cdeffb", dark: 0.0,  name: "Morning" },
  { at: 0.42, top: "#4aa8dd", low: "#bfe9f7", dark: 0.0,  name: "Midday" },
  { at: 0.58, top: "#5a6fb8", low: "#f2a56b", dark: 0.18, name: "Dusk" },
  { at: 0.74, top: "#141d3d", low: "#2c3a63", dark: 0.52, name: "Night" },
  { at: 0.9,  top: "#2c3a63", low: "#8a6a8f", dark: 0.3,  name: "First light" },
  { at: 1.0,  top: "#7fb2e0", low: "#f6c98b", dark: 0.08, name: "Dawn" },
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

function mixHex(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function dayPalette(dayT) {
  let i = 0;
  while (i < DAY_KEYS.length - 2 && dayT > DAY_KEYS[i + 1].at) i++;
  const a = DAY_KEYS[i], b = DAY_KEYS[i + 1];
  const t = (dayT - a.at) / Math.max(0.0001, b.at - a.at);
  return {
    top: mixHex(a.top, b.top, t),
    low: mixHex(a.low, b.low, t),
    dark: a.dark + (b.dark - a.dark) * t,
    name: t < 0.5 ? a.name : b.name,
  };
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawSky(ctx, state, pal) {
  const { view } = state;
  const grad = ctx.createLinearGradient(0, 0, 0, view.h);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(1, pal.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, view.w, view.h);

  // Sun and moon trade places across the same arc.
  const sunA = Math.PI * (0.08 + state.dayT * 1.05);
  const sx = view.w * 0.5 + Math.cos(sunA) * view.w * 0.42;
  const sy = view.h * 0.62 - Math.sin(sunA) * view.h * 0.52;
  if (pal.dark < 0.4) {
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 130);
    glow.addColorStop(0, "rgba(255,236,170,0.95)");
    glow.addColorStop(0.25, "rgba(255,214,120,0.55)");
    glow.addColorStop(1, "rgba(255,214,120,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 140, sy - 140, 280, 280);
    ellipse(ctx, sx, sy, 30, 30, "#fff3c4");
  }
  if (pal.dark > 0.22) {
    const mx = view.w * 0.78, my = view.h * 0.16;
    ellipse(ctx, mx, my, 26, 26, "#f4ecd8");
    ellipse(ctx, mx + 12, my - 6, 22, 22, pal.top);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 70; i++) {
      const x = (i * 197) % view.w, y = (i * 113) % (view.h * 0.55);
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(state.t * 1.6 + i));
      ctx.globalAlpha = tw * Math.min(1, pal.dark * 1.8);
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
}

function drawCloudSea(ctx, state, pal) {
  const { cam, view } = state;
  for (const cloud of state.clouds) {
    const x = cloud.x - cam.x * 0.55, y = cloud.y - cam.y * 0.55 + 260;
    if (x < -cloud.w || x > view.w + cloud.w || y < -160 || y > view.h + 160) continue;
    const shade = ["rgba(255,255,255,0.75)", "rgba(240,246,255,0.6)", "rgba(255,240,224,0.65)"][cloud.shade];
    ctx.fillStyle = shade;
    for (const [ox, oy, r] of [[0, 0, 0.42], [-0.34, 8, 0.3], [0.34, 10, 0.32], [0.05, -16, 0.3]]) {
      ctx.beginPath();
      ctx.ellipse(x + ox * cloud.w, y + oy, cloud.w * r, cloud.w * r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  void pal;
}

function drawBridge(ctx, A, B, t) {
  const dx = B.x - A.x, dy = B.y - A.y;
  const len = Math.hypot(dx, dy);
  const ux = dx / len, uy = dy / len, px = -uy, py = ux;
  // Rope rails with a gentle sag, planks laid across.
  for (const side of [-30, 30]) {
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const f = i / 24;
      const sag = Math.sin(f * Math.PI) * 16;
      const x = A.x + dx * f + px * side, y = A.y + dy * f + py * side + sag;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "rgba(92,64,40,0.9)";
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  const planks = Math.floor(len / 34);
  for (let i = 1; i < planks; i++) {
    const f = i / planks;
    const sag = Math.sin(f * Math.PI) * 16;
    const cx = A.x + dx * f, cy = A.y + dy * f + sag;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.fillStyle = i % 2 ? "#9a6b42" : "#a97a4c";
    ctx.fillRect(-13, -30, 26, 60);
    ctx.fillStyle = "rgba(70,45,25,0.55)";
    ctx.fillRect(-13, -30, 26, 4);
    ctx.restore();
  }
  void t;
}

function drawIsland(ctx, isle, t) {
  // Rocky underside first: a floating island should look like it floats.
  ctx.beginPath();
  ctx.moveTo(isle.x - isle.rx * 0.92, isle.y + isle.ry * 0.28);
  ctx.quadraticCurveTo(isle.x - isle.rx * 0.4, isle.y + isle.ry * 1.25, isle.x, isle.y + isle.ry * 1.62);
  ctx.quadraticCurveTo(isle.x + isle.rx * 0.42, isle.y + isle.ry * 1.22, isle.x + isle.rx * 0.92, isle.y + isle.ry * 0.28);
  ctx.closePath();
  const rock = ctx.createLinearGradient(0, isle.y, 0, isle.y + isle.ry * 1.7);
  rock.addColorStop(0, "#7a5c48");
  rock.addColorStop(1, "#46342c");
  ctx.fillStyle = rock;
  ctx.fill();
  ctx.strokeStyle = "rgba(50,34,26,0.35)";
  ctx.lineWidth = 3;
  for (const f of [-0.55, -0.25, 0.05, 0.35, 0.62]) {
    ctx.beginPath();
    ctx.moveTo(isle.x + isle.rx * f, isle.y + isle.ry * 0.42);
    ctx.quadraticCurveTo(isle.x + isle.rx * f * 0.6, isle.y + isle.ry * 1.05,
      isle.x + isle.rx * f * 0.22, isle.y + isle.ry * (1.45 - Math.abs(f) * 0.5));
    ctx.stroke();
  }
  // Sand rim, then grass with a soft inner meadow.
  ellipse(ctx, isle.x, isle.y + 10, isle.rx, isle.ry, "#e8d29a");
  const grass = ctx.createRadialGradient(isle.x - isle.rx * 0.3, isle.y - isle.ry * 0.4, 40,
    isle.x, isle.y, isle.rx);
  grass.addColorStop(0, `hsl(${isle.hue} 52% 58%)`);
  grass.addColorStop(0.75, `hsl(${isle.hue} 46% 46%)`);
  grass.addColorStop(1, `hsl(${isle.hue} 42% 38%)`);
  ellipse(ctx, isle.x, isle.y, isle.rx * 0.965, isle.ry * 0.94, grass);
  ellipse(ctx, isle.x - isle.rx * 0.18, isle.y - isle.ry * 0.16,
    isle.rx * 0.55, isle.ry * 0.5, `hsla(${isle.hue + 14} 60% 64% / 0.35)`);
  void t;
}

function drawRouteDots(ctx, t) {
  ctx.fillStyle = "rgba(255,214,110,0.95)";
  for (const [a, b] of BRIDGES) {
    const A = islandById(a), B = islandById(b);
    const len = Math.hypot(B.x - A.x, B.y - A.y);
    const steps = Math.floor(len / 64);
    for (let i = 1; i < steps; i++) {
      const f = i / steps;
      const pulse = 3.4 + Math.sin(t * 3 - f * 9) * 1.1;
      ellipse(ctx, A.x + (B.x - A.x) * f, A.y + (B.y - A.y) * f + Math.sin(f * Math.PI) * 16,
        pulse, pulse, "rgba(255,222,130,0.95)");
    }
  }
}

function drawDecor(ctx, state) {
  const { cam, view, t } = state;
  for (const item of state.decor) {
    const sx = item.x - cam.x, sy = item.y - cam.y;
    if (sx < -70 || sy < -90 || sx > view.w + 70 || sy > view.h + 70) continue;
    const sway = Math.sin(t * 1.7 + item.phase) * 2.2;
    if (item.kind === "tree") {
      ellipse(ctx, item.x + 8, item.y + 6, 22 * item.s, 8 * item.s, "rgba(30,60,35,0.28)");
      ctx.fillStyle = "#6d4a2f";
      ctx.fillRect(item.x - 3.5 * item.s, item.y - 22 * item.s, 7 * item.s, 24 * item.s);
      const greens = ["#2f7d4f", "#3c9159", "#57a773"];
      for (const [ox, oy, r] of [[0, -44, 27], [-19, -30, 19], [19, -31, 20]]) {
        ellipse(ctx, item.x + (ox + sway) * item.s, item.y + oy * item.s,
          r * item.s, r * 0.88 * item.s, greens[Math.floor(item.tone * 3) % 3]);
      }
      ellipse(ctx, item.x + (sway - 8) * item.s, item.y - 52 * item.s, 12 * item.s, 9 * item.s,
        "rgba(190,240,170,0.5)");
    } else if (item.kind === "flower") {
      const cols = ["#ff8fab", "#ffd166", "#cdb4f6", "#ffffff"];
      ctx.strokeStyle = "rgba(40,110,60,0.8)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(item.x, item.y);
      ctx.lineTo(item.x + sway, item.y - 10 * item.s);
      ctx.stroke();
      ellipse(ctx, item.x + sway, item.y - 12 * item.s, 4.6 * item.s, 4.6 * item.s,
        cols[Math.floor(item.tone * 4) % 4]);
      ellipse(ctx, item.x + sway, item.y - 12 * item.s, 1.8 * item.s, 1.8 * item.s, "#fff3b0");
    } else if (item.kind === "grass") {
      ctx.strokeStyle = "rgba(46,125,72,0.85)";
      ctx.lineWidth = 2.4;
      for (const lean of [-6, 0, 6]) {
        ctx.beginPath();
        ctx.moveTo(item.x + lean * item.s, item.y);
        ctx.quadraticCurveTo(item.x + lean * item.s + sway, item.y - 9 * item.s,
          item.x + lean * 1.6 * item.s + sway * 1.6, item.y - 16 * item.s);
        ctx.stroke();
      }
    } else {
      ellipse(ctx, item.x, item.y, 13 * item.s, 9 * item.s, "#8d99ae");
      ellipse(ctx, item.x - 4 * item.s, item.y - 4 * item.s, 8 * item.s, 5 * item.s, "#b8c2d4");
    }
  }
}

function drawCrystal(ctx, crystal, t) {
  if (crystal.taken) return;
  const bob = Math.sin(t * 2.2 + crystal.phase) * 6;
  const x = crystal.x, y = crystal.y + bob;
  const glow = ctx.createRadialGradient(x, y, 2, x, y, 52);
  glow.addColorStop(0, "rgba(140,240,255,0.75)");
  glow.addColorStop(1, "rgba(140,240,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x - 54, y - 54, 108, 108);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 1.4 + crystal.phase) * 0.18);
  ctx.beginPath();
  ctx.moveTo(0, -26); ctx.lineTo(13, -6); ctx.lineTo(8, 22);
  ctx.lineTo(-8, 22); ctx.lineTo(-13, -6); ctx.closePath();
  const body = ctx.createLinearGradient(0, -26, 0, 24);
  body.addColorStop(0, "#d8fbff");
  body.addColorStop(0.55, "#5fd4e8");
  body.addColorStop(1, "#2b7fb8");
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = "rgba(230,255,255,0.9)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -26); ctx.lineTo(0, 22);
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.stroke();
  ctx.restore();
  ellipse(ctx, x, crystal.y + 30, 16, 5, "rgba(20,60,80,0.3)");
}

function house(ctx, x, y, s, wall, roof) {
  ellipse(ctx, x + 6 * s, y + 8 * s, 52 * s, 14 * s, "rgba(30,50,40,0.25)");
  roundRect(ctx, x - 42 * s, y - 52 * s, 84 * s, 58 * s, 6 * s, wall);
  ctx.beginPath();
  ctx.moveTo(x - 54 * s, y - 50 * s);
  ctx.lineTo(x, y - 92 * s);
  ctx.lineTo(x + 54 * s, y - 50 * s);
  ctx.closePath();
  ctx.fillStyle = roof;
  ctx.fill();
  roundRect(ctx, x - 11 * s, y - 34 * s, 22 * s, 40 * s, 9 * s, "#6d4a2f");
  roundRect(ctx, x - 34 * s, y - 38 * s, 16 * s, 16 * s, 3 * s, "#ffe9a8");
  roundRect(ctx, x + 19 * s, y - 38 * s, 16 * s, 16 * s, 3 * s, "#ffe9a8");
}

function drawLandmark(ctx, state, mark) {
  const { t, quest } = state;
  const { x, y } = landmarkPos(mark);
  if (mark.id === "keeper") {
    house(ctx, x - 150, y + 30, 1.05, "#fdf0d5", "#b84a39");
    house(ctx, x + 170, y + 70, 0.85, "#e8f4ff", "#3e7cb1");
    house(ctx, x + 60, y - 150, 0.75, "#fff7e0", "#d9a441");
    // Kite poles: the harbor's namesake, tugging at the wind.
    for (const [kx, ky, col] of [[-260, -90, "#ef476f"], [250, -60, "#118ab2"], [-40, 190, "#ffd166"]]) {
      ctx.strokeStyle = "#6d4a2f";
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x + kx, y + ky + 60); ctx.lineTo(x + kx, y + ky - 40); ctx.stroke();
      const sway = Math.sin(t * 1.8 + kx) * 16;
      ctx.strokeStyle = "rgba(255,255,255,0.75)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + kx, y + ky - 40);
      ctx.quadraticCurveTo(x + kx + 40 + sway, y + ky - 110, x + kx + 78 + sway, y + ky - 150);
      ctx.stroke();
      ctx.save();
      ctx.translate(x + kx + 78 + sway, y + ky - 150);
      ctx.rotate(0.5 + Math.sin(t * 2.2 + kx) * 0.22);
      ctx.beginPath();
      ctx.moveTo(0, -26); ctx.lineTo(19, 0); ctx.lineTo(0, 34); ctx.lineTo(-19, 0); ctx.closePath();
      ctx.fillStyle = col; ctx.fill();
      ctx.restore();
    }
  } else if (mark.id === "grove-heart") {
    for (const [ox, oy, s, hue] of [[-90, 30, 1.5, 190], [70, 44, 1.8, 265], [0, -6, 2.3, 160], [150, -30, 1.2, 320], [-170, -26, 1.3, 210]]) {
      const bob = Math.sin(t * 1.6 + ox) * 4;
      ctx.save();
      ctx.translate(x + ox, y + oy + bob);
      ctx.scale(s, s);
      ctx.beginPath();
      ctx.moveTo(0, -26); ctx.lineTo(13, -6); ctx.lineTo(8, 22); ctx.lineTo(-8, 22); ctx.lineTo(-13, -6);
      ctx.closePath();
      ctx.fillStyle = `hsla(${hue} 85% 72% / 0.92)`;
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }
  } else if (mark.id === "falls-lip") {
    // Glass Falls pours off the island's edge into the cloud sea.
    ellipse(ctx, x - 40, y + 26, 150, 44, "#8fe3f2");
    ellipse(ctx, x - 40, y + 20, 118, 32, "#c9f6ff");
    for (let i = 0; i < 7; i++) {
      const fx = x + 60 + i * 17;
      const flow = (t * 90 + i * 37) % 190;
      const grad = ctx.createLinearGradient(0, y + 30, 0, y + 240);
      grad.addColorStop(0, "rgba(190,245,255,0.9)");
      grad.addColorStop(1, "rgba(190,245,255,0.05)");
      ctx.fillStyle = grad;
      ctx.fillRect(fx, y + 34, 9, 205);
      ellipse(ctx, fx + 4, y + 40 + flow, 4, 9, "rgba(255,255,255,0.85)");
    }
    for (let i = 0; i < 5; i++) {
      ellipse(ctx, x + 66 + i * 26, y + 252 + Math.sin(t * 2 + i) * 5, 30, 13, "rgba(255,255,255,0.55)");
    }
    // Mist curls where the glass water meets the cloud sea.
    for (let i = 0; i < 6; i++) {
      const mx = x + 30 + i * 34 + Math.sin(t * 1.3 + i * 1.7) * 12;
      ellipse(ctx, mx, y + 268 + (i % 2) * 16, 44, 16, "rgba(255,255,255,0.4)");
    }
  } else if (mark.id === "mill-door") {
    ellipse(ctx, x + 10, y + 96, 86, 18, "rgba(30,50,40,0.25)");
    ctx.beginPath();
    ctx.moveTo(x - 52, y + 96); ctx.lineTo(x - 34, y - 110); ctx.lineTo(x + 34, y - 110); ctx.lineTo(x + 52, y + 96);
    ctx.closePath();
    ctx.fillStyle = "#f3e5cf"; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 46, y - 106); ctx.lineTo(x, y - 162); ctx.lineTo(x + 46, y - 106); ctx.closePath();
    ctx.fillStyle = "#8a5a3b"; ctx.fill();
    roundRect(ctx, x - 15, y + 44, 30, 52, 13, "#6d4a2f");
    roundRect(ctx, x - 12, y - 62, 24, 24, 4, "#ffe9a8");
    // Four sails, turning with the same wind that pushes the pollen.
    ctx.save();
    ctx.translate(x, y - 118);
    ctx.rotate(t * 0.55);
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 2);
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(16, -18); ctx.lineTo(20, -118); ctx.lineTo(-4, -118);
      ctx.closePath();
      ctx.fillStyle = "#fff8e7"; ctx.fill();
      ctx.strokeStyle = "#b08954"; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    ellipse(ctx, x, y - 118, 13, 13, "#6d4a2f");
  } else if (mark.id === "shrine-bell") {
    ellipse(ctx, x, y + 84, 150, 34, "#cfc4e8");
    ellipse(ctx, x, y + 78, 122, 26, "#e6def7");
    for (const side of [-92, 92]) {
      roundRect(ctx, x + side - 13, y - 96, 26, 178, 8, "#5b4a8a");
      roundRect(ctx, x + side - 20, y - 112, 40, 22, 8, "#463a6e");
    }
    // Crescent arch over a hanging moon bell.
    ctx.beginPath();
    ctx.arc(x, y - 96, 108, Math.PI * 1.02, Math.PI * 1.98);
    ctx.strokeStyle = "#6d5aa8";
    ctx.lineWidth = 20;
    ctx.stroke();
    ellipse(ctx, x, y - 212, 20, 20, "#f4ecd8");
    ellipse(ctx, x + 9, y - 218, 16, 16, "#8f83c4");
    const swing = Math.sin(t * 1.5) * (quest.stage === 2 ? 0.34 : 0.1);
    ctx.save();
    ctx.translate(x, y - 168);
    ctx.rotate(swing);
    ctx.strokeStyle = "#463a6e"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 42); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-30, 96); ctx.quadraticCurveTo(-26, 46, 0, 42);
    ctx.quadraticCurveTo(26, 46, 30, 96); ctx.closePath();
    const bell = ctx.createLinearGradient(0, 42, 0, 100);
    bell.addColorStop(0, "#ffe9a8"); bell.addColorStop(1, "#c9962e");
    ctx.fillStyle = bell; ctx.fill();
    ellipse(ctx, 0, 100, 12, 7, "#8a6414");
    ctx.restore();
    for (const side of [-150, 150]) {
      roundRect(ctx, x + side - 9, y + 6, 18, 66, 5, "#7a6aa8");
      ellipse(ctx, x + side, y - 6, 15, 15, "#ffd166");
    }
  } else if (mark.id === "ember-lamp") {
    ellipse(ctx, x + 12, y + 196, 96, 20, "rgba(40,30,30,0.3)");
    const lit = quest.stage >= 2;
    for (let i = 0; i < 5; i++) {
      const w = 92 - i * 9, top = y + 196 - (i + 1) * 62;
      roundRect(ctx, x - w / 2, top, w, 64, 5, i % 2 ? "#fdf6ec" : "#c1503f");
    }
    roundRect(ctx, x - 34, y - 176, 68, 58, 7, "#3d405b");
    const lampGlow = lit ? 0.95 : 0.35 + Math.sin(t * 2.4) * 0.1;
    const glow = ctx.createRadialGradient(x, y - 147, 4, x, y - 147, lit ? 230 : 90);
    glow.addColorStop(0, `rgba(255,214,120,${lampGlow})`);
    glow.addColorStop(1, "rgba(255,214,120,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - 240, y - 390, 480, 480);
    ellipse(ctx, x, y - 147, 21, 24, lit ? "#fff3c4" : "#d8c9a3");
    if (lit) {
      // The relit beam sweeps the cloud sea, guiding sky koi home.
      const beamA = t * 0.45;
      for (const dir of [0, Math.PI]) {
        ctx.save();
        ctx.translate(x, y - 147);
        ctx.rotate(beamA + dir);
        const beam = ctx.createLinearGradient(0, 0, 560, 0);
        beam.addColorStop(0, "rgba(255,230,160,0.5)");
        beam.addColorStop(1, "rgba(255,230,160,0)");
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(560, -64); ctx.lineTo(560, 64); ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.beginPath();
    ctx.moveTo(x - 44, y - 176); ctx.lineTo(x, y - 226); ctx.lineTo(x + 44, y - 176); ctx.closePath();
    ctx.fillStyle = "#3d405b"; ctx.fill();
    roundRect(ctx, x - 14, y + 138, 28, 58, 12, "#5a3a2a");
  } else if (mark.id === "observ-dome") {
    ellipse(ctx, x + 8, y + 92, 104, 20, "rgba(30,40,60,0.3)");
    roundRect(ctx, x - 76, y - 6, 152, 100, 10, "#dfe8f5");
    ctx.beginPath();
    ctx.arc(x, y - 4, 80, Math.PI, 0);
    ctx.closePath();
    const dome = ctx.createLinearGradient(0, y - 90, 0, y);
    dome.addColorStop(0, "#7fb2e0"); dome.addColorStop(1, "#46689c");
    ctx.fillStyle = dome; ctx.fill();
    ctx.save();
    ctx.translate(x + 26, y - 52);
    ctx.rotate(-0.62);
    roundRect(ctx, -12, -86, 24, 96, 10, "#c9962e");
    roundRect(ctx, -16, -96, 32, 20, 8, "#8a6414");
    ctx.restore();
    roundRect(ctx, x - 15, y + 38, 30, 56, 13, "#46689c");
    for (const wx of [-52, 38]) roundRect(ctx, x + wx, y + 22, 22, 22, 5, "#ffe9a8");
  }
}

function drawLabel(ctx, x, y, text) {
  ctx.font = "600 19px Georgia, serif";
  const w = ctx.measureText(text).width + 26;
  roundRect(ctx, x - w / 2, y - 17, w, 34, 17, "rgba(20,28,48,0.72)");
  ctx.strokeStyle = "rgba(255,222,150,0.65)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 17, w, 34, 17);
  ctx.stroke();
  ctx.fillStyle = "#ffeec4";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y + 1);
}

export function drawKeeper(ctx, person, t, isPlayer) {
  const bob = person.moving ? Math.abs(Math.sin(person.bob)) * 5 : Math.sin(t * 2 + person.bob) * 1.6;
  const x = person.x, y = person.y - bob;
  ellipse(ctx, person.x + 4, person.y + 24, 21, 7, "rgba(25,45,35,0.35)");
  // Cloak with a fluttering hem, hood, scarf, and the lantern itself.
  const flutter = Math.sin(t * 7 + person.bob) * (person.moving ? 5 : 2);
  ctx.beginPath();
  ctx.moveTo(x, y - 34);
  ctx.quadraticCurveTo(x - 21, y - 6, x - 17 - flutter * person.facing, y + 24);
  ctx.quadraticCurveTo(x, y + 17, x + 17 - flutter * person.facing, y + 24);
  ctx.quadraticCurveTo(x + 21, y - 6, x, y - 34);
  ctx.closePath();
  ctx.fillStyle = person.cloak;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y - 34);
  ctx.quadraticCurveTo(x - 15, y - 2, x - 10, y + 22);
  ctx.lineTo(x + 2, y + 22);
  ctx.quadraticCurveTo(x - 4, y - 4, x, y - 34);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.fill();
  ellipse(ctx, x, y - 40, 15, 16, person.cloak);
  ellipse(ctx, x + 3 * person.facing, y - 38, 10.5, 11.5, "#f2c9a0");
  ctx.fillStyle = "#3a2a20";
  ellipse(ctx, x + 7 * person.facing, y - 39, 2.1, 2.6, "#3a2a20");
  // Scarf streaming behind, against the direction of travel.
  ctx.beginPath();
  ctx.moveTo(x - 6 * person.facing, y - 28);
  ctx.quadraticCurveTo(x - 30 * person.facing, y - 24 + flutter,
    x - 42 * person.facing, y - 12 + flutter * 1.6);
  ctx.quadraticCurveTo(x - 26 * person.facing, y - 14, x - 4 * person.facing, y - 18);
  ctx.closePath();
  ctx.fillStyle = isPlayer ? "#ffd166" : "rgba(255,255,255,0.75)";
  ctx.fill();
  if (isPlayer) {
    const lx = x + 24 * person.facing, ly = y - 6 + Math.sin(t * 3.2) * 3;
    ctx.strokeStyle = "#5a3a2a";
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x + 10 * person.facing, y - 14);
    ctx.lineTo(lx, ly - 14);
    ctx.stroke();
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 86);
    glow.addColorStop(0, "rgba(255,222,140,0.9)");
    glow.addColorStop(1, "rgba(255,222,140,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 88, ly - 88, 176, 176);
    roundRect(ctx, lx - 8, ly - 13, 16, 24, 5, "#7a4a24");
    ellipse(ctx, lx, ly - 1, 5.5, 7.5, "#fff3c4");
  }
}

function drawKoi(ctx, state) {
  for (const koi of state.koi) {
    const pos = koiPos(koi, state.t);
    const sx = pos.x - state.cam.x, sy = pos.y - state.cam.y;
    if (sx < -160 || sy < -160 || sx > state.view.w + 160 || sy > state.view.h + 160) continue;
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(pos.angle);
    ctx.scale(koi.size, koi.size);
    const wiggle = Math.sin(state.t * 5 + koi.phase) * 0.22;
    ctx.beginPath();
    ctx.moveTo(34, 0);
    ctx.quadraticCurveTo(6, -15, -26, -6 + wiggle * 18);
    ctx.quadraticCurveTo(-14, 0, -26, 7 + wiggle * 18);
    ctx.quadraticCurveTo(6, 15, 34, 0);
    ctx.fillStyle = `hsla(${koi.hue} 82% 66% / 0.92)`;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-24, wiggle * 18);
    ctx.lineTo(-46, -16 + wiggle * 26);
    ctx.lineTo(-42, 2 + wiggle * 18);
    ctx.lineTo(-46, 18 + wiggle * 26);
    ctx.closePath();
    ctx.fillStyle = `hsla(${koi.hue} 85% 74% / 0.8)`;
    ctx.fill();
    ellipse(ctx, 20, -4, 3.2, 3.2, "#22304a");
    ctx.beginPath();
    ctx.arc(2, 0, 13, -1.1, 1.1);
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }
}

function drawSmallLife(ctx, state) {
  const { cam, view, t } = state;
  // Birds: two-stroke wings crossing the whole sky.
  ctx.strokeStyle = "rgba(35,48,74,0.85)";
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  for (const bird of state.birds) {
    const x = bird.x - cam.x * 0.8, y = bird.y - cam.y * 0.8;
    if (x < -40 || y < -40 || x > view.w + 40 || y > view.h + 40) continue;
    const flap = Math.sin(t * 9 + bird.phase) * 7 * bird.size;
    ctx.beginPath();
    ctx.moveTo(x - 13 * bird.size, y - flap);
    ctx.quadraticCurveTo(x - 4 * bird.size, y + 3, x, y);
    ctx.quadraticCurveTo(x + 5 * bird.size, y + 3, x + 14 * bird.size, y - flap);
    ctx.stroke();
  }
  // Butterflies loop over the flower beds.
  for (const fly of state.butterflies) {
    const x = fly.cx + Math.sin(t * 0.7 + fly.phase) * 90;
    const y = fly.cy + Math.cos(t * 0.9 + fly.phase) * 46 + Math.sin(t * 6 + fly.phase) * 4;
    if (x - cam.x < -30 || y - cam.y < -30 || x - cam.x > view.w + 30 || y - cam.y > view.h + 30) continue;
    const flap = Math.abs(Math.sin(t * 14 + fly.phase)) * 0.8 + 0.2;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(flap, 1);
    ellipse(ctx, -6, 0, 7, 5, `hsla(${fly.hue} 90% 72% / 0.95)`);
    ellipse(ctx, 6, 0, 7, 5, `hsla(${fly.hue} 90% 72% / 0.95)`);
    ctx.restore();
  }
}

function drawMotes(ctx, state, pal) {
  const night = pal.dark > 0.25;
  for (const mote of state.motes) {
    const x = mote.x - state.cam.x, y = mote.y - state.cam.y;
    if (x < -20 || y < -20 || x > state.view.w + 20 || y > state.view.h + 20) continue;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(state.t * 2 + mote.phase));
    ctx.globalAlpha = tw * (night ? 0.95 : 0.55);
    ellipse(ctx, mote.x, mote.y, mote.size * (night ? 1.5 : 1), mote.size * (night ? 1.5 : 1),
      night ? "#ffe98a" : "#fff6d8");
  }
  ctx.globalAlpha = 1;
}

export function drawWorld(ctx, state) {
  const pal = dayPalette(state.dayT);
  drawSky(ctx, state, pal);
  drawCloudSea(ctx, state, pal);
  ctx.save();
  ctx.translate(-state.cam.x, -state.cam.y);
  // Bridge shadows on the cloud sea far below sell the height.
  ctx.save();
  ctx.translate(46, 130);
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = "#1d2c4a";
  ctx.lineWidth = 52;
  ctx.lineCap = "round";
  for (const [a, b] of BRIDGES) {
    const A = islandById(a), B = islandById(b);
    ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
  }
  ctx.restore();
  for (const [a, b] of BRIDGES) drawBridge(ctx, islandById(a), islandById(b), state.t);
  for (const isle of ISLANDS) drawIsland(ctx, isle, state.t);
  drawRouteDots(ctx, state.t);
  drawDecor(ctx, state);
  for (const crystal of state.crystals) drawCrystal(ctx, crystal, state.t);
  if (state.beacon) {
    const pulse = 16 + Math.sin(state.t * 5) * 5;
    ctx.beginPath();
    ctx.arc(state.beacon.x, state.beacon.y, pulse, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,209,102,0.95)";
    ctx.lineWidth = 4;
    ctx.stroke();
    ellipse(ctx, state.beacon.x, state.beacon.y, 5, 5, "#ffd166");
  }
  for (const mark of LANDMARKS) drawLandmark(ctx, state, mark);
  const cast = [...state.folk.map((p) => ({ p, hero: false })),
    { p: state.player, hero: true }].sort((a, b) => a.p.y - b.p.y);
  for (const { p, hero } of cast) drawKeeper(ctx, p, state.t, hero);
  // Islanders greet the keeper when she passes close.
  ctx.font = "600 17px Georgia, serif";
  for (const person of state.folk) {
    const near = Math.hypot(person.x - state.player.x, person.y - state.player.y) < 190;
    if (!near) continue;
    const w = ctx.measureText(person.line).width + 28;
    roundRect(ctx, person.x - w / 2, person.y - 118, w, 36, 16, "rgba(255,252,240,0.94)");
    ctx.beginPath();
    ctx.moveTo(person.x - 8, person.y - 84);
    ctx.lineTo(person.x + 8, person.y - 84);
    ctx.lineTo(person.x, person.y - 70);
    ctx.closePath();
    ctx.fillStyle = "rgba(255,252,240,0.94)";
    ctx.fill();
    ctx.fillStyle = "#33415c";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(person.line, person.x, person.y - 99);
  }
  for (const mark of LANDMARKS) {
    const pos = landmarkPos(mark);
    const lift = mark.id === "ember-lamp" ? 268 : mark.id === "mill-door" ? 252 : 168;
    drawLabel(ctx, pos.x, pos.y - lift, mark.label);
  }
  drawKoi(ctx, state);
  drawMotes(ctx, state, pal);
  ctx.restore();
  drawSmallLife(ctx, state);
  // Night falls as a blue veil; the lantern punches a warm hole in it.
  if (pal.dark > 0.02) {
    ctx.fillStyle = `rgba(16,24,58,${pal.dark * 0.72})`;
    ctx.fillRect(0, 0, state.view.w, state.view.h);
    const px = state.player.x - state.cam.x, py = state.player.y - state.cam.y;
    const hole = ctx.createRadialGradient(px, py, 30, px, py, 330);
    hole.addColorStop(0, "rgba(255,214,130,0.34)");
    hole.addColorStop(1, "rgba(255,214,130,0)");
    ctx.fillStyle = hole;
    ctx.fillRect(0, 0, state.view.w, state.view.h);
  }
  const vig = ctx.createRadialGradient(state.view.w / 2, state.view.h / 2, state.view.h * 0.42,
    state.view.w / 2, state.view.h / 2, state.view.h * 0.95);
  vig.addColorStop(0, "rgba(10,16,34,0)");
  vig.addColorStop(1, "rgba(10,16,34,0.32)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, state.view.w, state.view.h);
  return pal;
}
