// Estado de la app: canciones, cuadernos, ajustes y "deshacer".
import { db } from './db.js';
import { PEPPERONIS } from './seed.js';

export const state = {
  songs: new Map(),       // id -> canción
  notebooks: new Map(),   // id -> cuaderno
  settings: {
    theme: 'auto',          // claro | oscuro | auto (interfaz)
    stageTheme: 'dark',     // tema del modo escenario
    minFont: 22,            // tamaño mínimo legible (px) antes de usar desplazamiento
    maxFont: 64,
    deviceId: null,
  },
  onStage: false,           // mientras estoy tocando: nada de avisos ni sincronización
};

const listeners = new Set();
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit() { listeners.forEach(fn => fn()); }

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() :
  'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2));
const now = () => new Date().toISOString();

export function emptySong(over = {}) {
  return {
    id: uid(), title: '', artist: '', bands: [], genre: '', key: '', tempo: '',
    notes: '', videoUrl: '', lyrics: '', missingLyrics: false,
    sources: [],            // [{provider:'manual'|'onedrive'|'gdrive', fileId, name, path, modified, status}]
    stage: {},              // {fontSize, scrollSpeed, mono}
    createdAt: now(), updatedAt: now(), deleted: false,
    ...over,
  };
}

// ---------- normalización para comparar títulos/artistas ----------
export function norm(s) {
  return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ').replace(/[^a-z0-9ñ ]+/g, ' ').replace(/^(the|el|la|los|las) /, '')
    .replace(/\s+/g, ' ').trim();
}
export function lyricsHash(s) {
  const t = (s || '').replace(/\s+/g, ' ').trim().toLowerCase();
  let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0;
  return t.length ? h.toString(36) + ':' + t.length : '';
}

// ---------- carga inicial ----------
export async function load() {
  const [songs, notebooks, settings] = await Promise.all([
    db.getAll('songs'), db.getAll('notebooks'), db.getMeta('settings'),
  ]);
  songs.forEach(s => state.songs.set(s.id, s));
  notebooks.forEach(n => state.notebooks.set(n.id, n));
  Object.assign(state.settings, settings || {});
  if (!state.settings.deviceId) { state.settings.deviceId = uid(); await saveSettings(); }

  const seeded = await db.getMeta('seeded-pepperonis');
  if (!seeded) await seedPepperonis();
  emit();
}

async function seedPepperonis() {
  const ids = [];
  const songs = PEPPERONIS.map(([title, artist]) => {
    const s = emptySong({ title, artist, missingLyrics: true, bands: ['Pepperonis'] });
    ids.push(s.id); return s;
  });
  const nb = { id: uid(), name: 'Pepperonis', kind: 'banda', songIds: ids, createdAt: now(), updatedAt: now(), deleted: false };
  songs.forEach(s => state.songs.set(s.id, s));
  state.notebooks.set(nb.id, nb);
  await db.putMany('songs', songs);
  await db.put('notebooks', nb);
  await db.setMeta('seeded-pepperonis', true);
}

export async function saveSettings() {
  await db.setMeta('settings', state.settings); emit();
}

// ---------- deshacer ----------
// Guarda una "foto" de lo que había antes de cada cambio.
const undoStack = [];
function remember(label, songsBefore = [], notebooksBefore = []) {
  undoStack.push({ label, songs: songsBefore.map(clone), notebooks: notebooksBefore.map(clone) });
  if (undoStack.length > 30) undoStack.shift();
}
const clone = o => o && JSON.parse(JSON.stringify(o));
export function canUndo() { return undoStack.length > 0; }
export function lastUndoLabel() { return undoStack.length ? undoStack[undoStack.length - 1].label : ''; }
export async function undo() {
  const u = undoStack.pop(); if (!u) return null;
  for (const s of u.songs) {
    if (s.__new) { const cur = state.songs.get(s.id); if (cur) { cur.deleted = true; cur.updatedAt = now(); await db.put('songs', cur); } }
    else { s.updatedAt = now(); state.songs.set(s.id, s); await db.put('songs', s); }
  }
  for (const n of u.notebooks) {
    if (n.__new) { const cur = state.notebooks.get(n.id); if (cur) { cur.deleted = true; cur.updatedAt = now(); await db.put('notebooks', cur); } }
    else { n.updatedAt = now(); state.notebooks.set(n.id, n); await db.put('notebooks', n); }
  }
  emit(); return u.label;
}

// ---------- canciones ----------
export const liveSongs = () => [...state.songs.values()].filter(s => !s.deleted);
export const liveNotebooks = () => [...state.notebooks.values()].filter(n => !n.deleted)
  .sort((a, b) => a.name.localeCompare(b.name, 'es'));
export const getSong = id => { const s = state.songs.get(id); return s && !s.deleted ? s : null; };
export const getNotebook = id => { const n = state.notebooks.get(id); return n && !n.deleted ? n : null; };

