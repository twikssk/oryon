// Le nom d'un astre, écrit à côté de lui et qui le suit : sous la souris sur le PC, quelques secondes après l'avoir touché sur le téléphone.
const names = (() => {
  const NAME = { terre: 'Terre', lune: 'Lune', soleil: 'Soleil', mercure: 'Mercure', venus: 'Vénus', mars: 'Mars', jupiter: 'Jupiter', saturne: 'Saturne', uranus: 'Uranus', neptune: 'Neptune' };
  const tag = document.createElement('div'); tag.id = 'astre'; tag.setAttribute('aria-hidden', 'true'); document.body.append(tag); let body = '', until = 0, spot = null, running = false;
  const hide = () => { body = ''; tag.classList.remove('on'); };
  function follow() {
    if (spot && body) { const h = orb.pick(...spot); if (NAME[h?.body]) { if (h.body !== body) tag.textContent = NAME[body = h.body]; } else hide(); } // l'astre a filé sous la souris
    const p = body && performance.now() < until && orb.at(body); if (!p) { hide(); running = false; return; }
    const w = tag.offsetWidth / 2 + 8, up = p.centre || p.y + p.r + 34 > innerHeight - 120, y = up ? p.y - p.r - 30 : p.y + p.r + 8; tag.classList.toggle('on', y > 6); // trop zoomé : plus de place pour le nom
    tag.style.transform = `translate(${Math.max(w, Math.min(innerWidth - w, p.x))}px,${y}px) translateX(-50%)`; requestAnimationFrame(follow);
  }
  function show(b, ms) { if (!NAME[b]) return hide(); if (b !== body) tag.textContent = NAME[body = b]; until = ms ? performance.now() + ms : Infinity; if (!running) { running = true; follow(); } }
  document.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') hide(); }); addEventListener('blur', hide);
  return { hover(b, x, y) { spot = [x, y]; show(b); }, flash(b) { spot = null; show(b, 3500); }, hide };
})();
