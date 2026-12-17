// Lectura de archivos: TXT, Word (.docx) y PDF con texto.
// Regla de oro: el texto sale tal cual. No se corrige ni se completa nada.

const loaded = {};
function loadScript(src) {
  if (!loaded[src]) loaded[src] = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src; s.onload = res;
    s.onerror = () => rej(new Error('No se pudo cargar ' + src)); document.head.appendChild(s);
  });
  return loaded[src];
}

export function fileKind(name) {
  const ext = (name.split('.').pop() || '').toLowerCase();
  if (ext === 'txt' || ext === 'text' || ext === 'md') return 'txt';
  if (ext === 'docx') return 'docx';
  if (ext === 'pdf') return 'pdf';
  if (ext === 'doc') return 'doc';
  return 'otro';
}

// Devuelve { text, warning? } o lanza un Error con mensaje claro en español.
export async function readFile(file) {
  const kind = fileKind(file.name);
  const buf = await file.arrayBuffer();
  return readBuffer(buf, kind, file.name);
}

export async function readBuffer(buf, kind, name = '') {
  if (kind === 'txt') return { text: decodeText(buf) };
  if (kind === 'docx') return { text: await readDocx(buf) };
  if (kind === 'pdf') return readPdf(buf);
  if (kind === 'doc') throw new Error('Formato Word antiguo (.doc). Ábrelo en Word y usa "Guardar como" → .docx.');
  throw new Error('Tipo de archivo no compatible. Usa Word (.docx), PDF o texto (.txt).');
}

export function decodeText(buf) {
  let t;
  try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); }
  catch { t = new TextDecoder('windows-1252').decode(buf); }
  return cleanEol(t.replace(/^\uFEFF/, ''));
}

function cleanEol(t) { return t.replace(/\r\n?/g, '\n'); }

// ---------- Word (.docx) ----------
async function readDocx(buf) {
  await loadScript('vendor/jszip.min.js');
  let zip;
  try { zip = await window.JSZip.loadAsync(buf); }
  catch { throw new Error('El archivo Word está dañado o no es un .docx válido.'); }
  const f = zip.file('word/document.xml');
  if (!f) throw new Error('El archivo Word no tiene contenido legible.');
  const xml = await f.async('string');
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const body = doc.getElementsByTagNameNS('*', 'body')[0];
  const lines = [];
  walkBlocks(body, lines);
  return lines.join('\n').replace(/\n+$/, '');
}

function walkBlocks(node, lines) {
  for (const el of node.children) {
    const n = el.localName;
    if (n === 'p') lines.push(paragraphText(el));
    else if (n === 'tbl' || n === 'tr' || n === 'tc' || n === 'sdt' || n === 'sdtContent' || n === 'customXml') walkBlocks(el, lines);
  }
}

function paragraphText(p) {
  let out = '';
  const pPr = [...p.children].find(c => c.localName === 'pPr');
  if (pPr && [...pPr.children].some(c => c.localName === 'pageBreakBefore')) out += '\f';
  (function walk(n) {
    for (const c of n.children) {
      const ln = c.localName;
      if (ln === 'pPr' || ln === 'rPr' || ln === 'del' || ln === 'instrText' || ln === 'delText') continue;
      if (ln === 't') out += c.textContent;
      else if (ln === 'tab') out += '\t';
      else if (ln === 'br' || ln === 'cr') {
        const type = c.getAttributeNS(c.namespaceURI, 'type') || c.getAttribute('w:type');
        out += type === 'page' ? '\f' : '\n';
      }
      else if (ln === 'noBreakHyphen') out += '-';
      else walk(c);
    }
  })(p);
  return out;
}

// ---------- PDF ----------
async function readPdf(buf) {
  await loadScript('vendor/pdf.min.js');
  const lib = window.pdfjsLib;
  lib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
  let pdf;
  try { pdf = await lib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise; }
  catch (e) {
    if (e && e.name === 'PasswordException') throw new Error('El PDF tiene contraseña. Quítasela y vuelve a intentarlo.');
    throw new Error('El PDF está dañado o no se puede abrir.');
  }
  const pages = [];
  let chars = 0;
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const items = content.items.filter(it => typeof it.str === 'string');
    chars += items.reduce((a, it) => a + it.str.trim().length, 0);
    pages.push(pdfPageToText(items));
  }
  if (chars < 5) return { text: '', scanned: true };
  return { text: pages.join('\f').replace(/\n+$/, '') };
}

