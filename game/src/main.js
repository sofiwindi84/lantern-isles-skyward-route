// Lantern Isles — The Skyward Route.
// You are the new lantern keeper of a floating archipelago. Gather sky
// crystals, carry their light across the bridges to relight the Ember
// Lighthouse, ring the Moon Shrine bell, and come home to the harbor.
// The whole world is open from the first step: the quest is a route
// through it, never a fence around it.

import { WORLD, LANDMARKS, landmarkPos, scatterDecor, placeCrystals,
  isWalkable, nearestIslandName } from "./world.js";
import { makeIslanders, updateIslanders, makeKoi, makeBirds, updateBirds,
  makeButterflies, makeMotes, updateMotes, makeClouds, updateClouds } from "./actors.js";
import { drawWorld } from "./render.js";
import { drawHud, drawMinimap } from "./hud.js";

const canvas = document.getElementById("sky");
const ctx = canvas.getContext("2d");
document.getElementById("fallback").remove();

const QUESTS = [
  { title: "Quest · Gather the light", text: "Collect 6 sky crystals from the isles' edges." },
  { title: "Quest · Carry the light east", text: "Reach the Ember Lighthouse, press E at its door." },
  { title: "Quest · Wake the moon", text: "Ring the Moon Shrine bell — press E at the arch." },
  { title: "Quest · Come home", text: "Return to Keeper Wren at the harbor, press E." },
  { title: "The route is lit", text: "Free roam: every isle, bridge and crystal is yours to wander." },
];

const state = {
  view: { w: canvas.width, h: canvas.height },
  t: 0,
  dayT: 0.16,
  cam: { x: 0, y: 0 },
  player: {
    x: 460, y: 1460, vx: 0, vy: 0, facing: 1, moving: false,
    bob: 0, cloak: "#14666e", name: "Keeper",
  },
  folk: makeIslanders(),
  koi: makeKoi(),
  birds: makeBirds(),
  butterflies: makeButterflies(),
  motes: makeMotes(),
  clouds: makeClouds(),
  decor: scatterDecor(),
  crystals: placeCrystals(),
  crystalsHeld: 0,
  quest: { stage: 0, ...QUESTS[0] },
  objective: null,
  beacon: null,
  toast: null,
  banner: false,
  place: "Harbor of Kites",
  distance: 0,
  startedAt: performance.now(),
  elapsed: "0:00",
  showChart: true,
  sparkles: [],
};

const keys = new Set();
let touchVector = null;

function toast(text, seconds = 3.4) {
  state.toast = { text, until: state.t + seconds };
}

function setStage(stage) {
  state.quest = { stage, ...QUESTS[stage] };
  refreshObjective();
}

function refreshObjective() {
  const stage = state.quest.stage;
  if (stage === 0) {
    let best = null, bestD = Infinity;
    for (const crystal of state.crystals) {
      if (crystal.taken) continue;
      const d = Math.hypot(crystal.x - state.player.x, crystal.y - state.player.y);
      if (d < bestD) { bestD = d; best = crystal; }
    }
    state.objective = best ? { x: best.x, y: best.y, label: "Sky crystal" } : null;
  } else if (stage >= 1 && stage <= 3) {
    const id = ["", "ember-lamp", "shrine-bell", "keeper"][stage];
    const mark = LANDMARKS.find((m) => m.id === id);
    const pos = landmarkPos(mark);
    state.objective = { x: pos.x, y: pos.y + 120, label: mark.label };
  } else {
    state.objective = null;
  }
}

function burst(x, y, color) {
  for (let i = 0; i < 22; i++) {
    const ang = (i / 22) * Math.PI * 2;
    state.sparkles.push({
      x, y, vx: Math.cos(ang) * (50 + (i % 5) * 22),
      vy: Math.sin(ang) * (50 + (i % 5) * 22) - 34,
      life: 0.85, color,
    });
  }
}

function tendTheLight() {
  const stage = state.quest.stage;
  if (!state.objective || stage === 0 || stage === 4) return;
  const dist = Math.hypot(state.objective.x - state.player.x,
    state.objective.y - state.player.y);
  if (dist > 190) {
    toast(`The ${state.objective.label} is still ${Math.round(dist)} paces along the route.`);
    return;
  }
  if (stage === 1) {
    burst(state.objective.x, state.objective.y - 240, "#ffd166");
    toast("The Ember Lighthouse blazes back to life! Its beam sweeps the cloud sea.", 5);
    setStage(2);
  } else if (stage === 2) {
    burst(state.objective.x, state.objective.y - 160, "#cdb4f6");
    toast("The Moon Shrine bell rings out over the isles.", 5);
    setStage(3);
  } else if (stage === 3) {
    burst(state.player.x, state.player.y - 60, "#8fe388");
    state.banner = true;
    setStage(4);
    setTimeout(() => { state.banner = false; }, 9000);
  }
}

