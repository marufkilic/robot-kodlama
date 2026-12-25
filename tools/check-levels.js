// Her bölümü doğrular: node tools/check-levels.js
// - örnek çözüm kazanıyor, blok sınırına sığıyor, yalnız paletteki blokları kullanıyor
// - hata ayıklama bölümlerinde başlangıç programı kazanmıyor
// - döngü/fonksiyon/koşul/değişken bölümlerinde düz komut dizisi blok sınırına sığmıyor (kavram gerçekten gerekli)
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const core = html.split('/*CORE-START*/')[1].split('/*CORE-END*/')[0];
const { CH, LV, parseMap, parseProg, simulate, countBlocks, codeOf, skeleton, samePrefix, halfWay, makeDaily } =
  new Function(core + ';return {CH,LV,parseMap,parseProg,simulate,countBlocks,codeOf,skeleton,samePrefix,halfWay,makeDaily}')();

function codes(list, out = new Set()) { for (const n of list) { out.add(codeOf(n)); if (n.body) codes(n.body, out); } return out; }
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
// En kısa düz komut dizisi (F/L/R/A) — BFS
function shortestFlat(M) {
  const keys = M.fo ? [] : Object.keys(M.tg), K = keys.length;
  const blocked = (x, y) => x < 0 || y < 0 || x >= M.w || y >= M.h || M.t[y][x] === 't' || M.t[y][x] === '#';
  const goal = (x, y, m) => m === (1 << K) - 1 && (!M.flag || (x === M.flag.x && y === M.flag.y)) && (!M.park || (x === M.park.x && y === M.park.y));
  const start = [M.robot.x, M.robot.y, M.robot.d, 0];
  const seen = new Set([start.join()]); let q = [start], dist = 0;
  while (q.length) {
    const nq = [];
    for (const [x, y, d, m] of q) {
      if (goal(x, y, m)) return dist;
      const nexts = [[x, y, (d + 3) % 4, m], [x, y, (d + 1) % 4, m]];
      const fx = x + DIRS[d][0], fy = y + DIRS[d][1];
      if (!blocked(fx, fy)) nexts.push([fx, fy, d, m]);
      const ki = keys.indexOf(x + ',' + y); if (ki >= 0 && !(m & (1 << ki))) nexts.push([x, y, d, m | (1 << ki)]);
      for (const s of nexts) { const k = s.join(); if (!seen.has(k)) { seen.add(k); nq.push(s); } }
    }
    q = nq; dist++;
  }
  return Infinity;
}

