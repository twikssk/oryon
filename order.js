// Menu : on attrape une icône et on la glisse vers le haut ou le bas (au clavier : Alt + flèches). Le même fichier sert sur le PC et sur le téléphone.
(() => {
  const top = document.getElementById('top'), all = () => [...top.children]; let drag = null, mute = false;
  const save = () => { try { localStorage.menu = JSON.stringify(all().map((b) => b.id)); } catch { /* l'ordre reste jusqu'à la fermeture */ } };
  try { // une icône ajoutée par une mise à jour garde sa place d'origine
    const want = JSON.parse(localStorage.menu || '[]').map((id) => all().find((b) => b.id === id)).filter(Boolean), born = all();
    const list = [...new Set(want)]; if (list.length) { born.forEach((b, i) => { if (!list.includes(b)) list.splice(i, 0, b); }); top.append(...list); }
  } catch { /* ordre illisible : on garde celui d'origine */ }

  const end = (keep) => {
    if (!drag) return; const { b, list, from, to, on, id } = drag; drag = null;
    if (!on) return;
    try { b.releasePointerCapture(id); } catch { /* déjà relâché */ }
    top.classList.remove('sorting'); b.classList.remove('held'); for (const x of list) x.style.translate = '';
    mute = true; setTimeout(() => { mute = false; }, 0); // lâcher une icône ne doit pas l'ouvrir
    if (keep && to !== from) { const r = list.filter((x) => x !== b); r.splice(to, 0, b); top.append(...r); save(); }
  };
  top.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('button'); if (!b || e.button || !e.isPrimary) return;
    const list = all(), from = list.indexOf(b); drag = { b, list, from, to: from, y: e.clientY, id: e.pointerId, on: false, mid: list.map((x) => { const r = x.getBoundingClientRect(); return r.top + r.height / 2; }) };
  });
  addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return; const { b, list, from, mid } = drag; let d = e.clientY - drag.y;
    if (!drag.on) { if (Math.abs(d) < 6) return; drag.on = true; b.setPointerCapture(e.pointerId); top.classList.add('sorting'); b.classList.add('held'); }
    d = Math.max(mid[0] - mid[from], Math.min(mid.at(-1) - mid[from], d)); b.style.translate = `0 ${d}px`;
    const y = mid[from] + d; let to = 0; mid.forEach((m, i) => { if (Math.abs(m - y) < Math.abs(mid[to] - y)) to = i; }); drag.to = to;
    list.forEach((x, i) => { if (x === b) return; const n = i > from && i <= to ? i - 1 : i < from && i >= to ? i + 1 : i; x.style.translate = n === i ? '' : `0 ${mid[n] - mid[i]}px`; });
  });
  addEventListener('pointerup', (e) => { if (e.pointerId === drag?.id) end(true); });
  addEventListener('pointercancel', (e) => { if (e.pointerId === drag?.id) end(false); });
  addEventListener('blur', () => end(false));
  top.addEventListener('click', (e) => { if (mute) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  for (const t of ['touchstart', 'touchmove', 'touchend']) top.addEventListener(t, (e) => { if (drag?.on) e.stopPropagation(); }, { passive: true });
  top.addEventListener('keydown', (e) => {
    const b = e.target.closest('button'), up = e.key === 'ArrowUp'; if (!b || !e.altKey || !(up || e.key === 'ArrowDown')) return;
    e.preventDefault(); const n = up ? b.previousElementSibling : b.nextElementSibling; if (!n) return;
    if (up) n.before(b); else n.after(b); b.focus(); save();
  });
})();
