/* The screens: seed list, scan, seed details, planting plan, add/edit form and backup. */

/* Typical years that properly stored seed stays good. These are general
   guides, not guarantees; change a number here to change the "Old" flag. */
const SEED_LIFE = {
  Bean: 3, Beet: 4, Broccoli: 3, Cabbage: 4, Carrot: 3, Corn: 2, Cucumber: 5, Eggplant: 4, Flower: 2,
  Herb: 2, Kale: 4, Lettuce: 4, Melon: 5, Okra: 2, Onion: 1, Pea: 3, Pepper: 2, Pumpkin: 4, Radish: 4,
  Spinach: 2, Squash: 4, Sunflower: 3, Tomato: 4, Watermelon: 4, Other: 3,
};
const UNITS = ['packets', 'seeds', 'grams', 'ounces', 'pounds', 'jars'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FILTERS = { all: 'All', sow: 'Sow this month', low: 'Low', old: 'Old' };

const $ = (id) => document.getElementById(id);
const sheet = $('sheet');
const toastBox = $('toast'); // kept here because it moves in and out of the sheet
let seeds = [];
let filter = 'all';
let onSheetClose = null; // tidies up the open sheet (camera, picture links)
let canLeave = null;     // asks before throwing away unsaved changes

/* Builds elements with text, never raw HTML, so notes can't break the page. */
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el) el[k] = v;
    else el.setAttribute(k, v);
  }
  el.append(...kids.flat().filter((x) => x !== null && x !== undefined && x !== false));
  return el;
}

let toastTimer;
function toast(message) {
  // An open sheet covers the page, so the message has to go inside it.
  const el = toastBox;
  (sheet.open ? sheet : document.body).append(el);
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
}

function fail(message) {
  return (err) => { console.error(err); toast(err?.name === 'QuotaExceededError' ? 'This phone is out of storage space.' : message); };
}

/* ---------- Seed facts ---------- */
const lastGoodYear = (s) => (s.year ? s.year + (SEED_LIFE[s.type] ?? SEED_LIFE.Other) : null);
const isOld = (s) => s.year !== null && new Date().getFullYear() > lastGoodYear(s);
const isLow = (s) => s.lowAt !== null && s.qty <= s.lowAt;
/* Months you chose win; otherwise the schedule for that type decides. */
function sowNow(s) {
  const now = new Date();
  if (s.months.length) return s.months.includes(now.getMonth() + 1);
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return Guide.jobs(s.type).some((j) => j.sow && j.from < next && j.to >= first);
}
const amount = (s) => `${s.qty} ${s.qty === 1 && s.unit.endsWith('s') ? s.unit.slice(0, -1) : s.unit}`;
const TESTS = { all: () => true, sow: sowNow, low: isLow, old: isOld };

/* ---------- List ---------- */
function flags(s) {
  return [
    s.qty === 0 ? h('span', { className: 'flag out' }, 'Out') : isLow(s) && h('span', { className: 'flag low' }, 'Low'),
    isOld(s) && h('span', { className: 'flag old' }, 'Old'),
  ];
}

const picture = (s) => (s.thumb
  ? h('img', { className: 'thumb', src: s.thumb, alt: '' })
  : h('span', { className: 'thumb blank', 'aria-hidden': 'true' }, s.name.slice(0, 1).toUpperCase()));

function card(s, open = () => showSeed(s.id)) {
  return h('li', {}, h('button', { type: 'button', className: 'card', onclick: open },
    picture(s),
    h('span', { className: 'words' },
      h('strong', {}, s.name),
      h('span', { className: 'sub' }, [s.type, s.brand, s.year].filter(Boolean).join(' · ')),
      h('span', { className: 'flags' }, flags(s))),
    h('span', { className: 'qty' }, amount(s))));
}

