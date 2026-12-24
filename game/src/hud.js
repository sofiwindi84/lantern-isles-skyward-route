// The keeper's instruments: quest card, crystal tally, clock, the chart
// of the isles in the corner, and an arrow that always knows the way.

import { ISLANDS, BRIDGES, WORLD, islandById } from "./world.js";

function panel(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fillStyle = "rgba(18,26,48,0.78)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,222,150,0.55)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, align = "left", weight = "600") {
  ctx.font = `${weight} ${size}px Georgia, serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

export function drawMinimap(ctx, state) {
  const w = 318, h = 212, x = state.view.w - w - 18, y = 18;
  panel(ctx, x, y, w, h);
  text(ctx, "Chart of the Lantern Isles", x + w / 2, y + 22, 17, "#ffeec4", "center");
  const mx = x + 30, my = y + 50, mw = w - 60, mh = h - 72;
  const sx = (wx) => mx + (wx / WORLD.width) * mw;
  const sy = (wy) => my + (wy / WORLD.height) * mh;
  // The skyward route, dotted gold, exactly as it lies in the world.
  ctx.strokeStyle = "rgba(255,209,102,0.9)";
  ctx.lineWidth = 2.4;
  ctx.setLineDash([5, 5]);
  for (const [a, b] of BRIDGES) {
    const A = islandById(a), B = islandById(b);
    ctx.beginPath();
    ctx.moveTo(sx(A.x), sy(A.y));
    ctx.lineTo(sx(B.x), sy(B.y));
    ctx.stroke();
  }
  ctx.setLineDash([]);
  for (const isle of ISLANDS) {
    ctx.beginPath();
    ctx.ellipse(sx(isle.x), sy(isle.y), (isle.rx / WORLD.width) * mw,
      (isle.ry / WORLD.height) * mh, 0, 0, Math.PI * 2);
    ctx.fillStyle = `hsl(${isle.hue} 48% 52%)`;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,240,200,0.7)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  for (const crystal of state.crystals) {
    if (crystal.taken) continue;
    ctx.beginPath();
    ctx.arc(sx(crystal.x), sy(crystal.y), 2.6, 0, Math.PI * 2);
    ctx.fillStyle = "#8feaff";
    ctx.fill();
  }
  if (state.objective) {
    const pulse = 7 + Math.sin(state.t * 5) * 2.6;
    ctx.beginPath();
    ctx.arc(sx(state.objective.x), sy(state.objective.y), pulse, 0, Math.PI * 2);
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 2.6;
    ctx.stroke();
    text(ctx, "★", sx(state.objective.x), sy(state.objective.y) + 1, 15, "#ffd166", "center");
  }
  // The keeper, a warm dot with a white heart.
  ctx.beginPath();
  ctx.arc(sx(state.player.x), sy(state.player.y), 6.5, 0, Math.PI * 2);
  ctx.fillStyle = "#ff9f43";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(sx(state.player.x), sy(state.player.y), 2.8, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  text(ctx, "N ↑", x + w - 34, y + 22, 15, "#cfe3ff", "center");
}

export function drawHud(ctx, state, pal) {
  const { view, quest } = state;
  // Quest card, top left.
  panel(ctx, 18, 18, 430, 138);
  text(ctx, "✦ LANTERN ISLES", 40, 46, 25, "#ffe9b8");
  text(ctx, "The Skyward Route", 40, 74, 17, "#cfe3ff", "left", "italic 600");
  text(ctx, quest.title, 40, 104, 19, "#ffd166");
  text(ctx, quest.text, 40, 130, 17.5, "#f4f1e6");
  // Crystal tally and clock, under the quest card.
  panel(ctx, 18, 168, 430, 54);
  ctx.save();
  ctx.translate(52, 195);
  ctx.beginPath();
  ctx.moveTo(0, -15); ctx.lineTo(8, -3); ctx.lineTo(5, 13); ctx.lineTo(-5, 13); ctx.lineTo(-8, -3);
  ctx.closePath();
  ctx.fillStyle = "#5fd4e8";
  ctx.fill();
  ctx.restore();
  text(ctx, `Sky crystals  ${state.crystalsHeld} / 6`, 74, 195, 19, "#eaf6ff");
  const hours = Math.floor(((state.dayT + 0.25) % 1) * 24);
  const mins = Math.floor((((state.dayT + 0.25) % 1) * 24 - hours) * 60);
  const clock = `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
  text(ctx, `${pal.dark > 0.25 ? "☾" : "☀"} ${clock} ${pal.name}`, 428, 195, 18, "#ffeec4", "right");
  // Where am I, bottom left above the controls.
  text(ctx, `📍 ${state.place}`, 30, view.h - 66, 20, "#ffffff");
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.6)";
  ctx.shadowBlur = 6;
  text(ctx, `📍 ${state.place}`, 30, view.h - 66, 20, "#ffffff");
  ctx.restore();
  // Controls bar.
  panel(ctx, 18, view.h - 52, view.w - 36, 38);
  text(ctx, "WASD / arrows — walk      Shift — hurry      Click — set a travel beacon      E — tend the light      M — chart      R — rest at the harbor",
    view.w / 2, view.h - 33, 17, "#e8eefc", "center");
  text(ctx, `${Math.round(state.distance)} paces walked`, view.w - 34, view.h - 66, 17, "#ffeec4", "right");

  // Objective arrow rides above the keeper, pointing down the route.
  if (state.objective) {
    const px = state.player.x - state.cam.x, py = state.player.y - state.cam.y;
    const dx = state.objective.x - state.player.x, dy = state.objective.y - state.player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 150) {
      const ang = Math.atan2(dy, dx);
      const ax = px + Math.cos(ang) * 74, ay = py - 66 + Math.sin(ang) * 40;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(17, 0); ctx.lineTo(-9, -10); ctx.lineTo(-4, 0); ctx.lineTo(-9, 10);
      ctx.closePath();
      ctx.fillStyle = "#ffd166";
      ctx.fill();
      ctx.strokeStyle = "rgba(90,60,10,0.8)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
      text(ctx, `${state.objective.label} · ${Math.round(dist)}`, ax, ay - 26, 16, "#ffeec4", "center");
    }
  }

  if (state.toast && state.t < state.toast.until) {
    ctx.font = "600 21px Georgia, serif";
    const w = ctx.measureText(state.toast.text).width + 52;
    panel(ctx, view.w / 2 - w / 2, view.h - 128, w, 46);
    text(ctx, state.toast.text, view.w / 2, view.h - 104, 21, "#ffeec4", "center");
  }

  if (state.banner) {
    ctx.fillStyle = "rgba(14,20,40,0.45)";
    ctx.fillRect(0, 0, view.w, view.h);
    panel(ctx, view.w / 2 - 360, view.h / 2 - 130, 720, 260);
    text(ctx, "✦ THE ROUTE IS LIT ✦", view.w / 2, view.h / 2 - 74, 40, "#ffe9b8", "center");
    text(ctx, "The Ember Lighthouse burns, the Moon Shrine bell has rung,", view.w / 2, view.h / 2 - 22, 21, "#f4f1e6", "center");
    text(ctx, "and every sky koi can find its way home.", view.w / 2, view.h / 2 + 8, 21, "#f4f1e6", "center");
    text(ctx, `${state.crystalsHeld} crystals gathered · ${Math.round(state.distance)} paces · ${state.elapsed} on the route`,
      view.w / 2, view.h / 2 + 52, 19, "#cfe3ff", "center");
    text(ctx, "Keep exploring — the isles are yours.  (R returns to the harbor)", view.w / 2, view.h / 2 + 92, 18, "#ffd166", "center");
  }
}
