// Écrire une mélodie qui se retient. Une petite idée (un rythme et un dessin), reprise sur les autres accords, une réponse, une fin posée.
// On en écrit beaucoup, une oreille critique les note, et la meilleure est gardée. Les repères de la critique (petits pas, sauts rattrapés, étendue…) viennent de statistiques sur des chants traditionnels ; aucun air n'est copié.
globalThis.melodie = (() => {
  const CALME = [[0, 6], [0, 8], [0, 3, 6], [0, 4, 8], [2, 6, 10], [0, 6, 12], [4, 8], [0, 10], [0, 3, 8], [0, 2, 8, 12], [6, 10], [0, 4, 6, 12], [0, 6, 8, 12], [0, 3, 6, 10]], POSE = [[0], [0, 8], [4], [0, 12], [2], [0, 4], [0, 6]], VITE = [[0, 3, 6], [0, 2, 4, 8], [0, 4, 8], [0, 3, 6, 8], [0, 2, 8]];
  // Le trajet de la phrase, mesure par mesure : 0 = tout en bas, 1 = tout en haut
  const TRAJETS = { arche: [0.4, 0.6, 0.95, 0.35], monte: [0.25, 0.45, 0.7, 0.95], descend: [0.95, 0.7, 0.5, 0.2], vague: [0.45, 0.9, 0.3, 0.5], elan: [0.3, 0.75, 0.95, 0.5], creux: [0.65, 0.35, 0.8, 0.45] };
  const HUMEURS = {
    triste: { n: 'plus triste', rythme: 'calme', trajets: ['descend', 'descend', 'arche'], haut: -2, frotte: 0.3, pas: 0.8 }, sombre: { n: 'plus sombre', rythme: 'calme', trajets: ['descend', 'creux', 'vague'], haut: -5, frotte: 0.3, pas: 0.75 }, epique: { n: 'plus épique', rythme: 'calme', trajets: ['monte', 'elan', 'arche'], haut: 3, large: 1, pas: 0.5 },
    douce: { n: 'plus douce', rythme: 'calme', trajets: ['arche', 'vague', 'creux'], pas: 0.88 }, entrainante: { n: 'plus entraînante', rythme: 'vif', trajets: ['arche', 'elan', 'vague'], pas: 0.6, refrain: 1 }, simple: { n: 'plus simple', rythme: 'calme', dense: 0.75, trajets: ['arche', 'descend', 'vague'], pas: 0.75, refrain: 1 }, chargee: { n: 'plus chargée', rythme: 'vif', dense: 1.2, trajets: ['arche', 'elan', 'creux'], pas: 0.65 },
  };
  const ideas = new WeakMap(), mod = (a, n) => ((a % n) + n) % n;

  // o : deg(degré) → note, prog, sept, lo, hi, cells (rythmes du style), calm, riff, dense, other (à ne pas gêner), humeur, idee (une idée à reprendre), max (durée des notes)
  function ecrire(o, dice) {
    const h = HUMEURS[o.humeur] || {}, n = o.prog.length, lo = o.lo + (h.haut || 0), hi = o.hi + (h.haut || 0) + (h.large ? 3 : 0), calm = h.rythme ? h.rythme === 'calme' : o.calm, cells = h.rythme === 'calme' && !o.calm || calm && !o.cells ? CALME : h.rythme === 'vif' && o.calm ? o.vif : o.cells, out = []; let idea = o.idee || null;
    for (let b = 0; b < n; b += 4) { const prog = [0, 1, 2, 3].map((k) => o.prog[(b + k) % n]), q = { ...o, h, prog, lo, hi, calm, cells: cells || CALME, riff: o.riff && !h.rythme, dense: Math.min(1, (o.dense ?? 1) * (h.dense || 1)), other: o.other?.filter((x) => x.s >= b * 16 && x.s < b * 16 + 64).map((x) => ({ ...x, s: x.s - b * 16 })), idee: idea }; let best = null, top = -1e9; for (let i = 0; i < (o.essais || 160); i++) { const l = essai(q, dice), v = l.length > 2 ? juge(q, l) : -1e8; if (v > top) { top = v; best = l; } } idea = best.idee; for (const x of best) if (b * 16 + x.s < n * 16) out.push({ ...x, s: x.s + b * 16, l: Math.min(x.l, n * 16 - b * 16 - x.s) }); }
    ideas.set(out, idea); return out;
  }
  function essai(o, r) {
    const pick = (l) => l[Math.floor(r() * l.length)], { h, prog } = o, tones = [0, 2, 4, ...(o.sept ? [6] : [])]; let dlo = -21, dhi = 28; while (o.deg(dlo) < o.lo) dlo++; while (o.deg(dhi) > o.hi) dhi--;
    const into = (d) => { while (d > dhi || d < dlo) { if (d > dhi) d = 2 * dhi - d; if (d < dlo) d = 2 * dlo - d; } return d; }, inChord = (d, k) => tones.includes(mod(d - prog[k], 7)), snap = (d, k) => { for (const g of r() < 0.5 ? [0, -1, 1, -2, 2] : [0, 1, -1, 2, -2]) if (inChord(d + g, k) && d + g >= dlo && d + g <= dhi) return d + g; return d; };
    // L'idée : un rythme, et un dessin fait surtout de petits pas. Après un grand saut, on revient
    const thin = (l) => { const q = l.filter((s, i) => !i || r() < o.dense); return q.length ? q : [l[0]]; }, draw = (c) => { if (o.riff) { const m = c.map((_, i) => (i ? pick([0, 2, 4, 4, 2, 7, 1, 5]) : 0)); return m; } let d = 0, way = pick([1, -1]), back = false; return c.map((_, i) => { if (!i) return 0; const x = r(), pas = h.pas ?? 0.66; let g; if (back) { way = -way; g = 1; back = false; } else { if (r() < 0.33) way = -way; g = x < pas ? 1 : x < pas + (1 - pas) * 0.3 ? 0 : x < pas + (1 - pas) * 0.7 ? 2 : pick([3, 4]); back = g > 2; } d += way * g; return d; }); };
    const A = o.idee && r() < 0.85 ? { c: thin(o.idee.c), m: o.idee.m } : (() => { const c = thin(pick(o.cells)); return { c, m: draw(c) }; })(), cb = thin(pick(o.cells.filter((x) => String(x) !== String(A.c)))), B = { c: cb, m: r() < 0.4 ? cb.map((_, i) => -(A.m[i % A.m.length] || 0)) : draw(cb) }, C = pick(o.calm ? POSE : VITE);
    const forme = pick(h.refrain || !o.calm ? ['AABC', 'ABAC', 'ABAC', 'AAAC', 'AABC'] : ['ABAC', 'ABAC', 'AABC', 'ABBC', 'ABDC']), T = TRAJETS[pick(h.trajets || Object.keys(TRAJETS))], D = forme.includes('D') ? (() => { const c = thin(pick(o.cells)); return { c, m: draw(c) }; })() : null, jeu = 0.12 * (r() - 0.5), out = [];
    for (let k = 0; k < 4; k++) {
      const w = forme[k], want = dlo + (T[k] + jeu) * (dhi - dlo); let root = 0, gap = 99; for (let d = dlo; d <= dhi; d++) if (inChord(d, k)) { const g = Math.abs(d - want) + (mod(d - prog[k], 7) ? 0 : 0.7) + r() * 1.2; if (g < gap) { gap = g; root = d; } }
      if (w === 'C') { const end = snap(into(root), k); C.forEach((s, i) => { const left = C.length - 1 - i; out.push({ s: 48 + s, d: left ? into(end + pick([1, 1, -1, 2]) * left) : end }); }); break; }
      const I = w === 'A' ? A : w === 'B' ? B : D, c = I.c; c.forEach((s, i) => { let d = into(root + (I.m[i] || 0)); const hold = (c[i + 1] ?? 16) - s; if (s % 8 === 0 || hold >= 4) { d = snap(d, k); if (i && i < c.length - 1 && r() < (h.frotte ?? 0.14)) d = into(d + 1); } out.push({ s: k * 16 + s, d }); });
    }
    const v0 = o.fort ?? 0, l = out.map((x, i) => { const next = out[i + 1]?.s ?? 64, gap2 = next - x.s; return { s: x.s, p: o.deg(x.d), d: x.d, l: Math.max(1, Math.min(gap2, x.s >= 48 && i === out.length - 1 ? Math.max(o.max || 4, 8) : o.max || (o.calm ? 9 : 4))), v: 0 }; }), hi = Math.max(...l.map((x) => x.p)), lw = Math.min(...l.map((x) => x.p));
    // La force suit la ligne : on appuie les temps et le sommet, on retient les notes de passage
    for (const x of l) x.v = Math.round(Math.max(0.5, Math.min(0.98, 0.66 + v0 + (x.s % 16 === 0 ? 0.14 : x.s % 4 === 0 ? 0.08 : 0) + (hi > lw ? 0.1 * (x.p - lw) / (hi - lw) : 0) + r() * 0.06)) * 1000) / 1000; l.idee = { c: A.c, m: A.m }; return l;
  }

  // L'oreille critique
  function juge(o, l) {
    const { prog } = o, tones = prog.map((d) => new Set([0, 2, 4, ...(o.sept ? [6] : [])].map((k) => mod(o.deg(d + k), 12)))), p = l.map((x) => x.p), N = p.length, iv = p.slice(1).map((x, i) => x - p[i]), A = iv.map(Math.abs), at = (x) => Math.floor(x.s / 16), on = (x) => tones[at(x)].has(mod(x.p, 12)), hi = Math.max(...p), low = Math.min(...p), gap = l.map((x, i) => (l[i + 1]?.s ?? 64) - x.s); let v = 0;
    l.forEach((x, i) => { const w = (x.s % 8 === 0 ? 1.4 : x.s % 4 === 0 ? 0.8 : 0.4) + (gap[i] >= 4 ? 0.8 : 0); if (on(x)) { v += w * 1.6 / N * 4; return; } const step = i + 1 < N && A[i] > 0 && A[i] <= 2; if (step && on(l[i + 1])) v += w * (iv[i] < 0 ? 1.5 : 0.8) / N * 4; else v -= w * 6 / N; // une note étrangère doit se résoudre d'un pas
      if (gap[i] >= 4 && !step) for (const t of tones[at(x)]) if (mod(x.p - t, 12) === 1) v -= 1.5; });
    const part = (f) => A.filter(f).length / Math.max(1, A.length), near = (x, a, b, k) => { v -= k * (x < a ? a - x : x > b ? x - b : 0); }; const M = o.h.pas > 0.7 ? 0.1 : 0;
    if (o.riff) { near(part((x) => !x), 0, 0.22, 6); near(part((x) => x >= 8), 0, 0.12, 6); } else { near(part((x) => x > 0 && x <= 2), 0.45 + M, 0.75 + M, 11); near(part((x) => !x), 0, o.calm ? 0.12 : 0.22, o.calm ? 11 : 7); near(part((x) => x >= 5), 0.05, 0.2, 7); }
    for (let i = 0; i < A.length; i++) { if (A[i] > 12) v -= 3; if (A[i] > 7 && !o.riff) v -= A[i] > 9 ? 2 : 1; if (A[i] === 6 || A[i] === 11 || A[i] === 10) v -= 1.2; if (A[i] >= 5 && !o.riff) { if (i + 1 < A.length) v += iv[i + 1] * iv[i] < 0 && A[i + 1] <= 4 ? 0.5 : iv[i + 1] * iv[i] > 0 ? -1.2 : -0.2; } if (i > 1 && iv[i] && iv[i] === -iv[i - 1] && iv[i - 1] === -iv[i - 2]) v -= 0.8; if (i > 1 && !iv[i] && !iv[i - 1]) v -= 0.7; }
    const tops = p.filter((x) => x === hi).length, when = l[p.indexOf(hi)].s / 64, span = hi - low; v += tops === 1 ? 1.5 : tops === 2 ? 0.7 : tops > 3 ? -0.8 : 0; v += when >= 0.3 && when <= 0.85 ? 1 : 0; near(span, o.calm ? 5 : 7, (o.calm ? 10 : 12) + (o.h.large ? 4 : 0), 0.45); near(new Set(p).size, Math.min(5, N - 1), 8, 0.7);
    const bar = [0, 1, 2, 3].map((k) => l.filter((x) => at(x) === k)), ry = bar.map((b) => b.map((x) => x.s % 16).join()), sh = bar.map((b) => b.map((x) => x.p).join()); let same = 0, copyc = 0; for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) { if (ry[i] === ry[j]) { same++; if (sh[i] === sh[j]) copyc++; } } v += same === 1 ? 1.4 : same === 0 ? -0.5 : same >= 3 && o.calm ? -0.6 : 0.8; v -= copyc * 1.1; // l'idée revient, mais jamais mot pour mot
    const last = l.at(-1), ton = mod(last.d, 7); v += (on(last) ? 1 : -2) + (ton === 0 ? 0.8 : ton === 4 || ton === 2 ? 0.6 : 0) + (gap.at(-1) >= 6 ? 0.8 : 0); const loop = Math.abs(l[0].p - last.p); v -= loop > 9 ? 1 : 0; v += N > 1 && A.at(-1) > 0 && A.at(-1) <= 2 ? 0.6 : 0; if (gap.some((g, i) => l[i].s < 34 && g >= 6)) v += 0.6; if (l.every((x, i) => gap[i] < 5)) v -= 1;
    const roots = l.filter((x) => mod(x.d - prog[at(x)], 7) === 0).length / N; v -= Math.max(0, roots - 0.35) * 3; // doubler la basse, c'est plat
    const most = Math.max(...[...new Set(p)].map((x) => p.filter((y) => y === x).length)) / N; v -= Math.max(0, most - 0.34) * 5; if (o.dense > 0.8) near(N, o.calm ? 9 : 12, 40, 0.35); else v -= N < 5 ? 1.5 : 0;
    if (o.other) { let clash = 0, hit = 0; for (const x of l) for (const m of o.other) { if (m.s >= x.s + x.l || x.s >= m.s + m.l) continue; const d = Math.abs(x.p - m.p) % 12; if (d === 1 || d === 11) clash += 1; else if (d === 2 || d === 10) clash += 0.3; if (m.s === x.s) hit++; } v -= clash * 0.8 + Math.max(0, hit / N - 0.35) * 4; }
    return v;
  }
  return { ecrire, juge, HUMEURS, ideeDe: (l) => ideas.get(l) || null };
})();
if (typeof module !== 'undefined') module.exports = globalThis.melodie;
