import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../feldlinien.html', import.meta.url), 'utf8');
const kern = html.match(/<script id="kern">([\s\S]*?)<\/script>/)[1];
const K = new Function(kern + '\nreturn {strecke,streckePot,streckeFeld,punktFeld,punktLinien,kondensator,kondensatorLinien,randMax,magnetfeld,magnetLinien,imMagnet,hufMasse,zeichnungLesen,zeichnungSchreiben,schleifePsi,bandPsi,ringfeld,ringLinien,imRing,spulenfeld,spulenLinien,raster,konturen,zuschneiden,pfeilKreis,stelle};')();
const nah = (a, b, t) => assert.ok(Math.abs(a - b) < t, `${a} statt ${b}`);

test('Feld der Strecke ist der negative Gradient des Potentials', () => {
  const s = K.strecke(-1, .3, 2, 1), h = 1e-5, [x, y] = [.7, -1.1], e = K.streckeFeld(s, x, y);
  nah(e[0], -(K.streckePot(s, x + h, y) - K.streckePot(s, x - h, y)) / 2 / h, 1e-6);
  nah(e[1], -(K.streckePot(s, x, y + h) - K.streckePot(s, x, y - h)) / 2 / h, 1e-6);
});
test('Dipol: alle Linien führen von Plus nach Minus', () => {
  const L = K.punktLinien([{ x: -2.5, y: 0, q: 1 }, { x: 2.5, y: 0, q: -1 }], 12, 16, 10);
  assert.equal(L.length, 12);
  for (const p of L) { nah(p[0][0], -2.5, .01); nah(p.at(-1)[0], 2.5, .01); }
});
test('Ladungen +2 und -1: 24 Linien beginnen bei Plus, 12 enden bei Minus', () => {
  const L = K.punktLinien([{ x: -2.5, y: 0, q: 2 }, { x: 2.5, y: 0, q: -1 }], 12, 16, 10);
  assert.equal(L.filter(p => Math.hypot(p[0][0] + 2.5, p[0][1]) < .01).length, 24);
  assert.equal(L.filter(p => Math.hypot(p.at(-1)[0] - 2.5, p.at(-1)[1]) < .01).length, 12);
});
test('Massen: Feldlinien zeigen zur Masse hin', () => {
  for (const p of K.punktLinien([{ x: 1, y: 0, q: -1 }], 8, 16, 10)) nah(Math.hypot(p.at(-1)[0] - 1, p.at(-1)[1]), 0, .01);
});
test('Kondensator: Platten auf Potential ±1, Mitte nahezu homogen', () => {
  const C = K.kondensator(8, 2);
  for (const x of [-3.9, -2, 0, 3]) { nah(C.pot(x, 1.12), 1, .02); nah(C.pot(x, -1.12), -1, .02); }
  nah(C.feld(0, 0)[1], -1, .01); nah(C.feld(2, .5)[1], -1, .02);
});
test('Kondensator: Feld steht senkrecht auf dem Metall', () => {
  const C = K.kondensator(8, 3);
  for (const [x, y, n] of [[1.3, 1.46, 1], [3.5, 1.46, 1], [-2.2, 1.79, 1], [4.04, 1.62, 0]]) { const e = C.feld(x, y); assert.ok(Math.abs(e[1 - n]) < .08 * Math.abs(e[n]), `${x},${y}: ${e}`); }
});
test('Kondensator: Linienzahl und Enden auf den Platten', () => {
  const C = K.kondensator(8, 3), L = K.kondensatorLinien(C, 11, 0, 16, 10);
  assert.equal(L.length, 11);
  for (const p of L) { nah(p[0][1], 1.5, .01); nah(p.at(-1)[1], -1.5, .01); }
  assert.equal(K.randMax(C, 10), 2); /* Ladung außen: 0,19 je Seite, je Linie 0,0925 */
  for (const n of [4, 10, 11, 25]) for (const r of [0, 1, 50]) { const m = Math.min(r, K.randMax(C, n)), l = K.kondensatorLinien(C, n, r, 400, 400); assert.equal(new Set(l.map(p => p[0].map(v => v.toFixed(4)).join())).size >= n + 2 * m, true, `n=${n} r=${r}`); }
});
test('Magnet: Feld ist quellenfrei, innen von S nach N gerichtet', () => {
  const F = K.magnetfeld([{ x: 0, y: 0, w: 0, l: 5, b: 1.4 }]), h = 1e-4;
  assert.ok(F.B(0, 0)[0] > 0); assert.ok(F.B(0, 1.5)[0] < 0);
  for (const [x, y] of [[1, .2], [3, 1], [-2, 2]]) nah((F.B(x + h, y)[0] - F.B(x - h, y)[0] + F.B(x, y + h)[1] - F.B(x, y - h)[1]) / 2 / h, 0, 1e-5);
});
test('Magnet: jede Linie ist geschlossen oder endet erst am Bildrand', () => {
  for (const M of [[{ x: 0, y: 0, w: 0, l: 5, b: 1.4 }], [{ x: -3.5, y: 0, w: 0, l: 4, b: 1.2 }, { x: 3.5, y: 1, w: 150, l: 4, b: 1.2 }]]) for (const n of [7, 8]) {
    const L = K.magnetLinien(M, n, 16, 10); let zu = 0;
    for (const p of L) { const [a, b] = [p[0], p.at(-1)]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-9) { zu++; continue; } for (const q of [a, b]) assert.ok(Math.abs(q[0]) >= 8 || Math.abs(q[1]) >= 5, `offenes Ende ${q}`); }
    assert.ok(zu > 0);
  }
});
test('Zuschneiden am Rand', () => {
  const t = K.zuschneiden([[-20, 0], [20, 0]], 16, 10); assert.equal(t.length, 1); assert.deepEqual(t[0].p, [[-8, 0], [8, 0]]); assert.ok(t[0].von && t[0].bis);
});
test('Magnet: jede Linie läuft in Feldrichtung, auch bei gedrehten Magneten', () => {
  for (let w = 0; w < 360; w += 15) for (const n of [5, 8, 16]) {
    const M = [{ x: 0, y: 0, w, l: 5, b: 1.4 }], F = K.magnetfeld(M);
    for (const p of K.magnetLinien(M, n, 16, 10)) {
      let gut = 0, alle = 0;
      for (let i = 1; i < p.length; i++) { const d = [p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]], b = F.B((p[i][0] + p[i - 1][0]) / 2, (p[i][1] + p[i - 1][1]) / 2); alle++; if (d[0] * b[0] + d[1] * b[1] > 0) gut++; }
      if (alle > 8) assert.ok(gut / alle > .75, `w=${w} n=${n}: nur ${gut} von ${alle}`);
    }
  }
});

