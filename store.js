/* Everything that saves or loads data. Seeds and photos stay in this phone's
   own database (IndexedDB) and are never sent anywhere. */
const Store = (() => {
  const DB_NAME = 'seed-catalog';

  /* The extra facts a seed can have. The form, seed page, backup and spreadsheet
     all use this list, so a new line here shows up in every one of them. */
  const DETAILS = {
    category: { label: 'Category', pick: ['Vegetable', 'Fruit', 'Herb', 'Flower'], main: true },
    hardy: { label: 'Frost hardy?', pick: ['Yes', 'Yes, light frost', 'No'], main: true },
    start: { label: 'Where to start it', pick: ['Start indoors', 'Sow outside', 'Either one'], main: true },
    when: { label: 'When to sow, from the packet', hint: 'After the last frost', main: true },
    sprout: { label: 'Days to sprout', hint: '7 to 14' },
    temp: { label: 'Soil temperature to sprout', hint: '70 to 85°F' },
    depth: { label: 'Planting depth', hint: '1/4 inch', main: true },
    space: { label: 'Space between plants', hint: '24 inches' },
    rows: { label: 'Space between rows', hint: '36 inches' },
    height: { label: 'Full-grown height', hint: '5 feet' },
    sun: { label: 'Sunlight', pick: ['Full sun', 'Part sun', 'Shade'] },
    kind: { label: 'Kind of seed', pick: ['Heirloom', 'Hybrid', 'Open-pollinated'] },
    habit: { label: 'Growth', pick: ['Determinate', 'Indeterminate'] },
    treat: { label: 'Before planting', pick: ['Soak', 'Cold stratify (chill)', 'Scarify (nick or sand)'] },
    care: { label: 'Soil and water' },
    resist: { label: 'Disease resistance' },
    source: { label: 'Where it came from', pick: ['Bought', 'Saved from my garden', 'Gift or swap'] },
    lot: { label: 'Lot number' },
    count: { label: 'Seeds in each packet', type: 'number', step: '1', hint: '20', amount: true },
    left: { label: 'Seeds left', type: 'number', step: '1', amount: true },
    price: { label: 'Price paid ($)', type: 'number', step: '0.01' },
    bought: { label: 'Bought on', type: 'date' },
    link: { label: 'Web page', type: 'url', hint: 'https://' },
  };
  /* How many actual seeds there are. `left` is only saved once a packet has been
     opened or counted; until then it is packets times seeds in each. */
  function seedsLeft(s) {
    if (s.wish) return null;
    if (s.unit === 'seeds') return s.qty;
    if (s.unit !== 'packets') return null;
    if (s.qty === 0) return 0;
    return s.left ?? (s.count ? Math.round(s.qty * s.count) : null);
  }
  let opening;

  function open() {
    opening ??= new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 2);
      req.onupgradeneeded = (e) => {
        if (e.oldVersion < 1) {
          req.result.createObjectStore('seeds', { keyPath: 'id' });
          req.result.createObjectStore('photos', { keyPath: 'id' }).createIndex('seedId', 'seedId');
        }
        if (e.oldVersion < 2) {
          req.result.createObjectStore('garden', { keyPath: 'id' });
          req.result.createObjectStore('journal', { keyPath: 'id' }).createIndex('seedId', 'seedId');
        }
      };
      req.onsuccess = () => {
        // Lets a newer copy of the app, open in another window, upgrade the database.
        req.result.onversionchange = () => { req.result.close(); opening = undefined; };
        req.result.onclose = () => { opening = undefined; };
        resolve(req.result);
      };
      req.onerror = () => { opening = undefined; reject(req.error); };
    });
    return opening;
  }

  const result = (req) => new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

  /* iPhone can drop the database connection while the app is in the background.
     When that happens, connect again and repeat the job once. */
  async function connected(job) {
    try { return await job(await open()); } catch (err) {
      if (err?.name !== 'InvalidStateError' && err?.name !== 'UnknownError') throw err;
      opening = undefined;
      return job(await open());
    }
  }

  const read = (store, ask) => connected((db) => result(ask(db.transaction(store).objectStore(store))));

  /* Runs `work` in one transaction: either all of it is saved or none of it. */
  function write(work) {
    return connected((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(['seeds', 'photos', 'garden', 'journal'], 'readwrite');
      tx.oncomplete = () => resolve();
      tx.onabort = tx.onerror = () => reject(tx.error || new Error('Not saved'));
      work(tx.objectStore('seeds'), tx.objectStore('photos'), tx.objectStore('garden'), tx.objectStore('journal'));
    }));
  }

  const allSeeds = () => read('seeds', (s) => s.getAll());

  async function photosFor(seedId) {
    const photos = await read('photos', (p) => p.index('seedId').getAll(seedId));
    return photos.sort((a, b) => a.order - b.order);
  }

  const save = (seed, photos, removedIds = []) => write((s, p) => {
    s.put(seed);
    removedIds.forEach((id) => p.delete(id));
    photos.forEach((photo, order) => p.put({ id: photo.id, seedId: seed.id, order, blob: photo.blob }));
  });

  const saveSeed = (seed) => write((s) => s.put(seed));
  /* Takes seeds from the count and marks them started together, so it can't half happen. */
  const saveStart = (seed, garden) => write((s, p, g) => { s.put(seed); g.put(garden); });

  async function remove(seedId) {
    const photos = await photosFor(seedId);
    const entries = await journalFor(seedId);
    return write((s, p, g, j) => { s.delete(seedId); photos.forEach((x) => p.delete(x.id)); entries.forEach((x) => j.delete(x.id)); });
  }

  /* ---------- Garden map and journal ---------- */
  async function getGarden() {
    return (await read('garden', (g) => g.get('garden'))) || null;
  }
  /* Finished jobs and your own jobs, kept beside the garden map:
     { id, done: { key: '2027-03-01' or 'skip' }, own: [{ id, text, date, done }] }. */
  const getTasks = async () => (await read('garden', (g) => g.get('tasks'))) || { id: 'tasks', done: {}, own: [] };
  const saveTasks = (tasks) => write((s, p, g) => g.put(tasks));
  /* One saved record per extra section (kitchen, beds and so on), kept as { id, ... }.
     Each section checks its own record with clean() when a backup is brought back. */
  const SECTIONS = { kitchen: () => Kitchen, care: () => Care, market: () => Market, family: () => Family, grounds: () => Grounds, doctor: () => Doctor, preserve: () => Preserve, report: () => Report, weather: () => Weather };
  const getDoc = async (id) => (await read('garden', (g) => g.get(id))) || null;
  const saveDoc = (doc) => write((s, p, g) => g.put(doc));
  const allEntries = () => read('journal', (j) => j.getAll());

  const saveGarden = (garden) => write((s, p, g) => (garden ? g.put(garden) : g.delete('garden')));

  /* An entry is { id, seedId, date, rating, harvest, notes, photos: [Blob] }, newest first. */
  async function journalFor(seedId) {
    const entries = await read('journal', (j) => j.index('seedId').getAll(seedId));
    return entries.sort((a, b) => b.date.localeCompare(a.date));
  }
  const saveEntry = (entry) => write((s, p, g, j) => j.put(entry));
  const removeEntry = (id) => write((s, p, g, j) => j.delete(id));

  /* ---------- Barcodes ----------
     A 12-digit UPC is the same product as its 13-digit form with a 0 in front,
     and scanners report either one, so both are stored as the 12-digit code. */
  function cleanCode(raw) {
    const text = String(raw ?? '').trim();
    const digits = text.replace(/[\s-]/g, '');
    if (!/^\d+$/.test(digits)) return text;
    return digits.length === 13 && digits[0] === '0' ? digits.slice(1) : digits;
  }

  /* ---------- Pictures ---------- */
  async function toCanvas(file, maxSide) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      canvas.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  /* Phone photos are several MB each; 1400px is plenty to read a packet. */
  async function shrink(file, maxSide = 1400) {
    const canvas = await toCanvas(file, maxSide);
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.82));
    if (!blob) throw new Error('Could not read that photo');
    return blob;
  }

  async function thumbnail(blob) {
    const src = await toCanvas(blob, 480);
    const side = Math.min(src.width, src.height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 180;
    canvas.getContext('2d').drawImage(src, (src.width - side) / 2, (src.height - side) / 2, side, side, 0, 0, 180, 180);
    return canvas.toDataURL('image/jpeg', 0.75);
  }

  /* ---------- Backups ---------- */
  const toDataUrl = (blob) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

  function fromDataUrl(url) {
    const bytes = Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0));
    return new Blob([bytes], { type: 'image/jpeg' });
  }

  async function backup() {
    const seeds = await allSeeds();
    const photos = [];
    const journal = [];
    for (const seed of seeds) {
      for (const e of await journalFor(seed.id)) journal.push({ ...e, photos: await Promise.all(e.photos.map(toDataUrl)) });
      for (const p of await photosFor(seed.id)) {
        photos.push({ id: p.id, seedId: p.seedId, order: p.order, data: await toDataUrl(p.blob) });
      }
    }
    const saved = await getGarden();
    const garden = saved && { ...saved, photo: await toDataUrl(saved.photo) };
    const tasks = await getTasks();
    const docs = (await Promise.all(Object.keys(SECTIONS).map(getDoc))).filter(Boolean)
      .map((d) => (d.id === 'weather' ? Weather.forBackup(d) : d)); // leaves your location out
    const settings = { frost: Guide.frost(), fallFrost: Guide.fallFrost(), me: Today.me() };
    return new Blob([JSON.stringify({ app: 'seed-catalog', version: 1, savedAt: new Date().toISOString(), seeds, photos, journal, garden, tasks, docs, settings })],
      { type: 'application/json' });
  }

  const isPicture = (s) => typeof s === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(s);
  const text = (v) => (typeof v === 'string' ? v : '');
  const number = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
  const isDay = (v) => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v);

  function readDetails(s) {
    return Object.fromEntries(Object.entries(DETAILS).map(([key, d]) => {
      if (d.type === 'number') return [key, number(s[key])];
      if (d.type === 'date') return [key, isDay(s[key]) ? s[key] : ''];
      if (d.pick) return [key, d.pick.includes(s[key]) ? s[key] : ''];
      return [key, text(s[key])];
    }));
  }
  const readTests = (list) => (Array.isArray(list) ? list : [])
    .filter((t) => t && isDay(t.date) && number(t.planted) && number(t.sprouted) !== null && t.sprouted <= t.planted)
    .map((t) => ({ date: t.date, planted: t.planted, sprouted: t.sprouted }));

  function readTasks(t) {
    const done = Object.fromEntries(Object.entries(t?.done && typeof t.done === 'object' ? t.done : {}).filter(([, v]) => v === 'skip' || isDay(v)));
    const own = (Array.isArray(t?.own) ? t.own : []).filter((o) => o && text(o.id) && text(o.text) && isDay(o.date))
      .map((o) => ({ id: o.id, text: o.text, date: o.date, done: isDay(o.done) ? o.done : '' }));
    return { done, own };
  }

  function readGarden(g) {
    if (!g || !isPicture(g.photo) || !Array.isArray(g.beds)) return null;
    const beds = g.beds.filter((b) => b && text(b.id) && Array.isArray(b.points) && b.points.length > 2
      && b.points.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)))
      .map((b) => ({ id: b.id, points: b.points, name: text(b.name) || 'Bed', kind: b.kind === 'other' ? 'other' : 'bed',
        length: number(b.length) || 1, width: number(b.width) || 1, sun: ['full', 'part', 'shade'].includes(b.sun) ? b.sun : 'full', north: b.north === 'short' ? 'short' : 'long',
        past: b.past && number(b.past.year) && text(b.past.family) ? { year: b.past.year, family: b.past.family } : null }));
    const plans = {};
    for (const [year, plan] of Object.entries(g.plans && typeof g.plans === 'object' ? g.plans : {})) {
      if (!/^\d{4}$/.test(year) || !plan) continue;
      plans[year] = Object.fromEntries(beds.filter((b) => Array.isArray(plan[b.id])).map((b) => [b.id, plan[b.id]
        .filter((e) => e && text(e.seedId) && text(e.name) && Object.hasOwn(Planner.CROPS, e.type))
        .map((e) => ({ seedId: e.seedId, name: e.name, type: e.type, round: e.round === 2 ? 2 : 1, part: number(e.part) ?? 1, plants: number(e.plants) ?? 1, ...(number(e.want) ? { want: e.want } : {}),
          ...(e.round === 2 ? { after: text(e.after), from: text(e.from), to: text(e.to) } : {}) }))]));
    }
    const started = {};
    for (const [year, list] of Object.entries(g.started && typeof g.started === 'object' ? g.started : {})) {
      if (!/^\d{4}$/.test(year) || !list) continue;
      started[year] = Object.fromEntries(Object.entries(list).filter(([, x]) => x && number(x.seeds) && isDay(x.date)).map(([key, x]) => [key, { seeds: x.seeds, date: x.date, packets: number(x.packets) ?? 0 }]));
    }
    return { id: 'garden', photo: fromDataUrl(g.photo), beds, plans, started, left: null };
  }

  /* Checks the whole file before anything is saved. */
  function readBackup(json) {
    let data;
    try { data = JSON.parse(json); } catch { data = null; }
    if (data?.app !== 'seed-catalog' || !Array.isArray(data.seeds) || !Array.isArray(data.photos)) {
      throw new Error('That file is not a Gather & Grow backup.');
    }
    if (data.version !== 1) throw new Error('That backup came from a newer version of this app.');
    const seeds = data.seeds.filter((s) => s && text(s.id) && text(s.name)).map((s) => ({
      id: s.id, name: s.name, type: text(s.type) || 'Other', brand: text(s.brand),
      barcode: cleanCode(text(s.barcode)), qty: number(s.qty) ?? 0, unit: text(s.unit) || 'packets',
      lowAt: number(s.lowAt), year: number(s.year), place: text(s.place), days: number(s.days),
      germ: number(s.germ) !== null && s.germ <= 100 ? s.germ : null,
      months: Array.isArray(s.months) ? s.months.filter((m) => Number.isInteger(m) && m >= 1 && m <= 12) : [],
      wish: s.wish === true, tests: readTests(s.tests), ...readDetails(s),
      notes: text(s.notes), thumb: isPicture(s.thumb) ? s.thumb : '', updatedAt: text(s.updatedAt),
    }));
    const ids = new Set(seeds.map((s) => s.id));
    const photos = data.photos.filter((p) => p && text(p.id) && ids.has(p.seedId) && isPicture(p.data))
      .map((p) => ({ id: p.id, seedId: p.seedId, order: number(p.order) ?? 0, blob: fromDataUrl(p.data) }));
    const journal = (Array.isArray(data.journal) ? data.journal : [])
      .filter((e) => e && text(e.id) && ids.has(e.seedId) && /^\d{4}-\d\d-\d\d$/.test(e.date))
      .map((e) => ({ id: e.id, seedId: e.seedId, date: e.date, rating: text(e.rating), harvest: text(e.harvest), notes: text(e.notes),
        photos: (Array.isArray(e.photos) ? e.photos : []).filter(isPicture).map(fromDataUrl) }));
    const monthDay = (v) => (/^\d\d-\d\d$/.test(v || '') ? v : null);
    const me = { name: text(data.settings?.me?.name), place: text(data.settings?.me?.place) };
    const docs = (Array.isArray(data.docs) ? data.docs : []).filter((d) => d && Object.hasOwn(SECTIONS, d.id))
      .map((d) => ({ ...SECTIONS[d.id]().clean(d), id: d.id }))
      // An empty or damaged section must not wipe the good one on this phone.
      .filter((d) => JSON.stringify(d) !== JSON.stringify({ ...SECTIONS[d.id]().clean(null), id: d.id }));
    return { docs, seeds, photos, journal, garden: readGarden(data.garden), tasks: readTasks(data.tasks), me, frost: monthDay(data.settings?.frost), fallFrost: monthDay(data.settings?.fallFrost) };
  }

  /* Seeds in the backup replace the copies here; other seeds are left alone. */
  async function restore({ seeds, photos, journal = [], garden = null, docs = [], tasks = { done: {}, own: [] } }) {
    const now = await getTasks();
    const ids = new Set(tasks.own.map((o) => o.id));
    const old = (await Promise.all(seeds.map((s) => photosFor(s.id)))).flat();
    // Counts go back to the backup's, so what was taken since then must be forgotten too.
    const here = await getGarden();
    const back = new Set(seeds.map((s) => s.id));
    const others = {};
    for (const [year, list] of Object.entries(here?.started || {})) others[year] = Object.fromEntries(Object.entries(list).filter(([key]) => !back.has(key.replace(/:\d$/, ''))));
    const map = garden || here;
    if (map) {
      const started = { ...others };
      for (const [year, list] of Object.entries(garden?.started || {})) started[year] = { ...started[year], ...list };
      garden = { ...map, started };
    }
    const sky = await getDoc('weather');
    return write((s, p, g, j) => {
      old.forEach((x) => p.delete(x.id));
      journal.forEach((x) => j.put(x));
      if (garden) g.put(garden);
      docs.forEach((d) => g.put(d.id === 'weather' ? Weather.forRestore(d, sky) : d));
      g.put({ id: 'tasks', done: { ...now.done, ...tasks.done }, own: [...now.own.filter((o) => !ids.has(o.id)), ...tasks.own] });
      seeds.forEach((x) => s.put(x));
      photos.forEach((x) => p.put(x));
    });
  }

  function csv(seeds) {
    const columns = [['Name', 'name'], ['Type', 'type'], ['Brand', 'brand'], ['Barcode', 'barcode'], ['Quantity', 'qty'],
      ['Unit', 'unit'], ['Low at', 'lowAt'], ['Packed for year', 'year'], ['Stored in', 'place'], ['Days to harvest', 'days'], ['Germination %', 'germ'],
      ['Sow months', 'months'], ['Wish list', 'wish'], ...Object.entries(DETAILS).map(([key, d]) => [d.label, key]), ['Notes', 'notes']];
    const cell = (v) => {
      let t = Array.isArray(v) ? v.join(' ') : String(v ?? '');
      if (typeof v === 'string' && /^[=+\-@]/.test(t)) t = `'${t}`; // stop spreadsheets running it as a formula
      return `"${t.replaceAll('"', '""')}"`;
    };
    const rows = [columns.map((c) => cell(c[0])), ...seeds.map((s) => columns.map((c) => cell(c[1] === 'left' ? seedsLeft(s) : s[c[1]])))];
    return new Blob(['\ufeff' + rows.map((r) => r.join(',')).join('\r\n')], { type: 'text/csv' });
  }

  return { DETAILS, seedsLeft, getTasks, saveTasks, getDoc, saveDoc, allEntries, getGarden, saveGarden, journalFor, saveEntry, removeEntry, allSeeds, photosFor, save, saveSeed, saveStart, remove, cleanCode, toCanvas, shrink, thumbnail, backup, readBackup, restore, csv };
})();