export async function saveSong(song, { undoLabel = 'Edición', remember: rem = true } = {}) {
  const before = state.songs.get(song.id);
  if (rem) remember(undoLabel, [before ? before : { id: song.id, __new: true }]);
  song.updatedAt = now();
  if (song.lyrics && song.lyrics.trim()) song.missingLyrics = false;
  state.songs.set(song.id, song);
  await db.put('songs', song); emit(); return song;
}

export async function saveSongsBatch(songs, label = 'Carga de canciones') {
  remember(label, songs.map(s => state.songs.get(s.id) || { id: s.id, __new: true }));
  songs.forEach(s => { s.updatedAt = now(); if (s.lyrics && s.lyrics.trim()) s.missingLyrics = false; state.songs.set(s.id, s); });
  await db.putMany('songs', songs); emit();
}

// Solo guarda preferencias de escenario (tamaño, velocidad): sin "deshacer".
export async function saveStagePrefs(id, prefs) {
  const s = state.songs.get(id); if (!s) return;
  s.stage = { ...(s.stage || {}), ...prefs };
  await db.put('songs', s);
}

export async function duplicateSong(id) {
  const s = state.songs.get(id); if (!s) return null;
  const copy = { ...clone(s), id: uid(), title: s.title + ' (copia)', sources: [{ provider: 'manual' }], createdAt: now() };
  return saveSong(copy, { undoLabel: 'Duplicar' });
}

export async function deleteSong(id) {
  const s = state.songs.get(id); if (!s) return;
  remember('Eliminar canción', [s]);
  const del = { ...clone(s), deleted: true, updatedAt: now() };
  state.songs.set(id, del); await db.put('songs', del); emit();
}

export function allValues(field) {
  const set = new Set();
  liveSongs().forEach(s => {
    const v = s[field];
    if (Array.isArray(v)) v.forEach(x => x && set.add(x)); else if (v) set.add(v);
  });
  return [...set].sort((a, b) => a.localeCompare(b, 'es'));
}

export function notebooksOf(songId) {
  return liveNotebooks().filter(n => n.songIds.includes(songId));
}

// Busca canciones existentes parecidas (para avisar de duplicados o vincular "Falta letra")
export function findMatches(title, artist, lyrics) {
  const t = norm(title), a = norm(artist), h = lyricsHash(lyrics);
  const out = [];
  for (const s of liveSongs()) {
    const sameTitle = t && norm(s.title) === t;
    const artistOk = !a || !s.artist || norm(s.artist) === a;
    const sameLyrics = h && s.lyrics && lyricsHash(s.lyrics) === h;
    if ((sameTitle && artistOk) || sameLyrics) out.push({ song: s, placeholder: s.missingLyrics && !(s.lyrics || '').trim(), sameLyrics });
  }
  return out;
}

// ---------- cuadernos ----------
export async function saveNotebook(nb, label = 'Cuaderno') {
  const before = state.notebooks.get(nb.id);
  remember(label, [], [before ? before : { id: nb.id, __new: true }]);
  nb.updatedAt = now();
  state.notebooks.set(nb.id, nb); await db.put('notebooks', nb); emit(); return nb;
}
export function newNotebook(name, songIds = [], kind = 'repertorio') {
  return { id: uid(), name, kind, songIds: [...songIds], createdAt: now(), updatedAt: now(), deleted: false };
}
export async function deleteNotebook(id) {
  const n = state.notebooks.get(id); if (!n) return;
  remember('Eliminar cuaderno', [], [n]);
  const del = { ...clone(n), deleted: true, updatedAt: now() };
  state.notebooks.set(id, del); await db.put('notebooks', del); emit();
}

// ---------- respaldo manual ----------
export function exportBackup() {
  return {
    app: 'mi-cancionero', version: 1, exportedAt: now(),
    songs: [...state.songs.values()], notebooks: [...state.notebooks.values()],
    settings: { ...state.settings },
  };
}

// Une un respaldo con lo que hay: gana la versión modificada más recientemente.
export async function importBackup(data) {
  if (!data || data.app !== 'mi-cancionero') throw new Error('Este archivo no es un respaldo de Mi Cancionero.');
  let added = 0, updated = 0;
  const songs = [], nbs = [];
  for (const s of data.songs || []) {
    const cur = state.songs.get(s.id);
    if (!cur) { added++; songs.push(s); }
    else if ((s.updatedAt || '') > (cur.updatedAt || '')) { updated++; songs.push(s); }
  }
  for (const n of data.notebooks || []) {
    const cur = state.notebooks.get(n.id);
    if (!cur) { added++; nbs.push(n); }
    else if ((n.updatedAt || '') > (cur.updatedAt || '')) { updated++; nbs.push(n); }
  }
  songs.forEach(s => state.songs.set(s.id, s));
  nbs.forEach(n => state.notebooks.set(n.id, n));
  await db.putMany('songs', songs); await db.putMany('notebooks', nbs);
  emit(); return { added, updated };
}
