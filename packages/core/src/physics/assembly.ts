export type Particle = {
  x: number;
  y: number;
  z: number;
  px: number;
  py: number;
  pz: number;
  pinned: boolean;
};

export type StrandKind = "main" | "lanyard" | "mini";

export type Strand = {
  id: string;
  kind: StrandKind;
  particles: Particle[];
  rest: number;
  radius: number;
  loop: boolean;
};

export type DragTarget = { strandId: string; index: number } | { strandId: "hub"; index: 0 };

export class CharmPhysics {
  anchor: Particle;
  clasp: Particle;
  hub: Particle;
  main: Strand;
  lanyard: Strand | null = null;
  minis: Strand[] = [];
  charmAngle = 0;
  charmAngVel = 0;
  twist = 0;
  twistVel = 0;
  dragging = false;
  drag: DragTarget | null = null;
  gravity = -980;
  damping = 0.978;
  charmHeight = 5;
  attachDrop = 1.35;

  constructor() {
    this.anchor = particle(0, 9.4, 0, true);
    this.clasp = particle(0, 7.6, 0, false);
    this.hub = particle(0, 6.2, 0, false);
    this.main = makeStrand("main", "main", this.hub, 3, 0.62, 2.4, 0, 0.1, false);
  }

  configure(opts: {
    lanyardStyle?: string;
    chainLength?: string;
    miniIds: string[];
    miniSizes: number[];
    charmHeight: number;
    claspAttachDrop?: number;
  }): void {
    this.charmHeight = opts.charmHeight;
    this.attachDrop = opts.claspAttachDrop ?? 1.35;
    this.hub.x = this.clasp.x;
    this.hub.y = this.clasp.y - this.attachDrop;
    this.hub.z = this.clasp.z;
    this.hub.px = this.hub.x;
    this.hub.py = this.hub.y;
    this.hub.pz = this.hub.z;
    this.main = makeStrand("main", "main", this.hub, 1, 0.42, 2.5, 0, 0, false);
    if (!opts.lanyardStyle || opts.lanyardStyle === "none") {
      this.lanyard = null;
    } else if (opts.lanyardStyle === "braid") {
      this.lanyard = makeLoop("lanyard", this.hub, 3.3, 0.55);
    } else {
      const links = opts.chainLength === "long" ? 12 : 8;
      const rest = opts.chainLength === "long" ? 0.58 : 0.48;
      this.lanyard = makeStrand("lanyard", "lanyard", this.hub, links, rest, 0.42, 2.15, 0.28, false);
    }
    const keep = new Map(this.minis.map((s) => [s.id, s]));
    this.minis = opts.miniIds.map((id, i) => {
      const prev = keep.get(id);
      if (prev) return prev;
      const side = i % 2 === 0 ? -1 : 1;
      const rank = Math.floor(i / 2) + 1;
      const x = side * (2.55 + rank * 0.7);
      const z = side * 0.35 + (i % 3) * 0.12;
      const size = opts.miniSizes[i] ?? 3;
      const links = size >= 5.5 ? 4 : 3;
      return makeStrand(id, "mini", this.hub, links, 0.55 + i * 0.08, size * 0.42, x, z, false);
    });
  }

  impulse(strength = 1): void {
    const kick = (p: Particle, s: number) => {
      p.px -= 0.18 * s * strength;
      p.pz += 0.06 * s * strength;
    };
    kick(this.hub, 0.6);
    kick(this.main.particles[this.main.particles.length - 1], 1);
    this.charmAngVel += 2.4 * strength;
    this.twistVel += 1.4 * strength;
    if (this.lanyard) kick(this.lanyard.particles[Math.floor(this.lanyard.particles.length / 2)], 1.1);
    for (const mini of this.minis) kick(mini.particles[mini.particles.length - 1], 1.2);
  }

  beginDrag(target: DragTarget): void {
    this.dragging = true;
    this.drag = target;
  }

  dragTo(x: number, y: number, z: number): void {
    if (!this.dragging || !this.drag) return;
    const p = this.resolve(this.drag);
    if (!p || p.pinned) return;
    p.x = x;
    p.y = y;
    p.z = z;
    p.px = x;
    p.py = y;
    p.pz = z;
  }

  endDrag(): void {
    this.dragging = false;
    this.drag = null;
  }