function draw() {
  const words = $('search').value.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = seeds
    .filter(TESTS[filter])
    .filter((s) => {
      const hay = [s.name, s.type, s.brand, s.place, s.barcode, s.notes, s.year].join(' ').toLowerCase();
      return words.every((w) => hay.includes(w));
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  $('summary').textContent = seeds.length ? `${seeds.length} ${seeds.length === 1 ? 'variety' : 'varieties'} saved` : '';
  $('filters').replaceChildren(...Object.entries(FILTERS).map(([key, label]) => h('button', {
    type: 'button', className: 'chip', 'aria-pressed': String(filter === key),
    onclick: () => { filter = key; draw(); },
  }, `${label} ${seeds.filter(TESTS[key]).length}`)));

  $('list').replaceChildren(...shown.map((s) => card(s)));
  if (!shown.length) {
    $('list').append(h('li', { className: 'empty' }, seeds.length
      ? 'No seeds match. Clear the search or choose All.'
      : 'No seeds yet. Tap Scan and point the camera at a packet, or tap Add for saved seed.'));
  }
  drawNotice();
}

const isIPhone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isInstalled = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const daysSinceBackup = () => {
  const at = Date.parse(localStorage.getItem('seed-catalog-backup') || '');
  return Number.isNaN(at) ? null : Math.floor((Date.now() - at) / 86400000);
};

function drawNotice() {
  let text = '';
  if (isIPhone && !isInstalled) {
    text = 'Before adding seeds: tap Share, then Add to Home Screen, and open the app from there. Seeds added in Safari stay in Safari, and iPhone may clear them.';
  } else if (seeds.length >= 5 && (daysSinceBackup() ?? 999) > 30) {
    text = 'Your seeds are saved only on this phone. Tap Backup to keep a spare copy.';
  }
  $('notice').replaceChildren(...(text ? [h('p', { className: 'notice' }, text)] : []));
}

/* ---------- Sheets ---------- */
function openSheet(title, body, { closeLabel = 'Close', leave = null, cleanup = null } = {}) {
  onSheetClose?.();
  onSheetClose = cleanup;
  canLeave = leave;
  sheet.replaceChildren(
    h('div', { className: 'sheet-top' },
      h('h2', { id: 'sheet-title' }, title),
      h('button', { type: 'button', className: 'plain', onclick: leaveSheet }, closeLabel)),
    h('div', { className: 'sheet-body' }, ...[body].flat().filter(Boolean)));
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}

/* Tidying up happens here, not in the "close" event: that event can arrive late,
   after another sheet has already opened. */
function closeSheet() {
  onSheetClose?.();
  onSheetClose = canLeave = null;
  sheet.close();
}

async function leaveSheet() {
  if (canLeave && !(await canLeave())) return;
  closeSheet();
}
sheet.addEventListener('cancel', (e) => { if (e.target === sheet) { e.preventDefault(); leaveSheet(); } });

function ask(title, detail, yes, no = 'Cancel') {
  return new Promise((resolve) => {
    const box = $('ask');
    const answer = (value) => { box.close(); resolve(value); };
    box.oncancel = (e) => { e.preventDefault(); answer(false); };
    box.replaceChildren(
      h('h2', { id: 'ask-title' }, title), h('p', {}, detail),
      h('div', { className: 'row' },
        h('button', { type: 'button', className: 'second', onclick: () => answer(false) }, no),
        h('button', { type: 'button', className: 'danger', onclick: () => answer(true) }, yes)));
    box.showModal();
  });
}

const fileButton = (label, props, onFiles) => {
  const input = h('input', { type: 'file', className: 'hidden-file', ...props });
  input.addEventListener('change', () => { const files = [...input.files]; input.value = ''; if (files.length) onFiles(files); });
  return h('label', { className: 'button second' }, label, input);
};

/* ---------- Scan ---------- */
function showScan() {
  const video = h('video', { muted: true, autoplay: true, playsinline: '' });
  const status = h('p', { className: 'hint', role: 'status' }, 'Hold the barcode inside the frame, about 6 inches away.');
  let stop = () => {};
  const typed = h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', 'aria-label': 'Barcode number', placeholder: 'Barcode number' });

  openSheet('Scan a packet', [
    h('div', { className: 'camera' }, video, h('div', { className: 'frame', 'aria-hidden': 'true' })),
    status,
    fileButton('Use a photo of the barcode', { accept: 'image/*' }, async ([file]) => {
      status.textContent = 'Reading the photo…';
      try {
        const code = await Scanner.readPhoto(file);
        if (code) handleCode(code);
        else status.textContent = 'No barcode found. Try a closer, sharper photo, or type the number.';
      } catch (err) { console.error(err); status.textContent = 'That photo could not be read. Try another, or type the number.'; }
    }),
    h('form', { className: 'row typed', onsubmit: (e) => {
      e.preventDefault();
      const code = Store.cleanCode(typed.value);
      if (code) handleCode(code); else typed.focus();
    } }, typed, h('button', { className: 'second' }, 'Look up')),
  ], { cleanup: () => stop() });

  stop = Scanner.start(video, handleCode, (err) => {
    video.parentElement.hidden = true;
    status.textContent = err.name === 'NotAllowedError'
      ? 'The camera is turned off for this app. Allow it when asked, or in iPhone Settings, or use a photo or the number below.'
      : 'The camera is not available here. Use a photo of the barcode, or type the number.';
  });
}

function handleCode(code) {
  const matches = seeds.filter((s) => s.barcode === code);
  if (!matches.length) {
    showForm(null, code);
    toast('New barcode. Fill it in once and the app will know it next time.');
  } else if (matches.length === 1) {
    showSeed(matches[0].id, true);
  } else {
    openSheet('Which seed is it?', [
      h('p', { className: 'hint' }, 'More than one seed uses this barcode.'),
      h('ul', { className: 'cards' }, matches.map((s) => card(s, () => showSeed(s.id, true)))),
      h('button', { type: 'button', className: 'second wide', onclick: () => showForm(null, code) }, 'Add a different seed'),
    ]);
  }
}

/* ---------- Seed details ---------- */
async function showSeed(id, scanned = false) {
  const s = seeds.find((x) => x.id === id);
  if (!s) return;
  let photos = [];
  try { photos = await Store.photosFor(id); } catch (err) { fail('The photos could not be opened.')(err); }
  const urls = photos.map((p) => URL.createObjectURL(p.blob));

  const count = h('output', { className: 'count' });
  const less = h('button', { type: 'button', className: 'step', 'aria-label': 'One less', onclick: () => change(-1) }, '−');
  const mark = h('span', { className: 'flags' });
  const drawCount = () => {
    count.textContent = amount(s);
    less.disabled = s.qty === 0;
    mark.replaceChildren(...flags(s).filter(Boolean));
  };
  async function change(by) {
    const before = s.qty;
    s.qty = Math.max(0, Math.round((s.qty + by) * 100) / 100);
    s.updatedAt = new Date().toISOString();
    drawCount();
    draw();
    try { await Store.saveSeed(s); } catch (err) {
      s.qty = before; drawCount(); draw();
      fail('The new count was not saved. Try again.')(err);
    }
  }
  drawCount();

  const fact = (label, value) => (value ? [h('dt', {}, label), h('dd', {}, value)] : []);
  const life = s.year && (isOld(s)
    ? `Usually good through ${lastGoodYear(s)}. Test a few before you plant.`
    : `Usually good through ${lastGoodYear(s)}`);

  openSheet(s.name, [
    scanned && h('p', { className: 'hint' }, 'Found it. Change the count below, or add this barcode as a different seed.'),
    urls.length > 0 && h('div', { className: 'photos' }, urls.map((u, i) => h('img', { src: u, alt: `${s.name}, photo ${i + 1}` }))),
    h('div', { className: 'stepper' }, less, count, h('button', { type: 'button', className: 'step', 'aria-label': 'One more', onclick: () => change(1) }, '+')),
    mark,
    h('dl', {}, ...[
      fact('Type', s.type), fact('Brand', s.brand), fact('Packed for', s.year && String(s.year)), fact('Seed life', life),
      fact('Stored in', s.place), fact('Sow in', s.months.map((m) => MONTHS[m - 1]).join(', ')),
      fact('Germination', Number.isFinite(s.germ) && `${s.germ}%`), fact('Harvest', s.days && `About ${s.days} days`), fact('Barcode', s.barcode), fact('Notes', s.notes)].flat()),
    h('button', { type: 'button', className: 'wide', onclick: () => showForm(s) }, 'Edit seed'),
    ...scheduleFor(s), ...companionsFor(s),
    scanned && h('button', { type: 'button', className: 'second wide', onclick: () => showForm(null, s.barcode) }, 'Add a different seed'),
    scanned && h('button', { type: 'button', className: 'second wide', onclick: showScan }, 'Scan another'),
    h('button', { type: 'button', className: 'plain red wide', onclick: async () => {
      if (!(await ask(`Delete ${s.name}?`, 'This removes the seed and its photos from this phone. It can’t be undone.', 'Delete seed'))) return;
      try {
        await Store.remove(s.id);
        seeds = seeds.filter((x) => x.id !== s.id);
        closeSheet(); draw(); toast(`${s.name} deleted.`);
      } catch (err) { fail('The seed was not deleted. Try again.')(err); }
    } }, 'Delete seed'),
  ], { cleanup: () => urls.forEach((u) => URL.revokeObjectURL(u)) });
}

/* ---------- Planting plan and companions ---------- */
const shortDay = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const dates = (j) => `${shortDay(j.from)} to ${shortDay(j.to)}`;

function scheduleFor(s) {
  const jobs = Guide.jobs(s.type);
  return [
    h('h3', {}, `Planting schedule, spring ${Guide.season()}`),
    jobs.length
      ? h('dl', {}, jobs.flatMap((j) => [h('dt', {}, j.job), h('dd', {}, dates(j))]))
      : h('p', { className: 'hint' }, `Timing varies for this type (${s.type}). Follow the packet.`),
  ];
}

function companionsFor(s) {
  const { good, apart } = Guide.companions(s, seeds);
  const group = (title, rows) => (rows.length ? [
    h('h3', {}, title),
    h('ul', { className: 'pairs' }, rows.map((r) => h('li', {},
      h('strong', {}, r.partner), h('span', { className: 'proof' }, r.evidence),
      h('span', { className: 'why' }, r.why),
      r.have.length > 0 && h('span', { className: 'have' }, `You have: ${r.have.join(', ')}`)))),
  ] : []);
  if (!good.length && !apart.length) {
    return [h('h3', {}, 'Companion planting'), h('p', { className: 'hint' }, 'No suggestions for this one yet. Choosing a vegetable type under Edit seed adds them.')];
  }
  return [
    ...group('Plant with', good), ...group('Keep apart', apart),
    h('p', { className: 'hint' }, 'Studies: backed by research. Practical: a plain growing reason. Tradition: common garden advice that has had little testing.'),
  ];
}

function showPlan() {
  const year = Guide.season();
  const area = h('div', {});
  const frost = h('input', { type: 'date', required: true, min: `${year}-01-01`, max: `${year}-07-31`, value: `${year}-${Guide.frost()}` });
  frost.addEventListener('change', () => {
    if (!frost.value || !frost.validity.valid) { toast('Choose a date from January to July.'); return; }
    Guide.setFrost(frost.value.slice(5));
    drawPlan(); draw();
  });

  function drawPlan() {
    const today = new Date(new Date().setHours(0, 0, 0, 0));
    const stocked = seeds.filter((s) => s.qty > 0);
    const jobs = stocked.flatMap((s) => Guide.jobs(s.type).map((j) => ({ ...j, seed: s })))
      .sort((a, b) => a.from - b.from || a.seed.name.localeCompare(b.seed.name));
    const months = Map.groupBy ? Map.groupBy(jobs, (j) => j.from.getMonth()) : jobs.reduce((m, j) => m.set(j.from.getMonth(), [...(m.get(j.from.getMonth()) || []), j]), new Map());
    const untimed = stocked.filter((s) => !Guide.jobs(s.type).length);
    area.replaceChildren(
      ...[...months.values()].flatMap((list) => [
        h('h3', {}, list[0].from.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })),
        h('ul', { className: 'pairs' }, list.map((j) => {
          const past = j.to < today;
          return h('li', { className: past ? 'past' : '' },
            h('button', { type: 'button', className: 'plain link', onclick: () => showSeed(j.seed.id) }, j.seed.name),
            !past && j.from <= today && h('span', { className: 'flag low' }, 'Now'),
            h('span', { className: 'why' }, `${j.job}: ${dates(j)}${past ? ' (past)' : ''}`));
        })),
      ]),
      ...(untimed.length ? [h('h3', {}, 'Follow the packet'), h('p', {}, untimed.map((s) => s.name).join(', '))] : []),
      ...(stocked.length ? [] : [h('p', { className: 'empty' }, 'Add seeds and their planting dates will show up here.')]));
  }
  drawPlan();

  openSheet(`Spring ${year} plan`, [
    h('p', {}, `Set for Zone ${Guide.ZONE}, south-central Pennsylvania. Dates are counted from your average last frost.`),
    h('label', { className: 'field' }, h('span', {}, 'Average last frost'), frost,
      h('small', {}, 'Frost can still come after this date. Pick a later one if your garden sits in a cold spot, and check the forecast before planting out.')),
    area,
  ]);
}

