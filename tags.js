/* Plant tags to print: a name, a few facts, and a square code that opens the
   plant in this app when you scan it. Nothing is saved here. A code holds only
   the app's own ids, never a name:
     GG:1:<seed id>    GG:1:<seed id>:<bed id>    GG:1:tray:<tray id> */
const Tags = (() => {
  /* ---------- What a code says ---------- */
  const ID = /^[\w-]{1,64}$/;
  const CODE = /^GG:1:(?:tray:([\w-]{1,64})|(?!tray(?::|$))([\w-]{1,64})(?::([\w-]{1,64}))?)$/;

  /* The ids in a scanned code, or null when it is not one of these tags.
     Whoever calls this checks that the seed, bed or tray is still here. */
  function read(text) {
    const m = typeof text === 'string' ? CODE.exec(text) : null;
    return m && { seedId: m[2] ?? null, bedId: m[3] ?? null, trayId: m[1] ?? null };
  }

  /* '' when the ids can't go in a code. A bed that doesn't fit is left out. */
  function codeFor({ seedId, bedId, trayId }) {
    const code = trayId ? `GG:1:tray:${trayId}` : `GG:1:${seedId}`;
    const full = bedId && ID.test(bedId) ? `${code}:${bedId}` : code;
    return [full, code].find((c) => read(c) && c.length <= room(SIZES.length)) ?? '';
  }

  /* ---------- Square codes (QR) ----------
     Written from the rules in ISO/IEC 18004: byte mode, error level M (about 15%
     of the code can be damaged), versions 1 to 6.
     Each line is [blocks, data bytes in a block, check bytes in a block]. */
  const SIZES = [[1, 16, 10], [1, 28, 16], [1, 44, 26], [2, 32, 18], [2, 43, 24], [4, 27, 16]];
  const room = (version) => SIZES[version - 1][0] * SIZES[version - 1][1] - 2; // the header and its end take 12 bits
  const QUIET = 4; // empty squares needed around a code

  /* Multiplying in the field the check bytes use, with 0x11d as its polynomial. */
  const POWER = [1];
  while (POWER.length < 255) { const x = POWER.at(-1) * 2; POWER.push(x > 255 ? x ^ 0x11d : x); }
  const LOG = Object.fromEntries(POWER.map((x, i) => [x, i]));
  const times = (a, b) => (a && b ? POWER[(LOG[a] + LOG[b]) % 255] : 0);

  /* The remainder after dividing the data by (x + 1)(x + 2)(x + 4)... */
  function checkBytes(data, count) {
    let divisor = [1];
    for (let i = 0; i < count; i += 1) divisor = [...divisor, 0].map((x, k) => x ^ times(divisor[k - 1] ?? 0, POWER[i]));
    const rest = [...data, ...Array(count).fill(0)];
    data.forEach((_, i) => {
      const lead = rest[i];
      divisor.forEach((x, k) => { rest[i + k] ^= times(x, lead); });
    });
    return rest.slice(data.length);
  }

  /* All the bytes of a code in drawing order: one from each block in turn. */
  function codeBytes(bytes, version) {
    const [blocks, size, check] = SIZES[version - 1];
    const bits = [0b0100, bytes.length >> 4, bytes.length & 15, ...bytes.flatMap((b) => [b >> 4, b & 15]), 0]; // half bytes
    const data = Array.from({ length: bits.length / 2 }, (_, i) => bits[i * 2] * 16 + bits[i * 2 + 1]);
    for (let pad = 0xec; data.length < blocks * size; pad ^= 0xec ^ 0x11) data.push(pad);
    const parts = Array.from({ length: blocks }, (_, i) => data.slice(i * size, (i + 1) * size));
    const inTurn = (lists) => lists[0].flatMap((_, i) => lists.map((list) => list[i]));
    return [...inTurn(parts), ...inTurn(parts.map((p) => checkBytes(p, check)))];
  }

  const MASKS = [
    (r, c) => (r + c) % 2, (r) => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3,
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2, (r, c) => ((r * c) % 2) + ((r * c) % 3),
    (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2,
  ];

  /* How hard a pattern is to scan; the mask with the lowest score is used. */
  function score(grid) {
    const n = grid.length;
    const lines = [...grid, ...grid.map((_, c) => grid.map((row) => row[c]))].map((line) => line.join(''));
    let total = 0;
    for (const line of lines) {
      for (const run of line.match(/0{5,}|1{5,}/g) ?? []) total += run.length - 2;
      total += 40 * [...line.matchAll(/(?=10111010000)|(?<=0000)(?=1011101)/g)].length; // looks like a corner square
    }
    for (let r = 1; r < n; r += 1) {
      for (let c = 1; c < n; c += 1) if (grid[r][c] === grid[r - 1][c] && grid[r][c] === grid[r][c - 1] && grid[r][c] === grid[r - 1][c - 1]) total += 3;
    }
    const dark = grid.flat().filter(Boolean).length / (n * n);
    return total + 10 * Math.floor(Math.abs(dark * 100 - 50) / 5);
  }

  /* The code as rows of 1 (dark) and 0 (light). */
  function encode(text) {
    const bytes = [...new TextEncoder().encode(text)];
    const version = SIZES.findIndex((_, i) => bytes.length <= room(i + 1)) + 1;
    if (!version) throw new Error('Too long for a code');
    const n = 17 + 4 * version;
    const fixed = Array.from({ length: n }, () => Array(n).fill(null)); // null = free for data
    const put = (r, c, dark) => { if (r >= 0 && c >= 0 && r < n && c < n) fixed[r][c] = Number(dark); };
    const ring = (r, c, reach, light) => { // squares inside squares, around a middle
      for (let y = -reach; y <= reach; y += 1) for (let x = -reach; x <= reach; x += 1) put(r + y, c + x, !light.includes(Math.max(Math.abs(y), Math.abs(x))));
    };
    for (let i = 0; i < n; i += 1) { put(6, i, i % 2 === 0); put(i, 6, i % 2 === 0); }
    [[3, 3], [3, n - 4], [n - 4, 3]].forEach(([r, c]) => ring(r, c, 4, [2, 4]));
    if (version > 1) ring(n - 7, n - 7, 2, [1]);

    /* Which mask was used, with its own check bits. Written twice. Level M is 00. */
    const format = (mask) => {
      let rest = mask << 10;
      for (let bit = 14; bit >= 10; bit -= 1) if (rest >> bit & 1) rest ^= 0x537 << (bit - 10);
      const word = (mask << 10 | rest) ^ 0x5412;
      for (let i = 0; i < 15; i += 1) {
        const dark = word >> i & 1;
        if (i < 8) { put(i + (i > 5), 8, dark); put(8, n - 1 - i, dark); } else { put(8, i === 8 ? 7 : 14 - i, dark); put(n - 15 + i, 8, dark); }
      }
      put(n - 8, 8, 1);
    };
    format(0); // holds these places while the data goes in

    const stream = codeBytes(bytes, version).flatMap((b) => [7, 6, 5, 4, 3, 2, 1, 0].map((i) => b >> i & 1));
    const spots = []; // pairs of columns from the right, up then down, skipping the dotted line
    for (let right = n - 1, up = true; right > 0; right -= right === 8 ? 3 : 2, up = !up) {
      for (let i = 0; i < n; i += 1) for (const c of [right, right - 1]) if (fixed[up ? n - 1 - i : i][c] === null) spots.push([up ? n - 1 - i : i, c]);
    }
    let best = null;
    MASKS.forEach((flip, mask) => {
      format(mask);
      const grid = fixed.map((row) => [...row]);
      spots.forEach(([r, c], i) => { grid[r][c] = (stream[i] ?? 0) ^ Number(flip(r, c) === 0); });
      const points = score(grid);
      if (!best || points < best.points) best = { points, grid };
    });
    return best.grid;
  }

  /* ---------- Drawing ---------- */
  function shape(tag, props, ...kids) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(props).forEach(([k, v]) => el.setAttribute(k, v));
    el.append(...kids);
    return el;
  }
  const darkPath = (grid) => grid.map((row, r) => [...row.join('').matchAll(/1+/g)].map((m) => `M${m.index + QUIET} ${r + QUIET}h${m[0].length}v1h-${m[0].length}z`).join('')).join('');

  /* A code by itself, with the empty edge it needs. */
  function svg(text) {
    const grid = encode(text);
    const side = grid.length + QUIET * 2;
    return shape('svg', { viewBox: `0 0 ${side} ${side}`, 'shape-rendering': 'crispEdges', role: 'img', 'aria-label': 'Code to scan' },
      shape('rect', { width: side, height: side, fill: '#fff' }), shape('path', { d: darkPath(grid), fill: '#000' }));
  }

  /* Tags are drawn 300 dots to the inch, the same on paper and in a picture. `code` is
     the most room for the square, `big` the largest name, `page` how many fit on letter paper. */
  const DPI = 300;
  const KINDS = {
    stake: { label: 'Stake tag, 1 x 3 inches', wide: 3, high: 1, code: 276, big: 64, page: 16 },
    label: { label: 'Label, 2.25 x 1.25 inches', wide: 2.25, high: 1.25, code: 300, big: 58, page: 21 },
    card: { label: 'Card, 2 x 3.5 inches', wide: 3.5, high: 2, code: 420, big: 84, page: 8 },
  };
  const LOOKS = { color: 'Color', farmhouse: 'Vintage farmhouse' };
  const PARTS = { name: 'Name', type: 'Type', bed: 'Bed', sown: 'Date sown', days: 'Days to harvest' };
  const SMALLEST = 26; // about 6 point

  const pen = document.createElement('canvas').getContext('2d');
  const shade = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const widthOf = (words, size, font, weight) => { pen.font = `${weight} ${size}px ${font}`; return pen.measureText(words).width * 1.03; };
  /* Cuts words that are still too long at the smallest size. */
  function clip(words, fits) {
    if (fits(words)) return words;
    const letters = [...words];
    while (letters.length && !fits(`${letters.join('').trimEnd()}…`)) letters.pop();
    return `${letters.join('').trimEnd()}…`;
  }
  /* Breaks a name over one or two lines, or null if it needs more. */
  function twoLines(words, fits) {
    if (fits(words)) return [words];
    const parts = words.split(/\s+/);
    for (let i = parts.length - 1; i > 0; i -= 1) {
      const lines = [parts.slice(0, i).join(' '), parts.slice(i).join(' ')];
      if (fits(lines[0])) return fits(lines[1]) ? lines : null;
    }
    return null;
  }

  /* One whole tag. `inches` sets its true size for paper; otherwise it fills the screen. */
  function draw(tag, inches = false) {
    const kind = KINDS[pickedSize];
    const [W, H] = [kind.wide * DPI, kind.high * DPI];
    const farm = look === 'farmhouse';
    const font = farm ? 'Georgia, "Times New Roman", serif' : shade('--head');
    const ink = farm ? '#000' : shade('--ink');
    const grid = encode(tag.code);
    const side = grid.length + QUIET * 2;
    const dot = Math.floor(kind.code / side); // whole dots, so the edges stay sharp
    const left = 24;
    const wide = W - side * dot - left - 12;
    const tall = H - 40;

    const { name, lines } = wordsOn(tag);
    let big = kind.big;
    let rows = [];
    let small = 0;
    for (; ; big -= 2) {
      const fits = (t) => widthOf(t, big, font, 700) <= wide;
      small = Math.max(SMALLEST, Math.round(big * 0.6));
      const last = big <= SMALLEST + 4;
      rows = !name ? [] : twoLines(name, fits) ?? (last ? [clip(name, fits)] : null);
      const roomy = rows && rows.length * big * 1.12 + lines.length * small * 1.25 <= tall && lines.every((t) => widthOf(t, small, font, 500) <= wide);
      if (roomy || last) break;
    }
    const all = [...rows.map((t) => [t, big, 700, big * 1.12]), ...lines.map((t) => [clip(t, (x) => widthOf(x, small, font, 500) <= wide), small, 500, small * 1.25])];
    let y = (H - all.reduce((sum, [, , , step]) => sum + step, 0)) / 2;
    const text = all.map(([t, size, weight, step], i) => {
      y += step;
      return shape('text', { x: left, y: Math.round(y - step * 0.27), 'font-size': size, 'font-weight': weight, 'font-family': font, fill: i < rows.length && !farm ? shade('--willow-dark') : ink }, t);
    });
    const edge = (inset, width, colour) => shape('rect', { x: inset, y: inset, width: W - inset * 2, height: H - inset * 2, rx: farm ? 0 : 14, fill: 'none', stroke: colour, 'stroke-width': width });
    return shape('svg', { viewBox: `0 0 ${W} ${H}`, width: inches ? `${kind.wide}in` : '100%', ...(inches ? { height: `${kind.high}in` } : {}), role: 'img', 'aria-label': `Tag for ${tag.name}` },
      shape('rect', { width: W, height: H, fill: '#fff' }),
      ...(farm ? [edge(3, 4, '#000'), edge(11, 2, '#000')] : [edge(4, 6, shade('--willow'))]),
      ...text,
      shape('g', { transform: `translate(${W - side * dot - 12} ${Math.round((H - side * dot) / 2)}) scale(${dot})`, 'shape-rendering': 'crispEdges' }, shape('path', { d: darkPath(grid), fill: '#000' })));
  }

  /* The tag as a PNG, for label printers that have their own app. */
  async function picture(tag) {
    const { wide, high } = KINDS[pickedSize];
    const el = draw(tag, true);
    el.setAttribute('width', wide * DPI);
    el.setAttribute('height', high * DPI);
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(el)], { type: 'image/svg+xml' }));
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const canvas = h('canvas', { width: wide * DPI, height: high * DPI });
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      return await new Promise((resolve, reject) => { canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No picture'))), 'image/png'); });
    } finally { URL.revokeObjectURL(url); }
  }

  /* ---------- What can have a tag ---------- */
  let pickedSize = 'stake';
  let look = 'color';
  let copies = 1;
  const printed = new Set(Object.keys(PARTS));
  const which = { seeds: 'plan', trays: 'none' };
  const ticked = { seeds: new Set(), trays: new Set() };

  const sayDay = (iso) => new Date(`${iso}T12:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  function wordsOn(tag) {
    const has = (part) => printed.has(part);
    return { name: has('name') ? tag.name.slice(0, 120) : '', lines: [
      has('name') && tag.seedName, has('type') && tag.type, has('bed') && tag.bed,
      has('sown') && `Sown ${tag.sown ? sayDay(tag.sown) : '____________'}`, // a line to write on
      has('days') && tag.days && `About ${tag.days} days to harvest`,
    ].filter(Boolean).map((t) => t.slice(0, 120)) };
  }

  /* One tag for each place a seed is planted this year, or one for a seed with no place yet. */
  async function gather() {
    const year = Guide.season();
    const [garden, care] = await Promise.all([Store.getGarden(), Store.getDoc('care')]);
    const now = new Date().toLocaleDateString('en-CA');
    const started = garden?.started?.[year] ?? {};
    const beds = (garden?.beds ?? []).filter((b) => b.kind === 'bed');
    const placesOf = (s) => beds.flatMap((b) => {
      const e = (garden.plans?.[year]?.[b.id] ?? []).find((x) => x.seedId === s.id);
      return e ? [{ bedId: b.id, bed: b.name, sown: started[`${s.id}:${e.round}`]?.date ?? '' }] : [];
    });
    const byName = (a, b) => a.name.localeCompare(b.name);
    const ready = (t) => ({ ...t, code: codeFor(t) });
    const ofSeed = [...seeds].filter((s) => !s.wish).sort(byName).flatMap((s) => {
      const places = placesOf(s);
      return (places.length ? places : [{ sown: started[`${s.id}:1`]?.date ?? '' }])
        .map((p) => ready({ key: `${s.id}:${p.bedId ?? ''}`, seedId: s.id, name: s.name, type: s.type, days: harvestDays(s), planned: places.length > 0, ...p }));
    });
    const ofTray = Care.clean(care).trays.filter((t) => !(t.out && t.out <= now)).sort(byName).map((t) => {
      const s = seeds.find((x) => x.id === t.seedId);
      return ready({ key: t.id, trayId: t.id, name: t.name, seedName: s?.name ?? t.seedName, type: s?.type, days: s && harvestDays(s), sown: t.sown });
    });
    return { year, seeds: ofSeed.filter((t) => t.code), trays: ofTray.filter((t) => t.code) };
  }
  const TAKES = { all: () => true, plan: (t) => t.planned, none: () => false };
  const chosenFrom = (all) => ['seeds', 'trays'].flatMap((group) => all[group].filter(TAKES[which[group]] ?? ((t) => ticked[group].has(t.key))));

  /* ---------- Screens ---------- */
  const button = (label, onclick, className = 'second wide') => h('button', { type: 'button', className, onclick }, label);
  const plural = (n, one) => `${n} ${n === 1 ? one : `${one}s`}`;
  const tick = (label, on, change) => h('label', { className: 'check' }, h('input', { type: 'checkbox', checked: on, onchange: (e) => change(e.target.checked) }), h('span', { className: 'words' }, label));
  const toggle = (set, key) => (on) => { if (on) set.add(key); else set.delete(key); };
  const screen = (make) => async (...args) => {
    try { await make(...args); } catch (err) { fail('The tags could not be made. Try again.')(err); }
  };
  const back = (to) => ({ closeLabel: 'Back', leave: async () => { await to(); return false; } });
  /* A row of choices where one is on. */
  const chips = (options, now, choose) => {
    const row = h('div', { className: 'chips wrap' }, Object.entries(options).map(([key, label]) => h('button', {
      type: 'button', className: 'chip', 'aria-pressed': String(key === now),
      onclick: (e) => { [...row.children].forEach((el) => el.setAttribute('aria-pressed', String(el === e.currentTarget))); choose(key); },
    }, label)));
    return row;
  };

  const show = screen(async () => {
    const all = await gather();
    if (!all.seeds.length && !all.trays.length) {
      openSheet('Plant tags', h('p', { className: 'empty' }, 'Add a seed or a seed tray first. Then you can print a tag for it here.'));
      return;
    }
    if (which.seeds === 'plan' && !all.seeds.some((t) => t.planned)) which.seeds = 'pick';
    const sample = h('div', {});
    const count = h('p', { className: 'have', role: 'status' });
    const make = h('div', {});
    const print = Library.printButton('Print tags', () => pages(chosenFrom(all)));
    const redraw = () => {
      const tags = chosenFrom(all);
      const total = tags.length * copies;
      count.textContent = total ? `${plural(total, 'tag')} on ${plural(Math.ceil(total / KINDS[pickedSize].page), 'page')}` : 'Choose a seed or a tray above.';
      make.hidden = !total;
      sample.replaceChildren(draw(tags[0] ?? all.seeds[0] ?? all.trays[0]));
    };
    make.append(print, button('Save a tag as a picture', () => showEach(chosenFrom(all))));

    const group = (key, options) => {
      const list = h('div', {}, all[key].map((t) => tick([h('strong', {}, t.name), (t.bed || t.seedName) && h('span', { className: 'sub' }, t.bed || t.seedName)], ticked[key].has(t.key), (on) => { toggle(ticked[key], t.key)(on); redraw(); })));
      list.hidden = which[key] !== 'pick';
      return [chips(options, which[key], (v) => { which[key] = v; list.hidden = v !== 'pick'; redraw(); }), list];
    };
    const number = textBox(copies, { type: 'number', min: '1', max: '50', step: '1', inputmode: 'numeric', oninput: (e) => {
      copies = Math.min(50, Math.max(1, Math.floor(Number(e.target.value)) || 1));
      redraw();
    }, onchange: (e) => { e.target.value = copies; } });

    openSheet('Plant tags', [
      h('p', {}, 'Print a tag for a plant or a tray. Later, tap Scan in this app and point it at the tag to see that plant’s history.'),
      all.seeds.length > 0 && [h('h3', {}, 'Seeds'), group('seeds', { ...(all.seeds.some((t) => t.planned) ? { plan: `In the ${all.year} plan` } : {}), all: 'All', pick: 'One by one', none: 'None' })],
      all.trays.length > 0 && [h('h3', {}, 'Seed trays'), group('trays', { all: 'All', pick: 'One by one', none: 'None' })],
      h('h3', {}, 'Size'), chips(Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, v.label])), pickedSize, (v) => { pickedSize = v; redraw(); }),
      h('h3', {}, 'Style'), chips(LOOKS, look, (v) => { look = v; redraw(); }),
      h('h3', {}, 'Print on the tag'), Object.entries(PARTS).map(([key, label]) => tick(label, printed.has(key), (on) => { toggle(printed, key)(on); redraw(); })),
      field('Copies of each', number, 'Up to 50'),
      h('h3', {}, 'Example'), sample, count, make,
      h('p', { className: 'hint' }, 'In the print window, set the size to 100% so the tags come out the right size. For outdoors, use waterproof paper or cover the tag with clear tape. Shiny tape can glare, so tilt the phone if a tag won’t scan.'),
      h('p', { className: 'hint' }, 'A seed in two beds gets a tag for each bed. If there is no sown date yet, the tag has a line to write it on. Days to harvest is the number on your seed, or the usual for that plant.'),
    ].flat(3));
    redraw();
  });

  /* Sheets of tags, the same number on each so none is cut by the edge of the paper. */
  function pages(tags) {
    const list = tags.flatMap((t) => Array.from({ length: copies }, () => t));
    const each = KINDS[pickedSize].page;
    return Array.from({ length: Math.ceil(list.length / each) }, (_, i) => h('section', { className: 'tags' }, list.slice(i * each, (i + 1) * each).map((t) => draw(t, true))));
  }

  const showEach = (tags) => {
    if (tags.length === 1) return showOne(tags[0], show);
    openSheet('Save as a picture', [
      h('p', {}, 'Choose a tag. Its picture works in the app that came with a label printer.'),
      h('ul', { className: 'cards' }, tags.map((t) => h('li', {}, h('button', { type: 'button', className: 'card', onclick: () => showOne(t, () => showEach(tags)) },
        h('span', { className: 'words' }, h('strong', {}, t.name), h('span', { className: 'sub' }, t.bed || t.seedName || t.type)))))),
    ], back(show));
    return undefined;
  };

  const showOne = screen(async (tag, from) => {
    const area = h('div', { role: 'status' }, h('p', { className: 'hint' }, 'Making the picture…'));
    openSheet(tag.name, [draw(tag), area,
      h('p', { className: 'hint' }, `The picture is for ${KINDS[pickedSize].label.replace(/^./, (c) => c.toLowerCase())}. Choose that size in the label printer’s app.`)], back(from));
    const file = `${tag.name.normalize('NFD').replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'plant'}-tag.png`;
    offerFile(area, await picture(tag), file); // shares it on iPhone, downloads it elsewhere
  });

  return { show, read, svg };
})();
