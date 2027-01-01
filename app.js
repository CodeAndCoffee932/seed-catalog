/* Shown on the Backup screen. Keep it the same as the number in sw.js. */
const VERSION = 15;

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
const FILTERS = { all: 'All', sow: 'Sow this month', low: 'Low', old: 'Old', wish: 'Wish list' };

/* What you chose, or the usual answer for that plant. */
const categoryOf = (s) => s.category || Plants.find(s)?.category || (s.type === 'Herb' || s.type === 'Flower' ? s.type : '');
const GROUPS = { Vegetable: 'Vegetables', Fruit: 'Fruit', Herb: 'Herbs', Flower: 'Flowers' };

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
const isLow = (s) => !s.wish && s.lowAt !== null && s.qty <= s.lowAt;
/* Months you chose win; otherwise the schedule for that type decides. */
function sowNow(s) {
  const now = new Date();
  if (s.months.length) return s.months.includes(now.getMonth() + 1);
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return [...Guide.jobs(s), ...Guide.second(s)].some((j) => j.sow && j.from < next && j.to >= first);
}
const amount = (s) => `${s.qty} ${s.qty === 1 && s.unit.endsWith('s') ? s.unit.slice(0, -1) : s.unit}`;
const seedWords = (n) => `${n.toLocaleString('en-US')} ${n === 1 ? 'seed' : 'seeds'}`;
/* The actual seeds, in words. "About" until you count them or start using them. */
function seedsText(s) {
  const n = s.unit === 'packets' ? Store.seedsLeft(s) : null;
  return n ? `${s.left == null ? 'About ' : ''}${seedWords(n)}` : '';
}
/* Seeds left after the number of packets changes. Blank means every packet is full. */
function leftAfter(s, qty, count = s.count) {
  if (s.left == null || qty === 0) return null;
  if (!count || qty === s.qty) return s.left;
  const left = qty > s.qty ? s.left + Math.round((qty - s.qty) * count) : Math.min(s.left, Math.round(qty * count));
  return left === Math.round(qty * count) ? null : left;
}
/* Takes away seeds you used. A packet goes once its seeds are gone. */
function afterUsing(s, used) {
  const left = Store.seedsLeft(s) - used;
  if (s.unit === 'seeds') return { qty: left };
  const qty = left === 0 ? 0 : s.count ? Math.min(s.qty, Math.ceil(left / s.count)) : s.qty;
  return { qty, left: left === 0 || left === qty * s.count ? null : left };
}
/* Puts back seeds that were taken by mistake. */
function afterReturning(s, back, packets = 0) {
  if (s.unit !== 'seeds' && s.unit !== 'packets') return {};
  if (s.unit === 'seeds') return { qty: s.qty + back };
  const left = (Store.seedsLeft(s) || 0) + back;
  const qty = s.count ? Math.max(s.qty, Math.ceil(left / s.count)) : Math.max(s.qty + packets, 1);
  return { qty, left: left === qty * s.count ? null : left };
}
/* Percent expected to sprout: yours, or the usual for that plant. */
const sproutRate = (s) => (Number.isFinite(s.germ) && s.germ > 0 ? s.germ : Plants.find(s)?.germ || 75);
/* One in ten extra covers seedlings that are lost after they sprout. */
const seedsToStart = (s, plants) => Math.ceil((plants / (sproutRate(s) / 100)) * 1.1 - 1e-9);
const TESTS = { all: (s) => !s.wish, sow: (s) => !s.wish && sowNow(s), low: isLow, old: (s) => !s.wish && isOld(s), wish: (s) => s.wish === true };

/* Seeds you already have under the same name, so you don't buy them twice. */
const sameName = (t) => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
const twins = (name, type, id) => (sameName(name) ? seeds.filter((x) => x.id !== id && sameName(x.name) === sameName(name) && (x.type === type || x.type === 'Other' || type === 'Other')) : []);

/* ---------- List ---------- */
function flags(s) {
  if (s.wish) return [h('span', { className: 'flag low' }, 'Wish list')];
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
    !s.wish && h('span', { className: 'qty' }, amount(s), seedsText(s) && h('small', {}, seedsText(s)))));
}

