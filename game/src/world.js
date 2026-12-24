// The archipelago itself: islands, bridges, landmarks and scattered life.
// Everything is placed by hand or by a seeded scatter, so the world the
// minimap promises is exactly the world under the player's feet.

export const WORLD = { width: 3600, height: 2400 };

export const ISLANDS = [
  { id: "harbor",  name: "Harbor of Kites",   x: 520,  y: 1500, rx: 430, ry: 300, hue: 96,  seed: 11 },
  { id: "grove",   name: "Crystal Grove",     x: 1180, y: 980,  rx: 400, ry: 285, hue: 152, seed: 23 },
  { id: "falls",   name: "Glass Falls",       x: 1780, y: 1420, rx: 440, ry: 310, hue: 174, seed: 37 },
  { id: "mill",    name: "Windmill of Tides", x: 1720, y: 620,  rx: 390, ry: 270, hue: 78,  seed: 41 },
  { id: "shrine",  name: "Moon Shrine",       x: 2480, y: 980,  rx: 420, ry: 300, hue: 262, seed: 53 },
  { id: "ember",   name: "Ember Lighthouse",  x: 3050, y: 1560, rx: 430, ry: 310, hue: 28,  seed: 67 },
  { id: "meadow",  name: "Singing Meadow",    x: 980,  y: 1960, rx: 360, ry: 245, hue: 118, seed: 71 },
  { id: "observ",  name: "Star Observatory",  x: 2720, y: 480,  rx: 360, ry: 250, hue: 214, seed: 83 },
];

// Bridges are the skyward route: plank causeways the keeper can cross on
// foot, drawn as a dotted golden line on the minimap in the same order.
export const BRIDGES = [
  ["harbor", "grove"], ["grove", "mill"], ["grove", "falls"],
  ["falls", "shrine"], ["mill", "shrine"], ["shrine", "ember"],
  ["harbor", "meadow"], ["meadow", "falls"], ["shrine", "observ"],
];

export const LANDMARKS = [
  { id: "keeper",  island: "harbor", dx: -60,  dy: -40,  label: "Keeper Wren" },
  { id: "grove-heart", island: "grove", dx: 40, dy: -30, label: "Crystal Grove" },
  { id: "falls-lip", island: "falls", dx: 120, dy: -120, label: "Glass Falls" },
  { id: "mill-door", island: "mill", dx: 0, dy: -60, label: "Windmill of Tides" },
  { id: "shrine-bell", island: "shrine", dx: 0, dy: -70, label: "Moon Shrine" },
  { id: "ember-lamp", island: "ember", dx: 60, dy: -110, label: "Ember Lighthouse" },
  { id: "observ-dome", island: "observ", dx: 0, dy: -60, label: "Star Observatory" },
];

export function islandById(id) {
  return ISLANDS.find((isle) => isle.id === id);
}

export function landmarkPos(mark) {
  const isle = islandById(mark.island);
  return { x: isle.x + mark.dx, y: isle.y + mark.dy };
}

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Trees, flowers, stones and grass tufts, scattered once per island with a
// fixed seed: the same grove greets every keeper, every visit.
export function scatterDecor() {
  const decor = [];
  for (const isle of ISLANDS) {
    const rand = mulberry(isle.seed * 7919);
    const count = Math.round((isle.rx * isle.ry) / 5200);
    for (let i = 0; i < count; i++) {
      const ang = rand() * Math.PI * 2;
      const rad = Math.sqrt(rand()) * 0.88;
      const x = isle.x + Math.cos(ang) * isle.rx * rad;
      const y = isle.y + Math.sin(ang) * isle.ry * rad;
      const roll = rand();
      const kind = roll < 0.34 ? "tree" : roll < 0.62 ? "flower" : roll < 0.8 ? "grass" : "stone";
      decor.push({ kind, x, y, s: 0.7 + rand() * 0.8, tone: rand(), phase: rand() * 6.28 });
    }
  }
  return decor.sort((a, b) => a.y - b.y);
}

// Sky crystals wait at the far edges of the isles, so gathering them is a
// reason to leave the route and explore.
export function placeCrystals() {
  const spots = [
    ["harbor", 300, 150], ["meadow", -220, 90], ["meadow", 240, -120],
    ["grove", -280, -140], ["grove", 260, 150], ["mill", -250, 120],
    ["mill", 230, -150], ["falls", -300, 160], ["falls", 290, 90],
    ["shrine", -290, 140], ["shrine", 280, -160], ["observ", -220, -90],
    ["observ", 230, 110], ["ember", -300, -150], ["ember", 270, 170],
    ["harbor", -320, -170],
  ];
  return spots.map(([id, dx, dy], i) => {
    const isle = islandById(id);
    return { id: i, x: isle.x + dx, y: isle.y + dy, taken: false, phase: i * 0.9 };
  });
}

function insideEllipse(x, y, isle, pad = 0) {
  const nx = (x - isle.x) / (isle.rx + pad);
  const ny = (y - isle.y) / (isle.ry + pad);
  return nx * nx + ny * ny <= 1;
}

function nearSegment(x, y, ax, ay, bx, by, width) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len2));
  const px = ax + dx * t, py = ay + dy * t;
  return (x - px) * (x - px) + (y - py) * (y - py) <= width * width;
}

// A keeper walks on islands and bridges only; the open sky between them
// politely refuses, which is what makes the route a route.
export function isWalkable(x, y) {
  for (const isle of ISLANDS) if (insideEllipse(x, y, isle, -14)) return true;
  for (const [a, b] of BRIDGES) {
    const A = islandById(a), B = islandById(b);
    if (nearSegment(x, y, A.x, A.y, B.x, B.y, 46)) return true;
  }
  return false;
}

export function nearestIslandName(x, y) {
  for (const isle of ISLANDS) if (insideEllipse(x, y, isle, 0)) return isle.name;
  let best = null, bestD = Infinity;
  for (const isle of ISLANDS) {
    const d = (x - isle.x) ** 2 + (y - isle.y) ** 2;
    if (d < bestD) { bestD = d; best = isle; }
  }
  return best ? "The Skyward Route" : "Open Sky";
}