/* ---------- Add / edit ---------- */
async function showForm(seed, barcode = '') {
  const isNew = !seed;
  const s = seed ?? { name: '', type: 'Other', brand: '', barcode, qty: 1, unit: 'packets', lowAt: 1, year: null, place: '', days: null, germ: null, months: [], notes: '' };
  let photos = [];
  if (!isNew) {
    try { photos = await Store.photosFor(s.id); } catch (err) { fail('That seed could not be opened. Try again.')(err); return; }
  }
  photos = photos.map((p) => ({ id: p.id, blob: p.blob, url: URL.createObjectURL(p.blob) }));
  const removed = [];
  let dirty = false;
  let adding = 0;

  const field = (label, control, hint) => h('label', { className: 'field' }, h('span', {}, label), control, hint && h('small', {}, hint));
  const input = (value, props = {}) => h('input', { type: 'text', autocomplete: 'off', ...props, value: String(value ?? '') });
  const select = (options, value) => {
    const el = h('select', {}, [...new Set([...options, value])].map((o) => h('option', { value: o }, o)));
    el.value = value;
    return el;
  };
  const numeric = { type: 'number', min: '0', step: 'any', inputmode: 'decimal' };

  const name = input(s.name, { required: true, placeholder: 'Cherokee Purple' });
  const type = select(Object.keys(SEED_LIFE), s.type);
  const brand = input(s.brand);
  const qty = input(s.qty, { ...numeric, required: true });
  const unit = select(UNITS, s.unit);
  const lowAt = input(s.lowAt, numeric);
  const year = input(s.year, { type: 'number', min: '1950', max: '2100', step: '1', inputmode: 'numeric' });
  const place = input(s.place, { placeholder: 'Tin 2, pantry shelf' });
  const days = input(s.days, { type: 'number', min: '1', max: '999', step: '1', inputmode: 'numeric' });
  const germ = input(s.germ, { type: 'number', min: '0', max: '100', step: '1', inputmode: 'numeric' });
  const code = input(s.barcode);
  const notes = h('textarea', { rows: 3, value: s.notes });
  const months = new Set(s.months);
  const save = h('button', { className: 'wide' }, isNew ? 'Save seed' : 'Save changes');

  const strip = h('div', { className: 'photos' });
  const drawPhotos = () => strip.replaceChildren(...photos.map((p, i) => h('figure', {},
    h('img', { src: p.url, alt: `Photo ${i + 1}` }),
    h('button', { type: 'button', className: 'second small', 'aria-label': `Remove photo ${i + 1}`, onclick: () => {
      removed.push(p.id); URL.revokeObjectURL(p.url); photos = photos.filter((x) => x !== p); dirty = true; drawPhotos();
    } }, 'Remove'))));
  drawPhotos();

  async function addPhotos(files) {
    dirty = true; adding += 1; save.disabled = true;
    for (const file of files) {
      try {
        const blob = await Store.shrink(file);
        photos.push({ id: crypto.randomUUID(), blob, url: URL.createObjectURL(blob) });
        drawPhotos();
      } catch (err) { fail('That photo could not be read. Try another.')(err); }
    }
    adding -= 1; save.disabled = adding > 0;
  }

  const form = h('form', { oninput: () => { dirty = true; }, onsubmit: async (e) => {
    e.preventDefault();
    if (!name.value.trim()) { name.value = ''; name.reportValidity(); return; }
    save.disabled = true;
    const num = (el) => (el.value === '' ? null : Number(el.value));
    try {
      const next = {
        id: s.id ?? crypto.randomUUID(), name: name.value.trim(), type: type.value, brand: brand.value.trim(),
        barcode: Store.cleanCode(code.value), qty: num(qty) ?? 0, unit: unit.value, lowAt: num(lowAt), year: num(year),
        place: place.value.trim(), days: num(days), germ: num(germ), months: [...months].sort((a, b) => a - b), notes: notes.value.trim(),
        thumb: photos.length ? await Store.thumbnail(photos[0].blob) : '', updatedAt: new Date().toISOString(),
      };
      await Store.save(next, photos, removed);
      seeds = [...seeds.filter((x) => x.id !== next.id), next];
      navigator.storage?.persist?.().catch(() => {}); // asks the phone not to clear the data
      closeSheet(); draw(); toast(`${next.name} saved.`);
    } catch (err) {
      save.disabled = false;
      fail('The seed was not saved. Try again.')(err);
    }
  } },
    strip,
    h('div', { className: 'row' },
      fileButton('Take photo', { accept: 'image/*', capture: 'environment' }, addPhotos),
      fileButton('Choose photos', { accept: 'image/*', multiple: true }, addPhotos)),
    field('Variety name', name),
    field('Type', type),
    h('div', { className: 'row' }, field('How many', qty), field('Counted in', unit)),
    h('div', { className: 'row' }, field('Packed for year', year), field('Warn me at', lowAt)),
    field('Brand or source', brand),
    field('Where it’s stored', place),
    h('fieldset', {}, h('legend', {}, 'Sow in'), h('div', { className: 'months' }, MONTHS.map((m, i) => h('button', {
      type: 'button', className: 'chip', 'aria-pressed': String(months.has(i + 1)),
      onclick: (e) => {
        if (!months.delete(i + 1)) months.add(i + 1);
        e.currentTarget.setAttribute('aria-pressed', String(months.has(i + 1)));
        dirty = true;
      },
    }, m)))),
    field('Days to harvest', days),
    field('Germination rate (%)', germ, 'Use the number on the packet, or test 10 seeds in a damp paper towel: 8 sprouts is 80%.'),
    field('Barcode', code, 'Leave this blank for seed you saved yourself.'),
    field('Notes', notes),
    save);

  openSheet(isNew ? 'Add a seed' : 'Edit seed', form, {
    closeLabel: 'Cancel',
    leave: async () => !dirty || ask('Discard your changes?', 'What you entered here has not been saved.', 'Discard', 'Keep editing'),
    cleanup: () => photos.forEach((p) => URL.revokeObjectURL(p.url)),
  });
}

