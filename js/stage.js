// Modo escenario: pantalla completa, letra grande, sin avisos ni sincronización.
import { state, getSong, saveStagePrefs, saveSettings } from './store.js';
import { hasChords } from './importer.js';

const esc = s => (s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const MONO = '"SF Mono", Menlo, Consolas, "Courier New", monospace';
const SANS = '-apple-system, "Helvetica Neue", Helvetica, Arial, sans-serif';

let S = null; // sesión actual

export function openStage({ songIds, index = 0, onExit }) {
  closeStage(true);
  state.onStage = true;
  const root = document.createElement('div');
  root.className = 'stage ' + (state.settings.stageTheme === 'light' ? 'stage-light' : 'stage-dark');
  root.innerHTML = `
    <div class="st-head"><span class="st-title"></span><span class="st-pos"></span><span class="st-next"></span></div>
    <div class="st-body"><div class="st-lyrics"></div></div>
    <div class="st-progress"></div>
    <div class="st-bar" hidden>
      <button data-a="prev" aria-label="Canción anterior">◀︎ Anterior</button>
      <button data-a="smaller" aria-label="Letra más chica">A−</button>
      <button data-a="auto" aria-label="Tamaño automático">Auto</button>
      <button data-a="bigger" aria-label="Letra más grande">A+</button>
      <button data-a="theme" aria-label="Cambiar tema">☀︎/☾</button>
      <span class="st-scroll" hidden>
        <button data-a="play" aria-label="Desplazamiento automático">▶︎ Desplazar</button>
        <label>Velocidad <input type="range" min="5" max="120" step="1" data-a="speed"></label>
      </span>
      <button data-a="fs" aria-label="Pantalla completa">⛶</button>
      <button data-a="exit" aria-label="Salir del escenario">✕ Salir</button>
      <button data-a="next" aria-label="Canción siguiente">Siguiente ▶︎</button>
    </div>`;
  document.body.appendChild(root);
  document.body.classList.add('on-stage');

  S = { root, songIds, index, onExit, scrollMode: false, playing: false, raf: 0, hideT: 0, wake: null,
    body: root.querySelector('.st-body'), lyr: root.querySelector('.st-lyrics'), bar: root.querySelector('.st-bar') };

  root.addEventListener('click', onClick);
  root.querySelector('[data-a=speed]').addEventListener('input', e => {
    const id = S.songIds[S.index]; saveStagePrefs(id, { scrollSpeed: +e.target.value });
    showBar();
  });
  bindSwipe(S.body);
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVis);
  requestWake();
  enterFullscreen();
  render();
}

export function closeStage(silent) {
  if (!S) return;
  stopScroll();
  window.removeEventListener('keydown', onKey, true);
  window.removeEventListener('resize', onResize);
  document.removeEventListener('visibilitychange', onVis);
  try { S.wake && S.wake.release(); } catch {}
  if (document.fullscreenElement || document.webkitFullscreenElement) {
    try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch {}
  }
  S.root.remove();
  document.body.classList.remove('on-stage');
  const cb = S.onExit; S = null;
  state.onStage = false;
  if (!silent && cb) cb();
}

// ---------- dibujar la canción ----------
function render() {
  stopScroll();
  const song = getSong(S.songIds[S.index]);
  const head = S.root;
  const total = S.songIds.length;
  head.querySelector('.st-title').textContent = song ? song.title + (song.artist ? ' — ' + song.artist : '') : 'Canción eliminada';
  head.querySelector('.st-pos').textContent = total > 1 ? `${S.index + 1} / ${total}` : '';
  const nx = S.index + 1 < total ? getSong(S.songIds[S.index + 1]) : null;
  head.querySelector('.st-next').textContent = nx ? 'Sigue: ' + nx.title : (total > 1 ? 'Última' : '');
  S.body.scrollTop = 0;

  if (!song || !(song.lyrics || '').trim()) {
    S.lyr.className = 'st-lyrics st-empty';
    S.lyr.style.cssText = '';
    S.lyr.innerHTML = `<div>${esc(song ? song.title : '')}</div><div class="st-missing">Falta letra</div>`;
    S.scrollMode = false; updateScrollUI(); return;
  }
  const mono = song.stage && song.stage.mono != null ? song.stage.mono : hasChords(song.lyrics);
  S.mono = mono;
  S.lyr.className = 'st-lyrics ' + (mono ? 'is-mono' : 'is-prose');
  S.lyr.innerHTML = stanzasHTML(song.lyrics);
  S.lyr.style.fontFamily = mono ? MONO : SANS;
  fit(song);
}

