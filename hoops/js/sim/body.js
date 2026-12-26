// 선수의 판정 몸: 목표 속도·방향을 향해 부드럽게 가속하는 캡슐
import { hypot2, wrap, clamp } from '../core/math.js';
import { HV, HY } from '../anim/animator.js';
const LN2 = Math.LN2;
export class Body {
  constructor(r = .32) { this.x = 0; this.z = 0; this.vx = 0; this.vz = 0; this.yaw = 0; this.dvx = 0; this.dvz = 0; this.dyaw = 0; this.r = r; this.acc = 14; this.set = 'N'; this.stance = .9; }
  step(dt) {
    const k = LN2 / HV, e = Math.exp(-k * dt); let ax = (this.dvx - this.vx) * (1 - e), az = (this.dvz - this.vz) * (1 - e); const m = hypot2(ax, az), mx = this.acc * dt; if (m > mx) { ax *= mx / m; az *= mx / m; }
    this.vx += ax; this.vz += az; this.x += this.vx * dt; this.z += this.vz * dt; const ey = wrap(this.dyaw - this.yaw) * (1 - Math.exp(-LN2 / HY * dt)); this.yaw = wrap(this.yaw + clamp(ey, -11 * dt, 11 * dt));
  }
}
