/* Everything that saves or loads data. Seeds and photos stay in this phone's
   own database (IndexedDB); nothing is sent anywhere. */
const Store = (() => {
  const DB_NAME = 'seed-catalog';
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

  async function remove(seedId) {
    const photos = await photosFor(seedId);
    const entries = await journalFor(seedId);
    return write((s, p, g, j) => { s.delete(seedId); photos.forEach((x) => p.delete(x.id)); entries.forEach((x) => j.delete(x.id)); });
  }

  /* ---------- Garden map and journal ---------- */
  async function getGarden() {
    return (await read('garden', (g) => g.get('garden'))) || null;
  }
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
    const settings = { frost: Guide.frost(), fallFrost: Guide.fallFrost() };
    return new Blob([JSON.stringify({ app: 'seed-catalog', version: 1, savedAt: new Date().toISOString(), seeds, photos, journal, garden, settings })],
      { type: 'application/json' });
  }

  const isPicture = (s) => typeof s === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(s);
  const text = (v) => (typeof v === 'string' ? v : '');
  const number = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);

  function readGarden(g) {
    if (!g || !isPicture(g.photo) || !Array.isArray(g.beds)) return null;
    const beds = g.beds.filter((b) => b && text(b.id) && Array.isArray(b.points) && b.points.length > 2
      && b.points.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)))
      .map((b) => ({ id: b.id, points: b.points, name: text(b.name) || 'Bed', kind: b.kind === 'other' ? 'other' : 'bed',
        length: number(b.length) || 1, width: number(b.width) || 1, sun: ['full', 'part', 'shade'].includes(b.sun) ? b.sun : 'full',
        past: b.past && number(b.past.year) && text(b.past.family) ? { year: b.past.year, family: b.past.family } : null }));
    const plans = {};
    for (const [year, plan] of Object.entries(g.plans && typeof g.plans === 'object' ? g.plans : {})) {
      if (!/^\d{4}$/.test(year) || !plan) continue;
      plans[year] = Object.fromEntries(beds.filter((b) => Array.isArray(plan[b.id])).map((b) => [b.id, plan[b.id]
        .filter((e) => e && text(e.seedId) && text(e.name) && Object.hasOwn(Planner.CROPS, e.type))
        .map((e) => ({ seedId: e.seedId, name: e.name, type: e.type, round: e.round === 2 ? 2 : 1, part: number(e.part) ?? 1, plants: number(e.plants) ?? 1,
          ...(e.round === 2 ? { after: text(e.after), from: text(e.from), to: text(e.to) } : {}) }))]));
    }
    return { id: 'garden', photo: fromDataUrl(g.photo), beds, plans, left: null };
  }

  /* Checks the whole file before anything is saved. */
  function readBackup(json) {
    let data;
    try { data = JSON.parse(json); } catch { data = null; }
    if (data?.app !== 'seed-catalog' || !Array.isArray(data.seeds) || !Array.isArray(data.photos)) {
      throw new Error('That file is not a Seed Catalog backup.');
    }
    if (data.version !== 1) throw new Error('That backup came from a newer version of this app.');
    const seeds = data.seeds.filter((s) => s && text(s.id) && text(s.name)).map((s) => ({
      id: s.id, name: s.name, type: text(s.type) || 'Other', brand: text(s.brand),
      barcode: cleanCode(text(s.barcode)), qty: number(s.qty) ?? 0, unit: text(s.unit) || 'packets',
      lowAt: number(s.lowAt), year: number(s.year), place: text(s.place), days: number(s.days),
      germ: number(s.germ) !== null && s.germ <= 100 ? s.germ : null,
      months: Array.isArray(s.months) ? s.months.filter((m) => Number.isInteger(m) && m >= 1 && m <= 12) : [],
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
    return { seeds, photos, journal, garden: readGarden(data.garden), frost: monthDay(data.settings?.frost), fallFrost: monthDay(data.settings?.fallFrost) };
  }

  /* Seeds in the backup replace the copies here; other seeds are left alone. */
  async function restore({ seeds, photos, journal = [], garden = null }) {
    const old = (await Promise.all(seeds.map((s) => photosFor(s.id)))).flat();
    return write((s, p, g, j) => {
      old.forEach((x) => p.delete(x.id));
      journal.forEach((x) => j.put(x));
      if (garden) g.put(garden);
      seeds.forEach((x) => s.put(x));
      photos.forEach((x) => p.put(x));
    });
  }

  function csv(seeds) {
    const columns = [['Name', 'name'], ['Type', 'type'], ['Brand', 'brand'], ['Barcode', 'barcode'], ['Quantity', 'qty'],
      ['Unit', 'unit'], ['Low at', 'lowAt'], ['Packed for year', 'year'], ['Stored in', 'place'], ['Days to harvest', 'days'], ['Germination %', 'germ'],
      ['Sow months', 'months'], ['Notes', 'notes']];
    const cell = (v) => {
      let t = Array.isArray(v) ? v.join(' ') : String(v ?? '');
      if (typeof v === 'string' && /^[=+\-@]/.test(t)) t = `'${t}`; // stop spreadsheets running it as a formula
      return `"${t.replaceAll('"', '""')}"`;
    };
    const rows = [columns.map((c) => cell(c[0])), ...seeds.map((s) => columns.map((c) => cell(s[c[1]])))];
    return new Blob(['\ufeff' + rows.map((r) => r.join(',')).join('\r\n')], { type: 'text/csv' });
  }

  return { getGarden, saveGarden, journalFor, saveEntry, removeEntry, allSeeds, photosFor, save, saveSeed, remove, cleanCode, toCanvas, shrink, thumbnail, backup, readBackup, restore, csv };
})();