// Reconstruye líneas y espacios (para que los acordes queden alineados).
function pdfPageToText(items) {
  const parts = items.filter(it => it.str.length > 0).map(it => ({
    s: it.str, x: it.transform[4], y: it.transform[5],
    size: Math.hypot(it.transform[2], it.transform[3]) || it.height || 10,
    w: it.width,
  }));
  if (!parts.length) return '';
  // ancho de carácter típico
  const cws = parts.filter(p => p.s.trim().length > 1).map(p => p.w / p.s.length).sort((a, b) => a - b);
  const cw = cws.length ? cws[Math.floor(cws.length / 2)] : 5;
  // agrupar por altura (y)
  parts.sort((a, b) => b.y - a.y || a.x - b.x);
  const rows = [];
  for (const p of parts) {
    const r = rows.find(r => Math.abs(r.y - p.y) < p.size * 0.45);
    if (r) r.items.push(p); else rows.push({ y: p.y, size: p.size, items: [p] });
  }
  rows.sort((a, b) => b.y - a.y);
  const minX = Math.min(...parts.map(p => p.x));
  const gaps = [];
  for (let i = 1; i < rows.length; i++) gaps.push(rows[i - 1].y - rows[i].y);
  const sortedGaps = [...gaps].sort((a, b) => a - b);
  const lineGap = sortedGaps.length ? sortedGaps[Math.floor(sortedGaps.length * 0.3)] : 12;
  const out = [];
  rows.forEach((r, i) => {
    if (i > 0) {
      const g = gaps[i - 1];
      const blanks = Math.min(3, Math.round(g / lineGap) - 1);
      for (let k = 0; k < blanks; k++) out.push('');
    }
    r.items.sort((a, b) => a.x - b.x);
    let line = '';
    let lastEnd = null;
    for (const it of r.items) {
      const col = Math.round((it.x - minX) / cw);
      if (line.length < col) line += ' '.repeat(col - line.length);
      else if (lastEnd !== null && it.x - lastEnd > cw * 0.3 && !line.endsWith(' ') && !it.s.startsWith(' ')) line += ' ';
      line += it.s;
      lastEnd = it.x + it.w;
    }
    out.push(line.replace(/\s+$/, ''));
  });
  return out.join('\n');
}

// ---------- Separar archivos con varias canciones ----------
const SEP_LINE = /^\s*([-=*_~#])\1{2,}\s*$/;

export function proposeSplit(text) {
  const nonEmpty = arr => arr.map(trimBlankLines).filter(p => p.trim());
  if (text.split('\n').some(l => SEP_LINE.test(l))) {
    const pieces = nonEmpty(text.replace(/\f/g, '\n').split('\n').reduce((acc, l) => {
      if (SEP_LINE.test(l)) acc.push(''); else acc[acc.length - 1] += (acc[acc.length - 1] ? '\n' : '') + l;
      return acc;
    }, ['']));
    if (pieces.length > 1) return { method: 'líneas separadoras (----, ====)', pieces };
  }
  if (text.includes('\f')) {
    const pieces = nonEmpty(text.split('\f'));
    if (pieces.length > 1) return { method: 'saltos de página', pieces };
  }
  const pieces = nonEmpty(text.replace(/\f/g, '\n').split(/\n[ \t]*\n[ \t]*\n[ \t]*\n/));
  if (pieces.length > 1) return { method: 'tres o más líneas en blanco', pieces };
  return null;
}

export function trimBlankLines(t) {
  return t.replace(/^(?:[ \t]*\n)+/, '').replace(/(?:\n[ \t]*)+$/, '');
}

// Prepara el texto final: los saltos de página pasan a ser línea en blanco.
export function finalizeLyrics(t) { return trimBlankLines(t.replace(/\f/g, '\n\n')); }

// ---------- Adivinar título y artista (siempre editable en la revisión) ----------
export function guessMeta(text, fileName, single) {
  const base = (fileName || '').replace(/\.[^.]+$/, '').replace(/_/g, ' ').trim();
  const lines = text.split('\n');
  const first = (lines.find(l => l.trim()) || '').trim();
  const res = { title: '', artist: '', firstLineIsTitle: false };
  const m = first.match(/^(?:t[ií]tulo\s*:\s*)?(.{1,60}?)\s+[-–—]\s+(.{1,40})$/i);
  const m2 = first.match(/^(.{1,60}?)\s*\((.{1,40})\)$/);
  if (first.length <= 70 && m && !looksLikeChords(first)) {
    res.title = m[1].trim(); res.artist = m[2].trim(); res.firstLineIsTitle = true;
  } else if (first.length <= 70 && m2 && !looksLikeChords(first)) {
    res.title = m2[1].trim(); res.artist = m2[2].trim(); res.firstLineIsTitle = true;
  } else if (single && base) {
    const fm = base.match(/^(.+?)\s+[-–—]\s+(.+)$/);
    if (fm) { res.title = fm[1].trim(); res.artist = fm[2].trim(); }
    else res.title = base;
    if (norm2(first) === norm2(res.title)) res.firstLineIsTitle = true;
  } else if (first.length <= 60 && !looksLikeChords(first)) {
    res.title = first; res.firstLineIsTitle = true;
  } else {
    res.title = base || 'Sin título';
  }
  return res;
}
const norm2 = s => (s || '').toLowerCase().replace(/[^a-z0-9áéíóúñü]+/g, '');

// ---------- Acordes ----------
const CHORD = /^\(?(?:[A-G]|Do|Re|Mi|Fa|Sol|La|Si)(?:#|b|♯|♭)?(?:m|maj|min|dim|aug|sus|add|M|º|°|\+)?\d*(?:(?:sus|add|maj|b|#)\d+)*(?:\/(?:[A-G]|Do|Re|Mi|Fa|Sol|La|Si)(?:#|b)?)?\)?$/;
export function looksLikeChords(line) {
  const toks = line.trim().split(/\s+/).filter(t => t && t !== '|' && t !== '-' && t !== 'x2' && !/^x\d$/i.test(t));
  if (!toks.length) return false;
  if (!toks.every(t => CHORD.test(t))) return false;
  return toks.length >= 2 || /[#\d\/]|^[A-G]m?$/.test(toks[0]);
}
export function hasChords(text) {
  let n = 0;
  for (const l of (text || '').split('\n')) if (looksLikeChords(l) && ++n >= 2) return true;
  return false;
}
