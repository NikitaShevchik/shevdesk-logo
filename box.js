import { readLogo, readSheet, LogoError } from './logo.js';

const SHEET = [2292, 1636];
const X = [249.844, 306.539, 476.617, 590, 1780.555, 1964.805], Y = [187.332, 229.852, 513.316, 796.781, 1080.246, 1363.711];
const LONG = X[4] - X[3], SIDE = Y[2] - Y[1], CM = 28.3465;
const PANELS = {
  front: { name: 'Перед', x: X[3], y: Y[3], w: LONG, h: SIDE, turn: [0.42, 0.3] },
  top: { name: 'Верх', x: X[3], y: Y[2], w: LONG, h: SIDE, turn: [0.42, 0.95] },
  back: { name: 'Зад', x: X[3], y: Y[1], w: LONG, h: SIDE, flip: true, turn: [Math.PI + 0.42, 0.3] },
  bottom: { name: 'Низ', x: X[3], y: Y[4], w: LONG, h: SIDE, turn: [0.42, -0.95] },
  end: { name: 'Торец', x: X[1], y: Y[3], w: SIDE, h: SIDE, turn: [1.15, 0.3] },
};
const FLAPS = {
  front: [[X[4], Y[3], X[5], Y[4]]],
  top: [[X[2], Y[2], X[3], Y[3]], [X[4], Y[2], X[5], Y[3]]],
  back: [[X[3], Y[0], X[4], Y[1]], [X[4], Y[1], X[5], Y[2]]],
  bottom: [[X[2], Y[4], X[3], Y[5]], [X[4], Y[4], X[5], Y[5]]],
  end: [[X[0], Y[3], X[1], Y[4]]],
};
const BLACK = '#0f0b0b', INSET = 1.6;
const FONTS = { Comfortaa: 'Comfortaa', Arial: 'Arial, sans-serif', Georgia: 'Georgia, serif', Impact: 'Impact, "Arial Narrow", sans-serif' };
const COLORS = ['#0f0b0b', '#ffffff', '#c9a274', '#c94700', '#f4c542', '#1f7a4d', '#1f4e9c', '#d94f7a'];

const make = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dark = hex => parseInt(hex.slice(1, 3), 16) * 0.3 + parseInt(hex.slice(3, 5), 16) * 0.59 + parseInt(hex.slice(5, 7), 16) * 0.11 < 130;

const HTML = `<main id="boxMain" hidden><div id="box3d"><canvas id="cube" tabindex="0" aria-label="Коробка в 3D. Крутите мышкой, пальцем или стрелками"></canvas><p id="cubeNote" class="note" role="status">Загружаю 3D…</p></div><div id="flatBox"><div id="flatBar"><div id="sides" role="group" aria-label="Сторона коробки"></div><button data-add="undo" aria-label="Отменить" title="Отменить"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 4.5 4 9l4.5 4.5M4 9h10a5.5 5.5 0 0 1 0 11h-3"/></svg></button><button data-add="redo" aria-label="Вернуть" title="Вернуть"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="transform:scaleX(-1)"><path d="M8.5 4.5 4 9l4.5 4.5M4 9h10a5.5 5.5 0 0 1 0 11h-3"/></svg></button></div><canvas id="flat" tabindex="0" aria-label="Сторона коробки. Двигайте текст и картинки"></canvas></div></main>
<aside id="boxAside" hidden><h1>Коробка под коврик</h1><p class="sub">42 × 10 × 10 см, тираж от 500 штук</p>
<section class="key"><h2><b>1</b>Скачайте нашу развёртку</h2><p class="note">Это готовый образец в масштабе 1:1. Рисуйте дизайн поверх него, контур и размер листа не меняйте.</p><a class="act main" data-tpl href="template/shevdesk-korobka.ai" download>Скачать развёртку .ai</a><a class="link" data-tpl href="template/shevdesk-korobka.svg" download>Нужен .svg</a></section>
<section><h2><b>2</b>Загрузите дизайн и проверьте</h2><button class="act" data-add="sheet">Загрузить готовый макет</button><p class="note" id="boxMsg" role="status">AI, PDF, SVG или PNG. Коробка сразу соберётся в 3D.</p></section>
<section><h2><b>3</b>Или набросайте прямо здесь</h2><p class="note" id="sideName"></p><div class="btns first"><button data-add="logo">Логотип</button><button data-add="text">Текст</button><button data-add="image">Картинка</button><button data-add="draw" aria-pressed="false">Кисть</button></div><div id="item"></div><h3>Фон стороны</h3><div class="dots" id="fill"></div><div class="btns"><button data-add="all">Такой фон везде</button></div><h3>Начать с</h3><div class="btns first"><button data-add="ours">Наш дизайн</button><button data-add="blank">Чистая коробка</button></div></section>
<section><h2><b>4</b>Сохраните себе</h2><button class="act" data-add="shot">Картинка 3D</button><button class="act" data-add="save">Развёртка с дизайном, PNG</button><p class="note">Это примерка: к нам файлы отсюда не попадают. Сохраните макет, мы попросим его, когда будем обсуждать заказ.</p></section>
<input type="file" id="boxFile" accept=".pdf,.ai,.svg,.png,.jpg,.jpeg,.webp" hidden></aside>`;