const HUF = { form: 'huf', x: 0, y: 0, w: 0, l: 6, b: 4.4, d: 1.2 };
test('Hufeisen: Feld quellenfrei, außerhalb wirbelfrei, zwischen den Polen von N nach S', () => {
  const F = K.magnetfeld([HUF]), h = 1e-4;
  assert.ok(F.B(2, 0)[1] < 0); assert.ok(F.B(2, 1.6)[0] > 0); assert.ok(F.B(2, -1.6)[0] < 0);
  assert.ok(K.magnetfeld([{ ...HUF, um: true }]).B(2, 0)[1] > 0);
  for (const [x, y] of [[2, .3], [4, 1], [-4, 1], [0, 3]]) {
    const dx = F.B(x + h, y).map((v, i) => (v - F.B(x - h, y)[i]) / 2 / h), dy = F.B(x, y + h).map((v, i) => (v - F.B(x, y - h)[i]) / 2 / h);
    nah(dx[0] + dy[1], 0, 1e-5); nah(dx[1] - dy[0], 0, 1e-5);
  }
});
test('Hufeisen: Linien geschlossen oder bis zum Rand, n Linien im Bogen, richtige Richtung', () => {
  for (const M of [[HUF], [{ ...HUF, l: 10, homogen: true }], [{ ...HUF, w: 45, um: true }], [{ ...HUF, d: 2, b: 3, l: 3 }]]) for (const n of [5, 8]) {
    const L = K.magnetLinien(M, n, 16, 12), F = K.magnetfeld(M), m = M[0], h = K.hufMasse(m), w = m.w * Math.PI / 180; let schnitte = 0;
    for (const p of L) {
      const a = p[0], b = p.at(-1);
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-9) for (const q of [a, b]) assert.ok(Math.abs(q[0]) >= 8 || Math.abs(q[1]) >= 6, `offenes Ende ${q}`);
      let gut = 0;
      for (let i = 1; i < p.length; i++) {
        const d = [p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]], f = F.B((p[i][0] + p[i - 1][0]) / 2, (p[i][1] + p[i - 1][1]) / 2); if (d[0] * f[0] + d[1] * f[1] > 0) gut++;
        const lok = q => [q[0] * Math.cos(w) + q[1] * Math.sin(w), q[1] * Math.cos(w) - q[0] * Math.sin(w)], [u, v] = [lok(p[i - 1]), lok(p[i])];
        if (u[1] * v[1] <= 0 && u[1] !== v[1] && u[0] < h.mitte - h.ri && u[0] > h.mitte - h.ra) schnitte++;
      }
      if (p.length > 9) assert.ok(gut / p.length > .75);
    }
    assert.equal(schnitte, n);
  }
});