const hides = l => l.some(n => n.t === '?' || n.n === '?' || (n.body && hides(n.body)));
let fail = 0;
for (const l of LV) {
  const errs = [];
  const M = parseMap(l.m); M.fo = !!l.fo;
  if (!M.robot) errs.push('robot yok');
  if (l.pr) {
    const r = simulate(M, parseProg(l.s), parseProg(l.f || ''));
    if (r.status !== 'end') errs.push(`tahmin programı temiz bitmiyor (${r.status})`);
    if (Object.keys(M.tg).length || M.flag) errs.push('tahmin haritasında hedef olmamalı');
    const w = halfWay(M, parseProg(l.s), parseProg(l.f || ''));
    if (w.x === r.x && w.y === r.y) errs.push('yarı yol ipucu bitiş karesini ele veriyor');
    const line = `${l.key.padEnd(4)} ${l.n.padEnd(22)} TAHMİN bitiş=(${r.x},${r.y}) başlangıç=(${M.robot.x},${M.robot.y})`;
    if (errs.length) { fail++; console.log('✗ ' + line + '\n    ' + errs.join('\n    ')); } else console.log('✓ ' + line);
    continue;
  }
  if (l.m.some(r => r.length !== M.w)) errs.push('satır uzunlukları farklı');
  const main = parseProg(l.s), f1 = parseProg(l.f || '');
  const r = simulate(M, main, f1);
  if (r.status !== 'win') errs.push(`çözüm kazanmıyor (${r.status}, ${r.done}/${r.total})`);
  if (countBlocks(main) > l.max) errs.push(`ana program ${countBlocks(main)} > max ${l.max}`);
  if (countBlocks(f1) > l.fmax) errs.push(`F1 ${countBlocks(f1)} > fmax ${l.fmax}`);
  const used = codes([...main, ...f1]);
  for (const c of used) if (!l.p.includes(c)) errs.push(`paletteki olmayan blok: ${c}`);
  if (f1.length && !l.p.includes('P')) errs.push('F1 var ama palette P yok');
  if (!hides(skeleton(main))) errs.push('3. ipucu çözümün tamamını gösteriyor');
  if (l.st) {
    if (samePrefix(parseProg(l.st), main) >= main.length) errs.push('hata yeri bulunamıyor');
    const st = parseProg(l.st), rs = simulate(M, st, []);
    if (rs.status === 'win') errs.push('hata ayıklama başlangıcı zaten kazanıyor');
    if (countBlocks(st) > l.max) errs.push('başlangıç programı sınırı aşıyor');
  }
  const flat = shortestFlat(M);
  const basic = ['Sıralama', 'Hata Ayıklama'].includes(CH[l.ci].t);
  if (!basic && flat <= l.max) errs.push(`düz dizi (${flat}) sınıra (${l.max}) sığıyor — kavram gerekmiyor`);
  if (basic && flat > l.max) errs.push(`düz dizi (${flat}) sınırdan (${l.max}) uzun`);
  const line = `${l.key.padEnd(4)} ${l.n.padEnd(22)} par=${String(l.par).padEnd(3)} max=${String(l.max).padEnd(3)} düz=${String(flat).padEnd(3)} olay=${r.ev.length}`;
  if (errs.length) { fail++; console.log('✗ ' + line + '\n    ' + errs.join('\n    ')); }
  else console.log('✓ ' + line);
}
// Günün görevi: 5 yıl, her tür, iki zorluk
let days = 0; const uniq = {};
for (let i = 0; i < 1827; i++) for (const kind of ['sira', 'hata', 'dongu', 'tahmin']) for (const hard of [false, true]) {
  const key = 'g-' + new Date(Date.UTC(2026, 11, 25 + i)).toISOString().slice(0, 10), l = makeDaily(key, kind, hard), e = [];
  days++;
  if (!l) e.push('üretilemedi');
  else {
    const M = parseMap(l.m), main = parseProg(l.s), r = simulate(M, main, []);
    (uniq[kind] = uniq[kind] || new Set()).add(l.m.join('/') + l.s + l.st);
    if (JSON.stringify(l) !== JSON.stringify(makeDaily(key, kind, hard))) e.push('aynı gün farklı bulmaca');
    if (l.m.some(x => x.length !== M.w) || !M.robot) e.push('harita bozuk');
    if (kind === 'tahmin') { if (r.status !== 'end' || r.x === M.robot.x && r.y === M.robot.y) e.push('tahmin bozuk'); }
    else {
      if (r.status !== 'win') e.push('çözüm kazanmıyor');
      if (l.par > l.max || !hides(skeleton(main))) e.push('sınır/ipucu');
      const flat = shortestFlat(M);
      if (kind === 'dongu' ? flat <= l.max : flat !== l.par) e.push(`düz=${flat} par=${l.par} max=${l.max}`);
      if (l.st && (simulate(M, parseProg(l.st), []).status === 'win' || countBlocks(parseProg(l.st)) > l.max)) e.push('hatalı program sorunlu');
    }
  }
  if (e.length) { if (fail++ < 10) console.log('✗ ' + key, kind, hard, e.join(', '), l && l.s, l && l.m.join('/')); }
}
console.log(`\nGünün görevi: ${days} bulmaca denendi; farklı: ${Object.entries(uniq).map(([k, v]) => k + ' ' + v.size).join(', ')}`);
console.log(`\n${LV.length} bölüm, ${fail} hata`);
process.exit(fail ? 1 : 0);
