// Genera projects.json a partir de las carpetas dentro de /projects
// Uso: node scripts/build-manifest.mjs <carpeta-del-sitio>
//
// Estructura esperada:
//   projects/01-carbon-motives/01-foto.jpg, 02-foto.jpg, ...
//   projects/04-hyundai/01-portada.png, 51-exterior/01-foto.png, ...
// - Orden de proyectos = orden alfabético de carpetas (prefijo 01-, 02-...)
// - Dentro de un proyecto: primero los archivos de la carpeta y luego los de cada subcarpeta
//   (orden alfabético "natural": 2 antes que 10)
// - El primer archivo es la portada del portfolio (debe ser una imagen)
// - Se admiten imágenes (jpg, png, webp, avif, gif) y vídeos (mp4, webm)
// - Para cada imagen se guarda ancho/alto: la web usa eso para decidir el diseño
// - ORDEN MANUAL (opcional): un archivo order.txt dentro de la carpeta del proyecto, con un nombre de
//   archivo por línea (puede incluir subcarpeta: 51-exterior/01-foto.png). Lo listado va primero y en ese
//   orden (la primera línea es la portada); lo que no esté listado se añade al final. Líneas vacías o con # se ignoran.
//   Igual para los proyectos: projects/order.txt con los nombres de carpeta.
// - El título sale del nombre de la carpeta: "01-carbon-motives" -> "Carbon Motives"
import { readdirSync, readFileSync, writeFileSync, existsSync, openSync, readSync, closeSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] || '.';
const projectsDir = join(root, 'projects');
const IMG = /\.(jpe?g|png|webp|avif|gif)$/i;
const VID = /\.(mp4|webm)$/i;
const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

if (!existsSync(projectsDir)) {
  console.error(`No existe ${projectsDir}`);
  process.exit(1);
}

// Lee ancho/alto de PNG, JPEG, GIF y WebP leyendo solo la cabecera
function imageSize(path) {
  const fd = openSync(path, 'r');
  try {
    const head = Buffer.alloc(64);
    readSync(fd, head, 0, 64, 0);
    if (head.toString('latin1', 1, 4) === 'PNG') return { w: head.readUInt32BE(16), h: head.readUInt32BE(20) };
    if (head.toString('latin1', 0, 3) === 'GIF') return { w: head.readUInt16LE(6), h: head.readUInt16LE(8) };
    if (head.toString('latin1', 0, 4) === 'RIFF' && head.toString('latin1', 8, 12) === 'WEBP') {
      const t = head.toString('latin1', 12, 16);
      if (t === 'VP8X') return { w: 1 + head.readUIntLE(24, 3), h: 1 + head.readUIntLE(27, 3) };
      if (t === 'VP8 ') return { w: head.readUInt16LE(26) & 0x3fff, h: head.readUInt16LE(28) & 0x3fff };
      if (t === 'VP8L') { const b = head.readUInt32LE(21); return { w: (b & 0x3fff) + 1, h: ((b >> 14) & 0x3fff) + 1 }; }
    }
    if (head[0] === 0xff && head[1] === 0xd8) {
      const buf = readFileSync(path);
      let i = 2;
      while (i < buf.length) {
        if (buf[i] !== 0xff) { i++; continue; }
        const m = buf[i + 1];
        if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
        i += 2 + buf.readUInt16BE(i + 2);
      }
    }
  } finally { closeSync(fd); }
  return null; // formato sin cabecera conocida (p.ej. avif): la web lo trata como imagen ancha
}

function collect(dir, rel, relName = '') {
  const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) => collator.compare(a.name, b.name));
  const out = [];
  for (const e of entries.filter(e => e.isFile())) {
    const src = `${rel}/${encodeURIComponent(e.name)}`;
    if (IMG.test(e.name)) out.push({ type: 'image', src, name: relName + e.name, ...(imageSize(join(dir, e.name)) || {}) });
    else if (VID.test(e.name)) out.push({ type: 'video', src, name: relName + e.name });
  }
  for (const d of entries.filter(e => e.isDirectory())) {
    out.push(...collect(join(dir, d.name), `${rel}/${encodeURIComponent(d.name)}`, `${relName}${d.name}/`));
  }
  return out;
}

// Lee un order.txt (si existe) y devuelve la lista de nombres
function readOrder(file) {
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8').split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'));
}
// Pone primero lo listado (en ese orden) y después el resto en su orden por defecto
function applyOrder(list, order, key) {
  const rank = new Map(order.map((n, i) => [n, i]));
  const listed = list.filter(x => rank.has(key(x))).sort((a, b) => rank.get(key(a)) - rank.get(key(b)));
  const rest = list.filter(x => !rank.has(key(x)));
  return [...listed, ...rest];
}

const folderNames = applyOrder(
  readdirSync(projectsDir, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort(collator.compare),
  readOrder(join(projectsDir, 'order.txt')), n => n);

const projects = folderNames.map(name => ({ name }))
  .map(({ name: folder }) => {
    const items = applyOrder(collect(join(projectsDir, folder), `projects/${encodeURIComponent(folder)}`),
      readOrder(join(projectsDir, folder, 'order.txt')), it => it.name)
      .map(({ name, ...it }) => it);
    const clean = folder.replace(/^\d+[-_ ]*/, '');
    const title = clean.replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || folder;
    const slug = clean.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || folder;
    return { slug, title, items };
  })
  .filter(p => p.items.some(i => i.type === 'image'));

writeFileSync(join(root, 'projects.json'), JSON.stringify({ projects }, null, 2));
console.log(`projects.json: ${projects.length} proyectos, ${projects.reduce((n, p) => n + p.items.length, 0)} archivos`);
