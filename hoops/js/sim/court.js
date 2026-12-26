// 코트 치수(m). x: 좌우, y: 위, z: 골대(0)에서 하프라인(14) 쪽
export const C = { W: 7.5, L: 14, rim: [0, 3.05, 1.575], ringR: .2376, ringT: .009, board: { x: .9, y0: 2.9, y1: 3.95, z: 1.2, t: .03 }, three: 6.75, corner: 6.6, keyW: 2.45, keyL: 5.8, noCharge: 1.25, ball: .1195 };
export const rimDist = (x, z) => Math.hypot(x, z - C.rim[2]);
export const isThree = (x, z) => rimDist(x, z) > C.three || Math.abs(x) > C.corner;
export const inBounds = (x, z, m = 0) => Math.abs(x) < C.W + m && z > -m && z < C.L + m;
