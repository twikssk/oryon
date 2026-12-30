// Raccourcis : une phrase à soi, et Oryon ouvre un site, lance une appli ou pose une question. Le même fichier sert sur le PC et sur le téléphone.
// host : ce que l'appli fournit { settings(), save(o), pc?, launch(raccourci), pick?() }
globalThis.plugins = (() => {
  const flat = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[’']/g, ' ').replace(/[^a-z0-9€$£.,:h ]+/g, ' ').replace(/[.,:]+(?= |$)/g, ' ').replace(/ +/g, ' ').trim();
  const LEAD = '(?:(?:ok|bon|allez|dis|dis moi|stp|oryon|orion|tu peux|peux tu|est ce que tu peux|et) )*', TAIL = '(?: (?:stp|s il te plait|maintenant|please|merci))*$';
  let host = null;
  const mine = () => host.settings().shortcuts || [];
  const phrases = (s) => s.say.split(/[,\n]/).map(flat).filter(Boolean), polite = new RegExp(`^${LEAD}`);
  // Renvoie { plugin, arg } si la phrase est celle d'un raccourci
  function order(text) {
    if (!host || !text || text.length > 200) return null; const n = flat(text), bare = n.replace(polite, '').replace(new RegExp(TAIL), '');
    for (const s of mine()) if (phrases(s).some((p) => p === n || p === bare)) return { plugin: 'raccourci', arg: s, name: s.name, alone: true };
    const p = globalThis.parler?.lis(text); if (p?.libre) return null; const t = p?.t || text; return globalThis.meteo?.order(t) || globalThis.distance?.order(t) || null;
  }
  // Renvoie le texte de la réponse, ou { ask } quand le raccourci est une demande pour l'IA
  async function run(o) {
    if (o.plugin === 'meteo') return globalThis.meteo.run(o.arg); if (o.plugin === 'distance') return globalThis.distance.run(o.arg); const s = o.arg; if (s.kind === 'ask') return { ask: s.target }; return (await host.launch(s)) || `C’est ouvert : ${s.name}.`;
  }
  // ---------- rubrique des réglages ----------
  const el = (t, c = '', x = '') => { const n = document.createElement(t); if (c) n.className = c; if (x) n.textContent = x; return n; };
  function draw(box) {
    let edit = null; const button = (t, f, c = '') => { const b = el('button', c, t); b.type = 'button'; b.onclick = f; return b; };
    const enter = (i, f) => { i.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); f(); } }; return i; };
    const paint = () => {
      const own = el('div', 'card'); for (const s of mine()) { const r = el('div', 'row plug'), t = el('span', 'what'); t.append(el('b', '', s.name), el('small', '', { site: 'Ouvre ', app: 'Lance ', ask: 'Demande : ' }[s.kind] + s.target), el('small', 'say', `« ${s.say} »`)); r.append(t, button('Modifier', () => { edit = { ...s }; paint(); }), button('Supprimer', () => { host.save({ shortcuts: mine().filter((x) => x.id !== s.id) }); paint(); })); own.append(r); }
      if (!edit) { const r = el('div', 'row'), t = el('span'); t.append(el('b', '', 'Créer un raccourci'), el('small', '', 'Une phrase à toi, et Oryon ouvre un site ou pose ta question.')); if (host.pc) t.lastChild.textContent = 'Une phrase à toi, et Oryon ouvre un site, lance une appli ou pose ta question.'; r.append(t, button('Créer', () => { edit = { id: '', name: '', say: '', kind: 'site', target: '' }; paint(); }, 'primary')); own.append(r); }
      else {
        const f = el('div', 'row maker'), line = (label, node) => { const l = el('label'); l.append(el('small', '', label), node); f.append(l); return node; }, input = (key, hint) => { const i = el('input'); i.value = edit[key]; i.placeholder = hint; i.maxLength = 500; i.oninput = () => { edit[key] = i.value; }; return i; }, msg = el('small', 'err');
        line('Nom', input('name', 'Mon Discord')); line('Quand je dis (sépare par des virgules)', input('say', 'ouvre mon discord, lance discord')); const k = line('Oryon', el('select')); for (const [v, t] of [['site', 'ouvre un site'], ...(host.pc ? [['app', 'lance une appli ou un fichier']] : []), ['ask', 'pose une question à l’IA']]) k.add(new Option(t, v)); k.value = edit.kind; k.onchange = () => { edit.kind = k.value; edit.target = ''; paint(); };
        if (edit.kind === 'app') { const l = el('span', 'pick'), i = input('target', 'Choisis l’appli'); i.readOnly = true; l.append(i, button('Choisir…', async () => { const p = await host.pick(); if (p) { edit.target = p; paint(); } })); line('Appli ou fichier', l); } else line(edit.kind === 'site' ? 'Adresse du site' : 'Ta question', input('target', edit.kind === 'site' ? 'https://discord.com/app' : 'Donne-moi une idée de repas rapide'));
        const save = () => { const s = { ...edit, name: edit.name.trim(), say: edit.say.trim(), target: edit.target.trim() }; if (s.kind === 'site' && s.target && !/^https?:\/\//i.test(s.target)) s.target = 'https://' + s.target; let ok = s.kind !== 'site'; try { ok ||= /^https?:$/.test(new URL(s.target).protocol) && s.target.includes('.'); } catch { /* adresse invalide */ } if (!s.name || !phrases(s).length || !s.target) return void (msg.textContent = 'Remplis les trois cases.'); if (!ok) return void (msg.textContent = 'Cette adresse n’est pas bonne.'); if (phrases(s).some((p) => p.length < 3)) return void (msg.textContent = 'Ta phrase est trop courte.'); s.id ||= crypto.randomUUID(); const l = mine(), at = l.findIndex((x) => x.id === s.id); host.save({ shortcuts: at < 0 ? [...l, s] : l.map((x) => (x.id === s.id ? s : x)) }); edit = null; paint(); };
        f.querySelectorAll('input').forEach((i) => enter(i, save)); const b = el('span', 'go'); b.append(msg, button('Annuler', () => { edit = null; paint(); }), button('Garder', save, 'primary')); f.append(b); own.append(f);
      }
      box.replaceChildren(el('h4', '', 'Tes raccourcis'), own, el('p', 'credit', 'Tes raccourcis s’enregistrent tout seuls.'));
    }; paint();
  }
  return { order, run, draw, use(h) { host = h; } };
})();
