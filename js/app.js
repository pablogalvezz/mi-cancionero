// Mi Cancionero — interfaz principal.
import * as store from './store.js';
import { state } from './store.js';
import { readFile, proposeSplit, guessMeta, finalizeLyrics, trimBlankLines, hasChords } from './importer.js';
import { openStage } from './stage.js';

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const view = () => $('#view');
const byTitle = (a, b) => (a.title || '').localeCompare(b.title || '', 'es', { sensitivity: 'base' });

// ================= avisos y ventanas =================
export function toast(msg, { undo = false, ms = 4500 } = {}) {
  if (state.onStage) return; // nunca durante el escenario
  const box = $('#toasts');
  const t = document.createElement('div'); t.className = 'toast';
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button class="btn small">Deshacer</button>' : ''}`;
  if (undo) t.querySelector('button').onclick = async () => { t.remove(); const l = await store.undo(); if (l) toast('Deshecho: ' + l); route(); };
  box.appendChild(t); setTimeout(() => t.remove(), ms);
}

function modal(html, { onMount } = {}) {
  return new Promise(resolve => {
    const wrap = document.createElement('div'); wrap.className = 'modal-wrap';
    wrap.innerHTML = `<div class="modal" role="dialog">${html}</div>`;
    document.body.appendChild(wrap);
    const close = v => { wrap.remove(); resolve(v); };
    wrap.addEventListener('click', e => {
      if (e.target === wrap) close(null);
      const b = e.target.closest('[data-close]'); if (b) close(b.dataset.close === 'ok' ? (wrap._value ? wrap._value() : true) : null);
    });
    onMount && onMount(wrap, close);
    const f = wrap.querySelector('input,textarea'); f && setTimeout(() => f.focus(), 50);
  });
}
function askText(title, value = '', ok = 'Aceptar') {
  return modal(`<h3>${esc(title)}</h3><input class="input" value="${esc(value)}">
    <div class="row end"><button class="btn" data-close="no">Cancelar</button><button class="btn primary" data-close="ok">${esc(ok)}</button></div>`,
  { onMount: (w, close) => { const i = $('input', w); w._value = () => i.value.trim(); i.onkeydown = e => { if (e.key === 'Enter') close(i.value.trim()); }; } });
}