function stanzasHTML(text) {
  // Cada estrofa es un bloque que no se corta entre columnas.
  const lines = text.split('\n');
  const blocks = []; let cur = []; let blanks = 0;
  for (const l of lines) {
    if (!l.trim()) { if (cur.length) { blocks.push({ lines: cur, gapBefore: blanks }); cur = []; blanks = 0; } blanks++; }
    else cur.push(l);
  }
  if (cur.length) blocks.push({ lines: cur, gapBefore: blanks });
  return blocks.map((b, i) => `<div class="st-stanza" style="margin-top:${i ? Math.min(b.gapBefore, 3) * 1.15 : 0}em">${
    b.lines.map(l => `<div class="st-line">${esc(l) || ' '}</div>`).join('')}</div>`).join('');
}

// Ancho de la línea más larga a 100px (para que ninguna línea se corte)
function widestAt100(text, family) {
  const c = widestAt100.c || (widestAt100.c = document.createElement('canvas').getContext('2d'));
  c.font = `600 100px ${family}`;
  let max = 0;
  for (const l of text.split('\n')) max = Math.max(max, c.measureText(l.replace(/\t/g, '    ')).width);
  return max;
}

function fit(song) {
  const s = state.settings;
  const body = S.body, el = S.lyr;
  const cs = getComputedStyle(body);
  const W = body.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const H = body.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const GAP = 40;
  const wide = S.mono ? widestAt100(song.lyrics, S.lyr.style.fontFamily) : 0;

  const tryFit = (fs, cols) => {
    const colW = (W - GAP * (cols - 1)) / cols;
    if (S.mono && wide * fs / 100 > colW) return false;
    el.style.fontSize = fs + 'px';
    el.style.columnCount = cols; el.style.columnGap = GAP + 'px';
    el.style.height = H + 'px'; el.style.width = W + 'px';
    return el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1;
  };
  const best = cols => {
    let lo = 8, hi = s.maxFont, ok = 0;
    while (hi - lo > 0.5) { const mid = (lo + hi) / 2; if (tryFit(mid, cols)) { ok = mid; lo = mid; } else hi = mid; }
    return ok;
  };

  const manual = song.stage && song.stage.fontSize;
  let fs, cols;
  if (manual) {
    fs = manual;
    if (tryFit(fs, 1)) cols = 1; else if (tryFit(fs, 2)) cols = 2; else cols = 0;
  } else {
    const f1 = best(1), f2 = best(2);
    if (f1 >= s.minFont && f1 >= f2 * 0.85) { fs = f1; cols = 1; }
    else if (f2 >= s.minFont) { fs = f2; cols = 2; }
    else {
      cols = 0;
      const widthLimit = S.mono ? (W * 100 / wide) : s.maxFont;
      fs = Math.min(s.maxFont, Math.max(s.minFont, f1), widthLimit);
    }
  }
  fs = Math.floor(fs * 2) / 2;
  S.fontSize = fs;
  if (cols) {
    tryFit(fs, cols);
    S.scrollMode = false;
  } else {
    // No cabe en un tamaño legible: una columna y desplazamiento automático.
    el.style.fontSize = fs + 'px'; el.style.columnCount = 'auto'; el.style.columnCount = '';
    el.style.height = 'auto'; el.style.width = W + 'px';
    S.scrollMode = true;
  }
  updateScrollUI();
}

// ---------- desplazamiento automático ----------
function updateScrollUI() {
  const box = S.root.querySelector('.st-scroll');
  box.hidden = !S.scrollMode;
  S.root.classList.toggle('scrolling-mode', S.scrollMode);
  const song = getSong(S.songIds[S.index]);
  S.root.querySelector('[data-a=speed]').value = (song && song.stage && song.stage.scrollSpeed) || 25;
  S.root.querySelector('[data-a=play]').textContent = S.playing ? '❚❚ Pausa' : '▶︎ Desplazar';
  S.root.querySelector('.st-progress').style.display = S.scrollMode ? '' : 'none';
  updateProgress();
}
function updateProgress() {
  const b = S.body; const max = b.scrollHeight - b.clientHeight;
  S.root.querySelector('.st-progress').style.width = max > 0 ? (100 * b.scrollTop / max) + '%' : '0';
}
function startScroll() {
  if (!S.scrollMode) return;
  S.playing = true; let last = performance.now(); let acc = S.body.scrollTop;
  const step = t => {
    if (!S || !S.playing) return;
    const song = getSong(S.songIds[S.index]);
    const speed = (song && song.stage && song.stage.scrollSpeed) || 25; // px por segundo
    acc += speed * (t - last) / 1000; last = t;
    if (Math.abs(acc - S.body.scrollTop) > 3) acc = S.body.scrollTop + speed / 60; // si lo moví con el dedo
    S.body.scrollTop = acc;
    updateProgress();
    if (S.body.scrollTop + S.body.clientHeight >= S.body.scrollHeight - 1) { stopScroll(); updateScrollUI(); return; }
    S.raf = requestAnimationFrame(step);
  };
  S.raf = requestAnimationFrame(step);
  updateScrollUI();
}
function stopScroll() { if (!S) return; S.playing = false; cancelAnimationFrame(S.raf); }
function toggleScroll() { S.playing ? stopScroll() : startScroll(); updateScrollUI(); }

