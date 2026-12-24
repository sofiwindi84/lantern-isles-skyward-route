// The living layer: islanders who wander their home isles, sky koi that
// swim the air between them, birds, butterflies and wind-borne pollen.

import { ISLANDS, islandById } from "./world.js";

const ISLANDERS = [
  { name: "Wren",  island: "harbor", cloak: "#b84a39", line: "The route is yours, keeper." },
  { name: "Pell",  island: "harbor", cloak: "#3e7cb1", line: "Kites fly best at dusk." },
  { name: "Moss",  island: "grove",  cloak: "#4c956c", line: "Crystals hum when you near." },
  { name: "Ilsa",  island: "falls",  cloak: "#7b5ea7", line: "The falls sing in glass." },
  { name: "Tobin", island: "mill",   cloak: "#d9a441", line: "Wind's turning. Feel it?" },
  { name: "Sef",   island: "shrine", cloak: "#5468b8", line: "Ring the bell, wake the moon." },
  { name: "Ada",   island: "ember",  cloak: "#c1666b", line: "The beam guides the koi home." },
  { name: "Noor",  island: "observ", cloak: "#2a9d8f", line: "Stars keep the old map." },
  { name: "Bram",  island: "meadow", cloak: "#8a7967", line: "The meadow hums at noon." },
];

export function makeIslanders() {
  return ISLANDERS.map((person, i) => {
    const home = islandById(person.island);
    return {
      ...person,
      home,
      x: home.x + Math.cos(i * 2.4) * home.rx * 0.35,
      y: home.y + Math.sin(i * 2.4) * home.ry * 0.35,
      tx: home.x, ty: home.y,
      wait: i * 1.7, bob: i * 1.3, facing: 1, moving: false,
    };
  });
}

export function updateIslanders(folk, dt, t) {
  for (const person of folk) {
    person.bob = t * 6 + person.name.length;
    const dx = person.tx - person.x, dy = person.ty - person.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 8) {
      person.moving = false;
      person.wait -= dt;
      if (person.wait <= 0) {
        const ang = Math.random() * Math.PI * 2;
        const rad = 0.25 + Math.random() * 0.5;
        person.tx = person.home.x + Math.cos(ang) * person.home.rx * rad;
        person.ty = person.home.y + Math.sin(ang) * person.home.ry * rad;
        person.wait = 2 + Math.random() * 4;
      }
    } else {
      person.moving = true;
      person.facing = dx < 0 ? -1 : 1;
      const step = Math.min(dist, 42 * dt);
      person.x += (dx / dist) * step;
      person.y += (dy / dist) * step;
    }
  }
}

// Sky koi circle the isles in slow ribbons, indifferent to gravity.
export function makeKoi() {
  return ISLANDS.flatMap((isle, i) => [0, 1].map((k) => ({
    cx: isle.x, cy: isle.y,
    rx: isle.rx + 130 + k * 90, ry: isle.ry + 90 + k * 60,
    speed: (0.05 + k * 0.02) * (i % 2 ? -1 : 1),
    phase: i * 1.9 + k * 3.1,
    hue: [16, 195, 330, 45][(i + k) % 4],
    size: 0.8 + k * 0.35,
  })));
}

export function koiPos(koi, t) {
  const a = koi.phase + t * koi.speed;
  return {
    x: koi.cx + Math.cos(a) * koi.rx,
    y: koi.cy + Math.sin(a) * koi.ry + Math.sin(t * 0.9 + koi.phase) * 14,
    angle: Math.atan2(Math.cos(a) * koi.ry * Math.sign(koi.speed),
                      -Math.sin(a) * koi.rx * Math.sign(koi.speed)),
  };
}

export function makeBirds() {
  return Array.from({ length: 26 }, (_, i) => ({
    x: (i * 613) % 3600, y: 200 + ((i * 389) % 2000),
    vx: 26 + (i % 5) * 7, phase: i * 0.7, size: 0.7 + (i % 3) * 0.25,
  }));
}

export function updateBirds(birds, dt, t) {
  for (const bird of birds) {
    bird.x += bird.vx * dt;
    bird.y += Math.sin(t * 1.4 + bird.phase) * 12 * dt;
    if (bird.x > 3750) { bird.x = -150; bird.y = 150 + Math.random() * 2100; }
  }
}

export function makeButterflies() {
  return ISLANDS.flatMap((isle, i) => [0, 1, 2].map((k) => ({
    cx: isle.x + (k - 1) * isle.rx * 0.4,
    cy: isle.y + ((i + k) % 3 - 1) * isle.ry * 0.35,
    phase: i * 2.1 + k * 2.4,
    hue: [45, 300, 200, 130][(i + k) % 4],
  })));
}

// Pollen and leaves ride a constant west wind; at night the same motes
// become fireflies around the lantern light.
export function makeMotes() {
  return Array.from({ length: 130 }, (_, i) => ({
    x: (i * 271) % 3600, y: (i * 173) % 2400,
    drift: 18 + (i % 7) * 5, phase: i * 0.53, size: 1.4 + (i % 3),
  }));
}

export function updateMotes(motes, dt, t) {
  for (const mote of motes) {
    mote.x += (mote.drift + Math.sin(t + mote.phase) * 10) * dt;
    mote.y += Math.cos(t * 0.7 + mote.phase) * 9 * dt;
    if (mote.x > 3680) mote.x = -80;
    if (mote.y < -60) mote.y = 2460;
    if (mote.y > 2460) mote.y = -60;
  }
}

export function makeClouds() {
  return Array.from({ length: 34 }, (_, i) => ({
    x: (i * 457) % 3800 - 100, y: (i * 331) % 2600 - 100,
    w: 180 + (i % 5) * 70, speed: 7 + (i % 4) * 4, shade: i % 3,
  }));
}

export function updateClouds(clouds, dt) {
  for (const cloud of clouds) {
    cloud.x += cloud.speed * dt;
    if (cloud.x - cloud.w > 3750) cloud.x = -cloud.w - 60;
  }
}
