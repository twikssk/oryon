// Oryon sur iPhone : discute avec les modèles en ligne d'OpenRouter, sans passer par le PC. Tout reste sur le téléphone, sauf ce qui part au modèle.
const $ = (id) => document.getElementById(id), el = (t, c = '', x = '') => { const n = document.createElement(t); if (c) n.className = c; if (x) n.textContent = x; return n; };
const API = 'https://openrouter.ai/api/v1', FREE = 'openrouter/free';
const icon = (n) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#i-' + n); s.append(u); return s; };
const TU = 'Tutoie toujours la personne : « tu », jamais « vous ». Dans les autres langues, utilise aussi la forme familière. Exception : dans un message ou un texte destiné à quelqu’un d’autre, garde le ton adapté à cette personne.';
const TON = 'Ton : chaleureux, simple et détendu, comme un ami qui aide volontiers. Court ne veut pas dire sec. Jamais de ton supérieur, moqueur, cassant ou donneur de leçons : ne te vante pas, ne juge pas la question, ne dis pas « évidemment », « c’est pourtant simple » ni « comme je l’ai dit », et ne donne pas d’ordres. Si la personne se trompe, corrige-la avec tact. Si tu te trompes ou si tu n’es pas sûr, dis-le simplement.';
const BREF = 'Dans une discussion normale, réponds court : une ou deux phrases. À une vraie question, réponds bien et complètement : l’essentiel dès la première phrase, puis seulement les détails qui servent, en liste ou en tableau s’il y a plusieurs éléments à comparer. Donne des faits précis, sans remplissage ni introduction. Si tu n’es pas sûr d’un chiffre, d’un prix ou d’une date, dis-le au lieu de deviner. Ne répète pas ce que la personne vient de dire et n’ajoute pas de question juste pour relancer. Si tu n’as pas compris son message, dis-le gentiment et propose-lui de répéter : c’est peut-être toi qui as mal entendu. Ne parle pas de la date, du jour ni de l’heure si on ne te le demande pas. Tu ne sais pas programmer de rappel, d’alarme ni de minuteur : si on t’en demande un, dis-le en une phrase, sans jamais faire semblant.';
const DATED = /\b(?:date|jours?|journee|heures?|aujourd|demain|hier|matin|midi|soir|soiree|nuit|semaines?|week-?end|mois|ans?|annees?|quand|depuis|prochaine?s?|derniere?s?|bientot|age|anniversaire|noel|nouvel an|paques|ete|automne|hiver|printemps|vacances|planning|calendrier|agenda|echeance|delai|retard|rappel\w*|combien de temps|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre|20\d\d|\d+ ?h(?:\d\d)?|today|tomorrow|yesterday|tonight|morning|evening|day|days|week|month|year|time|when|birthday|christmas|now|maintenant|hoy|manana|fecha|hora|heute|morgen|gestern|datum|uhr|oggi|domani|hoje|amanha)\b/;
const CODE = `Tu es un assistant de programmation dans un éditeur de code. Tu es à l'aise dans tous les langages courants.
Quand on te demande de modifier le code : réponds par une ou deux phrases, puis donne le résultat dans UN SEUL bloc de code. Le bloc contient tout le fichier (ou toute la sélection fournie), en entier, sans jamais abréger avec des « ... » ni « reste du code inchangé ». Ne change que ce qui est demandé et garde le style et les commentaires existants.
Quand on te pose une question : explique simplement, avec de courts extraits si besoin.
Si tu n'es pas sûr qu'une fonction ou une commande existe, dis-le. Réponds dans la langue de la personne et tutoie-la.`;
const NO = /(?<![\p{L}\d])(?:nue?s?|nudes?|naked|topless|nudit[eé]|seins? nus?|poitrine nue|porno?\w*|hentai|nsfw|sexe|sexuel\w*|sex(?:y|ual\w*)?|[eé]roti\w+|erotic\w*|lingerie|orgasm\w*|p[eé]nis|vagin\w*|genital\w*|g[eé]nita\w+|strip[- ]?tease\w*|d[eé]shabill\w+|undress\w*|sans v[eê]tements?|without clothes|loli\w*|shota\w*)(?![\p{L}\d])/iu;
const TINT = { code: ['#ff2436', '#ff8a5c'], image: ['#a03cff', '#ff7ad9'] }, VERSION = '1.18';
const LOOK = 'Regarde cette image et dis-moi ce que tu vois.';
// ---------- rangement sur le téléphone ----------
let settings = { key: '', model: FREE, modelName: '', facts: '', web: false, talk: 'fr-FR', read: true, voiceFr: '', name: 'Oryon', clock: true, accent: '#4db8ff', warm: '#ffb02e', paint: '' }; try { settings = { ...settings, ...JSON.parse(localStorage.oryon || '{}') }; } catch { /* premiers pas */ }
const keep = () => { try { localStorage.oryon = JSON.stringify(settings); } catch { hint('Impossible d’enregistrer les réglages.'); } };
const db = new Promise((ok, no) => { const r = indexedDB.open('oryon', 3); r.onupgradeneeded = () => { for (const n of ['chats', 'images', 'projets']) if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n, { keyPath: 'id' }); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const store = async (mode, f, box = 'chats') => { const t = (await db).transaction(box, mode), r = f(t.objectStore(box)); return new Promise((ok, no) => { t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); };
const save = (c) => store('readwrite', (s) => s.put(c)).catch((e) => { console.error(e); hint('Le téléphone n’a plus de place pour cette discussion.'); });
let at = 'chat', chats = [], current = null, busy = null, photos = [], voice = false;
let hintT = 0; function hint(t, ms = 5000) { $('hint').textContent = t; clearTimeout(hintT); if (t && ms) hintT = setTimeout(() => { $('hint').textContent = ''; }, ms); }
// ---------- affichage ----------
function markdown(text) {
  const b = el('div', 'body'); b.innerHTML = DOMPurify.sanitize(marked.parse(text, { breaks: true }), { FORBID_TAGS: ['style', 'img', 'form', 'input'], FORBID_ATTR: ['style'] });
  b.querySelectorAll('a').forEach((a) => { a.target = '_blank'; a.rel = 'noopener noreferrer'; }); b.querySelectorAll('pre').forEach((p) => { const t = p.textContent, w = el('div', 'code'); p.replaceWith(w); w.append(p, copier(t)); }); return b;
}
function copier(t) { const b = el('button', 'copy'); b.type = 'button'; b.ariaLabel = 'Copier'; b.append(icon('copy')); b.onclick = async () => { try { await navigator.clipboard.writeText(t); b.replaceChildren(icon('done')); setTimeout(() => b.replaceChildren(icon('copy')), 1400); } catch { hint('Copie refusée par le téléphone.'); } }; return b; }
function fill(n, m, live) {
  n.replaceChildren(); n.classList.toggle('wait', !!live && !m.content); if (live && !m.content) n.append(el('span', 'dots', 'Réflexion…')); if (m.content) n.append(markdown(m.content)); if (m.via && m.content) n.append(el('p', 'via', m.via)); if (m.error) n.append(el('p', 'err', m.error)); if (live) return;
  const a = el('div', 'acts'); if (m.content) { const s = el('button', 'hear'); s.type = 'button'; s.ariaLabel = 'Écouter'; s.append(icon('sound')); s.onclick = () => (s.classList.contains('on') ? hush() : speak(m.content, s)); a.append(copier(m.content), s); }
  if (m.sources?.length && m.content) { const b = el('div', 'srcs'); b.append(el('span', '', 'Sources')); for (const { t, u } of m.sources) { let h; try { h = new URL(u); } catch { continue; } if (!/^https?:$/.test(h.protocol)) continue; const l = el('a', '', h.hostname.replace(/^www\./, '')); l.href = h.href; l.target = '_blank'; l.rel = 'noopener noreferrer'; l.title = t; b.append(l); } n.append(b); }
  if (m.look && !m.error && current?.messages.at(-1) === m) { const r = el('button', 'again', 'Chercher sur Internet'); r.type = 'button'; r.title = 'Utilise un peu de ton crédit OpenRouter'; r.onclick = () => { if (busy || current?.messages.at(-1) !== m) return; current.messages.pop(); answer(true); }; a.append(r); }
  if (m.error || m.stopped) { const r = el('button', 'again', 'Réessayer'); r.type = 'button'; r.onclick = () => { if (busy || current?.messages.at(-1) !== m) return; current.messages.pop(); answer(); }; if (current?.messages.at(-1) === m) a.append(r); } n.append(a);
}
function bubble(m) {
  if (m.role !== 'user') { const n = el('div', 'bot'); fill(n, m); return n; }
  const n = el('div', 'user'); if (m.images) { const p = el('div', 'pics'); for (const u of m.images) { const i = el('img'); i.src = u; i.alt = 'Photo envoyée'; i.onclick = () => { $('zoomImg').src = u; $('zoom').showModal(); }; p.append(i); } n.append(p); } if (m.content) n.append(el('div', 'txt', m.content)); return n;
}
const down = () => { const b = $('messages'); b.scrollTop = b.scrollHeight; };
function draw() { document.body.classList.toggle('reading', !!current); $('messages').replaceChildren(...(current?.messages || []).map(bubble)); sphere(); projects.sync(); down(); refresh(); }
function refresh() { $('send').disabled = !busy && !$('input').value.trim() && !photos.length; $('send').ariaLabel = busy ? 'Arrêter' : 'Envoyer'; $('send').firstElementChild.replaceWith(icon(busy ? 'stop' : 'send')); }
function grow() { const i = $('input'); i.style.height = 'auto'; i.style.height = Math.min(i.scrollHeight, innerHeight * 0.3) + 'px'; refresh(); }
const fold = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const plain = (t) => t.replace(/```[^\n]*\n?[\s\S]*?(?:```|$)/g, ' (code) ').replace(/[*_`|~#>]+/g, '').replace(/\s+/g, ' ').trim();
// Titre parlant : le premier message qui dit vraiment quelque chose, sauf si tu l'as renommée
function titleOf(c) {
  const mine = c.messages.filter((m) => m.role === 'user'), first = mine[0]?.content || ''; if (c.named || (first && c.title !== first.slice(0, 50))) return c.title;
  const good = mine.find((m) => (m.content.match(/\p{L}+/gu) || []).length >= 3 && m.content.replace(/\P{L}/gu, '').length >= 10)?.content || first, t = plain(good).slice(0, 60) || (mine.some((m) => m.images) ? 'Photo' : c.title); return t.charAt(0).toUpperCase() + t.slice(1);
}
const SVG = { folder: '<path d="M3.500 7a2 2 0 0 1 2-2h4l2 2.500h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>', bubble: '<path d="M12 4c5 0 9 3.300 9 7.500S17 19 12 19c-1.100 0-2.200-.2-3.200-.5L4 20.500l1.300-3.700C3.900 15.400 3 13.500 3 11.500 3 7.300 7 4 12 4z"/>', code: '<path d="m8 7-5 5 5 5M16 7l5 5-5 5M13.800 4.500l-3.600 15"/>', image: '<rect x="3" y="4.500" width="18" height="15" rx="3"/><circle cx="8.500" cy="9.800" r="1.600"/><path d="m3.500 17 5-4.500 3.500 3 4-4.500 5 5"/>', pin: '<path d="M9 3.500h6l-.8 6 3.300 3.500v2h-11v-2l3.300-3.500zM12 15v6"/>', pen: '<path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM13.500 7l3.500 3.500"/>', bin: '<path d="M4 7h16M9.500 7V4.500h5V7M6.500 7l.8 12.500h9.400L17.500 7M10 11v5M14 11v5"/>', check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>' };
const pict = (n, tag = 'span', label = '') => { const b = el(tag, 'pict ' + n); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${SVG[n]}</svg>`; if (label) b.ariaLabel = b.title = label; return b; };
// ---------- panneau des discussions ----------
let trash = [], picked = null, opened = null, undoT = 0;
function bar() {
  const n = picked?.size; $('dBar').hidden = !picked && !trash.length; $('dBar').className = picked ? 'pick' : ''; $('dPick').textContent = picked ? 'Terminé' : 'Sélectionner'; $('dPick').hidden = chats.length < 2 && !picked; $('dCount').textContent = chats.length || '';
  if (picked) { $('dBarText').textContent = n ? `${n} choisie${n > 1 ? 's' : ''}` : 'Coche les discussions à supprimer'; $('dBarGo').textContent = 'Supprimer'; $('dBarGo').disabled = !n; } else if (trash.length) { $('dBarText').textContent = trash.length > 1 ? `${trash.length} discussions supprimées` : 'Discussion supprimée'; $('dBarGo').textContent = 'Annuler'; $('dBarGo').disabled = false; }
}
function empty() { clearTimeout(undoT); const l = trash; trash = []; if (l.length) store('readwrite', (s) => { for (const c of l) s.delete(c.id); }).catch(console.error); bar(); }
function toss(l) { l = l.filter((c) => !(busy && c === current)); if (!l.length) return; empty(); trash = l; opened = null; chats = chats.filter((c) => !l.includes(c)); if (l.includes(current)) { current = null; draw(); } list(); undoT = setTimeout(empty, 8000); }
function rename(c, row) {
  const box = el('input', 'rename'), was = titleOf(c); let over = false; box.value = was; box.maxLength = 80; box.ariaLabel = 'Nouveau nom'; const end = (keepIt) => { if (over) return; over = true; const n = box.value.trim(); if (keepIt && n && n !== was) { c.title = n; c.named = true; save(c); } opened = null; list(); };
  box.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) end(true); else if (e.key === 'Escape') end(false); }; box.onblur = () => end(true); row.replaceChildren(box); box.focus(); box.select();
}
function list() {
  const q = fold($('find').value.trim()), days = (at) => Math.round((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 864e5), out = []; let g = '';
  const row = (c) => {
    const r = el('div', 'row' + (c === current ? ' on' : '') + (picked?.has(c) ? ' picked' : '') + (opened === c ? ' open' : '')), t = el('button', 't'), body = el('span', 'txt'), kind = picked ? 'check' : c.pinned ? 'pin' : c.kind === 'code' ? 'code' : c.messages.some((m) => m.images) ? 'image' : 'bubble';
    const proj = projects.name(c), under = el('small', '', plain(c.messages.findLast((m) => m.content)?.content.slice(0, 300) || '').slice(0, 90)); if (proj) under.prepend(el('i', 'inProj', proj)); body.append(el('b', '', titleOf(c)), el('time', '', clockOf(c.at)), under); t.append(pict(kind), body); if (picked) t.setAttribute('aria-pressed', picked.has(c));
    t.onclick = () => { if (picked) { picked.has(c) ? picked.delete(c) : picked.add(c); return list(); } open(c); }; r.append(t); if (picked) return r;
    const more = el('button', 'more', '⋯'); more.ariaLabel = `Options de « ${titleOf(c)} »`; more.setAttribute('aria-expanded', opened === c); more.onclick = () => { opened = opened === c ? null : c; list(); }; r.append(more);
    if (opened === c) { const d = el('div', 'do'), a = (n, l, f) => { const b = pict(n, 'button'); b.append(l); b.onclick = f; d.append(b); }; a('pin', c.pinned ? 'Désépingler' : 'Épingler', () => { c.pinned = !c.pinned; opened = null; save(c); list(); }); a('pen', 'Renommer', () => rename(c, r)); if (c.kind !== 'code') a('folder', 'Projet', () => { drawer(false); projects.choose(c); }); a('bin', 'Supprimer', () => toss([c])); r.append(d); } return r;
  };
  const sorted = [...chats].sort((a, b) => b.at - a.at), hits = q ? sorted.filter((c) => fold(titleOf(c) + ' ' + c.messages.map((m) => m.content).join(' ')).includes(q)) : sorted, pins = q ? [] : hits.filter((c) => c.pinned);
  if (q) out.push(el('h3', '', hits.length ? `${hits.length} résultat${hits.length > 1 ? 's' : ''}` : 'Aucun résultat')); if (pins.length) out.push(el('h3', '', 'Épinglées'), ...pins.map(row));
  for (const c of hits) { if (q) { out.push(row(c)); continue; } if (c.pinned) continue; const d = days(c.at), n = d <= 0 ? 'Aujourd’hui' : d === 1 ? 'Hier' : d < 7 ? '7 derniers jours' : d < 30 ? '30 derniers jours' : 'Plus ancien'; if (n !== g) out.push(el('h3', '', g = n)); out.push(row(c)); }
  if (!chats.length) out.push(el('p', 'help', 'Tes discussions apparaîtront ici.')); $('list').replaceChildren(...out); bar();
}
const clockOf = (at) => { const d = new Date(at), today = new Date().toDateString() === d.toDateString(); return today ? d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }); };
function open(c) { if (busy) return drawer(false); hush(); drawer(false); const v = c.kind === 'code' ? 'code' : 'chat'; if (v !== at) return go(v, c); current = c; draw(); }
// ---------- les trois espaces, comme sur PC ----------
function sphere() {
  orb.color(settings.accent, settings.warm); if (at === 'chat') { orb.work(null); return orb.dim(current ? 0.09 : 1); }
  const b = $(at === 'code' ? 'stage' : 'canvas').getBoundingClientRect(), quiet = at === 'code' ? !!current : !!shown && !painting; orb.work({ x: b.left + b.width / 2, y: b.top + b.height * (at === 'code' ? 0.4 : 0.5), r: Math.max(40, Math.min(b.width * 0.3, b.height * 0.3)), dim: quiet ? (at === 'code' ? 0.085 : 0.3) : 1, tint: TINT[at] });
}
const ORDER = ['chat', 'code', 'image'], PARTS = '#hud,#top,#spaces,#stage,#bar,#under,#paint'; let moving = false;
// ---------- planètes et pays, comme sur PC ----------
const AWAY = /^(?:enleve|retire|cache|ferme|fais disparaitre|supprime)[rsz]? (?:la |cette |les |le )?(?:planetes?|globe|carte|pays)\b/, wish = (t) => (orb.body && AWAY.test(fold(t)) ? { body: '', alone: true } : scene.order(t));
const calmSky = () => { if (orb.body) { scene.go(''); } };
plugins.use({ pc: false, settings: () => settings, save: (o) => { Object.assign(settings, o); keep(); },
  launch: (s) => { const w = window.open(s.target, '_blank', 'noopener'); return w ? '' : `[Ouvrir ${s.name.replace(/[[\]]/g, '')}](${s.target})`; } });