// ---------- navegación ----------
function go(delta) {
  const n = S.index + delta;
  if (n < 0 || n >= S.songIds.length) { flash(delta > 0 ? 'Última canción' : 'Primera canción'); return; }
  S.index = n; render();
}
function flash(msg) {
  const d = document.createElement('div'); d.className = 'st-flash'; d.textContent = msg;
  S.root.appendChild(d); setTimeout(() => d.remove(), 900);
}

function onKey(e) {
  if (!S) return;
  const k = e.key;
  if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(k)) { e.preventDefault(); go(1); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(k)) { e.preventDefault(); go(-1); }
  else if (k === ' ' || k === 'Enter') { e.preventDefault(); if (S.scrollMode) toggleScroll(); }
  else if (k === 'Escape') { e.preventDefault(); closeStage(); }
  else if (k === '+' || k === '=') changeSize(1.08);
  else if (k === '-') changeSize(1 / 1.08);
}

function changeSize(f) {
  const id = S.songIds[S.index];
  const fs = Math.max(10, Math.min(140, Math.round(S.fontSize * f * 2) / 2));
  saveStagePrefs(id, { fontSize: fs }).then(render);
}

function onClick(e) {
  const b = e.target.closest('[data-a]');
  if (!b && e.target.closest('.st-bar')) { showBar(); return; }
  if (!b) { if (!S.swiped) toggleBar(); S.swiped = false; return; }
  const a = b.dataset.a;
  if (a === 'speed') return;
  showBar();
  if (a === 'prev') go(-1);
  else if (a === 'next') go(1);
  else if (a === 'smaller') changeSize(1 / 1.08);
  else if (a === 'bigger') changeSize(1.08);
  else if (a === 'auto') saveStagePrefs(S.songIds[S.index], { fontSize: null }).then(render);
  else if (a === 'theme') {
    state.settings.stageTheme = state.settings.stageTheme === 'light' ? 'dark' : 'light';
    S.root.classList.toggle('stage-light', state.settings.stageTheme === 'light');
    S.root.classList.toggle('stage-dark', state.settings.stageTheme !== 'light');
    saveSettings();
  }
  else if (a === 'play') toggleScroll();
  else if (a === 'fs') enterFullscreen();
  else if (a === 'exit') closeStage();
}

function toggleBar() { S.bar.hidden ? showBar() : (S.bar.hidden = true); }
function showBar() {
  S.bar.hidden = false; clearTimeout(S.hideT);
  S.hideT = setTimeout(() => { if (S) S.bar.hidden = true; }, 5000);
}

function bindSwipe(el) {
  let x0 = 0, y0 = 0, t0 = 0;
  el.addEventListener('touchstart', e => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; t0 = Date.now(); }, { passive: true });
  el.addEventListener('touchend', e => {
    const t = e.changedTouches[0]; const dx = t.clientX - x0, dy = t.clientY - y0;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - t0 < 800) {
      S.swiped = true; go(dx < 0 ? 1 : -1);
    }
  }, { passive: true });
}

function onResize() { clearTimeout(onResize.t); onResize.t = setTimeout(() => S && render(), 150); }

// ---------- pantalla encendida y completa ----------
async function requestWake() {
  try { if ('wakeLock' in navigator) S.wake = await navigator.wakeLock.request('screen'); } catch {}
}
function onVis() { if (document.visibilityState === 'visible' && S) requestWake(); else if (S) stopScroll(); }
function enterFullscreen() {
  const el = document.documentElement;
  try {
    if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
  } catch {}
}