  step(dt: number): void {
    const h = Math.min(0.033, Math.max(0.008, dt));
    this.integrateParticle(this.clasp, h);
    this.integrateParticle(this.hub, h);
    this.integrateStrand(this.main, h);
    if (this.lanyard) this.integrateStrand(this.lanyard, h);
    for (const mini of this.minis) this.integrateStrand(mini, h);
    for (let k = 0; k < 14; k++) this.constrain();
    this.collide();
    if (this.lanyard && !this.lanyard.loop && !(this.dragging && this.drag?.strandId === "lanyard")) {
      this.lanyard.particles.forEach((p, i) => {
        const t = (i + 1) / this.lanyard!.particles.length;
        const targetX = 0.55 + 3.15 * t;
        p.x += (targetX - p.x) * 0.36;
        p.z += (0.38 - p.z) * 0.16;
        if (i === 1 && p.x < 2.15) p.x += (2.15 - p.x) * 0.7;
        if (i > 1 && p.y < this.hub.y - 0.7 && p.x < 3.05) p.x += (3.05 - p.x) * 0.72;
      });
      const first = this.lanyard.particles[0];
      first.x += (0.18 - first.x) * 0.7;
      first.y += (this.hub.y - this.lanyard.rest - first.y) * 0.45;
      first.z += (0.1 - first.z) * 0.4;
    }
    if (!this.dragging) {
      for (let k = 0; k < 8; k++) this.constrain();
      this.clasp.x = 0;
      this.clasp.z = 0;
      this.clasp.px = 0;
      this.clasp.pz = 0;
      this.hub.x = 0;
      this.hub.z = 0;
      this.hub.y += (this.clasp.y - this.attachDrop - this.hub.y) * 0.65;
      this.hub.px = 0;
      this.hub.py = this.hub.y;
      this.hub.pz = 0;
      const attach = this.charmAttach();
      attach.x += (0 - attach.x) * 0.82;
      attach.z += (0 - attach.z) * 0.82;
      attach.y += (this.hub.y - this.main.rest - attach.y) * 0.55;
      if (Math.abs(attach.x) < 0.12) attach.x = 0;
      if (Math.abs(attach.z) < 0.12) attach.z = 0;
      attach.px = attach.x;
      attach.pz = attach.z;
      if (this.lanyard && !this.lanyard.loop) {
        const first = this.lanyard.particles[0];
        first.x = 0.16;
        first.y = this.hub.y - this.lanyard.rest;
        first.z = 0.12;
        first.px = first.x;
        first.py = first.y;
        first.pz = first.z;
      }
    }
    this.integrateCharm(h);
    if (!this.dragging) {
      this.charmAngVel *= 0.92;
      this.twistVel *= 0.88;
      const attach = this.charmAttach();
      const aligned = Math.abs(attach.x - this.hub.x) < 0.05 && Math.abs(attach.z - this.hub.z) < 0.05;
      if (aligned) {
        this.charmAngle = 0;
        this.charmAngVel = 0;
      }
      this.twist += (0 - this.twist) * 0.18;
      if (Math.abs(this.twist) < 0.16) {
        this.twist = 0;
        this.twistVel = 0;
      }
    }
  }

  charmAttach(): Particle {
    return this.main.particles[this.main.particles.length - 1];
  }

  allDragParticles(): { target: DragTarget; particle: Particle }[] {
    const out: { target: DragTarget; particle: Particle }[] = [
      { target: { strandId: "hub", index: 0 }, particle: this.hub },
    ];
    const add = (strand: Strand) => {
      strand.particles.forEach((particle, index) => out.push({ target: { strandId: strand.id, index }, particle }));
    };
    add(this.main);
    if (this.lanyard) add(this.lanyard);
    for (const mini of this.minis) add(mini);
    return out;
  }

  private resolve(target: DragTarget): Particle | null {
    if (target.strandId === "hub") return this.hub;
    const strand = this.findStrand(target.strandId);
    return strand?.particles[target.index] ?? null;
  }

  private findStrand(id: string): Strand | null {
    if (id === "main") return this.main;
    if (id === "lanyard") return this.lanyard;
    return this.minis.find((s) => s.id === id) ?? null;
  }

  private integrateParticle(p: Particle, dt: number): void {
    if (p.pinned) return;
    if (this.dragging && this.drag && this.resolve(this.drag) === p) return;
    const vx = (p.x - p.px) * this.damping;
    const vy = (p.y - p.py) * this.damping;
    const vz = (p.z - p.pz) * this.damping;
    p.px = p.x;
    p.py = p.y;
    p.pz = p.z;
    p.x += vx;
    p.y += vy + this.gravity * dt * dt;
    p.z += vz * 0.985;
  }

  private integrateStrand(strand: Strand, dt: number): void {
    for (const p of strand.particles) this.integrateParticle(p, dt);
  }

  private constrain(): void {
    this.distance(this.anchor, this.clasp, 1.7);
    this.distance(this.clasp, this.hub, this.attachDrop);
    this.constrainStrand(this.main, this.hub);
    if (this.lanyard) this.constrainStrand(this.lanyard, this.hub);
    for (const mini of this.minis) this.constrainStrand(mini, this.hub);
  }