function draw() {
  const words = $('search').value.toLowerCase().split(/\s+/).filter(Boolean);
  const groups = Object.keys(GROUPS).filter((g) => seeds.some((s) => !s.wish && categoryOf(s) === g));
  const labels = { ...FILTERS, ...(groups.length > 1 ? Object.fromEntries(groups.map((g) => [g, GROUPS[g]])) : {}) };
  if (!labels[filter]) filter = 'all';
  const passes = (key) => TESTS[key] || ((s) => !s.wish && categoryOf(s) === key);
  const shown = seeds
    .filter(passes(filter))
    .filter((s) => {
      const hay = [s.name, s.type, categoryOf(s), s.brand, s.place, s.barcode, s.notes, s.year].join(' ').toLowerCase();
      return words.every((w) => hay.includes(w));
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const owned = seeds.filter((s) => !s.wish).length;
  $('summary').textContent = owned ? `${owned} ${owned === 1 ? 'variety' : 'varieties'} saved` : '';
  $('filters').replaceChildren(...Object.entries(labels).map(([key, label]) => h('button', {
    type: 'button', className: 'chip', 'aria-pressed': String(filter === key),
    onclick: () => { filter = key; draw(); },
  }, `${label} ${seeds.filter(passes(key)).length}`)));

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

let updateReady = false;
function drawNotice() {
  let text = '';
  if (isIPhone && !isInstalled) {
    text = 'Before adding seeds: tap Share, then Add to Home Screen, and open the app from there. Seeds added in Safari stay in Safari, and iPhone may clear them.';
  } else if (seeds.length >= 5 && (daysSinceBackup() ?? 999) > 30) {
    text = 'Your seeds are saved only on this phone. Tap More, then Backup, to keep a spare copy.';
  }
  const jobs = Today.waiting();
  $('notice').replaceChildren(...[
    updateReady && h('div', { className: 'notice' }, h('p', {}, 'A new version of the app is ready.'), h('button', { type: 'button', onclick: () => location.reload() }, 'Update now')),
    text && h('p', { className: 'notice' }, text),
    jobs > 0 && h('button', { type: 'button', className: 'second wide jobs', onclick: () => Today.show() }, `${jobs} garden ${jobs === 1 ? 'job' : 'jobs'} to do now`),
  ].filter(Boolean));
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

const field = (label, control, hint) => h('label', { className: 'field' }, h('span', {}, label), control, hint && h('small', {}, hint));
function textBox(value, props = {}) {
  const el = h('input', { type: 'text', autocomplete: 'off', ...props, value: String(value ?? '') });
  // Safari keeps calling a form unfinished after an optional date is cleared. Changing `required` makes it look again.
  if (el.type === 'date') ['input', 'change'].forEach((e) => el.addEventListener(e, () => { if (!el.value) { const { required } = el; el.required = !required; el.required = required; } }));
  return el;
}

/* Photos inside a form: take, choose, preview and remove. */
function photoPicker(start, save, onChange, onPhoto = () => {}) {
  let photos = start.map((p) => ({ ...p, url: URL.createObjectURL(p.blob) }));
  const removed = [];
  let adding = 0;
  const strip = h('div', { className: 'photos' });
  const drawPhotos = () => strip.replaceChildren(...photos.map((p, i) => h('figure', {},
    h('img', { src: p.url, alt: `Photo ${i + 1}` }),
    h('button', { type: 'button', className: 'second small', 'aria-label': `Remove photo ${i + 1}`, onclick: () => {
      removed.push(p.id); URL.revokeObjectURL(p.url); photos = photos.filter((x) => x !== p); onChange(); drawPhotos();
    } }, 'Remove'))));
  async function addPhotos(files) {
    onChange(); adding += 1; save.disabled = true;
    for (const file of files) {
      try {
        const blob = await Store.shrink(file);
        photos.push({ id: crypto.randomUUID(), blob, url: URL.createObjectURL(blob) });
        drawPhotos();
        onPhoto(file);
      } catch (err) { fail('That photo could not be read. Try another.')(err); }
    }
    adding -= 1; save.disabled = adding > 0;
  }
  drawPhotos();
  return {
    parts: [strip, h('div', { className: 'row' },
      fileButton('Take photo', { accept: 'image/*', capture: 'environment' }, addPhotos),
      fileButton('Choose photos', { accept: 'image/*', multiple: true }, addPhotos))],
    add: addPhotos,
    get photos() { return photos; },
    removed,
    cleanup: () => photos.forEach((p) => URL.revokeObjectURL(p.url)),
  };
}

/* ---------- Scan ---------- */
function showScan() {
  const video = h('video', { muted: true, autoplay: true, playsinline: '' });
  const status = h('p', { className: 'hint', role: 'status' }, 'Hold the barcode inside the frame, about 6 inches away.');
  let stop = () => {};
  const typed = h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', 'aria-label': 'Barcode number', placeholder: 'Barcode number' });

  openSheet('Scan a packet', [
    h('div', { className: 'camera' }, video, h('div', { className: 'frame', 'aria-hidden': 'true' })),
    status,
    fileButton('Use a photo of the packet', { accept: 'image/*' }, async ([file]) => {
      status.textContent = 'Reading the photo…';
      try {
        const code = await Scanner.readPhoto(file);
        if (!sheet.open || !status.isConnected) return; // the scan screen was closed while reading
        handleCode(code, file);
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
      : 'The camera is not available here. Use a photo of the packet, or type the number.';
  });
}

/* Opens the plant or tray on a printed tag (tags.js). */
async function openTag({ seedId, trayId }) {
  if (trayId && Care.clean(await Store.getDoc('care')).trays.some((t) => t.id === trayId)) { await Care.showTray(trayId); return; }
  if (seeds.some((s) => s.id === seedId)) { await showSeed(seedId); return; }
  openSheet('Plant tag', [
    h('p', {}, 'This tag is for a plant or tray that is not on this phone. It may have been deleted.'),
    h('button', { type: 'button', className: 'second wide', onclick: showScan }, 'Scan another'),
  ]);
}

function handleCode(code, photo = null) {
  const tag = Tags.read(code);
  if (tag) { openTag(tag).catch(fail('That tag could not be opened. Try again.')); return; }
  const matches = code ? seeds.filter((s) => s.barcode === code) : [];
  if (!matches.length) {
    showForm(null, code, photo);
    if (!photo) toast('New barcode. Take a photo of the packet to fill in the rest.');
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
  let entries = [];
  try { entries = await Store.journalFor(id); } catch (err) { fail('The journal could not be opened.')(err); }
  const urls = photos.map((p) => URL.createObjectURL(p.blob));
  const link = (blob) => { const u = URL.createObjectURL(blob); urls.push(u); return u; };
  const own = [...urls];

  const count = h('output', { className: 'count' });
  const less = h('button', { type: 'button', className: 'step', 'aria-label': 'One less', onclick: () => change(-1) }, '−');
  const mark = h('span', { className: 'flags' });
  const drawCount = () => {
    count.textContent = amount(s);
    less.disabled = s.qty === 0;
    mark.replaceChildren(...flags(s).filter(Boolean));
    drawSeeds();
  };
  const change = (by) => {
    const qty = Math.max(0, Math.round((s.qty + by) * 100) / 100);
    return update({ qty, left: leftAfter(s, qty) });
  };
  /* The line under the packets: how many actual seeds, and a box to take some away. */
  const inside = h('div', { className: 'inside' });
  function drawSeeds() {
    const n = Store.seedsLeft(s);
    const ask1 = (label, button, act, max) => {
      const box = textBox('', { type: 'number', min: '1', max, step: '1', inputmode: 'numeric', required: true });
      return h('form', { className: 'row typed', onsubmit: (e) => { e.preventDefault(); act(Number(box.value)); } }, field(label, box), h('button', { className: 'second' }, button));
    };
    inside.replaceChildren(...(s.wish || s.qty === 0 ? [] : n !== null ? [
      s.unit === 'packets' && h('p', { className: 'total' }, `${seedsText(s)} left`),
      s.unit === 'packets' && s.count > 0 && h('p', { className: 'hint' }, `${seedWords(s.count)} in each full packet`),
      s.unit === 'packets' && s.count > 0 && photos.length > 0 && readCount(true),
      ask1('Seeds you used', 'Take away', async (used) => {
        if (used > n) { toast(`You only have ${seedWords(n)}.`); return; }
        if (await update(afterUsing(s, used))) toast(`${seedWords(used)} taken away. ${seedWords(n - used)} left.`);
      }, '99999'),
    ] : s.unit === 'packets' ? [
      ask1('How many seeds are in each packet?', 'Save', (count) => update({ count }), '99999'),
      photos.length > 0 && readCount(),
    ] : []).filter(Boolean));
  }
  /* Reads the count off the packet photos already saved with this seed. */
  function readCount(again = false) {
    const note = h('p', { className: 'hint', role: 'status' });
    const go = h('button', { type: 'button', className: 'second wide', onclick: async () => {
      go.disabled = true;
      note.textContent = 'Reading the photos… The first time takes longer.';
      try {
        let grams = null;
        for (const p of photos) {
          const got = await closer(p.blob);
          if (!note.isConnected) return;
          const found = got.more.count;
          if (found && found === s.count) { note.textContent = `The packet says ${seedWords(found)}, the same as you have.`; go.disabled = false; return; }
          if (found && again && !(await ask(`Change it to ${seedWords(found)}?`, `The packet says ${seedWords(found)} in each packet. You have ${s.count.toLocaleString('en-US')} saved.`, `Use ${found.toLocaleString('en-US')}`, 'Keep mine'))) { note.textContent = ''; go.disabled = false; return; }
          if (found) { if (await update({ count: found })) toast(`The packet says ${seedWords(found)}.`); return; }
          grams ||= got.grams;
        }
        const guess = countFromWeight(s, grams);
        if (guess && await ask(`Use about ${seedWords(guess.n)}?`, `The packet prints a weight (${weightWords(grams)}), not a count. That much is usually ${guess.words}.`, 'Use it')) { await update({ count: guess.n }); return; }
        note.textContent = `No count could be read. Tap Edit seed and take a closer photo of the small print, or type the number ${again ? 'there' : 'above'}.`;
      } catch (err) { console.error(err); note.textContent = navigator.onLine ? 'The photos could not be read. Type the number above.' : 'The packet reader needs the internet the first time you use it.'; }
      go.disabled = false;
    } }, again ? 'Read it again from my photos' : 'Read it from my photos');
    return h('div', {}, go, note);
  }
  let kept = { qty: s.qty, left: s.left, count: s.count, wish: s.wish }; // what is really saved
  async function update(next) {
    const wished = s.wish;
    Object.assign(s, next);
    if (s.qty > 0) s.wish = false; // bought it
    s.updatedAt = new Date().toISOString();
    drawCount();
    draw();
    const now = { qty: s.qty, left: s.left, count: s.count, wish: s.wish };
    try { await Store.saveSeed(s); kept = now; if (wished && !s.wish) toast(`${s.name} moved from your wish list to your seeds.`); return true; } catch (err) {
      Object.assign(s, kept); drawCount(); draw();
      fail('The new count was not saved. Try again.')(err);
      return false;
    }
  }
  drawCount();

  const fact = (label, value) => (value ? [h('dt', {}, label), h('dd', {}, value)] : []);
  const life = s.year && (isOld(s)
    ? `Usually good through ${lastGoodYear(s)}. Test a few before you plant.`
    : `Usually good through ${lastGoodYear(s)}`);

  openSheet(s.name, [
    scanned && h('p', { className: 'hint' }, 'Found it. Change the count below, or add this barcode as a different seed.'),
    own.length > 0 && h('div', { className: 'photos' }, own.map((u, i) => h('img', { src: u, alt: `${s.name}, photo ${i + 1}` }))),
    h('div', { className: 'stepper' }, less, count, h('button', { type: 'button', className: 'step', 'aria-label': 'One more', onclick: () => change(1) }, '+')),
    inside, mark,
    glance(s),
    h('h3', {}, 'About this seed'),
    h('dl', {}, ...[
      fact('Type', s.type), fact('Brand', s.brand), fact('Packed for', s.year && String(s.year)), fact('Seed life', life),
      fact('Stored in', s.place), fact('Sow in', s.months.map((m) => MONTHS[m - 1]).join(', ')),
      fact('Germination', Number.isFinite(s.germ) && `${s.germ}%`), fact('Days to harvest', s.days && `About ${s.days}`), fact('Barcode', s.barcode),
      ...Object.entries(Store.DETAILS).filter(([key, d]) => key !== 'link' && !d.amount && !GLANCE.includes(key)).map(([key, d]) => fact(d.label.replace(' ($)', ''),
        key === 'price' ? s.price && `$${s.price.toFixed(2)}` : key === 'bought' ? s.bought && longDay(s.bought) : s[key] && String(s[key]))),
      fact('Notes', s.notes)].flat()),
    /^https?:\/\//i.test(s.link || '') && h('a', { className: 'button second wide', href: s.link, target: '_blank', rel: 'noopener' }, 'Open its web page'),
    h('button', { type: 'button', className: 'wide', onclick: () => showForm(s) }, 'Edit seed'),
    ...startPart(s),
    ...journalPart(s, entries, link), ...exampleFor(s), ...companionsFor(s), ...Library.savingFor(s), ...Library.herbFor(s),
    scanned && h('button', { type: 'button', className: 'second wide', onclick: () => showForm(null, s.barcode) }, 'Add a different seed'),
    scanned && h('button', { type: 'button', className: 'second wide', onclick: showScan }, 'Scan another'),
    h('button', { type: 'button', className: 'plain red wide', onclick: async () => {
      if (!(await ask(`Delete ${s.name}?`, 'This removes the seed, its photos and its journal from this phone. It can’t be undone.', 'Delete seed'))) return;
      try {
        await Store.remove(s.id);
        seeds = seeds.filter((x) => x.id !== s.id);
        closeSheet(); draw(); toast(`${s.name} deleted.`);
      } catch (err) { fail('The seed was not deleted. Try again.')(err); }
    } }, 'Delete seed'),
  ], { cleanup: () => urls.forEach((u) => URL.revokeObjectURL(u)) });
}

/* ---------- How many to start, and germination tests ---------- */
function startPart(s) {
  const known = Number.isFinite(s.germ) && s.germ > 0;
  const want = textBox('', { type: 'number', min: '1', max: '9999', step: '1', inputmode: 'numeric', placeholder: '12' });
  const answer = h('p', { role: 'status', className: 'lines' });
  want.addEventListener('input', () => {
    const plants = Number(want.value);
    const need = seedsToStart(s, plants);
    answer.textContent = plants > 0 && want.validity.valid ? `Start ${need} ${need === 1 ? 'seed' : 'seeds'}.${Store.seedsLeft(s) !== null && Store.seedsLeft(s) < need ? ` You have ${seedsText(s).toLowerCase() || seedWords(s.qty)}.` : ''}` : '';
  });
  const planted = textBox('10', { type: 'number', min: '1', max: '999', step: '1', inputmode: 'numeric', required: true });
  const sprouted = textBox('', { type: 'number', min: '0', max: '999', step: '1', inputmode: 'numeric', required: true });
  return [
    h('h3', {}, 'How many to start'),
    field('Plants you want', want, `${known ? `Uses ${s.germ}% germination` : `No germination rate is saved, so this uses ${sproutRate(s)}%, a cautious figure`}, plus 10% extra for lost seedlings.${isOld(s) ? ' This seed is old, so test it first.' : ''}`),
    answer,
    h('details', {}, h('summary', {}, 'Germination tests'),
      ...(s.tests || []).map((t) => h('p', {}, `${longDay(t.date)}: ${t.sprouted} of ${t.planted} sprouted (${Math.round((t.sprouted / t.planted) * 100)}%)`)),
      h('form', { onsubmit: async (e) => {
        e.preventDefault();
        const test = { date: new Date().toLocaleDateString('en-CA'), planted: Number(planted.value), sprouted: Number(sprouted.value) };
        if (test.sprouted > test.planted) { toast('More sprouted than you planted. Check the numbers.'); return; }
        const next = { ...s, germ: Math.round((test.sprouted / test.planted) * 100), tests: [test, ...(s.tests || [])], updatedAt: new Date().toISOString() };
        try { await Store.saveSeed(next); seeds = seeds.map((x) => (x.id === s.id ? next : x)); await showSeed(s.id); draw(); toast(`Germination rate set to ${next.germ}%.`); } catch (err) { fail('The test was not saved. Try again.')(err); }
      } }, h('div', { className: 'row' }, field('Seeds tested', planted), field('Sprouted', sprouted)), h('button', { className: 'second wide' }, 'Save test'))),
  ];
}

/* ---------- Planting plan and companions ---------- */
const shortDay = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
// The year is added when it isn't the season being planned: fall garlic is dug the next summer.
const dates = (j) => `${shortDay(j.from)} to ${shortDay(j.to)}${j.from.getFullYear() === Guide.season() ? '' : `, ${j.to.getFullYear()}`}`;
/* When to start picking. Garlic goes by the calendar, not by days: Maryland Extension says around July 1. */
function pickDates(seed, from, to) {
  const days = harvestDays(seed);
  if (!days) return null;
  if (Plants.find(seed)?.name === 'Garlic' && !seed.days) {
    const year = from.getFullYear() + (from.getMonth() > 6 ? 1 : 0);
    return { from: new Date(year, 5, 20), to: new Date(year, 6, 15), note: 'Dig when about half the leaves are brown.' };
  }
  return { from: addDays(from, days), to: addDays(to, days + 14) };
}

/* Days to harvest or bloom: the packet's number, or the usual one. */
const harvestDays = (s) => s.days || Plants.find(s)?.days || (Planner.familyOf(s.type) && Planner.CROPS[s.type].days) || null;

function usualStart(s) {
  const first = Guide.jobs({ ...s, start: '' });
  if (!first.length) return '';
  return first.length === 1 ? 'Sow outside' : first[1].either ? 'Either one' : 'Start indoors';
}

/* What you need to know to plant it. Anything the packet didn't say comes from
   growing guides and gets a star. */
const GLANCE = ['category', 'hardy', 'start', 'when', 'depth', 'space', 'rows', 'sprout', 'temp', 'height', 'sun', 'treat'];
function glance(s) {
  const plant = Plants.find(s);
  const year = Guide.season();
  const first = Guide.jobs(s, year);
  const out = first.find((j) => j.k === 'out');
  const days = harvestDays(s);
  let stars = first.length > 0;
  const star = (own, usual) => { if (own) return own; if (!usual) return ''; stars = true; return `${usual}\u00a0*`; };
  const pair = (label, value) => (value ? [h('dt', {}, label), h('dd', {}, value)] : []);
  const mine = s.months?.length ? s.months.map((m) => MONTHS[m - 1]).join(', ') : '';
  const rows = [
    pair('Category', star(s.category, categoryOf(s))),
    pair('Frost hardy?', star(s.hardy, plant?.hardy)),
    pair('Where to start it', star(s.start, usualStart(s))),
    ...[...first, ...Guide.second(s, year)].map((j) => pair(j.job, `${dates(j)}\u00a0*`)),
    pair('You chose to sow in', mine),
    pair('Packet says', s.when),
    pair('Planting depth', star(s.depth, plant?.depth)),
    pair('Space between plants', star(s.space, plant?.space)),
    pair('Space between rows', star(s.rows, plant?.rows)),
    pair('Days to sprout', star(s.sprout, plant?.sprout)),
    pair('Soil temperature to sprout', star(s.temp, plant?.temp)),
    pair('Before planting', star(s.treat, plant?.treat)),
    pair('Sunlight', star(s.sun, plant?.sun)),
    pair('Full-grown height', star(s.height, plant?.height)),
    pair(categoryOf(s) === 'Flower' ? 'Should bloom' : 'Should be ready', out && days ? `About ${shortDay(addDays(out.from, days))} to ${shortDay(addDays(out.to, days + 14))}\u00a0*` : ''),
  ].filter(Boolean).flat();
  return h('section', { className: 'glance' }, h('h3', {}, `Planting guide, ${year}`),
    rows.length ? h('dl', {}, rows) : h('p', { className: 'hint' }, 'No guide for this one yet. Follow the packet.'),
    stars && h('p', { className: 'hint' }, '* From growing guides and your frost dates. If the packet says something different, go by the packet.'));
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

const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/* Every job for the year, with the bed it belongs to when there is a garden plan.
   Checking off a job moves the ones that depend on it. */
function yearJobs(year) {
  return seeds.filter((s) => s.qty > 0 || Today.begun(s.id, year) || Garden.startedOn(s.id, year)).flatMap((seed) => {
    const places = Garden.placesFor(seed.id, year);
    const where = (round) => places.filter((p) => p.entry.round === round).map((p) => p.bed.name).join(' and ');
    const first = Guide.jobs(seed, year).map((j) => ({ ...j, where: j.k === 'out' ? where(1) : '' }));
    // Sown outside in a winter jug, so there is no need to start it indoors too.
    if (Today.doneOn(seed.id, year, 'jug') && !Today.doneOn(seed.id, year, 'inside')) first.splice(0, first.length, ...first.filter((j) => j.k !== 'inside'));
    const inside = first.find((j) => j.k === 'inside');
    const out = first.find((j) => j.k === 'out');
    const began = inside && Today.doneOn(seed.id, year, 'inside');
    if (began) {
      const ready = addDays(began, inside.weeks * 7);
      if (ready > out.from) { out.from = ready; if (out.to < ready) out.to = addDays(ready, 6); }
      first.push({ k: 'sprout', job: 'Check for sprouts', from: addDays(began, 7), to: addDays(began, 21), where: '' });
    }
    if (inside && (began || !out.either)) {
      first.push({ k: 'harden', job: 'Get used to outdoors (harden off)', from: addDays(out.from, -10), to: addDays(out.from, -1), where: '' });
    }
    const days = harvestDays(seed);
    if (out && days) {
      const planted = Today.doneOn(seed.id, year, 'out');
      first.push({ k: 'pick', job: categoryOf(seed) === 'Flower' ? 'Should bloom, about' : 'Start picking, about', ...pickDates(seed, planted || out.from, planted || out.to), where: where(1) });
    }
    const spots = places.filter((p) => p.entry.round === 2);
    const again = Guide.second(seed, year).flatMap((j) => (j.k !== 'out2' || !spots.length ? [{ ...j, where: '' }]
      // The bed has to be free first, so use the dates worked out for that bed.
      : spots.map((p) => ({ ...j, bedId: p.bed.id, from: new Date(p.entry.from), to: new Date(p.entry.to), where: `${p.bed.name}, after ${p.entry.after}` }))));
    return [...first, ...again, ...Chores.extra(seed, year, [...first, ...again], places)].map((j) => ({ ...j, seed, year }));
  }).sort((a, b) => a.from - b.from || a.seed.name.localeCompare(b.seed.name));
}

function showPlan() {
  const year = Guide.season();
  const area = h('div', {});
  const frostBox = (value, from, to, save) => {
    const box = h('input', { type: 'date', required: true, min: `${year}-${from}`, max: `${year}-${to}`, value: `${year}-${value}` });
    box.addEventListener('change', async () => {
      if (!box.value || !box.validity.valid) { toast('That date is outside the usual range.'); return; }
      save(box.value.slice(5));
      try { await Garden.refresh(); } catch (err) { fail('The garden plan was not updated. Try again.')(err); }
      drawPlan(); draw();
    });
    return box;
  };

  function drawPlan() {
    const today = new Date(new Date().setHours(0, 0, 0, 0));
    const months = new Map();
    for (const j of yearJobs(year)) {
      const key = `${j.from.getFullYear()}-${j.from.getMonth()}`; // garlic is picked the year after
      months.set(key, [...(months.get(key) || []), j]);
    }
    const untimed = seeds.filter((s) => s.qty > 0 && !Guide.jobs(s).length);
    area.replaceChildren(
      ...[...months.values()].flatMap((list) => [
        h('h3', {}, list[0].from.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })),
        h('ul', { className: 'pairs' }, list.map((j) => {
          const done = Today.markOf(j);
          const past = j.to < today || Boolean(done);
          return h('li', { className: past ? 'past' : '' },
            h('button', { type: 'button', className: 'plain link', onclick: () => showSeed(j.seed.id) }, j.seed.name),
            !past && j.from <= today && h('span', { className: 'flag low' }, 'Now'),
            h('span', { className: 'why' }, `${j.job}: ${dates(j)}${done === 'skip' ? ' (skipped)' : done ? ' (done)' : past ? ' (past)' : ''}`),
            j.where && h('span', { className: 'have' }, `In ${j.where}`));
        })),
      ]),
      ...(untimed.length ? [h('h3', {}, 'Follow the packet'), h('p', {}, untimed.map((s) => s.name).join(', '))] : []),
      ...(seeds.some((s) => s.qty > 0) ? [] : [h('p', { className: 'empty' }, 'Add seeds and their planting dates will show up here.')]));
  }
  drawPlan();

  openSheet(`${year} calendar`, [
    h('p', {}, `Set for Zone ${Guide.ZONE}, south-central Pennsylvania. Dates are counted from your average frosts.`),
    h('div', { className: 'row' },
      field('Last spring frost', frostBox(Guide.frost(), '01-01', '07-31', Guide.setFrost)),
      field('First fall frost', frostBox(Guide.fallFrost(), '08-01', '12-31', Guide.setFallFrost))),
    h('p', { className: 'hint' }, 'These are averages, so frost can come later in spring or earlier in fall. Check the forecast before planting out.'),
    area,
  ]);
}

/* ---------- Example photos ---------- */
function exampleFor(s) {
  const pictures = EXAMPLES[s.type];
  if (!pictures) return [];
  return [
    h('h3', {}, `Example: ${s.type.toLowerCase()}`),
    h('div', { className: 'examples' }, pictures.map((p) => h('figure', {},
      h('img', { src: `examples/${p.file}`, alt: p.label, loading: 'lazy' }),
      h('figcaption', {}, p.label, h('br'), 'Photo: ', h('a', { href: p.page, target: '_blank', rel: 'noopener' }, p.artist), ', ',
        p.licenseUrl ? h('a', { href: p.licenseUrl, target: '_blank', rel: 'noopener' }, p.license) : p.license, ' (resized)')))),
    h('p', { className: 'hint' }, 'These show the general type, not your exact variety, so color and shape may differ.'),
  ];
}

/* ---------- Garden journal ---------- */
const RATINGS = ['', 'Great', 'Good', 'Mixed', 'Poor'];
const longDay = (iso) => new Date(`${iso}T12:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

function journalPart(s, entries, link) {
  return [
    h('h3', {}, 'How it grew'),
    ...entries.map((e) => h('article', { className: 'entry' },
      h('div', { className: 'entry-top' }, h('strong', {}, longDay(e.date)), e.rating && h('span', { className: 'flag rating' }, e.rating),
        h('button', { type: 'button', className: 'plain small', 'aria-label': `Edit entry from ${longDay(e.date)}`, onclick: () => showEntry(s, e) }, 'Edit')),
      e.harvest && h('p', {}, `Harvest: ${e.harvest}`),
      e.notes && h('p', { className: 'lines' }, e.notes),
      e.photos.length > 0 && h('div', { className: 'photos' }, e.photos.map((b, i) => h('img', { src: link(b), alt: `${s.name} on ${longDay(e.date)}, photo ${i + 1}` }))))),
    !entries.length && h('p', { className: 'hint' }, 'Keep notes and photos of how this seed does each season.'),
    h('button', { type: 'button', className: 'second wide', onclick: () => showEntry(s) }, 'Add to journal'),
  ];
}

function showEntry(s, old = null) {
  let dirty = false;
  const today = new Date().toLocaleDateString('en-CA');
  const date = textBox(old?.date ?? today, { type: 'date', required: true, max: today });
  const rating = h('select', {}, RATINGS.map((r) => h('option', { value: r }, r || 'Too early to say')));
  rating.value = old?.rating ?? '';
  const harvest = textBox(old?.harvest, { placeholder: '12 pounds' });
  const notes = h('textarea', { rows: 5, value: old?.notes ?? '', placeholder: 'How it came up, grew, tasted, and what you would change' });
  const save = h('button', { className: 'wide' }, old ? 'Save changes' : 'Save entry');
  const picker = photoPicker((old?.photos ?? []).map((blob) => ({ id: crypto.randomUUID(), blob })), save, () => { dirty = true; });

  openSheet(`${s.name} journal`, h('form', { oninput: () => { dirty = true; }, onsubmit: async (e) => {
    e.preventDefault();
    if (!rating.value && !harvest.value.trim() && !notes.value.trim() && !picker.photos.length) { toast('Add a note, photo, harvest or rating first.'); return; }
    save.disabled = true;
    try {
      await Store.saveEntry({ id: old?.id ?? crypto.randomUUID(), seedId: s.id, date: date.value, rating: rating.value,
        harvest: harvest.value.trim(), notes: notes.value.trim(), photos: picker.photos.map((p) => p.blob) });
      await showSeed(s.id); toast('Journal saved.');
    } catch (err) { save.disabled = false; fail('The entry was not saved. Try again.')(err); }
  } },
  ...picker.parts,
  field('Date', date), field('How did it go?', rating), field('Harvest', harvest), field('Notes', notes), save,
  old && h('button', { type: 'button', className: 'plain red wide', onclick: async () => {
    if (!(await ask('Delete this entry?', 'This removes its notes and photos. It can’t be undone.', 'Delete entry'))) return;
    try { await Store.removeEntry(old.id); await showSeed(s.id); } catch (err) { fail('The entry was not deleted. Try again.')(err); }
  } }, 'Delete entry')), {
    closeLabel: 'Back',
    leave: async () => {
      if (!dirty || await ask('Discard your changes?', 'What you entered here has not been saved.', 'Discard', 'Keep editing')) showSeed(s.id);
      return false;
    },
    cleanup: picker.cleanup,
  });
}

/* ---------- Seed counts from packets ---------- */
/* A second, closer look for the count, which is often in the smallest print. */
const closer = async (file) => Packet.understand(await Words.read(await Store.toCanvas(file, 2880), 1920));
/* The usual number of seeds in a weight, for packets that print no count. */
function countFromWeight(s, grams) {
  const range = Plants.find(s)?.perGram;
  if (!range || !grams) return null;
  const round = (n) => { const step = n < 20 ? 1 : n < 200 ? 5 : 10 ** Math.floor(Math.log10(n)) / 20; return Math.max(1, Math.round(n / step) * step); };
  const [low, high] = range.map((x) => round(x * grams));
  return { n: round(grams * (range[0] + range[1]) / 2), words: low === high ? `about ${seedWords(low)}` : `${low.toLocaleString('en-US')} to ${seedWords(high)}` };
}
const weightWords = (g) => (g < 1 ? `${Math.round(g * 1000)} milligrams` : `${Math.round(g * 10) / 10} ${g === 1 ? 'gram' : 'grams'}`);

/* ---------- Add / edit ---------- */
async function showForm(seed, barcode = '', photo = null) {
  const isNew = !seed;
  const s = seed ?? { name: '', type: 'Other', brand: '', barcode, qty: 1, unit: 'packets', lowAt: 1, year: null, place: '', days: null, germ: null, months: [], notes: '' };
  let photos = [];
  if (!isNew) {
    try { photos = await Store.photosFor(s.id); } catch (err) { fail('That seed could not be opened. Try again.')(err); return; }
  }
  let dirty = false;

  const input = textBox;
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
  const wish = h('input', { type: 'checkbox', checked: s.wish === true });
  const owned = h('div', { className: 'row' }, field('How many', qty), field('Counted in', unit));
  const actual = h('div', { className: 'row' });
  const syncWish = () => { owned.hidden = wish.checked; qty.disabled = wish.checked; actual.hidden = wish.checked || unit.value !== 'packets'; };
  let counted = unit.value;
  unit.addEventListener('change', () => { // keeps the number of seeds when you switch how they are counted
    const perPacket = Number(extra.count.value) || null;
    const was = { qty: Number(qty.value), unit: counted, count: perPacket, left: extra.left.value === '' ? null : Number(extra.left.value) };
    const total = Store.seedsLeft(was);
    if (total && counted === 'packets' && unit.value === 'seeds') qty.value = String(total);
    if (total && counted === 'seeds' && unit.value === 'packets') {
      qty.value = String(perPacket ? Math.ceil(total / perPacket) : 1);
      extra.left.value = String(total); typed.add('left');
    }
    counted = unit.value;
    syncWish();
  });
  wish.addEventListener('change', () => { if (!wish.checked && Number(qty.value) === 0) qty.value = '1'; syncWish(); });
  syncWish();

  const extra = {};
  for (const [key, d] of Object.entries(Store.DETAILS)) {
    const value = s[key] ?? '';
    if (d.pick) {
      extra[key] = h('select', {}, h('option', { value: '' }, 'Not set'), d.pick.map((o) => h('option', { value: o }, o)));
      extra[key].value = value;
    } else extra[key] = input(value, { type: d.type || 'text', placeholder: d.hint || '', ...(d.type === 'number' ? { min: '0', step: d.step, inputmode: 'decimal' } : {}) });
  }
  /* The facts that matter most, worked out again whenever the name, type or a fact changes. */
  const summary = h('div', {});
  const drawSummary = () => {
    const now = { ...s, name: name.value, type: type.value, days: days.value ? Number(days.value) : null, ...Object.fromEntries(Object.entries(extra).map(([key, el]) => [key, el.value])) };
    const plant = Plants.find(now);
    const expect = { category: categoryOf({ ...now, category: '' }), hardy: plant?.hardy, start: usualStart(now) };
    for (const [key, usual] of Object.entries(expect)) {
      extra[key].options[0].textContent = usual ? `${usual} (usual)` : 'Not set';
    }
    for (const key of ['depth', 'space', 'rows', 'height', 'sprout', 'temp']) extra[key].placeholder = plant?.[key] ? `Usually ${plant[key]}` : Store.DETAILS[key].hint;
    extra.left.placeholder = Number(qty.value) > 0 && Number(extra.count.value) > 0 ? String(Math.round(qty.value * extra.count.value)) : '';
    summary.replaceChildren(...(plant || Guide.jobs(now).length ? [glance(now)] : []));
  };
  actual.append(field('Seeds in each packet', extra.count), field('Seeds left now', extra.left, 'Only if you opened one'));
  const moreTitle = h('summary', {}, 'More packet details');
  const mainFields = Object.entries(Store.DETAILS).filter(([, d]) => d.main).map(([key, d]) => field(d.label, extra[key]));
  const more = h('details', {}, moreTitle, Object.entries(Store.DETAILS).filter(([, d]) => !d.main && !d.amount).map(([key, d]) => field(d.label, extra[key])));

  /* Says so when you already have this variety, before you buy or add it again. */
  const have = h('div', { role: 'status' });
  const checkTwins = () => {
    const found = isNew ? twins(name.value, type.value, s.id) : [];
    have.replaceChildren(...found.slice(0, 3).map((x) => h('p', { className: 'notice' }, x.wish ? `${x.name} is on your wish list. To move it to your seeds, open it and tap +.`
      : `You already have ${x.name}: ${amount(x)}${x.place ? `, in ${x.place}` : ''}${x.year ? `, packed for ${x.year}` : ''}.`)));
  };
  name.addEventListener('input', checkTwins);
  type.addEventListener('change', checkTwins);

  /* Fills in what a packet photo says, but never over something you typed or chose. */
  const news = h('div', { className: 'reading', role: 'status' });
  const typed = new Set();
  const filled = new Map();
  const boxes = { name, type, brand, days, germ, year, code, ...extra };
  const LABELS = { name: 'Variety name', type: 'Type', brand: 'Brand', days: 'Days to harvest', germ: 'Germination rate', year: 'Packed for year', code: 'Barcode',
    ...Object.fromEntries(Object.entries(Store.DETAILS).map(([key, d]) => [key, d.label])) };
  Object.entries(boxes).forEach(([key, el]) => el.addEventListener('input', () => { typed.add(key); filled.delete(key); el.classList.remove('from-photo'); }));
  const empty = (key) => (key === 'type' ? type.value === 'Other' : boxes[key].value === '');
  const clash = new Map(); // what two photos of the same packet disagree on
  const put = (key, value) => {
    if (value === null || value === undefined || value === '' || typed.has(key)) return;
    if (!empty(key)) {
      if (filled.has(key) && !['name', 'code', 'when', 'care', 'start'].includes(key) && boxes[key].value.toLowerCase() !== String(value).toLowerCase()) clash.set(key, `${LABELS[key]} (${boxes[key].value} or ${value})`);
      return;
    }
    boxes[key].value = String(value);
    boxes[key].classList.add('from-photo');
    filled.set(key, LABELS[key]);
    dirty = true;
  };
  const names = new Set();
  let reading = 0;
  let printed = null; // the count the packet prints
  let weight = null;  // or its weight, in grams
  async function readPacket(file) {
    reading += 1;
    news.replaceChildren(h('p', { className: 'hint' }, 'Reading the packet… The first time takes longer.'));
    let problem = '';
    try {
      const found = await Scanner.readPhoto(file).catch(() => '');
      if (!news.isConnected || !sheet.open) return;
      put('code', found);
      // The first digits of a barcode belong to the company, so your own seeds can name the brand.
      const same = /^\d{12}$/.test(code.value) && seeds.find((x) => x.brand && x.barcode.length === 12 && x.barcode.slice(0, 6) === code.value.slice(0, 6));
      const got = Packet.understand(await Words.read(await Store.toCanvas(file, 1800)));
      if (!news.isConnected || !sheet.open) return;
      for (const key of ['name', 'type', 'brand', 'days', 'germ', 'year']) put(key, got[key]);
      for (const [key, value] of Object.entries(got.more)) if (key !== 'count') put(key, value);
      let { count } = got.more; let { grams } = got;
      if (!count && !(extra.count.value && !isNew)) {
        news.replaceChildren(h('p', { className: 'hint' }, 'Looking closer for the number of seeds…'));
        const again = await closer(file);
        if (!news.isConnected || !sheet.open) return;
        count = again.more.count; grams ||= again.grams;
      }
      if (count) printed = count;
      weight ||= grams;
      const inMore = Object.keys(extra).filter((key) => filled.has(key) && !Store.DETAILS[key].main && !Store.DETAILS[key].amount).length;
      if (inMore) moreTitle.textContent = `More packet details (${inMore} filled in)`;
      if (same) put('brand', same.brand);
      checkTwins();
      drawSummary();
      [got.name, ...got.others].filter(Boolean).forEach((n) => names.add(n));
    } catch (err) {
      console.error(err);
      problem = navigator.onLine ? `The packet could not be read. Fill in the fields yourself, or try another photo. (${err?.message || err})` : 'The packet reader needs the internet the first time you use it. You can still fill in the fields yourself.';
    } finally { reading -= 1; }
    if (reading || !news.isConnected) return;
    const guess = printed ? null : countFromWeight({ name: name.value, type: type.value }, weight);
    const before = Number(extra.count.value) || null;
    put('count', printed || guess?.n);
    const use = printed && before && before !== printed && printed;
    clash.delete('count');
    drawSummary();
    const countNews = use ? [h('p', { className: 'notice' }, `The packet says ${seedWords(use)}, but this seed is set to ${before}.`),
      h('button', { type: 'button', className: 'second wide', onclick: (e) => {
        extra.count.value = String(use); typed.add('count'); dirty = true; drawSummary(); e.currentTarget.replaceWith(h('p', { className: 'hint' }, `Changed to ${seedWords(use)} in each packet.`));
      } }, `Use ${use}`)]
      : guess && filled.has('count') ? [h('p', { className: 'notice' }, `The packet prints a weight (${weightWords(weight)}), not a count. That much is usually ${guess.words}, so ${guess.n.toLocaleString('en-US')} is filled in as a guess. Change it if you count them.`)]
        : !before && !printed && !guess && !wish.checked && !problem ? [h('p', { className: 'notice' }, 'No seed count could be read. Look for it near the weight, then type it in “Seeds in each packet”, or take a closer photo of that part.')] : [];
    const twin = isNew && code.value && seeds.find((x) => x.barcode === code.value);
    const picks = typed.has('name') ? [] : [...names].filter((n) => n !== name.value).slice(0, 5);
    news.replaceChildren(...[
      problem ? h('p', { className: 'notice' }, problem)
        : filled.size ? h('p', { className: 'notice' }, `Filled in from the photo: ${[...filled.values()].join(', ')}. Check them before you save.`)
          : h('p', { className: 'hint' }, 'Nothing new could be read from that photo. Try the other side of the packet, flat and in good light.'),
      ...countNews,
      clash.size > 0 && h('p', { className: 'notice' }, `The photos don’t agree on: ${[...clash.values()].join(', ')}. Check the packet.`),
      twin && h('p', { className: 'hint' }, `You already have ${twin.name} with this barcode.`),
      picks.length > 0 && h('p', { className: 'hint' }, 'Wrong name? Tap the right one, or type it.'),
      picks.length > 0 && h('div', { className: 'chips wrap' }, picks.map((n) => h('button', { type: 'button', className: 'chip', onclick: (e) => {
        name.value = n; typed.add('name'); dirty = true; name.classList.remove('from-photo'); filled.delete('name'); checkTwins(); drawSummary(); e.currentTarget.parentElement.replaceChildren();
        toast(`Name changed to ${n}.`);
      } }, n)))].filter(Boolean));
  }

  const picker = photoPicker(photos.map((p) => ({ id: p.id, blob: p.blob })), save, () => { dirty = true; }, readPacket);

  drawSummary();
  type.addEventListener('change', drawSummary);
  const form = h('form', { oninput: () => { dirty = true; drawSummary(); }, onsubmit: async (e) => {
    e.preventDefault();
    if (!name.value.trim()) { name.value = ''; name.reportValidity(); return; }
    save.disabled = true;
    const num = (el) => (el.value === '' ? null : Number(el.value));
    try {
      const next = {
        ...s, ...Object.fromEntries(Object.entries(extra).map(([key, el]) => [key, Store.DETAILS[key].type === 'number' ? num(el) : el.value.trim()])),
        wish: wish.checked, tests: s.tests || [],
        id: s.id ?? crypto.randomUUID(), name: name.value.trim(), type: type.value, brand: brand.value.trim(),
        barcode: Store.cleanCode(code.value), qty: wish.checked ? 0 : num(qty) ?? 0, unit: unit.value, lowAt: num(lowAt), year: num(year),
        place: place.value.trim(), days: num(days), germ: num(germ), months: [...months].sort((a, b) => a - b), notes: notes.value.trim(),
        thumb: picker.photos.length ? await Store.thumbnail(picker.photos[0].blob) : '', updatedAt: new Date().toISOString(),
      };
      if (next.wish || next.unit !== 'packets') next.left = null;
      else if (!typed.has('left')) next.left = leftAfter(s, next.qty, next.count);
      else if (next.left === 0) Object.assign(next, { qty: 0, left: null });
      else if (next.left) { next.qty = next.count ? Math.min(next.qty || Infinity, Math.ceil(next.left / next.count)) : next.qty || 1; if (next.left === next.qty * next.count) next.left = null; }
      await Store.save(next, picker.photos, picker.removed);
      seeds = [...seeds.filter((x) => x.id !== next.id), next];
      navigator.storage?.persist?.().catch(() => {}); // asks the phone not to clear the data
      if (!isNew && (next.type !== s.type || next.days !== s.days)) await Garden.refresh(next.id);
      closeSheet(); draw(); toast(`${next.name} saved.`);
    } catch (err) {
      save.disabled = false;
      fail('The seed was not saved. Try again.')(err);
    }
  } },
    isNew && h('p', { className: 'hint' }, 'Take a photo of the packet, front and back, and the app fills in what it can read.'),
    ...picker.parts, news,
    field('Variety name', name), have,
    field('Type', type), summary,
    ...mainFields,
    h('label', { className: 'check' }, wish, h('span', {}, 'On my wish list. I don’t have it yet.')),
    owned, actual,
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
    more,
    field('Notes', notes),
    save);

  openSheet(isNew ? 'Add a seed' : 'Edit seed', form, {
    closeLabel: 'Cancel',
    leave: async () => !dirty || ask('Discard your changes?', 'What you entered here has not been saved.', 'Discard', 'Keep editing'),
    cleanup: picker.cleanup,
  });
  if (photo) picker.add([photo]);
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

/* Looks at the website for a newer version. If there is one, it clears the old app
   files (never your seeds) and opens the app again. */
async function checkUpdate() {
  let latest = 0;
  try {
    const res = await fetch(`sw.js?check=${Date.now()}`, { cache: 'no-store' });
    latest = Number(/seed-catalog-v(\d+)/.exec(res.ok ? await res.text() : '')?.[1]) || 0;
  } catch (err) { console.error(err); }
  if (!latest) { toast('Could not check. Make sure you are online and try again.'); return; }
  if (latest <= VERSION) { toast('You have the newest version.'); return; }
  try {
    for (const reg of await navigator.serviceWorker.getRegistrations()) if (reg.scope === new URL('./', location.href).href) await reg.unregister();
    for (const key of await caches.keys()) if (key.startsWith('seed-catalog-')) await caches.delete(key);
    location.reload();
  } catch (err) { fail('The update did not finish. Close the app and open it again.')(err); }
}

function showBackup() {
  const today = new Date().toLocaleDateString('en-CA'); // 2026-12-29
  const area = h('div', {});
  const since = daysSinceBackup();
  const last = h('p', { className: 'hint' }, since === null ? 'No backup made yet.' : since === 0 ? 'Last backup: today.' : `Last backup: ${since} ${since === 1 ? 'day' : 'days'} ago.`);
  const make = h('button', { type: 'button', className: 'wide', onclick: async () => {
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
    h('p', {}, 'Your seeds, photos, journal, garden map and all your other records are saved only on this phone. A backup file holds all of them, so keep it somewhere else, like iCloud Drive or email.'),
    last, make, area,
    h('h3', {}, 'Bring back a backup'),
    h('p', {}, 'Seeds, the garden map and your other records in the file replace the ones here. Anything you added to those records since that backup is lost. Seeds that aren’t in the file stay as they are.'),
    fileButton('Choose backup file', { accept: '.json,application/json' }, async ([file]) => {
      try {
        const data = Store.readBackup(await file.text());
        if (!(await ask(`Restore ${data.seeds.length} seeds?`, `Any of these seeds already on this phone will be replaced by the backup copy.${data.garden ? ' So will your garden map.' : ''}${data.docs.length ? ' Your other records, like kitchen, selling and family, go back to how they were in the backup. Anything added since then is lost.' : ''}`, 'Restore'))) return;
        await Store.restore(data);
        if (data.frost) Guide.setFrost(data.frost);
        if (data.fallFrost) Guide.setFallFrost(data.fallFrost);
        if (data.me.name || data.me.place) Today.setMe(data.me);
        seeds = await Store.allSeeds();
        await Garden.load();
        await Today.load();
        if (!data.garden) await Garden.refresh(); // the frost dates may have changed
        closeSheet(); draw(); toast(`${data.seeds.length} seeds restored.`);
      } catch (err) { fail(err.message || 'That backup could not be opened.')(err); }
    }),
    h('h3', {}, 'Spreadsheet'),
    h('p', {}, 'A list for Excel, Numbers or Google Sheets, without photos.'),
    h('button', { type: 'button', className: 'second wide', disabled: !seeds.length, onclick: (e) => {
      const spot = h('div', {});
      e.currentTarget.replaceWith(spot);
      offerFile(spot, Store.csv(seeds.map((s) => ({ ...s, category: categoryOf(s), hardy: s.hardy || Plants.find(s)?.hardy || '' }))), `seed-list-${today}.csv`);
    } }, 'Make a spreadsheet'),
    h('h3', {}, 'App update'),
    h('p', {}, `You have version ${VERSION}. Updating keeps your seeds, photos and records.`),
    h('button', { type: 'button', className: 'second wide', onclick: checkUpdate }, 'Check for an update'),
  ]);
}

/* ---------- More ---------- */
function showMore() {
  const go = (label, about, open) => h('li', {}, h('button', { type: 'button', className: 'card', onclick: open },
    h('span', { className: 'words' }, h('strong', {}, label), h('span', { className: 'sub' }, about))));
  const group = (title, ...items) => [h('h3', {}, title), h('ul', { className: 'cards' }, items)];
  openSheet('More', [
    ...group('In the garden',
      go('Ask a question', 'Answers from your own records', () => Ask.show()),
      go('Weather', 'Frost, heat and rain where you garden', () => Weather.show()),
      go('Month by month', 'What each bed holds through the year', () => Months.show()),
      go('Garden doctor', 'Work out what is wrong with a plant', () => Doctor.show()),
      go('Garden care', 'Soil and bed records, seed trays, tools and compost', () => Care.show()),
      go('Trees, water and greenhouse', 'Fruit trees, watering zones, greenhouse and new beds', () => Grounds.show())),
    ...group('Food and selling',
      go('Kitchen', 'Harvests, goals, how much to grow, and your pantry', () => Kitchen.show()),
      go('Preserving', 'Safe canning, drying and freezing, batches and meal ideas', () => Preserve.show()),
      go('Selling', 'Costs, products, batches, orders and profit', () => Market.show())),
    ...group('Family and records',
      go('Family', 'Children’s gardens, household jobs and vacation care', () => Family.show()),
      go('Photo album', 'Your photos by plant, bed and year', () => Months.photos()),
      go('Year report', 'How each year went and what to change', () => Report.show())),
    ...group('Look up, print and save',
      go('Library', 'Herbs, saving seed, and printable planner pages', () => Library.show()),
      go('Plant tags', 'Print tags you can scan', () => Tags.show()),
      go('Backup', 'Keep a spare copy, or make a spreadsheet', showBackup)),
  ]);
}

/* ---------- Start ---------- */
$('search').addEventListener('input', draw);
$('btn-add').addEventListener('click', () => showForm(null));
$('btn-scan').addEventListener('click', showScan);
$('btn-more').addEventListener('click', showMore);
$('btn-today').addEventListener('click', () => Today.show());
$('btn-plan').addEventListener('click', showPlan);
$('btn-garden').addEventListener('click', () => Garden.show());

Store.allSeeds().then(async (all) => { seeds = all; await Garden.load(); await Today.load(); draw(); })
  .catch((err) => { draw(); fail('Your seeds could not be opened. Close the app and open it again.')(err); });

if ('serviceWorker' in navigator) {
  const hadOne = Boolean(navigator.serviceWorker.controller); // the very first visit is not an update
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadOne) { updateReady = true; drawNotice(); } });
  navigator.serviceWorker.ready.then((reg) => reg.active.postMessage('photos')).catch(console.error);
  navigator.serviceWorker.register('sw.js').then((reg) => {
    // iPhone keeps the app open in the background, so look for updates when it comes back.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(console.error);
}
