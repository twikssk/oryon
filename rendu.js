// Changer la vitesse d'un son sans changer sa hauteur (extrait de rendu.js, la version PC).
globalThis.rendu = (() => {
  function stretch(ch, k) {
    const win = 2048, hop = 1024, seek = 480, n = ch[0].length, out = ch.map(() => new Float32Array(Math.ceil(n / k) + win)), W = Float32Array.from({ length: win }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / win)), a = ch[0]; let prev = 0;
    for (let i = 0; i * hop < n / k; i++) { let p = Math.round(i * hop * k); if (i) { const want = prev + hop; let best = -Infinity, at = p; for (let d = -seek; d <= seek; d += 8) { const q = p + d; if (q < 0 || q + win > n) continue; let s = 0; for (let j = 0; j < hop; j += 8) s += a[q + j] * (a[want + j] || 0); if (s > best) { best = s; at = q; } } p = at; } prev = p; for (let c = 0; c < ch.length; c++) { const o = out[c], x = ch[c]; for (let j = 0; j < win; j++) o[i * hop + j] += (x[p + j] || 0) * W[j]; } }
    return out.map((o) => o.subarray(0, Math.ceil(n / k)));
  }
  return { stretch };
})();
