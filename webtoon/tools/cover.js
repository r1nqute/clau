// 말풍선이 인물을 가리는지 재는 검사기. 인물 자리를 오려 낸 그림(흰 곳이 인물)과 얼굴 네모를 받아, 실제 뷰어 화면에서 말풍선과 겹친 넓이를 센다.
// 쓰는 법: webtoon/ 을 서버로 띄워 두고
//   node tools/cover.js 'http://127.0.0.1:8000/index.html#root-{n}' 1,2,3 '<인물자리 폴더 주소>/' '<얼굴표 주소>' [--find 받을.json]
//   인물자리: <그림 열쇠>.png (완성본과 같은 비율). 얼굴표: {"열쇠": [[왼, 위, 너비, 높이], …]} (0~1 비율)
//   --find 를 붙이면 말풍선마다 인물을 하나도 가리지 않으면서 말하는 이에게 가장 가까운 자리와 말꼬리 끝을 찾아 적는다. 그대로 쓸지는 눈으로 보고 정한다.
// 기준: 말풍선 넓이의 3% 넘게 인물 위에 있거나, 얼굴에 조금이라도 닿으면 걸린다.
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const a = process.argv.slice(2), fi = a.indexOf('--find'), find = fi < 0 ? '' : a.splice(fi, 2)[1], [url, eps, masks, faces] = a, b = await chromium.launch(); let bad = 0; const all = {};
  await Promise.all(eps.split(',').map(async n => {
    const p = await b.newPage({ viewport: { width: 720, height: 1200 } });
    await p.goto(url.replace('{n}', n)); await p.waitForSelector('.t-strip.ready', { timeout: 40000 });
    const r = await p.evaluate(async ({ masks, faces, find }) => {
      const strip = document.querySelector('.t-strip'), S = strip.getBoundingClientRect(), W = 720, F = await fetch(faces).then(r => r.json()).catch(() => ({})), out = [], got = [], no = [];
      const Y = r => r.top - S.top, X = r => r.left - S.left, rel = r => ({ x: X(r), y: Y(r), w: r.width, h: r.height });
      const load = u => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; });
      const B = [...strip.querySelectorAll('.t-b')].map((d, i) => ({ i, d, ...rel(d.getBoundingClientRect()), pics: [], its: [] }));
      await Promise.all(B.flatMap(q => [...q.d.querySelectorAll('.t-f')].map(async f => {
        const im = f.querySelector('img'), k = im.src.replace(/^.*\/|\.webp.*$/g, ''), m = await load(masks + k + '.png'); if (!m) no.push(k);
        q.pics.push({ k, m, f: rel(f.getBoundingClientRect()), r: rel(im.getBoundingClientRect()), flip: /scaleX\(-1\)/.test(im.style.transform), face: F[k] || [] });
      })));
      const pics = B.flatMap(q => q.pics.map(p => ({ ...p, i: q.i }))), fbox = p => p.face.map(([x, y, w, h]) => ({ x: p.r.x + (p.flip ? 1 - x - w : x) * p.r.w, y: p.r.y + y * p.r.h, w: w * p.r.w, h: h * p.r.h }));
      // 겹침을 세는 판: 네모 R 안의 인물 자리를 그린다(배율 k)
      const pad = (R, k) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(R.w * k)); c.height = Math.max(1, Math.ceil(R.h * k)); const g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(k, 0, 0, k, -R.x * k, -R.y * k); return [c, g]; };
      const people = (R, k) => {
        const [c, g] = pad(R, k); g.fillStyle = '#000'; g.fillRect(R.x, R.y, R.w, R.h);
        for (const p of pics) { if (!p.m || p.f.y > R.y + R.h || p.f.y + p.f.h < R.y) continue; g.save(); g.beginPath(); g.rect(p.f.x, p.f.y, p.f.w, p.f.h); g.clip(); if (p.flip) { g.translate(p.r.x * 2 + p.r.w, 0); g.scale(-1, 1); } g.drawImage(p.m, p.r.x, p.r.y, p.r.w, p.r.h); g.restore(); }
        return g.getImageData(0, 0, c.width, c.height);
      };
      const name = g => [...g.querySelectorAll('text')].map(t => t.textContent.trim()).filter(Boolean).join(' ').slice(0, 26);
      const svgs = [...strip.querySelectorAll('.t-ov')], items = [];
      for (const sv of svgs) { const q = B[+sv.parentNode.dataset.i]; for (const g of sv.querySelectorAll(':scope > g[data-k]')) items.push({ g, q, k: g.dataset.k, r: rel(g.getBoundingClientRect()) }); }
      for (const it of items) {
        if (!['say', 'nar', 'tag', 'plate', 'sfx', 'sign'].includes(it.k)) continue;
        const near = pics.filter(p => p.f.y < it.r.y + it.r.h && p.f.y + p.f.h > it.r.y); if (!near.length) continue;
        const R = { x: it.r.x - 4, y: it.r.y - 4, w: it.r.w + 8, h: it.r.h + 8 }, k = .5, M = people(R, k), [c, g] = pad(R, k), oy = it.q.y;
        g.translate(0, oy); g.fillStyle = '#fff'; let body = null, tail = null;
        if (it.k === 'say') { const ps = [...it.g.querySelectorAll('path')]; body = new Path2D(ps[1].getAttribute('d')); if (ps[2]) tail = new Path2D(ps[2].getAttribute('d')); g.fill(body); }
        else if (it.k === 'tag') { const t = it.g.querySelector('rect').getBBox(); g.fillRect(t.x, t.y, t.width, t.height); }
        else for (const t of it.g.querySelectorAll('text')) { const z = t.getBBox(); g.fillRect(z.x, z.y + z.height * .16, z.width, z.height * .68); }
        const count = () => { const D = g.getImageData(0, 0, c.width, c.height).data; let n = 0, m = 0; for (let i = 0; i < D.length; i += 4) if (D[i + 3] > 127) { n++; if (M.data[i] > 127) m++; } return [n, m]; };
        const [n0, m0] = count(), part = m0 / Math.max(1, n0);
        // 얼굴: 네모를 조금 줄인 타원으로 본다
        let face = 0; const D = g.getImageData(0, 0, c.width, c.height).data; if (tail) { g.fill(tail); } const T = g.getImageData(0, 0, c.width, c.height).data; let ft = 0;
        for (const p of near) for (const f of fbox(p)) { let hit = 0, ht = 0, all = 0; const cx = f.x + f.w / 2, cy = f.y + f.h / 2; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { const ux = (x / k + R.x - cx) / (f.w * .5), uy = (y / k + R.y - cy) / (f.h * .5); if (ux * ux + uy * uy > 1) continue; const o = (y * c.width + x) * 4 + 3; if (D[o] > 127) hit++; if (T[o] > 127) ht++; } all = Math.PI * f.w * f.h / 4 * k * k; face = Math.max(face, hit / all); ft = Math.max(ft, ht / all); }
        const lim = it.k === 'say' || it.k === 'tag' ? .03 : .12, rec = { i: it.q.i, k: it.k, t: name(it.g), body: +part.toFixed(3), face: +face.toFixed(3), tail: +ft.toFixed(3), pic: near.map(p => p.k).join(',') };
        rec.bad = part > lim || face > .004 || ft > .03; got.push(rec); if (rec.bad) out.push(rec);
      }
      // ---- 자리 찾기: 말풍선을 말하는 이 가까이에, 인물을 하나도 가리지 않게 놓는다. 자리가 모자라면 그림 위로 빈 바탕(top)을 잇는다
      const plan = [];
      if (find) for (const q of B) {
        const mine = items.filter(it => it.q === q && it.k === 'say'); if (!q.pics.length || !mine.length || mine.some(it => it.q.pics.some(p => !p.m))) continue;
        const C = 8, P0 = people({ x: 0, y: q.y, w: W, h: q.h }, 1 / C), gw = P0.width, gh = P0.height, solid = new Uint8Array(gw * gh); for (let i = 0; i < solid.length; i++) solid[i] = P0.data[i * 4] > 90 ? 1 : 0;
        const boxes = q.pics.flatMap(fbox).map(f => ({ x: f.x, y: f.y - q.y, w: f.w, h: f.h })), old = q.pics[0].f.y - q.y;                       // old: 이미 이어 둔 빈 바탕
        for (const f of boxes) for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const ux = (x * C + 4 - f.x - f.w / 2) / (f.w * .6), uy = (y * C + 4 - f.y - f.h / 2) / (f.h * .66); if (ux * ux + uy * uy < 1) solid[y * gw + x] = 1; }
        const others = items.filter(it => it.q === q && it.k !== 'say' && it.k !== 'raw').map(it => ({ x: it.r.x, y: it.r.y - q.y, w: it.r.w, h: it.r.h }));
        const L = mine.map(it => {
          const ps = it.g.querySelectorAll('path'), bb = ps[1].getBBox(), hint = ps[2]; let tip = null; if (hint) { let far = -1; const n = hint.getTotalLength(); for (let i = 0; i <= 60; i++) { const m = hint.getPointAtLength(n * i / 60), d = Math.hypot(m.x - bb.x - bb.width / 2, m.y - bb.y - bb.height / 2); if (d > far) { far = d; tip = [m.x, m.y]; } } }
          const x = bb.x + bb.width / 2, y = bb.y + bb.height / 2, from = tip || [x, y + 200], face = boxes.map(f => ({ x: f.x + f.w / 2, y: f.y + f.h * .7, w: f.w, top: f.y })).sort((a, b) => Math.hypot(a.x - from[0], a.y - from[1]) - Math.hypot(b.x - from[0], b.y - from[1]))[0];
          return { it, x, y, rx: bb.width / 2, ry: bb.height / 2, face, tip };
        });
        const tryTop = (top, limit) => {                        // top: 그림 위에 이을 빈 바탕의 높이. 말풍선마다 둘 만한 자리를 모두 모은 뒤, 읽는 순서를 지키면서 합이 가장 작은 짝을 고른다
          const add = top - old, H = q.h + add, S = L.length > 1 ? 12 : 8;
          const spots = L.map(l => {
            const face = l.face || { x: l.tip ? l.tip[0] : 360, y: (l.tip ? l.tip[1] : l.y + 180) }, fy = face.y + add, px = l.rx + 12, py = l.ry + 12, c = [];
            for (let y = l.ry + 16; y < H - l.ry - 12; y += S) for (let x = l.rx + 14; x <= W - l.rx - 14; x += S) {
              if (others.some(o => x + l.rx > o.x - 6 && x - l.rx < o.x + o.w + 6 && y + l.ry > o.y + add - 6 && y - l.ry < o.y + o.h + add + 6)) continue;
              let hit = 0; for (let gy = Math.max(0, Math.floor((y - py - add) / C)); gy <= Math.min(gh - 1, (y + py - add) / C) && !hit; gy++) for (let gx = Math.max(0, Math.floor((x - px) / C)); gx <= Math.min(gw - 1, (x + px) / C); gx++) if (solid[gy * gw + gx] && Math.pow(Math.abs(gx * C + 4 - x) / px, 2.4) + Math.pow(Math.abs(gy * C + 4 + add - y) / py, 2.4) < 1) { hit = 1; break; }
              if (hit) continue;
              const side = Math.sign(l.x - 360); c.push({ cost: Math.hypot((x - face.x) * .8, y - fy) + (Math.abs(x - face.x) < 40 ? 14 : 0) + (side && Math.sign(x - 360) !== side && Math.abs(x - 360) > 30 ? 40 : 0) + (y > fy ? 60 : 0), x, y, rx: l.rx, ry: l.ry, face: [face.x, fy] });
            }
            return c.sort((m, n) => m.cost - n.cost);
          });
          const least = spots.map(c => c.length ? c[0].cost : Infinity); let best = null, sum = limit - top * .55, tries = 0;
          const go = (j, put, now) => {
            if (j === L.length) { if (now < sum) { sum = now; best = put.slice(); } return; }
            const rest = least.slice(j + 1).reduce((m, n) => m + n, 0);
            for (const c of spots[j]) {
              if (now + c.cost + rest >= sum || ++tries > 4e5) break;
              if (put.some(o => c.y < o.y + (o.ry + c.ry) * .4 || Math.pow(Math.abs(c.x - o.x) / (c.rx + o.rx + 10), 2.4) + Math.pow(Math.abs(c.y - o.y) / (c.ry + o.ry + 8), 2.4) < 1)) continue;
              put.push(c); go(j + 1, put, now + c.cost); put.pop();
            }
          };
          go(0, [], 0); return best && { top, put: best, sum: sum + top * .55 };
        };
        let win = null; for (let top = 0; top <= 480; top += 20) { const t = tryTop(top, win ? win.sum : 1e9); if (t) win = t; } if (!win) { plan.push({ i: q.i, pic: q.pics[0].k, fail: 1 }); continue; }
        const add = win.top - old, wall = (x, y) => { const gx = Math.floor(x / C), gy = Math.floor((y - add) / C); return gx >= 0 && gy >= 0 && gx < gw && gy < gh && solid[gy * gw + gx]; };
        plan.push({ i: q.i, pic: q.pics[0].k, h: q.pics[0].f.h, top: win.top, say: win.put.map((o, j) => {
          const [fx, fy] = o.face, dx = fx - o.x, dy = fy - o.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, edge = 1 / Math.hypot(ux / o.rx, uy / o.ry); let t = edge + 22; const last = Math.min(d - 10, edge + 110); while (t < last && !wall(o.x + ux * t, o.y + uy * t)) t += 4;
          t = Math.max(edge + 26, t - 10); return { t: name(L[j].it.g), x: Math.round(o.x), y: Math.round(o.y), tail: L[j].tip ? [Math.round(o.x + ux * t), Math.round(o.y + uy * t)] : null, face: !!L[j].face };
        }) });
      }
      return { out, got, plan, no: [...new Set(no)] };
    }, { masks, faces, find: !!find });
    bad += r.out.length; all[n] = r.plan;
    console.log(`== ${n}화: 그림 위의 글 ${r.got.length}개, 인물을 가린 것 ${r.out.length}개${r.no.length ? ' | 인물자리 없는 그림: ' + r.no.join(' ') : ''}\n` + r.out.map(o => `${o.i}번째 칸 [${o.pic}] ${o.k} 몸 ${(o.body * 100).toFixed(0)}% 얼굴 ${(o.face * 100).toFixed(0)}% 꼬리 ${(o.tail * 100).toFixed(0)}% ‘${o.t}’`).join('\n')); await p.close();
  }));
  if (find) fs.writeFileSync(find, JSON.stringify(all, null, 1)); await b.close(); process.exit(bad && !find ? 1 : 0);
})();