test('Hufeisen mit langen Schenkeln: Feld dazwischen fast homogen', () => {
  const m = { ...HUF, l: 10, homogen: true }, F = K.magnetfeld([m]), h = K.hufMasse(m), werte = [];
  for (let i = 2; i <= 8; i++) for (const y of [-.6, 0, .6]) { const [a, b] = F.B(h.mitte + (h.ende - h.mitte) * i / 10, y); assert.ok(b < 0 && Math.abs(a) < .2 * Math.abs(b), `schief: ${a}, ${b}`); werte.push(-b); }
  assert.ok(Math.max(...werte) / Math.min(...werte) < 1.35, `Schwankung ${Math.max(...werte) / Math.min(...werte)}`);
});
test('Zeichnung speichern und öffnen ergibt dasselbe', () => {
  const Z = { art: 'B', name: 'Hufeisenmagnet', titel: 'Test', B: 12, H: 8, zoom: 2, mx: 1.5, my: -1, n: 6, koerper: [{ ...HUF, um: true, homogen: true, id: 'k1' }, { x: 1, y: 2, w: 15, l: 4, b: 1.2, id: 'k2' }], probe: { an: true, x: 2, y: 0, id: 'probe' }, C: { L: 8, d: 3, rand: 5, ideal: false, senkrecht: false, um: false }, pot: false, stufen: 5, sw: true, innen: false, rahmen: true, raster: true, gitter: 'punkte', gitterMit: true, staerke: .5, pfeil: 1, ort: .5, maszstab: 2 };
  const neu = K.zeichnungLesen(K.zeichnungSchreiben(Z));
  assert.deepEqual(neu, { ...Z, koerper: Z.koerper.map(({ id, ...k }) => k), probe: { an: true, x: 2, y: 0 } });
});
test('Fremde oder beschädigte Dateien werden abgelehnt oder bereinigt', () => {
  for (const t of ['', 'hallo', '[]', 'null', '{"programm":"x"}', '{"programm":"feldlinien","version":2,"zeichnung":{}}', '{"programm":"feldlinien","version":1,"zeichnung":{"art":"toString"}}', '{"programm":"feldlinien","version":1,"zeichnung":{"art":"E"}}']) assert.throws(() => K.zeichnungLesen(t), /Zeichnung/);
  const z = K.zeichnungLesen(JSON.stringify({ programm: 'feldlinien', version: 1, zeichnung: { art: 'E', B: 1e9, n: '<b>', gitter: '"><script>', koerper: [{ x: 'a', y: 99, q: 0, id: '"><img>' }, null] } }));
  assert.equal(z.B, 24); assert.equal(z.n, 12); assert.equal(z.gitter, 'aus'); assert.deepEqual(z.koerper, [{ x: 0, y: 5, q: 1 }, { x: 0, y: 0, q: 1 }]);
});

