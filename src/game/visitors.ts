// Who is outside the window, and how each of them flies. No DOM, no clocks: time comes in
// as `dt` and chance as `random`, so every behaviour can be replayed in a test.
import { type Layout } from './layout';

/** All tunable timing lives here (seconds unless stated). */
export const VISITS = {
  maxVisitors: 5,
  lifetime: [30, 90] as const,
  replacementDelay: [2, 8] as const,
  targetGrace: 5,
  arriveSeconds: 2.5,
  departSeconds: 2.5,
  /** The secret date: chance when the page opens, matching the old 3% per sky. */
  duoOnLoad: 0.03,
  /** And per arriving moth: five arrivals add up to the same 3%. */
  duoPerArrival: 1 - Math.pow(1 - 0.03, 1 / 5),
  duoStay: [60, 90] as const,
  /** Quiet time after the couple leaves before they can come back. */
  duoCooldown: 600,
};

export type Random = () => number;
export const between = (random: Random, [low, high]: readonly [number, number]) => low + random() * (high - low);

export interface Visitor {
  id: number;
  slot: number;
  /** Position inside the layout's flight area, 0..1, so a resize never teleports anyone. */
  u: number; v: number;
  tu: number; tv: number;
  /** Velocity in sky pixels per second. */
  vx: number; vy: number;
  speed: number;
  turn: number;
  turnIn: number;
  hover: number;
  amplitude: number;
  bobRate: number;
  phase: number;
  clock: number;
  age: number;
  stay: number;
  /** 0 is not there yet (or gone), 1 is fully present. */
  presence: number;
  leaving: boolean;
  /** How close to the window pane, 0..1. */
  near: number;
  nearGoal: number;
}

const START: ReadonlyArray<readonly [number, number]> = [[.06, .1], [.94, .14], [.5, .5], [.1, .92], [.9, .88]];
const SPACING = 74;

function pixels(layout: Layout, u: number, v: number): [number, number] {
  const a = layout.flight;
  return [a.left + u * (a.right - a.left), a.top + v * (a.bottom - a.top)];
}

/** Of a few random spots, the one furthest from everyone else. */
function openSpot(random: Random, others: ReadonlyArray<Visitor>): [number, number] {
  let best: [number, number] = [random(), random()], room = -1;
  for (let i = 0; i < 4; i++) {
    const spot: [number, number] = i ? [random(), random()] : best;
    const nearest = Math.min(9, ...others.map(o => Math.hypot((spot[0] - o.tu) * 3, (spot[1] - o.tv) * 2)));
    if (nearest > room) { best = spot; room = nearest; }
  }
  return best;
}

export function createVisitor(random: Random, id: number, slot: number, others: ReadonlyArray<Visitor>, how: 'present' | 'arriving'): Visitor {
  const [su, sv] = START[slot % START.length];
  const [tu, tv] = how === 'present' ? [su, sv] : openSpot(random, others);
  const fromLeft = random() < .5;
  return {
    id, slot,
    u: how === 'present' ? su : fromLeft ? -.12 : 1.12,
    v: how === 'present' ? sv : random(),
    tu, tv, vx: 0, vy: 0,
    speed: between(random, [9, 24]),
    turn: between(random, [.7, 1.8]),
    turnIn: between(random, [4, 12]),
    hover: how === 'present' ? between(random, [0, 3]) : 0,
    amplitude: between(random, [3, 7]),
    bobRate: between(random, [.5, 1.1]),
    phase: random() * Math.PI * 2,
    clock: 0, age: 0,
    stay: between(random, VISITS.lifetime),
    presence: how === 'present' ? 1 : 0,
    leaving: false,
    near: 0, nearGoal: 0,
  };
}

/** Someone is pointing at, or has selected, this moth: it will not slip away just now. */
export function keepVisitor(moth: Visitor) {
  moth.stay = Math.max(moth.stay, moth.age + VISITS.targetGrace);
  if (moth.leaving) {
    moth.leaving = false;
    moth.tu = Math.min(.95, Math.max(.05, moth.u));
    moth.tv = Math.min(1, Math.max(0, moth.v));
  }
}