  private constrainStrand(strand: Strand, hub: Particle): void {
    this.distance(hub, strand.particles[0], strand.rest);
    for (let i = 0; i < strand.particles.length - 1; i++) {
      this.distance(strand.particles[i], strand.particles[i + 1], strand.rest);
    }
    if (strand.loop) this.distance(strand.particles[strand.particles.length - 1], hub, strand.rest);
  }

  private distance(a: Particle, b: Particle, rest: number): void {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dz = b.z - a.z;
    const dist = Math.hypot(dx, dy, dz) || 0.0001;
    const diff = (dist - rest) / dist;
    const aLock = a.pinned || (this.dragging && this.drag && this.resolve(this.drag) === a);
    const bLock = b.pinned || (this.dragging && this.drag && this.resolve(this.drag) === b);
    const aInv = aLock ? 0 : 1;
    const bInv = bLock ? 0 : 1;
    const sum = aInv + bInv || 1;
    a.x += dx * diff * (aInv / sum);
    a.y += dy * diff * (aInv / sum);
    a.z += dz * diff * (aInv / sum);
    b.x -= dx * diff * (bInv / sum);
    b.y -= dy * diff * (bInv / sum);
    b.z -= dz * diff * (bInv / sum);
  }

  private collide(): void {
    const attach = this.charmAttach();
    const charmBody = particle(attach.x, attach.y - this.charmHeight * 0.52, attach.z, false);
    const bodies: { p: Particle; r: number; pull?: Particle; chain?: boolean }[] = [
      { p: charmBody, r: 2.2, pull: attach },
    ];
    if (this.lanyard && !this.lanyard.loop) {
      for (const p of this.lanyard.particles) bodies.push({ p, r: this.lanyard.radius, chain: true });
    } else if (this.lanyard) {
      const mid = this.lanyard.particles[Math.floor(this.lanyard.particles.length / 2)];
      bodies.push({ p: mid, r: this.lanyard.radius });
    }
    for (const mini of this.minis) bodies.push({ p: mini.particles[mini.particles.length - 1], r: mini.radius });
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i];
        const b = bodies[j];
        if (a.chain && b.chain) continue;
        const dx = b.p.x - a.p.x;
        const dy = b.p.y - a.p.y;
        const dz = b.p.z - a.p.z;
        const dist = Math.hypot(dx, dy, dz) || 0.0001;
        const min = a.r + b.r;
        if (dist < min) {
          const push = ((min - dist) / dist) * 0.38;
          if (!a.pull) {
            a.p.x -= dx * push;
            a.p.y -= dy * push * 0.25;
            a.p.z -= dz * push;
          }
          if (!b.pull) {
            b.p.x += dx * push;
            b.p.y += dy * push * 0.25;
            b.p.z += dz * push;
          }
        }
      }
    }
  }

  private integrateCharm(dt: number): void {
    const attach = this.charmAttach();
    const target = Math.atan2(attach.x - this.hub.x, this.hub.y - attach.y);
    const err = wrap(target - this.charmAngle);
    this.charmAngVel += err * 12 * dt;
    this.charmAngVel *= 0.972;
    this.charmAngle += this.charmAngVel * dt;
    this.twistVel += -this.twist * 9 * dt;
    this.twistVel *= 0.965;
    this.twist += this.twistVel * dt;
  }
}

function makeStrand(
  id: string,
  kind: StrandKind,
  hub: Particle,
  links: number,
  rest: number,
  radius: number,
  offsetX: number,
  offsetZ: number,
  loop: boolean,
): Strand {
  const particles: Particle[] = [];
  for (let i = 1; i <= links; i++) {
    particles.push(particle(hub.x + offsetX * (i / links), hub.y - i * rest, hub.z + offsetZ, false));
  }
  return { id, kind, particles, rest, radius, loop };
}

function makeLoop(id: string, hub: Particle, offsetX: number, offsetZ: number): Strand {
  const rest = 1.72;
  const particles: Particle[] = [];
  const drop = 15.8;
  const steps = 12;
  for (let i = 1; i <= steps; i++) {
    const t = i / (steps + 1);
    const y = hub.y - Math.sin(t * Math.PI) * drop;
    const x = hub.x + offsetX + Math.sin(t * Math.PI) * 1.15;
    particles.push(particle(x, y, hub.z + offsetZ, false));
  }
  return { id, kind: "lanyard", particles, rest, radius: 1.3, loop: true };
}

function particle(x: number, y: number, z: number, pinned: boolean): Particle {
  return { x, y, z, px: x, py: y, pz: z, pinned };
}

function wrap(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function linkCountForLanyard(_style?: string, _length?: string): { links: number; rest: number } {
  return { links: 3, rest: 0.58 };
}