const RING = { form: 'ring', x: 0, y: 0, D: 7, loch: 3, h: 1.6, um: false };
test('Stromband: Fluss stimmt mit vielen einzelnen Schleifen überein', () => {
  for (const [r, y] of [[1, 0], [3.4, .3], [3.5, 1.2], [5, -2], [.1, 3], [8, 8]]) {
    let p = 0; const N = 20000, h = 1.6; for (let i = 0; i < N; i++) p += K.schleifePsi(3.5, r, y - ((i + .5) / N - .5) * h) * h / N;
    nah(K.bandPsi(3.5, h, 0, r, y), p, 1e-3 * Math.abs(p) + 1e-6);
  }
});
test('Ringmagnet: Feld auf der Achse wie nach der Formel für die Zylinderspule', () => {
  const F = K.ringfeld([RING]), f = (a, z) => Math.PI * ((z + .8) / Math.hypot(a, z + .8) - (z - .8) / Math.hypot(a, z - .8));
  for (const z of [0, .5, 1, 2, 4]) nah(F.B(0, z)[1], f(3.5, z) - f(1.5, z), 2e-3);
  assert.ok(F.B(0, 0)[1] < 0); assert.ok(F.B(2.5, 0)[1] > 0); assert.ok(F.B(5, 0)[1] < 0);
});
test('Ringmagnet: Linien geschlossen oder bis zum Rand, richtige Richtung, spiegelbildlich', () => {
  for (const M of [[RING], [{ ...RING, loch: 0 }], [RING, { ...RING, y: 3, um: true }]]) {
    const L = K.ringLinien(M, 8, 16, 10), F = K.ringfeld(M); let zu = 0, links = 0, rechts = 0; assert.ok(L.length >= 8);
    for (const p of L) {
      const a = p[0], b = p.at(-1); let gut = 0;
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-9) zu++; else for (const q of [a, b]) assert.ok(Math.abs(q[0]) >= 8 || Math.abs(q[1]) >= 5, `offenes Ende ${q}`);
      const t = Math.max(1, p.length >> 6); let alle = 0;
      for (let i = 1; i < p.length; i += t) { const f = F.B((p[i][0] + p[i - 1][0]) / 2, (p[i][1] + p[i - 1][1]) / 2); alle++; if ((p[i][0] - p[i - 1][0]) * f[0] + (p[i][1] - p[i - 1][1]) * f[1] > 0) gut++; }
      if (p.length > 9) assert.ok(gut / alle > .8, `Richtung ${gut}/${alle}`);
      p[p.length >> 1][0] < 0 ? links++ : rechts++;
    }
    assert.ok(zu > 0); assert.equal(links, rechts);
  }
});

