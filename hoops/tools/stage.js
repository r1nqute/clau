// 맵·조명 확인용 화면 (개발 도구): window.go({map, w, h, cam:[[눈],[보는 곳],화각], q})
import { Gfx, T } from '../js/render/gfx.js'; import { Stage } from '../js/render/stage.js'; import { GYM } from '../js/render/gymdef.js';
const MAPS = { gym: GYM }; const W = window; W.T = T;
W.go = async o => {
  const c = document.getElementById('c'); if (!W.g) { W.g = new Gfx(c, o.q || 'high'); W.g.gl.getError(); W.st = new Stage(W.g); if (o.mod) for (const k in o.mod) Object.assign(MAPS[o.map || 'gym'], o.mod); const t = performance.now(); W.g.size(o.w || 1280, o.h || 720, 1); await W.st.load(MAPS[o.map || 'gym'], '../data/'); console.log('불러오기', (performance.now() - t).toFixed(0) + 'ms'); }
  const g = W.g, st = W.st; Object.assign(g.post, o.post || {}); g.cam.position.set(...o.cam[0]); g.cam.up.set(0, 1, 0); g.cam.lookAt(...o.cam[1]); g.cam.fov = o.cam[2] || 50; g.cam.updateProjectionMatrix(); const f = o.focus || [0, 1, 6]; st.lampsFor(f, 3.2); st.sunFor(f, 5); const t = performance.now(); g.frame(st); g.gl.finish(); console.log('그리기', (performance.now() - t).toFixed(0) + 'ms', 'GL오류', g.gl.getError()); return 'ok';
}; W.ready = true;