/** Advance one moth. Returns false once it has left the sky. */
export function flyVisitor(moth: Visitor, others: ReadonlyArray<Visitor>, dt: number, random: Random, layout: Layout, still: boolean): boolean {
  moth.age += dt;
  if (!moth.leaving && moth.age >= moth.stay) {
    moth.leaving = true;
    moth.tu = moth.u < .5 ? -.25 : 1.25;
    moth.hover = 0;
  }
  if (still) {
    // Reduced motion: moths simply appear and disappear where they are.
    if (moth.leaving) return false;
    if (moth.presence < 1) { moth.presence = 1; moth.u = moth.tu; moth.v = moth.tv; }
    return true;
  }
  moth.clock += dt;
  moth.presence = Math.min(1, Math.max(0, moth.presence + (moth.leaving ? -dt / VISITS.departSeconds : dt / VISITS.arriveSeconds)));
  if (moth.leaving && moth.presence === 0) return false;

  if (!moth.leaving) {
    moth.turnIn -= dt;
    if (moth.turnIn <= 0) {
      [moth.tu, moth.tv] = openSpot(random, others);
      moth.turnIn = between(random, [4, 12]);
      moth.nearGoal = random() < .18 ? 1 : 0; // now and then someone comes up to the glass
    }
  }

  const [x, y] = pixels(layout, moth.u, moth.v);
  const [tx, ty] = pixels(layout, moth.tu, moth.tv);
  const dx = tx - x, dy = ty - y, distance = Math.hypot(dx, dy);
  const hurry = moth.leaving || moth.presence < 1 ? 2 : 1;
  let wantX = 0, wantY = 0;
  if (moth.hover > 0) moth.hover -= dt;
  else if (distance > 5) {
    const pace = Math.min(moth.speed * hurry, distance);
    wantX = dx / distance * pace; wantY = dy / distance * pace;
  } else if (!moth.leaving) {
    moth.hover = between(random, [1, 5]);
    [moth.tu, moth.tv] = openSpot(random, others);
  }
  for (const other of others) {
    if (other === moth || other.leaving) continue;
    const [ox, oy] = pixels(layout, other.u, other.v);
    const gap = Math.hypot(x - ox, y - oy);
    if (gap >= SPACING) continue;
    const angle = gap > .5 ? Math.atan2(y - oy, x - ox) : moth.slot * 2.4;
    const push = (SPACING - gap) / SPACING * 30;
    wantX += Math.cos(angle) * push; wantY += Math.sin(angle) * push;
  }
  // Steering towards the wanted velocity is what keeps turns and reversals soft.
  const steer = Math.min(1, moth.turn * dt);
  moth.vx += (wantX - moth.vx) * steer;
  moth.vy += (wantY - moth.vy) * steer;
  const a = layout.flight;
  // Once inside the flight area a moth stays inside; one still on its way in is left alone.
  const step = (at: number, by: number) => !moth.leaving && at >= 0 && at <= 1 ? Math.min(1, Math.max(0, at + by)) : at + by;
  moth.u = step(moth.u, moth.vx * dt / (a.right - a.left));
  moth.v = step(moth.v, moth.vy * dt / (a.bottom - a.top));
  moth.near += (moth.nearGoal - moth.near) * Math.min(1, dt * .4);
  return true;
}

export function visitorPosition(moth: Visitor, layout: Layout, still = false) {
  const [x, y] = pixels(layout, moth.u, moth.v);
  if (still) return { x, y };
  return {
    x: x + Math.sin(moth.clock * moth.bobRate + moth.phase) * moth.amplitude,
    y: y + Math.sin(moth.clock * moth.bobRate * 1.7 + moth.phase * 2) * moth.amplitude * .7,
  };
}