const PAAR = [{ form: 'spule', x: -1.5, y: 0, R: 3, um: false }, { form: 'spule', x: 1.5, y: 0, R: 3, um: false }];
test('Spulen: Achsenfeld nach Formel, Helmholtzfeld in der Mitte homogen', () => {
  const eine = K.spulenfeld([{ ...PAAR[0], x: 0 }]), F = K.spulenfeld(PAAR), b0 = eine.achse(0);
  nah(b0, Math.PI / 3, 1e-12); nah(F.achse(0) / b0, 2 * .8 ** 1.5, 1e-9);
  for (const x of [0, 1, 4]) for (const G of [eine, F]) nah(G.B(x, 0)[0], G.achse(x), 2e-3);
  for (const x of [-.75, 0, .75]) for (const y of [-.75, 0, .75]) { const [a, b] = F.B(x, y); nah(a / F.achse(0), 1, .01); nah(b / F.achse(0), 0, .01); }
  const G = K.spulenfeld([PAAR[0], { ...PAAR[1], um: true }]); nah(G.B(0, 0)[0], 0, 1e-9); assert.ok(G.B(-1, 0)[0] > 0 && G.B(1, 0)[0] < 0);
});
test('Spulen: Linien in der Mitte gleichmäßig verteilt', () => {
  const y = K.spulenLinien(PAAR, 10, 16, 10).flatMap(p => p.slice(1).flatMap((q, i) => (p[i][0] < 0) !== (q[0] < 0) ? [q[1]] : [])).filter(y => Math.abs(y) < 1.9).sort((a, b) => a - b);
  assert.equal(y.length, 6); for (let i = 1; i < y.length; i++) nah(y[i] - y[i - 1], .6, .04);
});
test('Spulen: Linien geschlossen oder bis zum Rand, richtige Richtung, spiegelbildlich', () => {
  for (const M of [[PAAR[0]], PAAR, [PAAR[0], { ...PAAR[1], um: true }], [{ ...PAAR[0], um: true }], [...PAAR, { ...PAAR[0], x: 5, R: 1 }]]) for (const n of [4, 10, 20]) {
    const L = K.spulenLinien(M, n, 16, 10), F = K.spulenfeld(M); assert.ok(L.length >= (n === 4 ? 2 : n * .7), `nur ${L.length} Linien`); let oben = 0;
    for (const p of L) {
      const a = p[0], b = p.at(-1); let gut = 0, alle = 0;
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-9) for (const q of [a, b]) assert.ok(Math.abs(q[0]) >= 8 || Math.abs(q[1]) >= 5, `offenes Ende ${q}`);
      for (let i = 1; i < p.length; i += Math.max(1, p.length >> 6)) { const f = F.B((p[i][0] + p[i - 1][0]) / 2, (p[i][1] + p[i - 1][1]) / 2); alle++; if ((p[i][0] - p[i - 1][0]) * f[0] + (p[i][1] - p[i - 1][1]) * f[1] > 0) gut++; }
      if (p.length > 9) assert.ok(gut / alle > .8, `Richtung ${gut}/${alle}`);
      if (p[0][1] > 0) oben++;
    }
    assert.equal(oben * 2, L.length);
  }
});
test('Version steht genau einmal als Datum in der Fußzeile', () => assert.equal(html.match(/<span class="version">Version \d\d\.\d\d\.\d{4}(-\d+)?<\/span>/g)?.length, 1));
test('Pfeile um eine Ladung liegen auf einem Kreis und überlappen nicht', () => {
  const stern = (n, l) => Array.from({ length: n }, (_, i) => { const w = 2 * Math.PI * i / n; return [[0, 0], [l * Math.cos(w), l * Math.sin(w)]]; });
  assert.ok(K.pfeilKreis(stern(12, 5), 2, .33, .27).every(s => Math.abs(s - 2) < 1e-9)); // genug Platz: gewünschter Abstand
  const viele = K.pfeilKreis(stern(48, 5), 2, .33, .27); assert.ok(viele.every(s => s !== null && s > 2.4 && Math.abs(s - viele[0]) < 1e-9)); // größerer Kreis
  const eng = stern(48, 1.5), da = K.pfeilKreis(eng, 1, .33, .27).map((s, i) => s === null ? null : K.stelle(eng[i], s)).filter(Boolean); assert.ok(da.length > 10 && da.length < 48);
  for (const a of da) for (const b of da) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > .31);
});