// ================= navegación =================
const routes = [
  [/^#\/?$/, () => libraryView()],
  [/^#\/biblioteca$/, () => libraryView()],
  [/^#\/cancion\/(.+)$/, id => songView(id)],
  [/^#\/editar\/(.+)$/, id => editView(id)],
  [/^#\/nueva$/, () => editView(null)],
  [/^#\/cuadernos$/, () => notebooksView()],
  [/^#\/cuaderno\/(.+)$/, id => notebookView(id)],
  [/^#\/cargar$/, () => loadView()],
  [/^#\/revision$/, () => reviewView()],
  [/^#\/ajustes$/, () => settingsView()],
];
function route() {
  if (state.onStage) return;
  const h = location.hash || '#/';
  for (const [re, fn] of routes) { const m = h.match(re); if (m) { fn(decodeURIComponent(m[1] || '')); highlightNav(); updateHeader(); return; } }
  location.hash = '#/';
}
function highlightNav() {
  const h = location.hash;
  $$('.nav a').forEach(a => a.classList.toggle('active',
    (a.dataset.nav === 'lib' && (/^#\/?$|biblioteca|cancion|editar|nueva/.test(h) || !h)) ||
    (a.dataset.nav === 'nb' && /cuaderno/.test(h)) || (a.dataset.nav === 'load' && /cargar|revision/.test(h)) ||
    (a.dataset.nav === 'set' && /ajustes/.test(h))));
}
function updateHeader() {
  const u = $('#undoBtn'); u.hidden = !store.canUndo(); u.title = 'Deshacer: ' + store.lastUndoLabel();
  $('#offline').hidden = navigator.onLine;
}

function play(songIds, index = 0) {
  const ids = songIds.filter(id => store.getSong(id));
  if (!ids.length) { toast('No hay canciones para tocar.'); return; }
  openStage({ songIds: ids, index, onExit: () => route() });
}

// ================= etiquetas =================
function badges(s) {
  const b = [];
  if (s.missingLyrics || !(s.lyrics || '').trim()) b.push('<span class="badge warn">Falta letra</span>');
  if ((s.sources || []).some(x => x.status === 'missing')) b.push('<span class="badge muted">Sin archivo de origen</span>');
  return b.join(' ');
}
function originText(s) {
  const src = s.sources || [];
  if (!src.length) return s.missingLyrics ? 'Creada en la app (esperando letra)' : 'Creada en la app';
  return src.map(x => {
    const p = { manual: 'Cargada a mano', onedrive: 'OneDrive', gdrive: 'Google Drive' }[x.provider] || x.provider;
    return p + (x.name ? ': ' + x.name : '') + (x.status === 'missing' ? ' (sin archivo de origen)' : '');
  }).join(' · ');
}

// ================= BIBLIOTECA =================
const lib = { q: '', band: '', artist: '', genre: '', notebook: '', status: '', group: '' };

function filteredSongs() {
  const q = store.norm(lib.q);
  return store.liveSongs().filter(s => {
    if (lib.band && !(s.bands || []).includes(lib.band)) return false;
    if (lib.artist && s.artist !== lib.artist) return false;
    if (lib.genre && s.genre !== lib.genre) return false;
    if (lib.notebook) { const n = store.getNotebook(lib.notebook); if (!n || !n.songIds.includes(s.id)) return false; }
    const missing = s.missingLyrics || !(s.lyrics || '').trim();
    if (lib.status === 'falta' && !missing) return false;
    if (lib.status === 'conletra' && missing) return false;
    if (lib.status === 'sinorigen' && !(s.sources || []).some(x => x.status === 'missing')) return false;
    if (q) {
      const hay = store.norm([s.title, s.artist, (s.bands || []).join(' '), s.genre, s.notes, s.lyrics].join(' '));
      if (!q.split(' ').every(w => hay.includes(w))) return false;
    }
    return true;
  }).sort(byTitle);
}

function options(list, sel, empty) {
  return `<option value="">${esc(empty)}</option>` + list.map(v => `<option value="${esc(v.value ?? v)}" ${String(v.value ?? v) === sel ? 'selected' : ''}>${esc(v.label ?? v)}</option>`).join('');
}

function libraryView() {
  const nbs = store.liveNotebooks().map(n => ({ value: n.id, label: n.name }));
  view().innerHTML = `
    <div class="toolbar">
      <input class="input grow" type="search" id="q" placeholder="Buscar título, artista, letra…" value="${esc(lib.q)}">
      <a class="btn primary" href="#/nueva">+ Nueva</a>
    </div>
    <div class="filters">
      <select data-f="band">${options(store.allValues('bands'), lib.band, 'Todas las bandas')}</select>
      <select data-f="artist">${options(store.allValues('artist'), lib.artist, 'Todos los artistas')}</select>
      <select data-f="genre">${options(store.allValues('genre'), lib.genre, 'Todos los géneros')}</select>
      <select data-f="notebook">${options(nbs, lib.notebook, 'Todos los cuadernos')}</select>
      <select data-f="status">${options([{ value: 'conletra', label: 'Con letra' }, { value: 'falta', label: 'Falta letra' }, { value: 'sinorigen', label: 'Sin archivo de origen' }], lib.status, 'Todas')}</select>
      <select data-f="group">${options([{ value: 'band', label: 'Agrupar por banda' }, { value: 'artist', label: 'Agrupar por artista' }, { value: 'genre', label: 'Agrupar por género' }, { value: 'notebook', label: 'Agrupar por cuaderno' }], lib.group, 'Sin agrupar')}</select>
    </div>
    <div id="libList"></div>`;
  $('#q').addEventListener('input', e => { lib.q = e.target.value; renderLibList(); });
  $$('.filters select').forEach(sel => sel.addEventListener('change', () => { lib[sel.dataset.f] = sel.value; renderLibList(); }));
  renderLibList();
}

function renderLibList() {
  const songs = filteredSongs();
  const filtering = lib.q || lib.band || lib.artist || lib.genre || lib.notebook || lib.status;
  let groups;
  if (lib.group) {
    const map = new Map();
    const add = (k, s) => { if (!map.has(k)) map.set(k, []); map.get(k).push(s); };
    for (const s of songs) {
      let keys;
      if (lib.group === 'band') keys = s.bands && s.bands.length ? s.bands : ['(Sin banda)'];
      else if (lib.group === 'artist') keys = [s.artist || '(Sin artista)'];
      else if (lib.group === 'genre') keys = [s.genre || '(Sin género)'];
      else { keys = store.notebooksOf(s.id).map(n => n.name); if (!keys.length) keys = ['(En ningún cuaderno)']; }
      keys.forEach(k => add(k, s));
    }
    groups = [...map.entries()].sort((a, b) => a[0].localeCompare(b[0], 'es'));
  } else groups = [['', songs]];

  $('#libList').innerHTML = `
    <div class="row between small-text">
      <span>${songs.length} canci${songs.length === 1 ? 'ón' : 'ones'}</span>
      ${filtering && songs.length ? '<button class="btn small" id="mkNb">Crear cuaderno con estas canciones</button>' : ''}
    </div>
    ${songs.length ? groups.map(([g, list]) => `
      ${g ? `<h3 class="group">${esc(g)} <span class="muted">(${list.length})</span></h3>` : ''}
      <ul class="list">${list.map(s => `
        <li><a class="item" href="#/cancion/${s.id}">
          <span class="t">${esc(s.title || 'Sin título')}</span>
          <span class="s">${esc(s.artist)}${s.bands && s.bands.length ? ' · ' + esc(s.bands.join(', ')) : ''}${s.genre ? ' · ' + esc(s.genre) : ''}</span>
          <span class="b">${badges(s)}</span></a></li>`).join('')}
      </ul>`).join('') : `<p class="empty">No hay canciones${filtering ? ' con estos filtros' : ''}. ${filtering ? '' : 'Ve a <a href="#/cargar">Cargar</a> para agregar letras.'}</p>`}`;
  const mk = $('#mkNb');
  if (mk) mk.onclick = async () => {
    const def = lib.band || lib.genre || lib.artist || 'Nuevo cuaderno';
    const name = await askText('Nombre del cuaderno', def, 'Crear');
    if (!name) return;
    const nb = store.newNotebook(name, songs.map(s => s.id), lib.band ? 'banda' : lib.genre ? 'género' : 'repertorio');
    await store.saveNotebook(nb, 'Crear cuaderno');
    toast(`Cuaderno "${name}" creado con ${songs.length} canciones.`, { undo: true });
    location.hash = '#/cuaderno/' + nb.id;
  };
}

// ================= CANCIÓN =================
function songView(id) {
  const s = store.getSong(id);
  if (!s) { view().innerHTML = '<p class="empty">Esta canción no existe. <a href="#/">Volver</a></p>'; return; }
  const nbs = store.notebooksOf(id);
  const others = store.liveNotebooks().filter(n => !n.songIds.includes(id));
  view().innerHTML = `
    <div class="toolbar"><a class="btn" href="#/">← Biblioteca</a><span class="grow"></span>
      <button class="btn primary" id="play">▶︎ Tocar</button></div>
    <h1>${esc(s.title || 'Sin título')}</h1>
    <p class="sub">${esc(s.artist)} ${badges(s)}</p>
    <dl class="meta">
      ${s.bands && s.bands.length ? `<dt>Bandas</dt><dd>${esc(s.bands.join(', '))}</dd>` : ''}
      ${s.genre ? `<dt>Género</dt><dd>${esc(s.genre)}</dd>` : ''}
      ${s.key ? `<dt>Tono</dt><dd>${esc(s.key)}</dd>` : ''}
      ${s.tempo ? `<dt>Tempo</dt><dd>${esc(s.tempo)}</dd>` : ''}
      ${s.videoUrl ? `<dt>Video</dt><dd><a href="${esc(s.videoUrl)}" target="_blank" rel="noopener">${esc(s.videoUrl)}</a></dd>` : ''}
      ${s.notes ? `<dt>Notas</dt><dd class="pre">${esc(s.notes)}</dd>` : ''}
      <dt>Cuadernos</dt><dd>${nbs.length ? nbs.map(n => `<a href="#/cuaderno/${n.id}">${esc(n.name)}</a>`).join(', ') : '—'}</dd>
      <dt>Origen</dt><dd>${esc(originText(s))}</dd>
    </dl>
    <div class="row wrap">
      <a class="btn" href="#/editar/${s.id}">Editar</a>
      <button class="btn" id="dup">Duplicar</button>
      <button class="btn danger" id="del">Eliminar</button>
      ${others.length ? `<select id="addNb">${options(others.map(n => ({ value: n.id, label: n.name })), '', 'Agregar a un cuaderno…')}</select>` : ''}
    </div>
    ${(s.lyrics || '').trim() ? `<pre class="lyrics-preview ${hasChords(s.lyrics) ? 'mono' : ''}">${esc(s.lyrics)}</pre>`
      : '<p class="empty">Falta letra. Cuando aparezca en tus archivos se vinculará aquí, o puedes pegarla en <a href="#/editar/' + s.id + '">Editar</a>.</p>'}`;
  $('#play').onclick = () => play([s.id]);
  $('#dup').onclick = async () => { const c = await store.duplicateSong(id); toast('Canción duplicada.', { undo: true }); location.hash = '#/cancion/' + c.id; };
  $('#del').onclick = async () => { await store.deleteSong(id); toast(`"${s.title}" eliminada.`, { undo: true }); location.hash = '#/'; };
  const a = $('#addNb');
  if (a) a.onchange = async () => {
    const nb = store.getNotebook(a.value); if (!nb) return;
    await store.saveNotebook({ ...nb, songIds: [...nb.songIds, id] }, 'Agregar a cuaderno');
    toast(`Agregada a "${nb.name}".`, { undo: true }); route();
  };
}

// ================= selector de bandas =================
function bandPicker(selected) {
  const all = [...new Set([...store.allValues('bands'), ...selected])].sort((a, b) => a.localeCompare(b, 'es'));
  return `<div class="bands">${all.map(b => `<button type="button" class="chip" aria-pressed="${selected.includes(b)}" data-band="${esc(b)}">${esc(b)}</button>`).join('')}
    <input class="input chip-input" placeholder="+ nueva banda" enterkeyhint="done"></div>`;
}
function bindBandPicker(root, onChange) {
  root.addEventListener('click', e => {
    const c = e.target.closest('.chip'); if (!c) return;
    c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') !== 'true'); onChange && onChange(readBands(root));
  });
  const inp = $('.chip-input', root);
  const add = () => {
    const v = inp.value.trim(); if (!v) return;
    let c = $$('.chip', root).find(x => x.dataset.band.toLowerCase() === v.toLowerCase());
    if (!c) { c = document.createElement('button'); c.type = 'button'; c.className = 'chip'; c.dataset.band = v; c.textContent = v; inp.before(c); }
    c.setAttribute('aria-pressed', 'true'); inp.value = ''; onChange && onChange(readBands(root));
  };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); } });
  inp.addEventListener('blur', add);
}
const readBands = root => $$('.chip', root).filter(c => c.getAttribute('aria-pressed') === 'true').map(c => c.dataset.band);

// ================= EDITAR =================
function editView(id) {
  const s = id ? store.getSong(id) : store.emptySong({ sources: [{ provider: 'manual' }] });
  if (!s) { location.hash = '#/'; return; }
  const mono = s.stage && s.stage.mono;
  view().innerHTML = `
    <div class="toolbar"><a class="btn" href="${id ? '#/cancion/' + id : '#/'}">Cancelar</a><span class="grow"></span>
      <button class="btn primary" id="save">Guardar</button></div>
    <h2>${id ? 'Editar canción' : 'Nueva canción'}</h2>
    <form class="form" id="f" onsubmit="return false">
      <label>Título<input class="input" name="title" value="${esc(s.title)}" required></label>
      <label>Artista<input class="input" name="artist" value="${esc(s.artist)}" list="dl-artist"></label>
      <div class="lbl">Mis bandas ${bandPicker(s.bands || [])}</div>
      <div class="grid3">
        <label>Género<input class="input" name="genre" value="${esc(s.genre)}" list="dl-genre"></label>
        <label>Tono<input class="input" name="key" value="${esc(s.key)}" placeholder="Ej: Sol, Am"></label>
        <label>Tempo<input class="input" name="tempo" value="${esc(s.tempo)}" placeholder="Ej: 120"></label>
      </div>
      <label>Enlace de video<input class="input" name="videoUrl" type="url" value="${esc(s.videoUrl)}" placeholder="https://…"></label>
      <label>Notas<textarea class="input" name="notes" rows="2">${esc(s.notes)}</textarea></label>
      <label>Letra para el escenario
        <select name="mono">
          <option value="" ${mono == null ? 'selected' : ''}>Automático (detecta acordes)</option>
          <option value="1" ${mono === true ? 'selected' : ''}>Con acordes: letra de ancho fijo (alinea columnas)</option>
          <option value="0" ${mono === false ? 'selected' : ''}>Solo letra: letra normal</option>
        </select></label>
      <label>Letra<textarea class="input lyrics-edit" name="lyrics" rows="18" wrap="off" spellcheck="false" autocapitalize="off" autocorrect="off">${esc(s.lyrics)}</textarea></label>
    </form>
    <datalist id="dl-artist">${store.allValues('artist').map(v => `<option value="${esc(v)}">`).join('')}</datalist>
    <datalist id="dl-genre">${store.allValues('genre').map(v => `<option value="${esc(v)}">`).join('')}</datalist>`;
  const form = $('#f');
  bindBandPicker($('.bands', form));
  $('#save').onclick = async () => {
    const fd = new FormData(form);
    const title = fd.get('title').trim();
    if (!title) { toast('Escribe un título.'); return; }
    const monoV = fd.get('mono');
    const next = {
      ...JSON.parse(JSON.stringify(s)), title, artist: fd.get('artist').trim(), genre: fd.get('genre').trim(),
      key: fd.get('key').trim(), tempo: fd.get('tempo').trim(), videoUrl: fd.get('videoUrl').trim(),
      notes: fd.get('notes'), lyrics: fd.get('lyrics').replace(/\r\n?/g, '\n'), bands: readBands($('.bands', form)),
      stage: { ...(s.stage || {}), mono: monoV === '' ? null : monoV === '1' },
    };
    if (next.lyrics !== s.lyrics) next.userEditedAt = new Date().toISOString();
    if (!next.lyrics.trim()) next.missingLyrics = true;
    await store.saveSong(next, { undoLabel: id ? 'Edición de ' + title : 'Nueva canción' });
    toast('Guardado.', { undo: true });
    location.hash = '#/cancion/' + next.id;
  };
}

// ================= CUADERNOS =================
function notebooksView() {
  const nbs = store.liveNotebooks();
  view().innerHTML = `
    <div class="toolbar"><h2 class="grow">Cuadernos</h2><button class="btn primary" id="newNb">+ Nuevo cuaderno</button></div>
    <p class="hint">Crea cuadernos por repertorio, banda o género. También puedes filtrar la <a href="#/">biblioteca</a> y tocar "Crear cuaderno con estas canciones".</p>
    <ul class="list">${nbs.map(n => {
      const c = n.songIds.filter(id => store.getSong(id)).length;
      const miss = n.songIds.filter(id => { const s = store.getSong(id); return s && !(s.lyrics || '').trim(); }).length;
      return `<li><a class="item" href="#/cuaderno/${n.id}"><span class="t">${esc(n.name)}</span>
        <span class="s">${c} canciones${n.kind ? ' · ' + esc(n.kind) : ''}</span>
        <span class="b">${miss ? `<span class="badge warn">${miss} sin letra</span>` : ''}</span></a></li>`;
    }).join('') || '<p class="empty">Aún no hay cuadernos.</p>'}</ul>`;
  $('#newNb').onclick = async () => {
    const r = await modal(`<h3>Nuevo cuaderno</h3>
      <label>Nombre<input class="input" id="nbName"></label>
      <label>Tipo<select id="nbKind"><option>repertorio</option><option>banda</option><option>género</option></select></label>
      <div class="row end"><button class="btn" data-close="no">Cancelar</button><button class="btn primary" data-close="ok">Crear</button></div>`,
    { onMount: w => { w._value = () => ({ name: $('#nbName', w).value.trim(), kind: $('#nbKind', w).value }); } });
    if (!r || !r.name) return;
    const nb = store.newNotebook(r.name, [], r.kind);
    await store.saveNotebook(nb, 'Crear cuaderno');
    location.hash = '#/cuaderno/' + nb.id;
  };
}

function notebookView(id) {
  const nb = store.getNotebook(id);
  if (!nb) { location.hash = '#/cuadernos'; return; }
  const ids = nb.songIds.filter(x => store.getSong(x));
  view().innerHTML = `
    <div class="toolbar"><a class="btn" href="#/cuadernos">← Cuadernos</a><span class="grow"></span>
      <button class="btn primary" id="playAll" ${ids.length ? '' : 'disabled'}>▶︎ Tocar desde el inicio</button></div>
    <h1>${esc(nb.name)}</h1>
    <p class="sub">${ids.length} canciones${nb.kind ? ' · ' + esc(nb.kind) : ''}</p>
    <div class="row wrap">
      <button class="btn" id="addSongs">+ Agregar canciones</button>
      <button class="btn" id="rename">Renombrar</button>
      <button class="btn" id="pdf" title="Llega en la etapa 4" disabled>Exportar PDF (etapa 4)</button>
      <button class="btn danger" id="delNb">Eliminar cuaderno</button>
    </div>
    <p class="hint">Arrastra ☰ para reordenar o usa ▲ ▼. Quitar una canción del cuaderno no la borra de la biblioteca.</p>
    <ol class="list order" id="order">${ids.map((sid, i) => {
      const s = store.getSong(sid);
      return `<li data-id="${sid}"><span class="handle" aria-label="Arrastrar">☰</span>
        <span class="num">${i + 1}</span>
        <a class="item grow" href="#/cancion/${sid}"><span class="t">${esc(s.title)}</span><span class="s">${esc(s.artist)}</span><span class="b">${badges(s)}</span></a>
        <button class="btn small icon" data-mv="-1" aria-label="Subir">▲</button>
        <button class="btn small icon" data-mv="1" aria-label="Bajar">▼</button>
        <button class="btn small icon" data-play="${i}" aria-label="Tocar desde aquí">▶︎</button>
        <button class="btn small icon" data-rm aria-label="Quitar del cuaderno">✕</button></li>`;
    }).join('')}</ol>`;
  const list = $('#order');
  const saveOrder = async (order, label = 'Reordenar') => { await store.saveNotebook({ ...nb, songIds: order }, label); };
  $('#playAll').onclick = () => play(ids, 0);
  list.addEventListener('click', async e => {
    const li = e.target.closest('li'); if (!li) return;
    const b = e.target.closest('button'); if (!b) return;
    const order = $$('li', list).map(x => x.dataset.id);
    const i = order.indexOf(li.dataset.id);
    if (b.dataset.mv) {
      const j = i + +b.dataset.mv; if (j < 0 || j >= order.length) return;
      [order[i], order[j]] = [order[j], order[i]]; await saveOrder(order); notebookView(id);
    } else if (b.dataset.play != null) play(order, +b.dataset.play);
    else if (b.hasAttribute('data-rm')) {
      order.splice(i, 1); await saveOrder(order, 'Quitar del cuaderno');
      toast('Quitada del cuaderno.', { undo: true }); notebookView(id);
    }
  });
  enableDrag(list, order => saveOrder(order).then(() => notebookView(id)));
  $('#rename').onclick = async () => {
    const name = await askText('Nuevo nombre', nb.name); if (!name) return;
    await store.saveNotebook({ ...nb, name }, 'Renombrar'); notebookView(id);
  };
  $('#delNb').onclick = async () => {
    await store.deleteNotebook(id); toast(`Cuaderno "${nb.name}" eliminado (las canciones siguen en la biblioteca).`, { undo: true });
    location.hash = '#/cuadernos';
  };
  $('#addSongs').onclick = () => pickSongs(nb).then(sel => {
    if (!sel || !sel.length) return;
    store.saveNotebook({ ...nb, songIds: [...nb.songIds, ...sel] }, 'Agregar canciones').then(() => {
      toast(`${sel.length} canciones agregadas.`, { undo: true }); notebookView(id);
    });
  });
}

function enableDrag(list, onDrop) {
  list.addEventListener('pointerdown', e => {
    const h = e.target.closest('.handle'); if (!h) return;
    e.preventDefault();
    const row = h.closest('li'); row.classList.add('dragging');
    const before = $$('li', list).map(x => x.dataset.id).join();
    const move = ev => {
      if (ev.pointerId !== e.pointerId) return;
      ev.preventDefault();
      const y = ev.clientY;
      const after = $$('li', list).filter(r => r !== row).find(r => { const b = r.getBoundingClientRect(); return y < b.top + b.height / 2; });
      list.insertBefore(row, after || null);
      if (ev.clientY < 80) window.scrollBy(0, -12); else if (ev.clientY > innerHeight - 80) window.scrollBy(0, 12);
    };
    const up = () => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      row.classList.remove('dragging');
      const order = $$('li', list).map(x => x.dataset.id);
      if (order.join() !== before) onDrop(order);
    };
    window.addEventListener('pointermove', move, { passive: false }); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  });
}

function pickSongs(nb) {
  const songs = store.liveSongs().filter(s => !nb.songIds.includes(s.id)).sort(byTitle);
  return modal(`<h3>Agregar a "${esc(nb.name)}"</h3>
    <input class="input" type="search" placeholder="Buscar…" id="pq">
    <ul class="pick">${songs.map(s => `<li data-k="${esc(store.norm(s.title + ' ' + s.artist))}"><label><input type="checkbox" value="${s.id}"> ${esc(s.title)} <span class="muted">${esc(s.artist)}</span></label></li>`).join('') || '<li class="muted">Todas las canciones ya están en este cuaderno.</li>'}</ul>
    <div class="row end"><button class="btn" data-close="no">Cancelar</button><button class="btn primary" data-close="ok">Agregar</button></div>`,
  { onMount: w => {
    w._value = () => $$('input[type=checkbox]:checked', w).map(c => c.value);
    $('#pq', w).oninput = e => { const q = store.norm(e.target.value); $$('.pick li', w).forEach(li => { li.hidden = q && !(li.dataset.k || '').includes(q); }); };
  } });
}

// ================= CARGAR =================
let review = null; // { cards: [], errors: [], notebookId }
let cardSeq = 0;

function loadView() {
  view().innerHTML = `
    <h2>Cargar letras</h2>
    <p class="hint">Las letras se guardan tal cual vienen. Antes de guardar verás una revisión de cada canción.</p>
    <section class="card">
      <h3>Subir archivos</h3>
      <p class="hint">Word (.docx), PDF con texto o texto (.txt). Puedes elegir varios a la vez.</p>
      <label class="drop" id="drop">
        <input type="file" id="files" multiple accept=".txt,.docx,.pdf,.doc,text/plain,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document">
        <span>Toca aquí para elegir archivos<br><small>o arrástralos a este recuadro</small></span>
      </label>
      <div id="progress" class="hint"></div>
    </section>
    <section class="card">
      <h3>Pegar texto</h3>
      <label>Nombre o título (opcional)<input class="input" id="pName" placeholder="Ej: Puente - Gustavo Cerati"></label>
      <textarea class="input lyrics-edit" id="paste" rows="10" wrap="off" placeholder="Pega aquí la letra (con acordes si quieres)…" spellcheck="false"></textarea>
      <div class="row end"><button class="btn primary" id="pasteGo">Revisar</button></div>
    </section>
    <section class="card muted-card">
      <h3>Desde la nube</h3>
      <p class="hint">OneDrive y Google Drive llegan en las etapas 2 y 3.</p>
    </section>`;
  $('#files').onchange = e => handleFiles([...e.target.files]);
  const drop = $('#drop');
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); handleFiles([...e.dataTransfer.files]); });
  $('#pasteGo').onclick = () => {
    const t = $('#paste').value.replace(/\r\n?/g, '\n');
    if (!t.trim()) { toast('Pega una letra primero.'); return; }
    const name = $('#pName').value.trim();
    startReview([{ name: name || '', text: t, provider: 'manual', label: 'Texto pegado' }], []);
  };
}

async function handleFiles(files) {
  if (!files.length) return;
  const items = [], errors = [];
  const p = $('#progress');
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    p.textContent = `Leyendo ${i + 1} de ${files.length}: ${f.name}…`;
    try {
      const r = await readFile(f);
      if (r.scanned) errors.push({ name: f.name, msg: 'PDF escaneado: no tiene texto que se pueda leer (es una imagen). Necesitas una versión con texto, o pegar la letra a mano.' });
      else if (!r.text.trim()) errors.push({ name: f.name, msg: 'El archivo está vacío.' });
      else items.push({ name: f.name, text: r.text, provider: 'manual', label: f.name });
    } catch (e) { errors.push({ name: f.name, msg: e.message || 'No se pudo leer el archivo.' }); }
  }
  p.textContent = '';
  startReview(items, errors);
}

function makeCard(text, fileName, label, single) {
  const g = guessMeta(text, fileName, single);
  // Si el título/artista parecen invertidos respecto a una canción que ya tengo, los doy vuelta
  if (g.artist && !store.findMatches(g.title, g.artist, '').length && store.findMatches(g.artist, g.title, '').length) {
    [g.title, g.artist] = [g.artist, g.title];
  }
  return { key: ++cardSeq, fileName, label, text: trimBlankLines(text), title: g.title, artist: g.artist,
    genre: '', bands: [], stripFirst: g.firstLineIsTitle, split: single ? proposeSplit(text) : null, action: null };
}

function startReview(items, errors) {
  review = { cards: [], errors, notebookId: '' };
  for (const it of items) review.cards.push(makeCard(it.text, it.name, it.label, true));
  location.hash = '#/revision'; route();
}

function cardLyrics(c) {
  let t = c.text;
  if (c.stripFirst) { const lines = t.split('\n'); const i = lines.findIndex(l => l.trim()); lines.splice(i, 1); t = lines.join('\n'); }
  return finalizeLyrics(t);
}

// Decide avisos y acción propuesta para una tarjeta.
function analyze(c, idx) {
  const lyr = cardLyrics(c);
  const matches = store.findMatches(c.title, c.artist, lyr);
  const ph = matches.find(m => m.placeholder);
  const dup = matches.filter(m => !m.placeholder);
  const inBatch = review.cards.slice(0, idx).filter(o => o.action !== 'skip' &&
    ((store.norm(o.title) === store.norm(c.title) && store.norm(o.artist) === store.norm(c.artist)) || store.lyricsHash(cardLyrics(o)) === store.lyricsHash(lyr)));
  if (!c.actionTouched) c.action = ph ? 'link:' + ph.song.id : (dup.some(m => m.sameLyrics) ? 'skip' : 'new');
  return { ph, dup, inBatch, lyr };
}

function reviewView() {
  if (!review) { location.hash = '#/cargar'; return; }
  const nbs = store.liveNotebooks();
  const r = review;
  view().innerHTML = `
    <div class="toolbar"><button class="btn" id="cancelRev">Cancelar</button><h2 class="grow center">Revisión</h2>
      <button class="btn primary" id="saveAll">Guardar</button></div>
    ${r.errors.length ? `<section class="card errors"><h3>No se pudieron cargar (${r.errors.length})</h3>
      <ul>${r.errors.map(e => `<li><b>${esc(e.name)}</b>: ${esc(e.msg)}</li>`).join('')}</ul></section>` : ''}
    ${r.cards.length ? `
    <section class="card apply">
      <div class="lbl">Bandas para todas ${bandPicker([])}</div>
      <div class="row wrap">
        <label class="grow">Género para todas<input class="input" id="allGenre" list="dl-genre2" placeholder="(opcional)"></label>
        <label class="grow">Agregar a cuaderno<select id="toNb">${options(nbs.map(n => ({ value: n.id, label: n.name })), r.notebookId, '(ninguno)')}</select></label>
      </div>
      <div class="row end"><button class="btn small" id="applyAll">Aplicar a todas</button></div>
    </section>
    <datalist id="dl-genre2">${store.allValues('genre').map(v => `<option value="${esc(v)}">`).join('')}</datalist>
    <div id="cards">${r.cards.map((c, i) => cardHTML(c, i)).join('')}</div>` : '<p class="empty">No hay canciones para revisar.</p>'}`;
  $('#cancelRev').onclick = () => { review = null; location.hash = '#/cargar'; };
  $('#saveAll').onclick = saveReview;
  if (!r.cards.length) { $('#saveAll').disabled = true; return; }
  bindBandPicker($('.apply .bands'));
  $('#toNb').onchange = e => { r.notebookId = e.target.value; };
  $('#applyAll').onclick = () => {
    const bands = readBands($('.apply .bands')); const g = $('#allGenre').value.trim();
    r.cards.forEach(c => { if (bands.length) c.bands = [...new Set([...c.bands, ...bands])]; if (g) c.genre = g; });
    reviewView(); toast('Aplicado a todas las canciones.');
  };
  const cards = $('#cards');
  $$('.rcard', cards).forEach(el => bindCard(el));
}

function cardHTML(c, i) {
  return `<section class="card rcard" data-key="${c.key}">
    <div class="row between"><span class="muted small-text">${i + 1}. ${esc(c.label)}</span>
      <span class="row">${i > 0 ? '<button class="btn small" data-act="merge">Unir con la anterior</button>' : ''}</span></div>
    <div class="warns">${warnsHTML(c, i)}</div>
    <div class="grid2">
      <label>Título<input class="input" data-k="title" value="${esc(c.title)}"></label>
      <label>Artista<span class="row"><input class="input grow" data-k="artist" value="${esc(c.artist)}" list="dl-artist2"><button class="btn small icon" data-act="swap" title="Intercambiar título y artista">⇄</button></span></label>
    </div>
    <div class="grid2">
      <label>Género<input class="input" data-k="genre" value="${esc(c.genre)}" list="dl-genre2"></label>
      <div class="lbl">Bandas ${bandPicker(c.bands)}</div>
    </div>
    <label class="check"><input type="checkbox" data-k="stripFirst" ${c.stripFirst ? 'checked' : ''}> La primera línea es el título (no repetirla en la letra)</label>
    <label>Letra <small class="muted">(se guarda tal cual; puedes corregirla aquí si quieres)</small>
      <textarea class="input lyrics-edit" data-k="text" rows="${Math.min(22, Math.max(6, c.text.split('\n').length + 1))}" wrap="off" spellcheck="false" autocapitalize="off" autocorrect="off">${esc(c.text)}</textarea></label>
    <div class="row wrap"><button class="btn small" data-act="cut">✂︎ Separar en otra canción desde el cursor</button>
      <button class="btn small" data-act="skipToggle">${c.action === 'skip' ? 'Incluir esta canción' : 'No guardar esta'}</button></div>
  </section>${i === 0 ? `<datalist id="dl-artist2">${store.allValues('artist').map(v => `<option value="${esc(v)}">`).join('')}</datalist>` : ''}`;
}

function warnsHTML(c, i) {
  const a = analyze(c, i);
  const out = [];
  if (c.split && !c.splitDismissed) out.push(`<div class="note info">Este archivo parece tener <b>${c.split.pieces.length} canciones</b> (separadas por ${esc(c.split.method)}).
    <span class="row"><button class="btn small primary" data-act="split">Separar en ${c.split.pieces.length}</button><button class="btn small" data-act="nosplit">Es una sola</button></span></div>`);
  if (a.ph) out.push(`<div class="note ok">Coincide con <b>${esc(a.ph.song.title)}</b>${a.ph.song.artist ? ' – ' + esc(a.ph.song.artist) : ''}, que está marcada "Falta letra".
    <label><input type="radio" name="act${c.key}" value="link:${a.ph.song.id}" ${c.action === 'link:' + a.ph.song.id ? 'checked' : ''}> Vincular (completa esa canción y queda en sus cuadernos)</label>
    <label><input type="radio" name="act${c.key}" value="new" ${c.action === 'new' ? 'checked' : ''}> Guardar como canción nueva</label></div>`);
  if (a.dup.length) out.push(`<div class="note warn">Posible duplicado: ya tienes ${a.dup.map(m => `<b>${esc(m.song.title)}</b>${m.song.artist ? ' – ' + esc(m.song.artist) : ''}${m.sameLyrics ? ' (misma letra)' : ''}`).join(', ')}.
    <label><input type="radio" name="act${c.key}" value="new" ${c.action === 'new' ? 'checked' : ''}> Guardar igual como nueva</label>
    ${a.dup.map(m => `<label><input type="radio" name="act${c.key}" value="replace:${m.song.id}" ${c.action === 'replace:' + m.song.id ? 'checked' : ''}> Reemplazar la letra de "${esc(m.song.title)}"</label>`).join('')}
    <label><input type="radio" name="act${c.key}" value="skip" ${c.action === 'skip' ? 'checked' : ''}> No guardar</label></div>`);
  if (a.inBatch.length) out.push(`<div class="note warn">Se repite con otra canción de esta misma carga.</div>`);
  if (c.action === 'skip' && !a.dup.length) out.push(`<div class="note muted">Esta canción no se guardará.</div>`);
  if (!a.lyr.trim()) out.push(`<div class="note warn">No tiene letra.</div>`);
  return out.join('');
}

function bindCard(el) {
  const c = review.cards.find(x => x.key === +el.dataset.key);
  const idx = () => review.cards.indexOf(c);
  const refreshWarns = () => { $('.warns', el).innerHTML = warnsHTML(c, idx()); };
  el.addEventListener('input', e => {
    const k = e.target.dataset.k; if (!k) return;
    c[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
  });
  el.addEventListener('change', e => {
    if (e.target.type === 'radio') { c.action = e.target.value; c.actionTouched = true; }
    if (e.target.dataset.k || e.target.type === 'radio') refreshWarns();
  });
  bindBandPicker($('.bands', el), b => { c.bands = b; });
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act, i = idx();
    if (act === 'split') {
      const pieces = c.split.pieces.map(p => makeCard(p, c.fileName, c.label, false));
      pieces.forEach(p => { p.bands = [...c.bands]; p.genre = c.genre; });
      review.cards.splice(i, 1, ...pieces); reviewView();
    } else if (act === 'nosplit') { c.splitDismissed = true; refreshWarns(); }
    else if (act === 'swap') { [c.title, c.artist] = [c.artist, c.title]; c.actionTouched = false; reviewView(); }
    else if (act === 'merge') {
      const prev = review.cards[i - 1]; prev.text = prev.text + '\n\n' + c.text; review.cards.splice(i, 1); reviewView();
    } else if (act === 'cut') {
      const ta = $('textarea', el); const pos = ta.selectionStart;
      const lineStart = c.text.lastIndexOf('\n', pos - 1) + 1;
      const a = c.text.slice(0, lineStart), bText = c.text.slice(lineStart);
      if (!a.trim() || !bText.trim()) { toast('Pon el cursor al inicio de la línea donde empieza la otra canción.'); return; }
      c.text = trimBlankLines(a);
      const n = makeCard(bText, c.fileName, c.label, false); n.bands = [...c.bands]; n.genre = c.genre;
      review.cards.splice(i + 1, 0, n); reviewView();
    } else if (act === 'skipToggle') {
      c.action = c.action === 'skip' ? 'new' : 'skip'; c.actionTouched = true; reviewView();
    }
  });
}

async function saveReview() {
  const r = review; const toSave = []; const linked = []; let skipped = 0;
  const savedIds = [];
  r.cards.forEach((c, i) => analyze(c, i));
  for (const c of r.cards) {
    if (c.action === 'skip') { skipped++; continue; }
    const lyrics = cardLyrics(c);
    const source = { provider: 'manual', name: c.fileName || 'Texto pegado', importedAt: new Date().toISOString() };
    if (c.action && (c.action.startsWith('link:') || c.action.startsWith('replace:'))) {
      const id = c.action.split(':')[1]; const s = store.getSong(id);
      if (s) {
        const upd = JSON.parse(JSON.stringify(s));
        upd.lyrics = lyrics; upd.missingLyrics = !lyrics.trim();
        if (!upd.artist) upd.artist = c.artist;
        if (!upd.genre) upd.genre = c.genre;
        upd.bands = [...new Set([...(upd.bands || []), ...c.bands])];
        upd.sources = [...(upd.sources || []).filter(x => x.provider !== 'manual'), source];
        upd.stage = { ...(upd.stage || {}), fontSize: null };
        toSave.push(upd); linked.push(upd.title); savedIds.push(upd.id); continue;
      }
    }
    const s = store.emptySong({ title: c.title.trim() || 'Sin título', artist: c.artist.trim(), genre: c.genre.trim(),
      bands: c.bands, lyrics, missingLyrics: !lyrics.trim(), sources: [source] });
    toSave.push(s); savedIds.push(s.id);
  }
  if (!toSave.length) { toast('No hay nada que guardar.'); return; }
  await store.saveSongsBatch(toSave);
  if (r.notebookId) {
    const nb = store.getNotebook(r.notebookId);
    if (nb) await store.saveNotebook({ ...nb, songIds: [...nb.songIds, ...savedIds.filter(id => !nb.songIds.includes(id))] }, 'Agregar a cuaderno');
  }
  review = null;
  const msg = `Guardadas ${toSave.length - linked.length} nuevas` + (linked.length ? `, ${linked.length} vinculadas/actualizadas` : '') + (skipped ? `, ${skipped} omitidas` : '') + '.';
  toast(msg, { undo: true, ms: 7000 });
  location.hash = '#/';
}

// ================= AJUSTES =================
async function settingsView() {
  const s = state.settings;
  let est = '';
  try { const e = await navigator.storage.estimate(); est = `Usando ${(e.usage / 1048576).toFixed(1)} MB.`; } catch {}
  let persisted = false; try { persisted = await navigator.storage.persisted(); } catch {}
  view().innerHTML = `
    <h2>Ajustes</h2>
    <section class="card">
      <h3>Apariencia</h3>
      <label>Tema de la app<select id="theme">${options([{ value: 'light', label: 'Claro' }, { value: 'dark', label: 'Oscuro' }], s.theme === 'auto' ? '' : s.theme, 'Automático (como el iPad)')}</select></label>
      <label>Tema del escenario<select id="stageTheme">${options([{ value: 'light', label: 'Claro' }], s.stageTheme === 'light' ? 'light' : '', 'Oscuro')}</select></label>
      <label>Tamaño mínimo legible en escenario: <b id="mfv">${s.minFont}px</b>
        <input type="range" min="14" max="40" value="${s.minFont}" id="minFont"></label>
      <p class="hint">Si una letra no cabe en pantalla con este tamaño, el escenario usa desplazamiento automático.</p>
    </section>
    <section class="card">
      <h3>Respaldo manual</h3>
      <p class="hint">Descarga un archivo con todas tus canciones, cuadernos y ajustes. Guárdalo en "Archivos" o envíatelo. Al importarlo se combina con lo que ya tienes (gana la versión más reciente de cada canción).</p>
      <div class="row wrap"><button class="btn primary" id="exp">Exportar respaldo</button>
        <label class="btn">Importar respaldo<input type="file" id="imp" accept=".json,application/json" hidden></label></div>
    </section>
    <section class="card">
      <h3>Datos en este dispositivo</h3>
      <p class="hint">${store.liveSongs().length} canciones y ${store.liveNotebooks().length} cuadernos guardados en este dispositivo. ${est}</p>
      <p class="hint">${persisted ? '✅ Almacenamiento protegido: el sistema no lo borrará por falta de espacio.' : 'Para que Safari no borre los datos, instala la app en la pantalla de inicio (etapa 5) y haz respaldos de vez en cuando.'}</p>
      ${persisted ? '' : '<button class="btn small" id="persist">Pedir almacenamiento protegido</button>'}
    </section>
    <section class="card muted-card"><h3>Cuentas en la nube</h3><p class="hint">OneDrive y Google Drive se conectan en las etapas 2 y 3.</p></section>
    <p class="hint center">Mi Cancionero · versión ${window.APP_VERSION || ''}</p>`;
  $('#theme').onchange = e => { s.theme = e.target.value || 'auto'; applyTheme(); store.saveSettings(); };
  $('#stageTheme').onchange = e => { s.stageTheme = e.target.value || 'dark'; store.saveSettings(); };
  $('#minFont').oninput = e => { s.minFont = +e.target.value; $('#mfv').textContent = s.minFont + 'px'; };
  $('#minFont').onchange = () => store.saveSettings();
  $('#exp').onclick = () => {
    const data = JSON.stringify(store.exportBackup(), null, 1);
    const blob = new Blob([data], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `mi-cancionero-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  $('#imp').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { const r = await store.importBackup(JSON.parse(await f.text())); toast(`Respaldo importado: ${r.added} nuevos, ${r.updated} actualizados.`); settingsView(); }
    catch (err) { toast(err.message.startsWith('Este') ? err.message : 'No se pudo leer el respaldo.'); }
  };
  const p = $('#persist'); if (p) p.onclick = async () => { try { await navigator.storage.persist(); } catch {} settingsView(); };
}

function applyTheme() {
  const t = state.settings.theme;
  document.documentElement.dataset.theme = t === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : t;
}

// ================= inicio =================
async function start() {
  await store.load();
  applyTheme();
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
  store.subscribe(updateHeader);
  $('#undoBtn').onclick = async () => { const l = await store.undo(); if (l) toast('Deshecho: ' + l); route(); };
  window.addEventListener('hashchange', route);
  window.addEventListener('online', updateHeader);
  window.addEventListener('offline', updateHeader);
  route();
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch {}
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}
start().catch(e => { view().innerHTML = `<p class="empty">Error al iniciar: ${esc(e.message)}</p>`; });

// Para pruebas
window.__mc = { store, state };
