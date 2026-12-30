// Les cartes hors ligne : le Plan IGN autour des randonnées gardées, rangé dans le téléphone.
// Seulement l'IGN (licence ouverte). Les serveurs OpenTopoMap et OpenStreetMap interdisent de télécharger leurs cartes d'avance.
globalThis.cartes = (() => {
  const BOX = 'oryon-cartes', KO = 25, MAX = 2500, RIGN = { 11: 3000, 12: 3000, 13: 1500, 14: 1000, 15: 500, 16: 300 };
  const FR = [[2.55, 51.15], [3.2, 50.85], [4.2, 50.35], [4.2, 50], [4.9, 50.2], [5.9, 49.6], [6.6, 49.5], [7.5, 49.2], [8.3, 49], [7.65, 48.1], [7.6, 47.5], [6.95, 47.35], [6.1, 46.55], [5.9, 46.1], [6.3, 46.45], [6.85, 46.45], [7.1, 45.9], [7.2, 45.35], [6.75, 45], [7.1, 44.7], [7, 44.3], [7.75, 44.15], [7.55, 43.7], [6.2, 42.9], [4.5, 43.2], [3.1, 42.9], [3.25, 42.35], [1.7, 42.35], [0.7, 42.65], [-0.3, 42.75], [-1.5, 42.95], [-1.9, 43.4], [-1.4, 44.6], [-1.6, 46], [-2.8, 46.9], [-5.3, 47.6], [-5.4, 48.7], [-3.3, 49.1], [-2.1, 48.9], [-2.1, 49.85], [0, 49.85], [1.3, 50.2], [1.4, 51]];
  const dans = ([x, y]) => { if (x > 8.4 && x < 9.7 && y > 41.3 && y < 43.1 || x > 55.1 && x < 55.95 && y > -21.5 && y < -20.8) return true; let c = false; for (let i = 0, j = FR.length - 1; i < FR.length; j = i++) { const [a, b] = FR[i], [d, e] = FR[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
  let etat = {}; try { etat = JSON.parse(localStorage.randoCartes || '{}') || {}; } catch { /* aucune */ } const note = () => { try { localStorage.randoCartes = JSON.stringify(etat); } catch { /* plus de place */ } };
  let box = null; const ouvre = () => (box ||= caches.open(BOX).catch((e) => { box = null; throw e; })); let job = null;
  // Les carreaux à garder : un couloir autour du tracé, large de loin, serré de près
  function liste(pts, R = RIGN) {
    const l = [], seen = new Set(), add = (z, x, y) => { const k = `${z}/${x}/${y}`; if (!seen.has(k)) { seen.add(k); l.push([z, x, y]); } };
    for (const z of Object.keys(R).map(Number)) { const was = l.length, n = 2 ** z; let o = null; const pose = (lon, lat) => { const k = R[z] / (40075016 * Math.cos(lat * Math.PI / 180)) * n, f = lat * Math.PI / 180, x = (lon + 180) / 360 * n, y = (0.5 - Math.log(Math.tan(Math.PI / 4 + f / 2)) / (2 * Math.PI)) * n; const e = Math.max(1, Math.ceil(k)), g = Array.from({ length: 2 * e + 1 }, (_, i) => ((i - e) / e) * k); for (const i of g) for (const j of g) add(z, Math.floor(x + i), Math.floor(y + j)); };
      for (const p of pts) { if (o) { const d = Math.hypot(p[0] - o[0], p[1] - o[1]) * n / 360, c = d * 3 < 60 ? Math.ceil(d * 3) : 1; for (let i = 1; i < c; i++) pose(o[0] + (p[0] - o[0]) * i / c, o[1] + (p[1] - o[1]) * i / c); } pose(p[0], p[1]); o = p; if (l.length > MAX) { l.length = was; return l; } } }
    return l;
  }
  // Hors de France : les données libres (libre.js) au lieu des images de l'IGN
  const RV = { 10: 9000, 12: 4000, 14: 1700 }, RR = { 12: 5500 }, fr = (r) => r.pts.filter(dans).length / r.pts.length >= 0.5, estLibre = (r) => (etat[r.id] ? !!etat[r.id].l : !fr(r));
  const taches = (r, src) => (estLibre(r) ? [...liste(r.pts, RR).map(([, x, y]) => ({ k: libre.cleR(x, y), u: `${libre.RELIEF}${x}/${y}.png` })), ...liste(r.pts, RV).map(([z, x, y]) => ({ k: libre.cle(z, x, y), u: src ? src.replace('{z}', z).replace('{x}', x).replace('{y}', y) : '' }))] : liste(r.pts).map((t) => ({ k: url(...t), u: url(...t) })));
  const url = (z, x, y) => sentier.tile('ign', z, x, y), dors = (n) => new Promise((r) => setTimeout(r, n));
  // Où en est la carte d'une randonnée : { ok, part, mo, pct, non }
  function lire(r) { const e = etat[r.id], q = r.pts.filter(dans).length / r.pts.length; if (job?.id === r.id) return { pct: job.pct }; if (e) return { ok: e.ok, part: !e.ok, mo: Math.max(1, Math.round(e.o / 1e6)), coupe: !e.l && q < 0.98, libre: !!e.l }; if (!('caches' in globalThis)) return { non: true }; if (q < 0.5) return { mo: Math.max(1, Math.round(taches(r).length * 45 / 1000)), libre: true }; return { mo: Math.max(1, Math.round(liste(r.pts).length * KO / 1000)), coupe: q < 0.98 }; }
  async function prend(r, vu) {
    if (job) throw new Error('occupé'); const j = job = { id: r.id, pct: 0, stop: false }, lib = estLibre(r); let l = [], i = 0, n = 0, o = 0, rate = 0, next = 0;
    try {
      navigator.storage?.persist?.().catch(() => {}); const c = await ouvre(); l = taches(r, lib ? await libre.source() : ''); if (lib && l.length > 2900) l = l.slice(0, 2900); etat[r.id] = { ok: false, o: 0, ...(lib && { l: 1 }) }; note();
      const un = async () => { while (i < l.length && !j.stop && rate < 12 && !(lib && o > 48e6)) { const { k, u } = l[i++]; let fait = false;
        const old = await c.match(k); if (old) { o += (await old.blob()).size; fait = true; }
        for (let t = 0; t < 3 && !fait && !j.stop; t++) try { const w = Math.max(0, next - performance.now()); next = Math.max(next, performance.now()) + 90; if (w) await dors(w); const q = await fetch(u, { signal: AbortSignal.timeout(15000) }); if (q.status === 404 || q.status === 204 || q.status === 403 && /amazonaws/.test(u)) { fait = true; break; } if (!q.ok) throw new Error('réponse ' + q.status); const b = await q.blob(); if (/oryon\.invalid\/v\//.test(k) ? /html|json/.test(b.type) : !/^image/.test(b.type)) throw new Error('mauvais fichier'); await c.put(k, new Response(b, { headers: { 'Content-Type': b.type || 'application/octet-stream' } })); o += b.size; fait = true; } catch (e) { if (e.name === 'QuotaExceededError') throw e; if (t < 2) await dors(700 * (t + 1)); }
        if (!fait) rate++; n++; const p = Math.floor(n / l.length * 100); if (p !== j.pct && !j.stop) { j.pct = Math.min(99, p); vu?.(j.pct); } } };
      await Promise.all(Array.from({ length: lib ? 4 : 6 }, un)); libre.oublie(); if (j.jete) return 'jete'; etat[r.id] = { ok: !j.stop && !rate && i >= l.length, o, ...(lib && { l: 1 }) }; note(); return etat[r.id].ok ? 'ok' : j.stop ? 'stop' : 'part';
    } finally { if (job === j) job = null; }
  }
  const stop = () => { if (job) job.stop = true; };
  // Enlever une carte, sauf les carreaux qu'une autre randonnée gardée utilise aussi
  async function efface(id, pts, autres) { if (job?.id === id) { job.jete = job.stop = true; } const miens = pts ? taches({ id, pts }).map((t) => t.k) : []; delete etat[id]; note(); const c = await ouvre(), garde = new Set(autres.filter((r) => etat[r.id]).flatMap((r) => taches(r).map((t) => t.k))); libre.oublie(); if (pts) await Promise.all(miens.filter((u) => !garde.has(u)).map((u) => c.delete(u))); else for (const q of await c.keys()) if (!garde.has(q.url)) await c.delete(q); }
  // Une randonnée oubliée depuis un autre appareil : sa carte ne sert plus
  function menage(kept) { const l = Object.keys(etat).filter((id) => !kept[id]); if (l.length && !job) { for (const id of l) delete etat[id]; note(); efface('', null, Object.values(kept)).catch((e) => console.warn('cartes', e.message)); } }
  // Un carreau gardé, ou un morceau agrandi du carreau au-dessus
  async function carreau(z, x, y, pere) {
    if (!Object.keys(etat).length) return null; const c = await ouvre(), a = await c.match(url(z, x, y)); if (a) return createImageBitmap(await a.blob()); if (!pere) return null;
    for (let u = 1; u <= 5 && z - u >= 11; u++) { const p = await c.match(url(z - u, x >> u, y >> u)); if (!p) continue; const im = await createImageBitmap(await p.blob()), q = 2 ** u, d = im.width / q, v = document.createElement('canvas'); v.width = v.height = 256; v.getContext('2d').drawImage(im, (x % q) * d, (y % q) * d, d, d, 0, 0, 256, 256); im.close(); return v; } return null;
  }
  // Quel fond gardé peut dépanner ici : 'ign', 'libre' ou rien
  async function secours(z, x, y) { if (await carreau(z, x, y, true)) return 'ign'; if (!Object.values(etat).some((e) => e.l)) return ''; return (await libre.tuile(z, x, y)) ? 'libre' : ''; }
  return { secours, libre: (id) => !!etat[id]?.l, lire, prend, stop, efface, menage, carreau, liste, dans, gardee: (id) => !!etat[id] };
})();
