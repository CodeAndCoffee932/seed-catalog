/* Everything that saves or loads data. Seeds and photos stay in this phone's
   own database (IndexedDB); nothing is sent anywhere. */
const Store = (() => {
  const DB_NAME = 'seed-catalog';
  let opening;

  function open() {
    opening ??= new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore('seeds', { keyPath: 'id' });
        req.result.createObjectStore('photos', { keyPath: 'id' }).createIndex('seedId', 'seedId');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => { opening = undefined; reject(req.error); };
    });
    return opening;
  }

  const result = (req) => new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

  /* Runs `work` in one transaction: either all of it is saved or none of it. */
  async function write(work) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(['seeds', 'photos'], 'readwrite');
      tx.oncomplete = () => resolve();
      tx.onabort = tx.onerror = () => reject(tx.error || new Error('Not saved'));
      work(tx.objectStore('seeds'), tx.objectStore('photos'));
    });
  }

  async function allSeeds() {
    return result((await open()).transaction('seeds').objectStore('seeds').getAll());
  }

  async function photosFor(seedId) {
    const photos = await result((await open()).transaction('photos')
      .objectStore('photos').index('seedId').getAll(seedId));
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
    return write((s, p) => { s.delete(seedId); photos.forEach((x) => p.delete(x.id)); });
  }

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
  async function shrink(file) {
    const canvas = await toCanvas(file, 1400);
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
    for (const seed of seeds) {
      for (const p of await photosFor(seed.id)) {
        photos.push({ id: p.id, seedId: p.seedId, order: p.order, data: await toDataUrl(p.blob) });
      }
    }
    return new Blob([JSON.stringify({ app: 'seed-catalog', version: 1, savedAt: new Date().toISOString(), seeds, photos })],
      { type: 'application/json' });
  }

  const isPicture = (s) => typeof s === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(s);
  const text = (v) => (typeof v === 'string' ? v : '');
  const number = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);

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
    return { seeds, photos };
  }

  /* Seeds in the backup replace the copies here; other seeds are left alone. */
  async function restore({ seeds, photos }) {
    const old = (await Promise.all(seeds.map((s) => photosFor(s.id)))).flat();
    return write((s, p) => {
      old.forEach((x) => p.delete(x.id));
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

  return { allSeeds, photosFor, save, saveSeed, remove, cleanCode, toCanvas, shrink, thumbnail, backup, readBackup, restore, csv };
})();