async function plugTalk(text, o) {
  if (busy) return; const aloud = voice && settings.read; voice = false; if (o.plugin === 'raccourci' && o.arg.kind === 'ask') { $('input').value = o.arg.target; voice = aloud; return send(); }
  if (!current) { current = { id: crypto.randomUUID(), title: text.slice(0, 50), at: Date.now(), messages: [], ...projects.born() }; chats.push(current); } const c = current, reply = { role: 'assistant', content: '' }; c.messages.push({ role: 'user', content: text }, reply); draw(); fill($('messages').lastElementChild, reply, true);
  reply.content = String(await plugins.run(o)); reply.via = `Raccourci ${o.name}`; c.at = Date.now(); if (current === c) { fill($('messages').lastElementChild, reply); down(); } save(c); if (aloud) speak(reply.content, $('messages').lastElementChild?.querySelector('.hear'));
}
async function space(text) { // vrai si la phrase ne demandait rien d'autre
  const o = at === 'chat' && !photos.length && wish(text); if (!o) return false;
  if (o.plugin) { plugTalk(text, o); return true; }
  if (o.demo != null) { voice = false; if (o.demo) demo.start(); else demo.stop(); return true; }
  if (o.car) { if (!o.alone) return false; hint('Les voitures en 3D sont seulement sur ton PC.'); return true; }
  if (o.code) { go('code'); return true; } if (o.image != null) { if (!o.alone) return false; go('image').then(() => { $('pText').value = o.image; }); return true; }
  if (o.dive) { o.place = o.dive; delete o.dive; } if (o.alone) { current = null; draw(); }
  if (o.body && !orb.body) hint('Je charge les planètes…', 0); const said = voice && settings.read; if (o.alone) voice = false;
  let say = ''; try { say = await scene.apply(o); } catch (e) { console.error(e); say = 'Je n’arrive pas à les afficher. Vérifie ton réseau.'; }
  if (o.alone) { hint(say || ''); if (say && said) speak(say); } else hint(''); return !!o.alone;
}
async function go(name, chat = null) {
  if (moving || busy || painting) return hint('Attends la fin de la réponse, ou arrête-la.'); if (name === at) return; moving = true; hush(); calmSky(); drawer(false); document.activeElement?.blur(); const side = Math.sign(ORDER.indexOf(name) - ORDER.indexOf(at)), slide = (a, b, x, y, o) => document.querySelectorAll(PARTS).forEach((n) => n.animate([{ opacity: a, translate: x + 'px' }, { opacity: b, translate: y + 'px' }], o));
  slide(1, 0, 0, -side * 60, { duration: 380, easing: 'ease-in', fill: 'forwards' });
  await orb.travel(side, () => { at = name; orb.work(null); document.body.className = document.body.className.replace(/\bin-\w+/g, '').trim() + ' in-' + name; document.querySelectorAll('#spaces [data-view]').forEach((b) => b.toggleAttribute('data-on', b.dataset.view === name)); current = chat; $('input').placeholder = name === 'code' ? 'Que veux-tu coder ?' : 'ou écris ici'; document.querySelectorAll(PARTS).forEach((n) => n.getAnimations().forEach((x) => x.effect?.getTiming().fill === 'forwards' && x.cancel())); slide(0, 1, side * 60, 0, { duration: 520, easing: 'cubic-bezier(.15,.8,.3,1)', fill: 'backwards' }); draw(); if (name === 'image') paintIn(); });
  moving = false; sphere();
}
function drawer(open) { picked = opened = null; if (open) { $('find').value = ''; list(); document.activeElement?.blur(); } document.body.classList.toggle('drawer', open); $('drawer').inert = !open; $('shade').hidden = !open; }
// ---------- photos ----------
async function shrink(f) { const url = URL.createObjectURL(f); try { const i = new Image(); i.src = url; await i.decode(); const k = Math.min(1, 1280 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.85); } finally { URL.revokeObjectURL(url); } }
function thumbs() { $('thumbs').hidden = !photos.length; $('thumbs').replaceChildren(...photos.map((u, n) => { const s = el('span'), i = el('img'), x = el('button', '', '×'); i.src = u; i.alt = 'Photo à envoyer'; x.type = 'button'; x.ariaLabel = 'Retirer la photo'; x.onclick = () => { photos.splice(n, 1); thumbs(); }; s.append(i, x); return s; })); refresh(); }
async function addPhotos(files) { for (const f of [...files].filter((f) => f.type.startsWith('image/'))) { if (photos.length >= 3) { hint('3 photos au maximum par message.'); break; } try { photos.push(await shrink(f)); } catch { hint('Je n’arrive pas à ouvrir cette photo.'); } } thumbs(); }
// ---------- voix ----------
let speaking = null; const synth = globalThis.speechSynthesis;
const WORDS = { fr: 'le la les un une des est et que tu je pas pour dans avec sur ce qui', en: 'the a an is are and you to of in for with that this it on your', es: 'el los las una es y que tu no para con por esta', de: 'der die das ein ist und du nicht für mit auf', it: 'il gli una è e che non per con sono', pt: 'o os uma é e que não para com você' };
function langOf(t) { if (/[\u3040-\u30ff]/.test(t)) return 'ja'; if (/[\u4e00-\u9fff]/.test(t)) return 'zh'; if (/[\uac00-\ud7af]/.test(t)) return 'ko'; const w = t.toLowerCase().match(/\p{L}+/gu) || []; let best = 'fr', top = 0; for (const [l, s] of Object.entries(WORDS)) { const set = new Set(s.split(' ')), n = w.filter((x) => set.has(x)).length; if (n > top) { top = n; best = l; } } return best; }
function hush() { const s = speaking; speaking = null; synth?.cancel(); if (s) { s.b?.classList.remove('on'); orb.set({ mode: 'idle' }); } }
function speak(md, b) {
  if (!synth) return hint('Ce téléphone ne peut pas lire à voix haute ici.'); hush(); const box = markdown(md); box.querySelectorAll('.code').forEach((c) => c.remove()); const me = speaking = { b }; b?.classList.add('on'); orb.set({ mode: 'speak', level: 0.45 });
  const parts = [...box.querySelectorAll('p,li,h1,h2,h3,h4,td,blockquote')].filter((n) => !n.querySelector('p,li')).map((n) => n.textContent.trim()).filter(Boolean), all = parts.length ? parts : [box.textContent.trim()], bits = all.flatMap((p) => p.match(/[^.!?…]+[.!?…]*\s*/g) || [p]);
  let left = bits.length; const end = () => { if (--left <= 0 && speaking === me) hush(); }; for (const t of bits) { const u = new SpeechSynthesisUtterance(t), l = langOf(t.length < 25 ? all.join(' ') : t); u.lang = { fr: 'fr-FR', en: 'en-NZ', es: 'es-ES', de: 'de-DE', it: 'it-IT', pt: 'pt-PT', ja: 'ja-JP', zh: 'zh-CN', ko: 'ko-KR' }[l]; const v = synth.getVoices(), own = (l === 'fr' && settings.voiceFr && v.find((x) => x.voiceURI === settings.voiceFr)) || v.find((x) => x.lang === u.lang) || v.find((x) => x.lang.startsWith(l)); if (own) u.voice = own; u.onend = u.onerror = end; synth.speak(u); }
}
// Voix françaises du téléphone. Les voix « gadget » d'iOS passent à la fin.
const TOYS = /eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|jacques/i, SAMPLE = () => `Salut, moi c’est ${$('sName').value.trim() || settings.name}. Voilà ma voix.`;
function voices() { const s = $('sVoice'), was = s.options.length ? s.value : settings.voiceFr || '', l = (synth?.getVoices() || []).filter((v) => /^fr/i.test(v.lang)).sort((a, b) => TOYS.test(a.name) - TOYS.test(b.name) || a.name.localeCompare(b.name)); s.replaceChildren(new Option('Celle du téléphone', ''), ...l.map((v) => new Option(v.name.replace(/\s*\((?:French|Français).*$/i, '') + (/ca/i.test(v.lang.slice(3)) ? ' (Québec)' : /be|ch/i.test(v.lang.slice(3)) ? ' (' + v.lang.slice(3) + ')' : ''), v.voiceURI))); s.value = [...s.options].some((o) => o.value === was) ? was : ''; }
synth?.addEventListener?.('voiceschanged', () => { if ($('settings').open) voices(); });
const Rec = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition; let rec = null;
function listen() {
  if (rec) return rec.stop(); hush(); synth?.speak(new SpeechSynthesisUtterance('')); // iOS n'autorise la voix qu'après un geste
  const r = rec = new Rec(), start = $('input').value; let got = ''; r.lang = settings.talk; r.interimResults = true; r.onresult = (e) => { got = [...e.results].map((x) => x[0].transcript).join(''); $('input').value = (start ? start + ' ' : '') + got; grow(); };
  let bad = ''; r.onerror = (e) => { bad = e.error; }; r.onend = () => { rec = null; try { r.abort(); } catch { /* déjà arrêté */ } $('mic').classList.remove('on'); orb.set({ mode: 'idle' }); if (got.trim()) { voice = true; send(); } else hint(bad === 'not-allowed' || bad === 'service-not-allowed' ? 'Le micro est bloqué ici. Utilise celui du clavier, en bas à droite.' : 'Je n’ai rien entendu. Tu peux aussi utiliser le micro du clavier.'); };
  try { r.start(); $('mic').classList.add('on'); orb.set({ mode: 'listen', level: 0.35 }); hint('Parle, je t’écoute…', 0); } catch { rec = null; hint('Le micro ne démarre pas. Utilise celui du clavier.'); }
}
// ---------- modèle ----------
const ERR = { 400: 'Ce modèle a refusé la demande. Essaie-en un autre dans les réglages.', 401: 'Ta clé OpenRouter est refusée. Vérifie-la dans les réglages.', 402: 'Plus assez de crédit OpenRouter. Choisis un modèle gratuit dans les réglages.', 403: 'Ce modèle refuse la demande, ou ta clé n’y a pas accès.', 404: 'Ce modèle n’est pas disponible, ou il ne lit pas les photos. Choisis « Automatique ».', 429: 'Limite des modèles gratuits atteinte, ou trop de monde. Réessaie dans une minute, sinon demain.' };
function system(msgs, web) {
  const asked = fold(msgs.filter((m) => m.role === 'user').slice(-2).map((m) => m.content).join(' ')).replace(/[’']/g, ' '), now = DATED.test(asked) ? ` Nous sommes le ${new Date().toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short' })}, heure du téléphone.` : '';
  if (at === 'code') return CODE + now; return `Tu es ${settings.name}, un assistant personnel sur téléphone. Réponds dans la langue de la personne. ${TU} ${TON} ${web ? webNeed.RULES : BREF} Les messages dictés peuvent contenir des mots mal entendus : devine ce que la personne a voulu dire grâce au contexte, sans le commenter. Si on te demande une traduction, donne d’abord la traduction seule.${now}${web ? '' : ' Tu n’as pas accès à internet : si une information peut avoir changé (horaires, prix, règles de visa), dis de la vérifier.'}${settings.facts.trim() ? `\n\nCe que tu sais de la personne : ${settings.facts.trim()}` : ''}` + (projects.context(current, msgs.filter((m) => m.role === 'user').slice(-2).map((m) => m.content).join(' '), 40000).replace(/^(?=.)/s, '\n\n'));
}
// Ce modèle lit-il les photos ? null si on ne sait pas
async function sees(id) { if (id === FREE) return true; if (strong.has(id)) return id === strong.eyes; await loadModels(); const m = all.find((x) => x.id === id); return m ? (m.architecture?.input_modalities || []).includes('image') : null; }
async function why(res) { // message clair à partir de la réponse d'OpenRouter
  let d = ''; try { const j = await res.json(); d = String(j.error?.metadata?.raw || j.error?.message || ''); } catch { /* pas de détail */ }
  const plainly = strong.why(d); if (plainly) return plainly;
  if (/image input|support image|vision|multimodal/i.test(d)) return 'Ce modèle ne lit pas les photos. Touche la puce et choisis « Automatique ».';
  return (ERR[res.status] || `OpenRouter a répondu ${res.status}. Réessaie.`) + (d && ![401, 402].includes(res.status) ? ` (Détail : ${d.slice(0, 140)})` : '');
}
function payload(msgs, eyes = true) { let left = eyes ? 3 : 0; return msgs.filter((m) => !m.error || m.content).slice(-20).reverse().map((m) => { const im = (m.images || []).filter(() => left-- > 0), text = (m.content || (m.images ? LOOK : '')) + (m.images && !im.length ? '\n\n[Une photo envoyée ici n’est plus jointe.]' : ''); return { role: m.role, content: im.length ? [{ type: 'text', text }, ...im.map((url) => ({ type: 'image_url', image_url: { url } }))] : text }; }).filter((m) => m.content.length).reverse(); }
async function answer(search) {
  const c = current, reply = { role: 'assistant', content: '' }, msgs = [...c.messages], ctrl = busy = new AbortController(), aloud = voice && settings.read; voice = false; c.messages.push(reply); draw(); const node = $('messages').lastElementChild; fill(node, reply, true); down(); orb.set({ mode: 'think' }); refresh();
  let queued = false; const paint = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; if (busy !== ctrl) return; const b = $('messages'), stick = b.scrollHeight - b.scrollTop - b.clientHeight < 140; fill(node, reply, true); if (stick) down(); }); };
  try {
    // Une photo avec un modèle qui n'en lit pas : le modèle automatique gratuit prend le relais, pour ce message seulement
    const pictured = !!msgs.at(-1)?.images, some = msgs.slice(-20).some((m) => m.images), can = some ? await sees(settings.model) : true; let model = pictured && can === false ? (strong.has(settings.model) ? strong.eyes : FREE) : settings.model;
    const asks = at === 'chat' && !pictured && webNeed.need(msgs.at(-1)?.content || '') === 'sure'; let web = search || (asks && settings.web); if (asks && !web) reply.look = true;
    const ask = (id, eyes) => fetch(API + '/chat/completions', { method: 'POST', signal: ctrl.signal, headers: { Authorization: 'Bearer ' + settings.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ ...strong.ask(id, eyes && some), stream: true, max_tokens: at === 'code' ? 16000 : 4000, ...(web && { plugins: [{ id: 'web', engine: 'parallel', mode: 'turbo', max_results: 6 }] }), messages: [{ role: 'system', content: system(msgs, web) }, ...payload(msgs, eyes)] }) });
    let res = await ask(model, pictured || can !== false);
    if (!res.ok && some && can === null && [400, 404].includes(res.status)) { model = pictured ? FREE : model; res = await ask(model, pictured); }
    if (web && [400, 402, 403].includes(res.status)) { const poor = res.status === 402; web = false; res = await ask(model, pictured || can !== false); reply.via = poor ? 'Sans Internet : la recherche demande un peu de crédit OpenRouter.' : 'La recherche sur Internet n’a pas marché, j’ai répondu de mémoire.'; }
    if (!res.ok) throw new Error(await why(res)); if (model !== settings.model) reply.via = 'Photo lue par un modèle gratuit : le tien ne les lit pas.';
    const rd = res.body.getReader(), dec = new TextDecoder(); let buf = '', used = '';
    for (;;) { const { done, value } = await rd.read(); if (done) break; buf += dec.decode(value, { stream: true }); const l = buf.split('\n'); buf = l.pop(); for (const x of l) { if (!x.startsWith('data: ') || x.startsWith('data: [DONE]')) continue; let d; try { d = JSON.parse(x.slice(6)); } catch { continue; } if (d.model) used = d.model; if (d.error) throw new Error(ERR[d.error.code] || 'Le modèle s’est arrêté. Réessaie.'); const D = d.choices?.[0]?.delta || d.choices?.[0]?.message; for (const a of D?.annotations || []) { const u = a.url_citation; if (u?.url && !(reply.sources ||= []).some((s) => s.u === u.url) && reply.sources.length < 5) reply.sources.push({ t: String(u.title || '').slice(0, 120), u: u.url }); } const t = D?.content; if (t) { reply.content += t; paint(); } } }
    const other = strong.real(model, used); if (other) reply.via = `${strong.LIST.find((m) => m.id === model).name} était saturé : réponse de ${strong.LIST.find((m) => m.id === other).name}.`;
    if (!reply.content) reply.error = 'Réponse vide. Réessaie.';
  } catch (e) { if (ctrl.signal.aborted) reply.stopped = true; else reply.error = e instanceof TypeError ? (navigator.onLine ? 'La connexion a coupé. Réessaie.' : 'Pas de réseau. Réessaie quand tu captes.') : e.message; }
  busy = null; c.at = Date.now(); orb.set({ mode: 'idle' }); if (current === c) { fill(node, reply); down(); } refresh(); await save(c); if (aloud && reply.content && !reply.error) speak(reply.content, node.querySelector('.hear'));
}
async function send() {
  if (busy) return busy.abort(); const text = $('input').value.trim(); if ((!text && !photos.length) || moving) return; if (text && wish(text)?.alone && at === 'chat' && !photos.length) { $('input').value = ''; grow(); $('input').blur(); if (await space(text)) return; $('input').value = text; } else if (text && settings.key) space(text);
  if (!settings.key) return needKey(); hush(); hint('');
  if (!current) { current = { id: crypto.randomUUID(), title: text.slice(0, 50) || 'Photo', at: Date.now(), messages: [], ...(at === 'code' ? { kind: 'code' } : projects.born()) }; chats.push(current); }
  current.messages.push({ role: 'user', content: text, ...(photos.length && { images: photos }) }); photos = []; thumbs(); $('input').value = ''; grow(); save(current); answer();
}
// ---------- modèles ----------
let all = []; const money = (m) => +m.pricing.prompt || +m.pricing.completion ? `${(m.pricing.completion * 1e6).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} $ par million de jetons` : 'Gratuit';
async function loadModels() { if (all.length) return; try { const { data } = await (await fetch(API + '/models')).json(); all = data.filter((m) => (m.architecture?.output_modalities || ['text']).join() === 'text' && !m.id.startsWith('~') && +m.pricing?.prompt >= 0 && !m.id.startsWith('openrouter/')).sort((a, b) => b.created - a.created); } catch { /* hors ligne */ } }
const good = () => strong.LIST.filter((m) => !all.length || all.some((x) => x.id === m.id && !+x.pricing.prompt && !+x.pricing.completion)); // ceux qui sont encore gratuits
function pickName() { const s = $('model'); s.replaceChildren(new Option('Automatique (gratuit)', FREE), ...good().map((m) => new Option(m.name + ' (gratuit)', m.id))); if (settings.model !== FREE && !good().some((m) => m.id === settings.model)) s.add(new Option(settings.modelName || settings.model, settings.model)); s.add(new Option('Gérer les modèles…', '+')); s.value = settings.model; }
function choose(id, name) { settings.model = id; settings.modelName = name; keep(); pickName(); drawModels(); }
function drawModels() {
  const q = fold($('mFind').value.trim()), out = [], line = (id, name, sub) => { const b = el('button', 'mod' + (id === settings.model ? ' on' : '')); b.type = 'button'; b.append(el('b', '', name), el('small', '', sub)); b.onclick = () => { choose(id, name); $('models').close(); hint(`${name} est choisi.`); }; return b; }, free = all.filter((m) => !+m.pricing.prompt && !+m.pricing.completion), paid = all.filter((m) => +m.pricing.prompt || +m.pricing.completion), ok = (m) => !q || fold(m.name + m.id).includes(q);
  const see = (m) => (m.architecture?.input_modalities || []).includes('image') ? ' · lit les photos' : ''; if (!q) out.push(line(FREE, 'Automatique (gratuit)', 'Choisit un modèle gratuit à chaque message · lit les photos'));
  if (!q && good().length) out.push(el('h3', '', 'Gratuits et puissants'), ...good().map((m) => line(m.id, m.name, `Gratuit · ${m.about}`)));
  for (const [t, l] of [[q ? 'Gratuits' : 'Autres gratuits', free.filter((m) => ok(m) && (q || !strong.has(m.id)))], ['Payants', paid.filter(ok).slice(0, q ? 60 : 30)]]) if (l.length) out.push(el('h3', '', t), ...l.map((m) => line(m.id, m.name.replace(/ \(free\)$/, ''), money(m) + see(m)))); if (!all.length) out.push(el('p', 'help', 'La liste s’affichera quand tu auras du réseau.')); $('mList').replaceChildren(...out);
}
async function openModels(note = '') { drawer(false); $('sKey').value = ''; $('sKey').placeholder = settings.key ? 'Clé enregistrée' : 'sk-or-…'; $('keyState').textContent = note || (settings.key ? 'Ta clé est enregistrée sur ce téléphone.' : 'Elle reste sur ce téléphone. Crée-en une rien que pour lui, avec une limite de dépense.'); $('mFind').value = ''; $('models').showModal(); drawModels(); await loadModels(); drawModels(); }
let waiting = false; const needKey = () => { waiting = true; openModels('Il te faut une clé pour qu’Oryon puisse répondre. Crée-la avec le lien, copie-la et colle-la ici. Elle reste sur ce téléphone.'); };
$('models').addEventListener('close', () => { waiting = false; });
$('keyForm').onsubmit = async (e) => { e.preventDefault(); const k = $('sKey').value.trim(), say = (t) => { $('keyState').textContent = t; }; if (!k) return; if (!/^sk-or-[\w-]{20,200}$/.test(k)) return say('Une clé OpenRouter commence par sk-or-. Vérifie que tu l’as copiée en entier.'); say('Je vérifie la clé…'); const r = await fetch(API + '/key', { headers: { Authorization: 'Bearer ' + k } }).catch(() => null); if (r && !r.ok) return say('OpenRouter refuse cette clé.'); settings.key = k; keep(); $('sKey').value = ''; $('sKey').placeholder = 'Clé enregistrée'; say(r ? 'Clé vérifiée, c’est bon.' : 'Clé gardée, mais pas vérifiée : pas de réseau.'); hint(''); if (r && waiting) { $('sKey').blur(); setTimeout(() => { $('models').close(); if (at !== 'image' && !busy && ($('input').value.trim() || photos.length)) send(); }, 900); } };
$('mFind').oninput = drawModels; $('model').onchange = () => { const v = $('model').value; if (v === '+') { pickName(); return openModels(); } const g = strong.LIST.find((m) => m.id === v); choose(v, v === FREE ? '' : g ? g.name : settings.modelName); };
// ---------- images ----------
let shown = null, painting = null, size = '1:1', pics = null, makers = [];
const src = (i) => i.url, pay = (c) => c == null ? '' : `${c.toLocaleString('fr-FR', { maximumFractionDigits: 3 })} $`;
async function paintIn() { if (!pics) { pics = (await store('readonly', (s) => s.getAll(), 'images').catch(() => [])) || []; pics.sort((a, b) => b.at - a.at); } drawPaint(); if (makers.length) return; try { const { data } = await (await fetch(API + '/images/models')).json(); makers = data; const s = $('pModel'); s.replaceChildren(new Option('Choisis un modèle d’image…', ''), ...data.map((m) => new Option(m.name || m.id, m.id))); s.value = data.some((m) => m.id === settings.paint) ? settings.paint : ''; } catch { $('pMsg').textContent = 'Les modèles d’image ne répondent pas. Vérifie ton réseau.'; } }
function drawPaint() { $('pShow').hidden = !shown || !!painting; $('pHello').hidden = !!shown || !!painting; if (shown) { $('pImg').src = src(shown); $('pImg').alt = shown.prompt; $('pCap').textContent = [shown.prompt, pay(shown.cost)].filter(Boolean).join(' · '); } $('pGo').textContent = painting ? 'Arrêter' : 'Créer'; $('pStrip').replaceChildren(...(pics || []).map((p) => { const b = el('button', p === shown ? 'on' : ''), i = el('img'); i.src = src(p); i.alt = p.prompt; b.type = 'button'; b.onclick = () => { shown = p; drawPaint(); }; b.append(i); return b; })); sphere(); }
async function create() {
  if (painting) return painting.abort(); const prompt = $('pText').value.trim(), say = (t) => { $('pMsg').textContent = t; }; if (!prompt) return; if (NO.test(prompt)) return say('Je ne crée pas d’images de nu ou à caractère sexuel.'); if (!settings.key) return needKey(); if (!settings.paint) return say('Choisis d’abord un modèle d’image, juste en dessous. Ils sont payants, avec ton crédit OpenRouter.');
  const ctrl = painting = new AbortController(); say('Je dessine… Ça peut prendre une minute.'); orb.set({ mode: 'think' }); drawPaint();
  try {
    const res = await fetch(API + '/images', { method: 'POST', signal: ctrl.signal, headers: { Authorization: 'Bearer ' + settings.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: settings.paint, prompt, aspect_ratio: size }) }); if (!res.ok) throw new Error({ 402: 'Plus assez de crédit OpenRouter pour créer une image.', 400: 'Ce modèle refuse cette demande ou ce format. Essaie-en un autre.' }[res.status] || ERR[res.status] || `OpenRouter a répondu ${res.status}. Réessaie.`);
    const d = await res.json(), b = d.data?.[0]?.b64_json; if (!b) throw new Error('Le modèle n’a pas renvoyé d’image. Reformule ou essaie-en un autre.'); const type = b.startsWith('/9j') ? 'jpeg' : b.startsWith('UklG') ? 'webp' : 'png';
    shown = { id: crypto.randomUUID(), at: Date.now(), prompt, size, cost: d.usage?.cost ?? null, url: `data:image/${type};base64,${b}` }; pics.unshift(shown); say(''); await store('readwrite', (s) => s.put(shown), 'images').catch(() => say('Image créée, mais pas gardée : plus de place.'));
  } catch (e) { say(ctrl.signal.aborted ? 'Arrêté. L’image peut quand même être comptée par OpenRouter.' : e instanceof TypeError ? 'La connexion a coupé. Réessaie.' : e.message); }
  painting = null; orb.set({ mode: 'idle' }); drawPaint();
}
$('pForm').onsubmit = (e) => { e.preventDefault(); create(); }; $('pAgain').onclick = () => { if (shown) { $('pText').value = shown.prompt; create(); } }; $('pModel').onchange = () => { settings.paint = $('pModel').value; keep(); $('pMsg').textContent = ''; };
$('pSizes').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; size = b.dataset.size; document.querySelectorAll('#pSizes button').forEach((x) => x.setAttribute('aria-pressed', x === b)); };
$('pSave').onclick = async () => { if (!shown) return; const [h, b] = shown.url.split(','), type = h.slice(5, -7), f = new File([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))], 'oryon.' + type.split('/')[1], { type }); if (navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] }).catch(() => {}); const a = el('a'); a.href = shown.url; a.download = f.name; a.click(); };
$('pDel').onclick = async () => { const b = $('pDel'), p = shown; if (!p) return; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Sûr ?'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Supprimer'; }, 3000); return; } pics = pics.filter((x) => x !== p); shown = null; await store('readwrite', (s) => s.delete(p.id), 'images'); drawPaint(); };
$('pImg').onclick = () => { $('zoomImg').src = $('pImg').src; $('zoom').showModal(); };
// ---------- réglages ----------
function apply() { document.documentElement.style.setProperty('--accent', settings.accent); $('appName').textContent = settings.name; $('clock').hidden = !settings.clock; sphere(); }
function openSettings() { drawer(false); $('sName').value = settings.name; $('sClock').checked = settings.clock; $('sAccent').value = settings.accent; $('sWarm').value = settings.warm; $('sTalk').value = settings.talk; $('sRead').checked = settings.read; $('sWeb').checked = settings.web; $('sVoice').replaceChildren(); voices(); $('sFacts').value = settings.facts; $('ver').textContent = VERSION; $('settings').showModal(); }
$('setForm').onsubmit = (e) => { e.preventDefault(); Object.assign(settings, { name: $('sName').value.trim() || 'Oryon', clock: $('sClock').checked, accent: $('sAccent').value, warm: $('sWarm').value, talk: $('sTalk').value, read: $('sRead').checked, web: $('sWeb').checked, voiceFr: $('sVoice').value, facts: $('sFacts').value }); keep(); apply(); $('settings').close(); };
$('tryVoice').onclick = () => { const was = settings.voiceFr; settings.voiceFr = $('sVoice').value; speak(SAMPLE()); settings.voiceFr = was; };
const tabs = [...document.querySelectorAll('#settings [role=tab]')]; tabs.forEach((b) => { b.onclick = () => { for (const t of tabs) { t.setAttribute('aria-selected', t === b); $(t.getAttribute('aria-controls')).hidden = t !== b; } if (b.id === 'tab-plug') plugins.draw($('plugList')); b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }; });
$('wipe').onclick = async () => { const b = $('wipe'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Sûr ?'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Tout effacer'; }, 4000); return; } if (busy) return; await store('readwrite', (s) => s.clear()); chats = []; current = null; draw(); $('settings').close(); hint('Discussions effacées.'); };
document.querySelectorAll('[data-close]').forEach((b) => { b.onclick = () => b.closest('dialog').close(); });
function tick() { const d = new Date(); $('clock').firstChild.textContent = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); $('clock').lastChild.textContent = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); setTimeout(tick, 1000 - d.getMilliseconds()); }
// ---------- boutons ----------
$('bar').onsubmit = (e) => { e.preventDefault(); send(); }; $('input').oninput = grow; $('input').onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!busy) send(); } };
// Deux doigts : jamais de zoom de la page par l'iPhone, le geste revient à la planète.
for (const t of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(t, (e) => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false }); document.addEventListener('touchstart', (e) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });
// Au doigt : glisser pour tourner la planète, pincer pour zoomer, toucher pour choisir.
{
  const pts = new Map(); let g = null, wide = 0, many = false; const free = (e) => orb.body && at === 'chat' && !current && !document.body.classList.contains('drawer') && !e.target.closest?.('button, a, input, textarea, select, dialog, aside, form, section#install');
  addEventListener('pointerdown', (e) => { if (!free(e)) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) { many = false; g = { x0: e.clientX, y0: e.clientY, t: performance.now(), vx: 0, vy: 0, on: !!orb.pick(e.clientX, e.clientY)?.centre, moved: false }; } else if (pts.size === 2) { many = true; const [a, b] = [...pts.values()]; wide = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId); if (!p || !g) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (pts.size === 1 && !g.moved && Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < 7) return; p[0] = e.clientX; p[1] = e.clientY; g.moved = true;
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (wide > 10 && d > 10) orb.zoom(d / wide, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); wide = d; return; }
    if (many || !g.on) return; const now = performance.now(), dt = Math.max(1, now - g.t) / 1000, k = Math.min(1, dt * 18); orb.drag(dx, dy); g.vx += (dx / dt - g.vx) * k; g.vy += (dy / dt - g.vy) * k; g.t = now;
  });
  const up = (e) => {
    if (!pts.delete(e.pointerId) || pts.size || !g) return; const q = g; g = null; if (e.type === 'pointercancel' || many) return;
    if (q.moved) { if (q.on && performance.now() - q.t < 60) orb.fling(Math.max(-2500, Math.min(2500, q.vx)), Math.max(-2500, Math.min(2500, q.vy))); return; }
    document.activeElement?.blur(); const hit = orb.pick(e.clientX, e.clientY); if (!hit) return; names.flash(hit.body); if (!hit.centre) scene.go(hit.body); else if (hit.body === 'terre') scene.visit(hit.lat, hit.lon);
  }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
$('photo').onclick = () => $('file').click(); $('file').onchange = () => { addPhotos($('file').files).then(() => { $('file').value = ''; }); }; $('input').onpaste = (e) => { const f = [...(e.clipboardData?.files || [])].filter((x) => x.type.startsWith('image/')); if (f.length) { e.preventDefault(); addPhotos(f); } };
$('mic').onclick = () => { if (busy) return; if (Rec) return listen(); $('input').focus(); hint('Utilise le micro du clavier, en bas à droite.'); };
// Le logo ramène au menu principal, d'où qu'on soit. Une réponse en cours continue et reste dans Discussions.
$('home').onclick = async () => { if (demo.on) return demo.stop(); hush(); drawer(false); projects.leave(); document.activeElement?.blur(); if (at !== 'chat') return go('chat'); current = null; draw(); calmSky(); };
const fresh = () => { if (busy) return; hush(); if (!current) calmSky(); current = null; projects.leave(); drawer(false); draw(); };
$('dPick').onclick = () => { picked = picked ? null : new Set(); opened = null; list(); }; $('dBarGo').onclick = () => { if (picked) { const l = [...picked]; picked = null; toss(l); list(); } else { clearTimeout(undoT); chats.push(...trash); trash = []; list(); } };
$('goList').onclick = () => drawer(true); $('dClose').onclick = $('shade').onclick = () => drawer(false); $('find').oninput = list; $('goSettings').onclick = openSettings; $('goProjects').onclick = () => { drawer(false); projects.show(); }; $('goModels').onclick = $('codeModels').onclick = () => openModels(); $('goNew').onclick = $('codeNew').onclick = $('new').onclick = fresh; document.querySelectorAll('[data-view]').forEach((b) => { b.onclick = () => go(b.dataset.view); }); $('zoom').onclick = () => $('zoom').close();
// Le clavier d'iOS passe par-dessus la page : on suit la hauteur vraiment visible.
const vv = globalThis.visualViewport, root = document.documentElement.style, alone = navigator.standalone === true;
// Installée, iOS n'affiche rien dans une bande tout en bas (de la hauteur de la barre d'état). On reste donc dans la partie visible, et cette bande sert déjà de marge.
const fit = () => { if (vv.scale > 1.01) return; const open = innerHeight - vv.height < 120, lost = Math.max(screen.width, screen.height) - vv.height; if (open) { document.body.classList.toggle('short', alone && innerWidth < innerHeight && lost > 20 && lost < 100); root.setProperty('--full', Math.round(vv.height) + 'px'); } root.setProperty('--h', Math.round(vv.height) + 'px'); document.body.classList.toggle('keys', innerHeight - vv.height > 120); scrollTo(0, 0); if (document.activeElement === $('input')) down(); }; if (vv) { vv.addEventListener('resize', () => { fit(); setTimeout(sphere, 60); }); vv.addEventListener('scroll', () => scrollTo(0, 0)); fit(); }
const phone = /iPhone|iPad|iPod/.test(navigator.userAgent), installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches; if (phone && !installed) $('install').hidden = false; $('skip').onclick = () => { $('install').hidden = true; };
(async () => { try { chats = await store('readonly', (s) => s.getAll()) || []; } catch { hint('Les discussions ne peuvent pas être gardées ici (navigation privée ?).', 0); } $('bar').before(projects.tag); await projects.use({ load: async () => (await store('readonly', (s) => s.getAll(), 'projets')) || [], save: (l) => store('readwrite', (s) => { s.clear(); for (const p of l) s.put(p); }, 'projets'), chats: () => chats, current: () => (at === 'chat' ? current : null), title: titleOf, at: (c) => c.at || 0, keep: save, open, fresh, busy: () => !!busy,
  pdf: async (buf) => { const lib = await import('./vendor/pdf.min.js'); lib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js'; const doc = await lib.getDocument({ data: buf, isEvalSupported: false, disableFontFace: true, verbosity: 0 }).promise; let out = ''; for (let i = 1; i <= Math.min(doc.numPages, 400) && out.length < 4e5; i++) { const t = await (await doc.getPage(i)).getTextContent(); out += t.items.map((x) => (x.str || '') + (x.hasEOL ? '\n' : '')).join('') + '\n\n'; } await doc.destroy(); return out; } });
  document.body.classList.add('in-chat'); apply(); pickName(); tick(); draw(); navigator.storage?.persist?.().catch(() => {}); navigator.serviceWorker?.register('sw.js').catch(() => {}); if (!settings.key && $('install').hidden) hint('Pour commencer, touche la puce à droite et ajoute ta clé.', 0); })();
