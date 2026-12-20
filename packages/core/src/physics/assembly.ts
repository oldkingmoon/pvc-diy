export type Particle = {
  x: number;
  y: number;
  z: number;
  px: number;
  py: number;
  pz: number;
  mass: number;
  pinned: boolean;
};

export type MiniBody = {
  id: string;
  x: number;
  y: number;
  z: number;
  px: number;
  py: number;
  pz: number;
  radius: number;
};

export type AssemblyConfig = {
  linkCount: number;
  restLength: number;
  charmHangY: number;
};

export class CharmPhysics {
  anchor: Particle;
  particles: Particle[] = [];
  minis: MiniBody[] = [];
  charmAngle = 0;
  charmAngVel = 0;
  twist = 0;
  twistVel = 0;
  dragging = false;
  dragIndex = -1;
  gravity = -9.4;
  damping = 0.985;
  angularDamping = 0.978;
  rest: AssemblyConfig;

  constructor(config?: Partial<AssemblyConfig>) {
    this.rest = { linkCount: 7, restLength: 0.11, charmHangY: -0.92, ...config };
    this.anchor = particle(0, 1.62, 0, true);
    this.rebuild(this.rest.linkCount, this.rest.restLength);
  }

  rebuild(linkCount: number, restLength: number): void {
    this.rest.linkCount = linkCount;
    this.rest.restLength = restLength;
    this.particles = [this.anchor];
    for (let i = 1; i <= linkCount; i++) {
      this.particles.push(particle(0, this.anchor.y - i * restLength, 0, false));
    }
    this.charmAngle = 0;
    this.charmAngVel = 0;
    this.twist = 0;
    this.twistVel = 0;
  }

  setMinis(ids: string[]): void {
    const keep = new Map(this.minis.map((m) => [m.id, m]));
    this.minis = ids.map((id, i) => {
      const prev = keep.get(id);
      if (prev) return prev;
      const spread = (i - (ids.length - 1) / 2) * 0.22;
      return {
        id,
        x: spread,
        y: this.charmBottomY() - 0.34,
        z: 0.04 * (i % 2 === 0 ? 1 : -1),
        px: spread,
        py: this.charmBottomY() - 0.22,
        pz: 0,
        radius: 0.09,
      };
    });
  }

  impulse(strength = 1): void {
    const last = this.particles[this.particles.length - 1];
    last.px -= 0.045 * strength;
    last.py += 0.01 * strength;
    this.charmAngVel += 1.8 * strength;
    this.twistVel += 1.1 * strength;
    for (const mini of this.minis) {
      mini.px -= 0.03 * strength * (Math.random() * 0.6 + 0.7);
      mini.pz += 0.02 * strength;
    }
  }

  beginDrag(index: number): void {
    this.dragging = true;
    this.dragIndex = index;
  }

  dragTo(x: number, y: number, z: number): void {
    if (!this.dragging) return;
    const p = this.particles[Math.max(1, Math.min(this.particles.length - 1, this.dragIndex))];
    p.x = x;
    p.y = y;
    p.z = z;
    p.px = x;
    p.py = y;
    p.pz = z;
    this.charmAngVel += (x - p.px) * 0.8;
  }

  endDrag(): void {
    this.dragging = false;
    this.dragIndex = -1;
  }

  step(dt: number): void {
    const h = Math.min(0.033, Math.max(0.008, dt));
    this.integrate(h);
    for (let k = 0; k < 8; k++) this.constrain();
    this.integrateCharm(h);
    this.integrateMinis(h);
  }

  charmAttach(): Particle {
    return this.particles[this.particles.length - 1];
  }

  charmCenter(): { x: number; y: number; z: number } {
    const a = this.charmAttach();
    return {
      x: a.x + Math.sin(this.charmAngle) * 0.02,
      y: a.y + this.rest.charmHangY * 0.5,
      z: a.z,
    };
  }

  charmBottomY(): number {
    return this.charmAttach().y + this.rest.charmHangY;
  }

