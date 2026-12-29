const MAX = 2200;
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
const context = c => c.getContext('2d', { willReadFrequently: true });
const clamp01 = v => Math.max(0, Math.min(1, v));

export class LogoError extends Error {}

let pdfjs;
async function openPdf(data) {
  if (!pdfjs) {
    pdfjs = await import('./vendor/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('vendor/pdf.worker.min.mjs', import.meta.url).href;
  }
  const url = path => new URL(path, import.meta.url).href;
  return pdfjs.getDocument({ data, standardFontDataUrl: url('vendor/standard_fonts/'), wasmUrl: url('vendor/wasm/'), isEvalSupported: false }).promise;
}

async function renderPdfPage(page, scale, box) {
  const viewport = page.getViewport({ scale, offsetX: box ? -box.x : 0, offsetY: box ? -box.y : 0 });
  const target = box ? canvas(box.w, box.h) : canvas(viewport.width, viewport.height);
  await page.render({ canvas: target, canvasContext: context(target), viewport, background: 'rgba(0,0,0,0)' }).promise;
  return target;
}

export async function pdfPage(pdf, number) {
  const page = await pdf.getPage(number);
  const base = page.getViewport({ scale: 1 });
  const first = 1200 / Math.max(base.width, base.height);
  const draft = extract(await renderPdfPage(page, first));
  const { x, y, w, h } = draft.box;
  const zoom = Math.min(MAX / Math.max(w, h), 40);
  if (zoom <= 1) return draft;
  const pad = 2 * zoom;
  return extract(await renderPdfPage(page, first * zoom, { x: x * zoom - pad, y: y * zoom - pad, w: w * zoom + 2 * pad, h: h * zoom + 2 * pad }), draft.background);
}

async function rasterize(blob, size) {
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const w = size?.w || image.naturalWidth, h = size?.h || image.naturalHeight;
    const scale = size ? MAX / Math.max(w, h) : Math.min(1, MAX / Math.max(w, h));
    const target = canvas(w * scale, h * scale);
    context(target).drawImage(image, 0, 0, target.width, target.height);
    return target;
  } catch {
    throw new LogoError('Не получилось прочитать файл. Попробуйте PDF, SVG или PNG.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function readSvg(text) {
  const root = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement;
  if (root.nodeName !== 'svg') throw new LogoError('Файл SVG повреждён.');
  const view = (root.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
  const w = view[2] || parseFloat(root.getAttribute('width')) || 1000;
  const h = view[3] || parseFloat(root.getAttribute('height')) || 1000;
  const scale = MAX / Math.max(w, h);
  if (!(view[2] > 0)) root.setAttribute('viewBox', `0 0 ${w} ${h}`);
  root.setAttribute('width', w * scale);
  root.setAttribute('height', h * scale);
  return rasterize(new Blob([new XMLSerializer().serializeToString(root)], { type: 'image/svg+xml' }), { w, h });
}

export async function readLogo(blob) {
  if (blob.size > 40e6) throw new LogoError('Файл больше 40 МБ. Сохраните логотип отдельным файлом.');
  const data = new Uint8Array(await blob.arrayBuffer());
  const head = new TextDecoder().decode(data.slice(0, 1024));
  if (head.includes('%PDF-')) {
    let pdf;
    try {
      pdf = await openPdf(data);
    } catch (error) {
      throw new LogoError(error.name === 'PasswordException' ? 'PDF защищён паролем. Сохраните его без пароля.' : 'Не получилось открыть PDF.');
    }
    return { pdf, pages: pdf.numPages, logo: await firstPageWithLogo(pdf) };
  }
  if (head.startsWith('%!PS')) throw new LogoError('EPS и старые AI браузер не читает. Сохраните логотип в PDF или SVG.');
  if (/<svg[\s>]/i.test(new TextDecoder().decode(data.slice(0, 20000)))) return { pages: 1, logo: extract(await readSvg(new TextDecoder().decode(data))) };
  return { pages: 1, logo: extract(await rasterize(blob)) };
}

async function firstPageWithLogo(pdf) {
  for (let number = 1; ; number++) {
    try {
      return Object.assign(await pdfPage(pdf, number), { page: number });
    } catch (error) {
      if (number >= Math.min(pdf.numPages, 5)) throw error;
    }
  }
}

function cornerColor(px, w, h) {
  const points = [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]].map(([x, y]) => px.subarray((y * w + x) * 4, (y * w + x) * 4 + 4));
  if (points.some(p => p[3] < 250)) return null;
  const spread = [0, 1, 2].map(i => Math.max(...points.map(p => p[i])) - Math.min(...points.map(p => p[i])));
  return Math.max(...spread) < 26 ? [0, 1, 2].map(i => points.reduce((sum, p) => sum + p[i], 0) / 4) : null;
}

export function extract(source, knownBackground) {
  const w = source.width, h = source.height, ctx = context(source);
  const image = ctx.getImageData(0, 0, w, h), px = image.data;
  const background = knownBackground !== undefined ? knownBackground : cornerColor(px, w, h);
  const mask = new Uint8ClampedArray(w * h);
  if (background) {
    const [r, g, b] = background;
    let max = 0;
    for (let i = 0; i < px.length; i += 4) max = Math.max(max, Math.abs(px[i] - r), Math.abs(px[i + 1] - g), Math.abs(px[i + 2] - b));
    const top = Math.max(30, Math.min(110, max * 0.7));
    for (let i = 0; i < px.length; i += 4) {
      const distance = Math.max(Math.abs(px[i] - r), Math.abs(px[i + 1] - g), Math.abs(px[i + 2] - b));
      mask[i / 4] = 255 * clamp01((distance - 14) / (top - 14)) * px[i + 3] / 255;
    }
  } else {
    let white = 0, inked = 0;
    for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 200) Math.min(px[i], px[i + 1], px[i + 2]) > 235 ? white++ : inked++;
    const cutWhite = inked > (white + inked) * 0.03;
    for (let i = 0; i < px.length; i += 4) {
      const lightness = Math.min(px[i], px[i + 1], px[i + 2]);
      mask[i / 4] = px[i + 3] * (cutWhite ? 1 - clamp01((lightness - 200) / 45) : 1);
    }
  }
  let x0 = w, y0 = h, x1 = -1, y1 = -1, covered = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[y * w + x] > 40) {
    covered++;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  if (covered < 12) throw new LogoError('На странице не нашёлся логотип.');
  const box = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  const shape = canvas(box.w, box.h), color = canvas(box.w, box.h);
  const a = context(shape).createImageData(box.w, box.h), c = context(color).createImageData(box.w, box.h);
  for (let y = 0; y < box.h; y++) for (let x = 0; x < box.w; x++) {
    const from = (y + y0) * w + x + x0, to = (y * box.w + x) * 4;
    a.data[to + 3] = mask[from];
    for (let i = 0; i < 3; i++) c.data[to + i] = px[from * 4 + i];
    c.data[to + 3] = background ? mask[from] : px[from * 4 + 3];
  }
  context(shape).putImageData(a, 0, 0);
  context(color).putImageData(c, 0, 0);
  return { shape, color, w: box.w, h: box.h, box, background, solid: covered / (box.w * box.h) > 0.93 };
}

export function cut(logo, x, y, w, h) {
  const shape = canvas(w, h), color = canvas(w, h);
  context(shape).drawImage(logo.shape, -x, -y);
  context(color).drawImage(logo.color, -x, -y);
  const tight = extract(shape, null), { box } = tight, crop = canvas(box.w, box.h);
  context(crop).drawImage(color, -box.x, -box.y);
  return { ...tight, color: crop };
}

export function sampleLogo() {
  const c = canvas(1600, 420), x = context(c);
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.font = '700 200px "Helvetica Neue", Arial, sans-serif';
  x.fillText('ВАШ ЛОГОТИП', 800, 210, 1560);
  return extract(c);
}

export async function readSheet(blob, w, h) {
  if (blob.size > 60e6) throw new LogoError('Файл больше 60 МБ. Сохраните его без лишних картинок.');
  const data = new Uint8Array(await blob.arrayBuffer());
  const text = new TextDecoder().decode(data.slice(0, 20000));
  const sheet = canvas(w * 1.5, h * 1.5), ctx = context(sheet);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, sheet.width, sheet.height);
  const check = (width, height, exact) => {
    const same = Math.abs(width / height / (w / h) - 1) < 0.01 && (!exact || Math.abs(width / w - 1) < 0.02);
    const mm = v => Math.round(v * 25.4 / 72);
    if (!same) throw new LogoError(exact ? `Другой размер листа: ${mm(width)} × ${mm(height)} мм. Нужен ${mm(w)} × ${mm(h)} мм, как в нашем макете.` : 'Другие пропорции листа. Рисуйте поверх нашего макета, не меняя его размер.');
  };
  if (text.slice(0, 1024).includes('%PDF-')) {
    let pdf;
    try {
      pdf = await openPdf(data);
    } catch {
      throw new LogoError('Не получилось открыть файл. В Illustrator сохраните его с галочкой «Создать PDF-совместимый файл».');
    }
    try {
      const page = await pdf.getPage(1), size = page.getViewport({ scale: 1 });
      check(size.width, size.height, true);
      await page.render({ canvas: sheet, canvasContext: ctx, viewport: page.getViewport({ scale: sheet.width / size.width }), background: '#fff' }).promise;
    } finally {
      pdf.loadingTask.destroy();
    }
    return sheet;
  }
  if (text.startsWith('%!PS')) throw new LogoError('EPS браузер не читает. Сохраните макет в AI, PDF или SVG.');
  const image = new Image();
  let source = blob;
  if (/<svg[\s>]/i.test(text)) {
    const root = new DOMParser().parseFromString(new TextDecoder().decode(data), 'image/svg+xml').documentElement;
    if (root.nodeName !== 'svg') throw new LogoError('Файл SVG повреждён.');
    const view = (root.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
    check(view[2] || parseFloat(root.getAttribute('width')), view[3] || parseFloat(root.getAttribute('height')));
    root.setAttribute('width', sheet.width);
    root.setAttribute('height', sheet.height);
    source = new Blob([new XMLSerializer().serializeToString(root)], { type: 'image/svg+xml' });
  }
  const url = URL.createObjectURL(source);
  try {
    image.src = url;
    await image.decode();
  } catch {
    throw new LogoError('Не получилось прочитать файл. Подойдёт AI, PDF, SVG или PNG.');
  } finally {
    URL.revokeObjectURL(url);
  }
  check(image.naturalWidth, image.naturalHeight);
  ctx.drawImage(image, 0, 0, sheet.width, sheet.height);
  return sheet;
}