function resetToHarbor() {
  state.player.x = 460;
  state.player.y = 1460;
  state.player.vx = 0;
  state.player.vy = 0;
  state.beacon = null;
  state.banner = false;
  snapCamera();
  toast("You rest a moment at the Harbor of Kites.");
}

function snapCamera() {
  state.cam.x = clamp(state.player.x - state.view.w / 2, -120, WORLD.width - state.view.w + 120);
  state.cam.y = clamp(state.player.y - state.view.h / 2, -120, WORLD.height - state.view.h + 120);
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function updatePlayer(dt) {
  const p = state.player;
  let ix = 0, iy = 0;
  if (keys.has("a") || keys.has("arrowleft")) ix -= 1;
  if (keys.has("d") || keys.has("arrowright")) ix += 1;
  if (keys.has("w") || keys.has("arrowup")) iy -= 1;
  if (keys.has("s") || keys.has("arrowdown")) iy += 1;
  if (touchVector) { ix = touchVector.x; iy = touchVector.y; }
  if ((ix || iy) && state.beacon) state.beacon = null;
  if (!ix && !iy && state.beacon) {
    const dx = state.beacon.x - p.x, dy = state.beacon.y - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 26) {
      state.beacon = null;
      toast("Beacon reached.");
    } else {
      ix = dx / dist; iy = dy / dist;
    }
  }
  const hurry = keys.has("shift") ? 1.65 : 1;
  const speed = 265 * hurry;
  const len = Math.hypot(ix, iy) || 1;
  const tx = (ix / len) * speed * (ix || iy ? 1 : 0);
  const ty = (iy / len) * speed * (ix || iy ? 1 : 0);
  // Movement has weight: the keeper leans into a stride and eases to rest.
  p.vx += (tx - p.vx) * Math.min(1, dt * 7);
  p.vy += (ty - p.vy) * Math.min(1, dt * 7);
  const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
  let moved = 0;
  if (isWalkable(nx, ny)) {
    moved = Math.hypot(nx - p.x, ny - p.y);
    p.x = nx; p.y = ny;
  } else if (isWalkable(nx, p.y)) {
    moved = Math.abs(nx - p.x);
    p.x = nx; p.vy *= 0.4;
  } else if (isWalkable(p.x, ny)) {
    moved = Math.abs(ny - p.y);
    p.y = ny; p.vx *= 0.4;
  } else {
    p.vx *= 0.55; p.vy *= 0.55;
    if (state.beacon && Math.hypot(p.vx, p.vy) < 24) {
      state.beacon = null;
      toast("The open sky bars that way — follow a bridge instead.");
    }
  }
  state.distance += moved / 14;
  p.moving = Math.hypot(p.vx, p.vy) > 26;
  if (Math.abs(p.vx) > 18) p.facing = p.vx < 0 ? -1 : 1;
  p.bob += dt * (p.moving ? 11 : 2.4);
  state.place = nearestIslandName(p.x, p.y);
}

function updateCrystals() {
  for (const crystal of state.crystals) {
    if (crystal.taken) continue;
    const dist = Math.hypot(crystal.x - state.player.x, crystal.y - state.player.y);
    if (dist < 58) {
      crystal.taken = true;
      state.crystalsHeld += 1;
      burst(crystal.x, crystal.y, "#8feaff");
      if (state.quest.stage === 0 && state.crystalsHeld >= 6) {
        toast("Six crystals hum in your lantern. Carry their light to the Ember Lighthouse!", 5);
        setStage(1);
      } else {
        toast(`Sky crystal gathered — ${state.crystalsHeld} in your lantern.`);
        refreshObjective();
      }
    }
  }
}

function updateSparkles(dt) {
  for (const spark of state.sparkles) {
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.vy += 130 * dt;
    spark.life -= dt;
  }
  state.sparkles = state.sparkles.filter((spark) => spark.life > 0);
}