  private integrate(dt: number): void {
    for (const p of this.particles) {
      if (p.pinned) continue;
      if (this.dragging && this.particles[this.dragIndex] === p) continue;
      const vx = (p.x - p.px) * this.damping;
      const vy = (p.y - p.py) * this.damping;
      const vz = (p.z - p.pz) * this.damping;
      p.px = p.x;
      p.py = p.y;
      p.pz = p.z;
      p.x += vx;
      p.y += vy + this.gravity * dt * dt;
      p.z += vz * 0.98;
    }
  }

  private constrain(): void {
    for (let i = 0; i < this.particles.length - 1; i++) {
      const a = this.particles[i];
      const b = this.particles[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dz = b.z - a.z;
      const dist = Math.hypot(dx, dy, dz) || 0.0001;
      const diff = (dist - this.rest.restLength) / dist;
      const aInv = a.pinned ? 0 : 1;
      const bInv = b.pinned || (this.dragging && this.particles[this.dragIndex] === b) ? 0 : 1;
      const sum = aInv + bInv || 1;
      a.x += dx * diff * (aInv / sum);
      a.y += dy * diff * (aInv / sum);
      a.z += dz * diff * (aInv / sum);
      b.x -= dx * diff * (bInv / sum);
      b.y -= dy * diff * (bInv / sum);
      b.z -= dz * diff * (bInv / sum);
    }
  }

  private integrateCharm(dt: number): void {
    const attach = this.charmAttach();
    const target = Math.atan2(attach.x - this.anchor.x, this.anchor.y - attach.y);
    const err = wrap(target - this.charmAngle);
    this.charmAngVel += err * 10 * dt;
    this.charmAngVel *= this.angularDamping;
    this.charmAngle += this.charmAngVel * dt;
    this.twistVel += -this.twist * 8 * dt;
    this.twistVel *= 0.97;
    this.twist += this.twistVel * dt;
  }

  private integrateMinis(dt: number): void {
    const bottomY = this.charmBottomY() - 0.02;
    const cx = this.charmAttach().x;
    const cz = this.charmAttach().z;
    this.minis.forEach((m, i) => {
      const vx = (m.x - m.px) * 0.98;
      const vy = (m.y - m.py) * 0.98;
      const vz = (m.z - m.pz) * 0.98;
      m.px = m.x;
      m.py = m.y;
      m.pz = m.z;
      m.x += vx;
      m.y += vy + this.gravity * dt * dt;
      m.z += vz;
      const ax = cx + (i - (this.minis.length - 1) / 2) * 0.14;
      const ay = bottomY;
      const dx = m.x - ax;
      const dy = m.y - ay;
      const dz = m.z - cz;
      const dist = Math.hypot(dx, dy, dz) || 0.0001;
      const rest = 0.26;
      const diff = (dist - rest) / dist;
      m.x -= dx * diff;
      m.y -= dy * diff;
      m.z -= dz * diff;
    });
    for (let i = 0; i < this.minis.length; i++) {
      for (let j = i + 1; j < this.minis.length; j++) {
        const a = this.minis[i];
        const b = this.minis[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dy, dz) || 0.0001;
        const min = a.radius + b.radius;
        if (dist < min) {
          const push = ((min - dist) / dist) * 0.5;
          a.x -= dx * push;
          a.y -= dy * push;
          a.z -= dz * push;
          b.x += dx * push;
          b.y += dy * push;
          b.z += dz * push;
        }
      }
    }
  }
}

function particle(x: number, y: number, z: number, pinned: boolean): Particle {
  return { x, y, z, px: x, py: y, pz: z, mass: 1, pinned };
}

function wrap(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function linkCountForLanyard(style: string | undefined, length: string | undefined): { links: number; rest: number } {
  if (style === "none") return { links: 3, rest: 0.08 };
  if (style === "chain" && length === "long") return { links: 11, rest: 0.1 };
  if (style === "chain") return { links: 6, rest: 0.1 };
  return { links: 8, rest: 0.105 };
}