/* ---------- Backup ---------- */
/* Making the file and saving it are two taps, because iPhone only opens the
   share menu right after a tap and a big backup can take longer than that. */
function offerFile(area, blob, filename, onSaved = () => {}) {
  const file = new File([blob], filename, { type: blob.type });
  area.replaceChildren(h('button', { type: 'button', className: 'wide', onclick: async () => {
    try {
      if (isIPhone && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
      } else {
        const url = URL.createObjectURL(file);
        h('a', { href: url, download: filename }).click();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      }
      onSaved();
    } catch (err) { if (err.name !== 'AbortError') fail('The file was not saved. Try again.')(err); }
  } }, `Save ${filename}`));
}

function showBackup() {
  const today = new Date().toLocaleDateString('en-CA'); // 2026-12-29
  const area = h('div', {});
  const since = daysSinceBackup();
  const last = h('p', { className: 'hint' }, since === null ? 'No backup made yet.' : since === 0 ? 'Last backup: today.' : `Last backup: ${since} ${since === 1 ? 'day' : 'days'} ago.`);
  const make = h('button', { type: 'button', className: 'wide', disabled: !seeds.length, onclick: async () => {
    make.disabled = true;
    try {
      offerFile(area, await Store.backup(), `seed-backup-${today}.json`, () => {
        localStorage.setItem('seed-catalog-backup', new Date().toISOString());
        last.textContent = 'Last backup: today.';
        drawNotice();
      });
    } catch (err) { fail('The backup could not be made. Try again.')(err); }
    make.disabled = false;
  } }, 'Make a backup');

  openSheet('Backup', [
    h('p', {}, 'Your seeds and photos are saved only on this phone. A backup file holds all of them, so keep it somewhere else, like iCloud Drive or email.'),
    last, make, area,
    h('h3', {}, 'Bring back a backup'),
    h('p', {}, 'Seeds in the file replace the same seeds here. Other seeds stay as they are.'),
    fileButton('Choose backup file', { accept: '.json,application/json' }, async ([file]) => {
      try {
        const data = Store.readBackup(await file.text());
        if (!(await ask(`Restore ${data.seeds.length} seeds?`, 'Any of these seeds already on this phone will be replaced by the backup copy.', 'Restore'))) return;
        await Store.restore(data);
        seeds = await Store.allSeeds();
        closeSheet(); draw(); toast(`${data.seeds.length} seeds restored.`);
      } catch (err) { fail(err.message || 'That backup could not be opened.')(err); }
    }),
    h('h3', {}, 'Spreadsheet'),
    h('p', {}, 'A list for Excel, Numbers or Google Sheets, without photos.'),
    h('button', { type: 'button', className: 'second wide', disabled: !seeds.length, onclick: (e) => {
      const spot = h('div', {});
      e.currentTarget.replaceWith(spot);
      offerFile(spot, Store.csv(seeds), `seed-list-${today}.csv`);
    } }, 'Make a spreadsheet'),
  ]);
}

/* ---------- Start ---------- */
$('search').addEventListener('input', draw);
$('btn-add').addEventListener('click', () => showForm(null));
$('btn-scan').addEventListener('click', showScan);
$('btn-more').addEventListener('click', showBackup);
$('btn-plan').addEventListener('click', showPlan);

Store.allSeeds().then((all) => { seeds = all; draw(); })
  .catch((err) => { draw(); fail('Your seeds could not be opened. Close the app and open it again.')(err); });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(console.error);