function drawSparkles() {
  ctx.save();
  ctx.translate(-state.cam.x, -state.cam.y);
  for (const spark of state.sparkles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, spark.life * 1.6));
    ctx.beginPath();
    ctx.arc(spark.x, spark.y, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = spark.color;
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function frame(now) {
  const dt = Math.min(0.05, (now - frame.last) / 1000 || 0.016);
  frame.last = now;
  state.t += dt;
  state.dayT = (state.dayT + dt / 260) % 1;
  const secs = Math.floor((now - state.startedAt) / 1000);
  state.elapsed = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
  updatePlayer(dt);
  updateIslanders(state.folk, dt, state.t);
  updateBirds(state.birds, dt, state.t);
  updateMotes(state.motes, dt, state.t);
  updateClouds(state.clouds, dt);
  updateCrystals();
  updateSparkles(dt);
  if (state.quest.stage === 0 && Math.floor(state.t * 2) !== Math.floor((state.t - dt) * 2)) {
    refreshObjective();
  }
  // The camera trails the keeper with a lookahead toward her stride;
  // photo spots hold their framing still.
  if (!state.photo) {
  const lookX = state.player.x + state.player.vx * 0.55 - state.view.w / 2;
  const lookY = state.player.y + state.player.vy * 0.55 - state.view.h / 2;
  state.cam.x += (clamp(lookX, -120, WORLD.width - state.view.w + 120) - state.cam.x) * Math.min(1, dt * 3.2);
  state.cam.y += (clamp(lookY, -120, WORLD.height - state.view.h + 120) - state.cam.y) * Math.min(1, dt * 3.2);
  }
  const pal = drawWorld(ctx, state);
  drawSparkles();
  drawHud(ctx, state, pal);
  if (state.showChart) drawMinimap(ctx, state);
  requestAnimationFrame(frame);
}
frame.last = performance.now();

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
  keys.add(key === "shift" ? "shift" : key);
  if (key === "e") tendTheLight();
  if (key === "m") state.showChart = !state.showChart;
  if (key === "r") resetToHarbor();
});
window.addEventListener("keyup", (event) => {
  keys.delete(event.key.toLowerCase());
});
window.addEventListener("blur", () => keys.clear());

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * state.view.w,
    y: ((event.clientY - rect.top) / rect.height) * state.view.h,
  };
}

canvas.addEventListener("pointerdown", (event) => {
  const point = canvasPoint(event);
  if (event.pointerType === "touch") {
    touchVector = { x: 0, y: 0, ox: point.x, oy: point.y };
  } else {
    const wx = point.x + state.cam.x, wy = point.y + state.cam.y;
    if (isWalkable(wx, wy)) {
      state.beacon = { x: wx, y: wy };
      toast("Travel beacon set — the keeper walks the route to it.");
    } else {
      toast("That is open sky. Set your beacon on an isle or a bridge.");
    }
  }
});
canvas.addEventListener("pointermove", (event) => {
  if (!touchVector) return;
  const point = canvasPoint(event);
  const dx = point.x - touchVector.ox, dy = point.y - touchVector.oy;
  const len = Math.hypot(dx, dy);
  if (len > 14) touchVector = { ...touchVector, x: dx / len, y: dy / len };
});
for (const type of ["pointerup", "pointercancel", "pointerleave"]) {
  canvas.addEventListener(type, () => { touchVector = null; });
}

// Photo spots: ?shot=1..4 stages the keeper at four places along the
// route, so screenshots show the world the way a player meets it.
function stagePhotoSpot() {
  const shot = new URLSearchParams(location.search).get("shot");
  if (!shot) return;
  const spots = {
    1: { x: 858, y: 1232, dayT: 0.2, held: 3, stage: 0, toast: "Crossing to Crystal Grove — the skyward route ahead." },
    2: { x: 1740, y: 1330, dayT: 0.56, held: 6, stage: 1, toast: "Glass Falls at dusk — the lighthouse waits east." },
    3: { x: 2480, y: 1080, dayT: 0.76, held: 6, stage: 2, toast: "Night at the Moon Shrine — ring the bell (E)." },
    4: { x: 2884, y: 1736, dayT: 0.62, held: 6, stage: 3, camDy: -210, toast: "The Ember Lighthouse burns again — home to the harbor." },
  };
  const spot = spots[shot];
  if (!spot) return;
  state.photo = true;
  state.player.x = spot.x;
  state.player.y = spot.y;
  state.dayT = spot.dayT;
  state.crystalsHeld = spot.held;
  state.crystals.forEach((crystal, i) => { crystal.taken = i < spot.held; });
  state.distance = 420 + Number(shot) * 310;
  setStage(spot.stage);
  snapCamera();
  if (spot.camDy) state.cam.y += spot.camDy;
  toast(spot.toast, 60);
}

refreshObjective();
snapCamera();
stagePhotoSpot();
toast("Welcome, keeper. Gather 6 sky crystals — follow the golden route.", 6);
if (new URLSearchParams(location.search).get("shot")) {
  const shot = new URLSearchParams(location.search).get("shot");
  const lines = {
    1: "Crossing to Crystal Grove — the skyward route ahead.",
    2: "Glass Falls at dusk — the lighthouse waits east.",
    3: "Night at the Moon Shrine — ring the bell (E).",
    4: "The Ember Lighthouse burns again — home to the harbor.",
  };
  if (lines[shot]) toast(lines[shot], 60);
}
window.__lantern = state;
requestAnimationFrame(frame);