export function createBox({ getLogo, tell, saveImage }) {
  document.querySelector('aside').insertAdjacentHTML('afterend', HTML);
  const $ = q => document.querySelector(q);
  const flat = $('#flat'), cube = $('#cube');
  let sheet = null, sheetName = '', art = {}, fill = {}, items = [], panel = 'front', sel = null, brush = null, pen = { color: '#c94700', w: 8 };
  let ours = null, fileFor = '', view, scene3d, used = false, opened = false, edited = false;
  const past = [], future = [];
  const state = () => ({ sheet, sheetName, art: { ...art }, fill: { ...fill }, items: items.map(i => ({ ...i })), panel });
  const history = () => { $('[data-add=undo]').disabled = !past.length; $('[data-add=redo]').disabled = !future.length; };
  function travel(from, to) {
    const next = from.pop();
    if (!next) return;
    to.push({ ...state(), panel: next.panel });
    ({ sheet, sheetName, art, fill, items } = next);
    const moved = next.panel !== panel;
    panel = next.panel;
    sel = null;
    all();
    if (moved) scene3d?.look(PANELS[panel].turn);
  }

  const setAll = (target, value) => Object.keys(PANELS).forEach(k => { target[k] = value; });
  const remember = () => {
    past.push(state());
    future.length = 0;
    if (past.length > 60) past.shift();
    history();
    used = true;
    if (!edited) { edited = true; tell('box_edit'); }
  };
  const say = (text, bad) => { $('#boxMsg').textContent = text; $('#boxMsg').classList.toggle('err', !!bad); };

  const measure = make(1, 1).getContext('2d');
  const font = i => `700 100px ${FONTS[i.font]}`;
  function size(i) {
    if (i.type === 'image') return [i.src.width, i.src.height];
    if (i.type === 'path') return [i.w0, i.h0];
    measure.font = font(i);
    const lines = i.text.split('\n');
    return [Math.max(20, ...lines.map(l => measure.measureText(l).width)), lines.length * 118];
  }
  const tints = new WeakMap();
  function tinted(i) {
    if (!i.color) return i.src;
    const known = tints.get(i.src) || {};
    if (!known[i.color]) {
      const c = make(i.src.width, i.src.height), x = c.getContext('2d');
      x.drawImage(i.src, 0, 0);
      x.globalCompositeOperation = 'source-in';
      x.fillStyle = i.color;
      x.fillRect(0, 0, c.width, c.height);
      known[i.color] = c;
      tints.set(i.src, known);
    }
    return known[i.color];
  }
  function drawItem(c, i) {
    const [w, h] = size(i);
    c.save();
    c.translate(i.x, i.y);
    c.rotate(i.rot * Math.PI / 180);
    c.scale(i.k, i.k);
    if (i.type === 'image') {
      c.imageSmoothingQuality = 'high';
      c.drawImage(tinted(i), -w / 2, -h / 2, w, h);
    } else if (i.type === 'text') {
      c.font = font(i);
      c.fillStyle = i.color;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      i.text.split('\n').forEach((l, n) => c.fillText(l, 0, -h / 2 + 118 * (n + 0.5)));
    } else {
      c.strokeStyle = c.fillStyle = i.color;
      c.lineWidth = i.line;
      c.lineCap = c.lineJoin = 'round';
      c.beginPath();
      const p = i.points;
      if (p.length < 2) {
        c.arc(p[0][0], p[0][1], i.line / 2, 0, 7);
        c.fill();
      } else {
        c.moveTo(...p[0]);
        for (let n = 1; n < p.length - 1; n++) c.quadraticCurveTo(p[n][0], p[n][1], (p[n][0] + p[n + 1][0]) / 2, (p[n][1] + p[n + 1][1]) / 2);
        c.lineTo(...p.at(-1));
        c.stroke();
      }
    }
    c.restore();
  }
  function drawPanel(c, k) {
    const p = PANELS[k];
    c.save();
    c.beginPath();
    c.rect(0, 0, p.w, p.h);
    c.clip();
    c.fillStyle = fill[k];
    c.fillRect(0, 0, p.w, p.h);
    if (sheet && art[k]) {
      const s = sheet.width / SHEET[0];
      c.save();
      if (p.flip) { c.translate(p.w, p.h); c.rotate(Math.PI); }
      c.imageSmoothingQuality = 'high';
      c.drawImage(sheet, (p.x + INSET) * s, (p.y + INSET) * s, (p.w - 2 * INSET) * s, (p.h - 2 * INSET) * s, 0, 0, p.w, p.h);
      c.restore();
    }
    for (const i of items) if (i.panel === k) drawItem(c, i);
    c.restore();
  }

  function fit(canvas) {
    const d = Math.min(devicePixelRatio || 1, 3), w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
    const c = canvas.getContext('2d');
    c.setTransform(d, 0, 0, d, 0, 0);
    c.clearRect(0, 0, w, h);
    return [c, w, h];
  }
  function drawFlat() {
    const [c, w, h] = fit(flat), p = PANELS[panel], m = w < 560 ? 12 : 26;
    const s = Math.min((w - 2 * m) / p.w, (h - 2 * m) / p.h);
    if (!(s > 0)) return;
    view = { s, x: (w - p.w * s) / 2, y: (h - p.h * s) / 2 };
    c.save();
    c.shadowColor = 'rgba(40,30,20,.35)';
    c.shadowBlur = 14;
    c.shadowOffsetY = 3;
    c.fillStyle = fill[panel];
    c.fillRect(view.x, view.y, p.w * s, p.h * s);
    c.restore();
    c.save();
    c.translate(view.x, view.y);
    c.scale(s, s);
    drawPanel(c, panel);
    c.restore();
    if (!sel) return;
    const [iw, ih] = size(sel);
    c.save();
    c.translate(view.x + sel.x * s, view.y + sel.y * s);
    c.rotate(sel.rot * Math.PI / 180);
    const a = iw * sel.k * s / 2 + 5, b = ih * sel.k * s / 2 + 5;
    c.strokeStyle = '#e8590c';
    c.lineWidth = 1.5;
    c.setLineDash([5, 4]);
    c.strokeRect(-a, -b, 2 * a, 2 * b);
    c.setLineDash([]);
    c.fillStyle = '#e8590c';
    c.strokeStyle = '#fff';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(a, b, 8, 0, 7);
    c.fill();
    c.stroke();
    c.restore();
  }

  let frame;
  const paint = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => { drawFlat(); scene3d?.textures(); }); };

  function sides() {
    $('#sides').innerHTML = Object.entries(PANELS).map(([k, p]) => `<button data-side="${k}" class="${k === panel ? 'on' : ''}" aria-pressed="${k === panel}">${p.name}</button>`).join('');
    $('#sideName').textContent = `Сейчас открыта сторона «${PANELS[panel].name}».`;
  }
  const dots = (current, name) => COLORS.map(v => `<button data-${name}="${v}" style="background:${v}" class="${v === current ? 'on' : ''}" aria-label="Цвет ${v}"></button>`).join('') + `<label class="any" aria-label="Другой цвет"><input type="color" data-${name}="any" value="${current || '#c94700'}"></label>`;
  const fills = () => { $('#fill').innerHTML = dots(sheet && art[panel] ? '' : fill[panel], 'fill'); };
  function controls() {
    const box = $('#item');
    if (brush) {
      box.innerHTML = `<p class="note">Рисуйте прямо на стороне коробки.</p><div class="dots">${dots(pen.color, 'pen')}</div><label style="margin-top:10px">Толщина<input type="range" id="penW" min="2" max="60" value="${pen.w}"></label>`;
      return;
    }
    if (!sel) { box.innerHTML = '<p class="note">Добавленное двигайте на картинке стороны. За оранжевую точку меняется размер.</p>'; return; }
    box.innerHTML = `${sel.type === 'text' ? `<textarea id="txt" rows="2" aria-label="Текст">${sel.text.replace(/[&<]/g, v => (v === '&' ? '&amp;' : '&lt;'))}</textarea><select id="font" aria-label="Шрифт">${Object.keys(FONTS).map(f => `<option${f === sel.font ? ' selected' : ''}>${f}</option>`).join('')}</select>` : ''}
      <div class="dots">${sel.type === 'image' ? `<button data-ink="" class="ink ${sel.color ? '' : 'on'}">Как в файле</button>` : ''}${dots(sel.color, 'ink')}</div>
      <label style="margin-top:10px">Поворот<input type="range" id="turn" min="-180" max="180" step="5" value="${sel.rot}"></label>
      <div class="btns"><button data-do="center">По центру</button><button data-do="copy">Копия на торец</button><button data-do="delete">Удалить</button></div>`;
  }
  const all = () => { sides(); fills(); controls(); history(); paint(); };

  function select(k, turn = true) {
    panel = k;
    sel = null;
    all();
    if (turn) scene3d?.look(PANELS[k].turn);
  }
  function add(item, share) {
    const p = PANELS[panel], [w, h] = size({ ...item, k: 1 });
    const placed = { panel, x: p.w / 2, y: p.h / 2, rot: 0, k: Math.min(p.w * share / w, p.h * 0.55 / h), ...item };
    items.push(placed);
    sel = placed;
    brush = null;
    toggleBrush();
    all();
  }
  const ink = () => (sheet && art[panel] ? '#ffffff' : dark(fill[panel]) ? '#ffffff' : BLACK);
  function average(src) {
    const c = make(24, 24), x = c.getContext('2d');
    x.drawImage(src, 0, 0, 24, 24);
    const d = x.getImageData(0, 0, 24, 24).data;
    let a = 0, l = 0;
    for (let i = 0; i < d.length; i += 4) { a += d[i + 3]; l += d[i + 3] * (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11); }
    return a ? l / a : 0;
  }
  const readable = (src, background) => (Math.abs(average(src) - (dark(background) ? 15 : 245)) > 95 ? null : dark(background) ? '#ffffff' : BLACK);
  const logoItem = on => { const src = getLogo().logo.color; return { type: 'image', src, color: readable(src, on), logo: true }; };

  function blank(color) {
    sheet = null;
    sheetName = '';
    setAll(art, false);
    setAll(fill, color);
    items = [];
    sel = null;
  }
  async function showOurs(first) {
    if (!ours) {
      const image = new Image();
      image.src = new URL('assets/box.webp', import.meta.url).href;
      await image.decode();
      ours = image;
    }
    if (first && (used || turnId)) return;
    items = [];
    sel = null;
    sheet = ours;
    sheetName = 'дизайн Shev Desk';
    setAll(art, true);
    setAll(fill, BLACK);
  }
  function branded() {
    blank(BLACK);
    for (const [k, share] of [['front', 0.6], ['back', 0.6], ['top', 0.3], ['end', 0.7]]) { panel = k; add(logoItem(BLACK), share); }
    panel = 'front';
    sel = null;
  }

  function outside(canvas) {
    const w = 573, h = 409, c = make(w, h), x = c.getContext('2d'), s = w / SHEET[0];
    x.drawImage(canvas, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, inside = new Uint8Array(w * h);
    for (const r of [...Object.values(PANELS).map(p => [p.x, p.y, p.x + p.w, p.y + p.h]), ...Object.values(FLAPS).flat()]) {
      for (let y = Math.floor((r[1] - 10) * s); y < (r[3] + 10) * s; y++) for (let q = Math.floor((r[0] - 10) * s); q < (r[2] + 10) * s; q++) inside[y * w + q] = 1;
    }
    for (const p of Object.values(PANELS)) {
      for (let y = Math.ceil((p.y + 10) * s); y < (p.y + p.h - 10) * s; y++) for (let q = Math.ceil((p.x + 10) * s); q < (p.x + p.w - 10) * s; q++) inside[y * w + q] = 2;
    }
    let out = 0, outInk = 0, inn = 0, inInk = 0;
    for (let i = 0; i < inside.length; i++) {
      const inked = Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) < 235;
      if (inside[i] === 2) { inn++; inInk += inked; } else if (!inside[i]) { out++; outInk += inked; }
    }
    return { out: outInk / out, inn: inInk / inn };
  }
  let turnId = 0;
  async function loadSheet(file) {
    const my = ++turnId;
    say('Собираю коробку…');
    try {
      const next = await readSheet(file, ...SHEET);
      if (my !== turnId) return;
      const ink = outside(next);
      remember();
      items = [];
      sel = null;
      sheet = next;
      sheetName = file.name || 'макет';
      setAll(art, true);
      setAll(fill, '#ffffff');
      brush = null;
      toggleBrush();
      all();
      scene3d?.look(PANELS[panel].turn);
      say(ink.inn < 0.001 ? 'Внутри контура пусто. Проверьте, что рисунок попал на развёртку.' : ink.out > 0.03 ? 'Готово. Часть рисунка вышла за контур, она обрежется.' : 'Готово, крутите коробку. Сверху можно добавить текст и картинки.', ink.inn < 0.001);
      tell('box_upload');
    } catch (error) {
      if (my === turnId) { say(error instanceof LogoError ? error.message : 'Не получилось открыть файл.', true); tell('box_error'); }
      if (!(error instanceof LogoError)) console.error(error);
    }
  }
  async function loadImage(file) {
    const my = ++turnId;
    say('Читаю картинку…');
    try {
      const read = await readLogo(file);
      read.pdf?.loadingTask.destroy();
      if (my !== turnId) return;
      remember();
      add({ type: 'image', src: read.logo.color, color: null }, 0.5);
      say('Картинка на коробке. Двигайте её на стороне.');
    } catch (error) {
      if (my === turnId) say(error instanceof LogoError ? error.message : 'Не получилось открыть картинку.', true);
    }
  }

  function toggleBrush() {
    const b = $('[data-add=draw]');
    b.classList.toggle('on', !!brush);
    b.setAttribute('aria-pressed', !!brush);
    flat.style.touchAction = brush ? 'none' : 'pan-y';
    flat.style.cursor = brush ? 'crosshair' : 'default';
  }
  function layout() {
    const s = 1.6, c = make(SHEET[0] * s, SHEET[1] * s), x = c.getContext('2d');
    x.fillStyle = '#fff';
    x.fillRect(0, 0, c.width, c.height);
    x.scale(s, s);
    for (const [k, p] of Object.entries(PANELS)) {
      for (const [x0, y0, x1, y1] of FLAPS[k]) {
        x.fillStyle = fill[k];
        x.fillRect(x0, y0, x1 - x0, y1 - y0);
        if (sheet && art[k]) { const q = sheet.width / SHEET[0]; x.drawImage(sheet, x0 * q, y0 * q, (x1 - x0) * q, (y1 - y0) * q, x0, y0, x1 - x0, y1 - y0); }
      }
      x.save();
      x.translate(p.x, p.y);
      if (p.flip) { x.translate(p.w, p.h); x.rotate(Math.PI); }
      drawPanel(x, k);
      x.restore();
    }
    x.strokeStyle = '#8d8a88';
    x.lineWidth = 0.75;
    for (const [k, p] of Object.entries(PANELS)) { x.strokeRect(p.x, p.y, p.w, p.h); for (const [x0, y0, x1, y1] of FLAPS[k]) x.strokeRect(x0, y0, x1 - x0, y1 - y0); }
    return c;
  }

  const actions = {
    logo() { remember(); add(logoItem(sheet && art[panel] ? BLACK : fill[panel]), 0.5); },
    text() { remember(); add({ type: 'text', text: 'Ваш текст', font: 'Comfortaa', color: ink() }, 0.4); $('#txt')?.select(); },
    image() { fileFor = 'image'; $('#boxFile').click(); },
    sheet() { fileFor = 'sheet'; $('#boxFile').click(); },
    draw() { brush = brush ? null : []; sel = null; toggleBrush(); controls(); paint(); },
    undo() { travel(past, future); },
    redo() { travel(future, past); },
    all() { remember(); const color = fill[panel]; setAll(fill, color); setAll(art, false); all(); },
    async ours() { remember(); await showOurs(); all(); },
    blank() { remember(); blank('#ffffff'); all(); },
    async shot() { tell('box_save'); if (scene3d) saveImage(await scene3d.picture(), 'Коробка в 3D.png'); },
    save() { tell('box_save'); saveImage(layout(), 'Развёртка коробки.png'); },
  };
  const press = ev => {
    const t = ev.target.closest('button,a');
    if (!t) return;
    const d = t.dataset;
    if ('tpl' in d) tell('box_template');
    if (d.add) actions[d.add]();
    if (d.side) select(d.side);
    if (d.fill && d.fill !== 'any') { remember(); fill[panel] = d.fill; art[panel] = false; fills(); paint(); }
    if (d.pen && d.pen !== 'any') { pen.color = d.pen; controls(); }
    if ('ink' in d && d.ink !== 'any' && sel) { remember(); sel.color = d.ink || null; controls(); paint(); }
    if (d.do && sel) {
      remember();
      if (d.do === 'center') Object.assign(sel, { x: PANELS[panel].w / 2, y: PANELS[panel].h / 2 });
      if (d.do === 'delete') { items.splice(items.indexOf(sel), 1); sel = null; controls(); }
      if (d.do === 'copy') {
        const { x, y, k, panel: from, ...rest } = sel;
        panel = from === 'end' ? 'front' : 'end';
        add(rest, 0.7);
        scene3d?.look(PANELS[panel].turn);
      }
      paint();
    }
  };
  $('#boxAside').addEventListener('click', press);
  $('#flatBar').addEventListener('click', press);
  let typing = null;
  $('#boxAside').addEventListener('input', ev => {
    const t = ev.target, d = t.dataset;
    if (typing !== t && t.id !== 'penW' && d.pen !== 'any') { remember(); typing = t; }
    if (t.id === 'txt' && sel) sel.text = t.value || ' ';
    if (t.id === 'turn' && sel) sel.rot = Math.abs(t.value % 90) < 6 && t.value % 90 ? Math.round(t.value / 90) * 90 : +t.value;
    if (t.id === 'penW') pen.w = +t.value;
    if (d.fill === 'any') { fill[panel] = t.value; art[panel] = false; }
    if (d.pen === 'any') pen.color = t.value;
    if (d.ink === 'any' && sel) sel.color = t.value;
    paint();
  });
  $('#boxAside').addEventListener('change', ev => {
    typing = null;
    if (ev.target.id === 'font' && sel) { sel.font = ev.target.value; paint(); }
  });
  $('#boxFile').onchange = ev => {
    const f = ev.target.files[0];
    ev.target.value = '';
    if (f) (fileFor === 'image' ? loadImage : loadSheet)(f);
  };

  const at = ev => { const r = flat.getBoundingClientRect(); return [(ev.clientX - r.left - view.x) / view.s, (ev.clientY - r.top - view.y) / view.s]; };
  const local = (i, x, y) => { const a = -i.rot * Math.PI / 180, dx = x - i.x, dy = y - i.y; return [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)]; };
  const onHandle = (x, y) => { if (!sel) return false; const [w, h] = size(sel), [a, b] = local(sel, x, y); return Math.hypot(a - w * sel.k / 2 - 5 / view.s, b - h * sel.k / 2 - 5 / view.s) < 20 / view.s; };
  const under = (x, y) => [...items].reverse().find(i => { if (i.panel !== panel) return false; const [w, h] = size(i), [a, b] = local(i, x, y), p = 8 / view.s; return Math.abs(a) < w * i.k / 2 + p && Math.abs(b) < h * i.k / 2 + p; });
  let drag = null;
  flat.addEventListener('touchstart', ev => { const p = at(ev.touches[0]); if (brush || onHandle(...p) || under(...p)) ev.preventDefault(); }, { passive: false });
  flat.onpointerdown = ev => {
    const [x, y] = at(ev);
    flat.setPointerCapture(ev.pointerId);
    if (brush) {
      remember();
      const item = { panel, type: 'path', x: 0, y: 0, rot: 0, k: 1, color: pen.color, line: pen.w, points: [[x, y]], w0: 0, h0: 0 };
      items.push(item);
      drag = { draw: item };
    } else if (onHandle(x, y)) {
      remember();
      drag = { scale: Math.hypot(x - sel.x, y - sel.y) / sel.k };
    } else {
      const next = under(x, y);
      if (next !== sel) { sel = next || null; controls(); }
      if (sel) drag = { dx: sel.x - x, dy: sel.y - y, from: [x, y] };
    }
    paint();
  };
  flat.onpointermove = ev => {
    const [x, y] = at(ev);
    if (!drag) { if (!brush) flat.style.cursor = onHandle(x, y) ? 'nwse-resize' : under(x, y) ? 'move' : 'default'; return; }
    const p = PANELS[panel];
    if (drag.draw) drag.draw.points.push([x, y]);
    else if (drag.scale) { const [w, h] = size(sel); sel.k = clamp(Math.hypot(x - sel.x, y - sel.y) / drag.scale, 14 / Math.max(w, h), 2400 / Math.max(w, h)); }
    else {
      if (drag.from) { if (Math.hypot(x - drag.from[0], y - drag.from[1]) < 3 / view.s) return; remember(); drag.from = null; }
      sel.x = clamp(x + drag.dx, 0, p.w);
      sel.y = clamp(y + drag.dy, 0, p.h);
      if (Math.abs(sel.x - p.w / 2) < 5 / view.s) sel.x = p.w / 2;
      if (Math.abs(sel.y - p.h / 2) < 5 / view.s) sel.y = p.h / 2;
    }
    paint();
  };
  flat.onpointerup = flat.onpointercancel = () => {
    if (sel && innerWidth > 820) $('#item').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    if (drag?.draw) {
      const i = drag.draw, xs = i.points.map(p => p[0]), ys = i.points.map(p => p[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      i.x = (x0 + x1) / 2;
      i.y = (y0 + y1) / 2;
      i.w0 = x1 - x0 + i.line;
      i.h0 = y1 - y0 + i.line;
      i.points = i.points.map(p => [p[0] - i.x, p[1] - i.y]);
    }
    drag = null;
    paint();
  };
  flat.onkeydown = ev => {
    if (ev.metaKey || ev.ctrlKey) return;
    if (!sel) return;
    const step = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[ev.key];
    if (step) { remember(); sel.x += step[0]; sel.y += step[1]; paint(); ev.preventDefault(); }
    if (ev.key === 'Delete' || ev.key === 'Backspace') { remember(); items.splice(items.indexOf(sel), 1); sel = null; controls(); paint(); ev.preventDefault(); }
  };

  addEventListener('keydown', ev => {
    if (!flat.clientWidth || !(ev.metaKey || ev.ctrlKey) || /TEXTAREA|SELECT/.test(ev.target.tagName) || ev.code !== 'KeyZ') return;
    actions[ev.shiftKey ? 'redo' : 'undo']();
    ev.preventDefault();
  });

  async function start3d() {
    const [T, { RoundedBoxGeometry }] = await Promise.all([import('./vendor/three.module.min.js'), import('./vendor/RoundedBoxGeometry.js')]);
    const renderer = new T.WebGLRenderer({ canvas: cube, antialias: true, alpha: true });
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(26, 1, 1, 600);
    scene.add(new T.HemisphereLight(0xffffff, 0xd8d0c4, 2.2));
    const key = new T.DirectionalLight(0xffffff, 1.7), rim = new T.DirectionalLight(0xffffff, 0.8);
    key.position.set(-30, 50, 60);
    rim.position.set(60, 10, 30);
    scene.add(key, rim);
    const faces = ['right', 'end', 'top', 'bottom', 'front', 'back'].map(k => {
      const square = k === 'end' || k === 'right', c = make(square ? 512 : 2048, square ? 512 : 488), map = new T.CanvasTexture(c);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 8;
      return { k, c, map, material: new T.MeshStandardMaterial({ map, roughness: 0.55 }) };
    });
    const mesh = new T.Mesh(new RoundedBoxGeometry(LONG / CM, SIDE / CM, SIDE / CM, 4, 0.12), faces.map(f => f.material));
    scene.add(mesh);
    let yaw = 0.42, pitch = 0.3, goal = null, idle = !matchMedia('(prefers-reduced-motion:reduce)').matches, last = 0, grab = null, dirty = true;
    function resize() {
      const w = cube.clientWidth, h = cube.clientHeight;
      if (!w || !h) return;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const half = Math.tan(13 * Math.PI / 180);
      camera.position.z = Math.max(23.5 / (half * camera.aspect), 15 / half) + 8;
      camera.updateProjectionMatrix();
      dirty = true;
    }
    function draw() {
      mesh.rotation.set(pitch, yaw, 0);
      renderer.render(scene, camera);
      dirty = false;
    }
    function loop(now) {
      requestAnimationFrame(loop);
      if (!cube.clientWidth) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (goal) {
        const step = 1 - Math.exp(-dt * 7);
        yaw += (goal[0] - yaw) * step;
        pitch += (goal[1] - pitch) * step;
        dirty = true;
        if (Math.abs(goal[0] - yaw) + Math.abs(goal[1] - pitch) < 0.002) goal = null;
      } else if (idle && !grab) { yaw += dt * 0.35; dirty = true; }
      if (dirty) draw();
    }
    const ray = new T.Raycaster();
    let tap = null;
    cube.onpointerdown = ev => { grab = [ev.clientX, ev.clientY]; tap = grab; idle = false; goal = null; cube.setPointerCapture(ev.pointerId); };
    cube.onpointermove = ev => {
      if (!grab) return;
      yaw += (ev.clientX - grab[0]) * 0.009;
      pitch = clamp(pitch + (ev.clientY - grab[1]) * 0.009, -1.45, 1.45);
      grab = [ev.clientX, ev.clientY];
      dirty = true;
    };
    cube.onpointercancel = () => { grab = null; };
    cube.onpointerup = ev => {
      grab = null;
      if (!tap || Math.hypot(ev.clientX - tap[0], ev.clientY - tap[1]) > 6) return;
      const box = cube.getBoundingClientRect();
      ray.setFromCamera(new T.Vector2((ev.clientX - box.left) / box.width * 2 - 1, 1 - (ev.clientY - box.top) / box.height * 2), camera);
      const hit = ray.intersectObject(mesh)[0], side = hit && faces[hit.face.materialIndex].k;
      if (PANELS[side] && side !== panel) select(side);
    };
    cube.onkeydown = ev => {
      const step = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[ev.key];
      if (step) { idle = false; goal = null; yaw += step[0]; pitch = clamp(pitch + step[1], -1.45, 1.45); dirty = true; ev.preventDefault(); }
    };
    scene3d = {
      resize,
      look([y, p]) { idle = false; const turn = Math.PI * 2; goal = [y + Math.round((yaw - y) / turn) * turn, p]; },
      textures() {
        for (const f of faces) {
          const c = f.c.getContext('2d');
          c.setTransform(1, 0, 0, 1, 0, 0);
          if (f.k === 'right') {
            c.fillStyle = fill.front;
            c.fillRect(0, 0, 512, 512);
            if (sheet && art.front) {
              const s = sheet.width / SHEET[0], w = X[5] - X[4] - 2 * INSET, h = SIDE - 2 * INSET, part = 512 * w / h;
              c.drawImage(sheet, (X[5] - INSET - 2) * s, (Y[3] + INSET) * s, 1, h * s, part - 1, 0, 513 - part, 512);
              c.drawImage(sheet, (X[4] + INSET) * s, (Y[3] + INSET) * s, w * s, h * s, 0, 0, part, 512);
            }
          } else {
            c.scale(f.c.width / PANELS[f.k].w, f.c.height / PANELS[f.k].h);
            drawPanel(c, f.k);
          }
          f.map.needsUpdate = true;
        }
        dirty = true;
      },
      async picture() {
        const w = cube.clientWidth, h = cube.clientHeight, c = make(1600, 1600 * h / w), x = c.getContext('2d');
        renderer.setPixelRatio(1);
        renderer.setSize(c.width, c.height, false);
        draw();
        x.fillStyle = '#e8e5df';
        x.fillRect(0, 0, c.width, c.height);
        x.drawImage(cube, 0, 0);
        resize();
        draw();
        return c;
      },
    };
    resize();
    requestAnimationFrame(loop);
  }

  setAll(art, false);
  setAll(fill, BLACK);
  new ResizeObserver(() => { if (flat.clientWidth) { drawFlat(); scene3d?.resize(); } }).observe($('#boxMain'));

  return {
    async open() {
      if (opened) { paint(); return; }
      opened = true;
      tell('box');
      const face = new FontFace('Comfortaa', `url(${new URL('vendor/Comfortaa.ttf', import.meta.url).href})`, { weight: '300 700' });
      document.fonts.add(face);
      face.load().then(paint, () => {});
      if (getLogo().sample) showOurs(true).then(all, () => {});
      else branded();
      all();
      try {
        await start3d();
        scene3d.textures();
        $('#cubeNote').textContent = 'Крутите коробку, нажмите на сторону';
      } catch (error) {
        console.error(error);
        $('#cubeNote').textContent = '3D в этом браузере не запустилось. Развёртку можно рисовать и скачать.';
      }
    },
    drop(file) { return loadSheet(file); },
    text() {
      if (!used) return '';
      const words = items.filter(i => i.type === 'text').map(i => i.text.replace(/\s+/g, ' ').trim()).filter(Boolean);
      return `Коробка 42×10×10 см, от 500 шт.: ${sheet ? `макет «${sheetName}»` : 'дизайн из конструктора'}${words.length ? `, текст «${words.join('», «')}»` : ''}. Файл есть, пришлю`;
    },
  };
}
