/* Garden care: a record for each bed, seed trays, tools and compost.
   Saved as one record: { id: 'care', beds, trays, tools, piles }. */
const Care = (() => {
  /* Soil pH each crop grows well in: [lowest, highest]. General guides only.
     Most ranges: Nebraska Extension G945, figure 1,
       https://extensionpubs.unl.edu/publication/g945/na/html/view
       (also the source for soil below 5.5 or above 7.5 often needing correction)
     Kale, melon, okra and watermelon: University of Maryland Extension table B-1
       gives the pH below which lime is needed, and no highest pH,
       https://extension.umd.edu/resource/target-soil-ph-values-vegetable-crops/
     Sunflower: University of Minnesota Extension,
       https://extension.umn.edu/flowers/sunflowers
     Flowers and herbs differ too much from plant to plant to give one range. */
  const PH = {
    Bean: [5.5, 7], Beet: [6, 8], Broccoli: [6, 7], Cabbage: [6, 8], Carrot: [6, 7], Corn: [5.5, 7.5],
    Cucumber: [5.5, 7], Eggplant: [5.5, 6.5], Kale: [6.2, null], Lettuce: [6, 7], Melon: [6, null],
    Okra: [6, null], Onion: [6, 7], Pea: [6, 7.5], Pepper: [5.5, 7], Pumpkin: [5.5, 7.5], Radish: [6, 7],
    Spinach: [6, 7.5], Squash: [6, 7], Sunflower: [6, 6.8], Tomato: [5.5, 7.5], Watermelon: [5.5, null],
  };

  /* What can go in a bed's log. `what` and `amount` are the labels of those boxes. */
  const KINDS = {
    test: { label: 'Soil test' },
    compost: { label: 'Compost or amendment', what: 'What did you add?', amount: 'How much?' },
    fertilizer: { label: 'Fertilizer', what: 'Which fertilizer?', amount: 'How much?' },
    cover: { label: 'Cover crop', what: 'Which cover crop?' },
    pest: { label: 'Pest or disease', what: 'What did you see?' },
    note: { label: 'Note' },
  };
  const LAB = { n: 'Nitrogen', p: 'Phosphorus', k: 'Potassium', om: 'Organic matter' };
  const PILE_KINDS = { added: 'Added', turned: 'Turned', temp: 'Temperature' };
  const PLACES = { mat: 'Heat mat', lights: 'Grow lights', dome: 'Humidity dome' };
  const COUNT_AFTER = 14; // days after sowing to ask for a sprout count

  /* ---------- Checking and saving ---------- */
  const text = (v) => (typeof v === 'string' ? v : '');
  const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object' && text(x.id)) : []);
  const between = (v, low, high) => (typeof v === 'number' && v >= low && v <= high ? v : null);
  const whole = (v, low, high) => (Number.isInteger(v) ? between(v, low, high) : null);
  const day = (v) => {
    const d = /^\d{4}-\d\d-\d\d$/.test(text(v)) ? new Date(`${v}T00:00Z`) : null;
    return d && !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v) ? v : '';
  };
  const oneOf = (v, options, other) => (typeof v === 'string' && Object.hasOwn(options, v) ? v : other);

  const cleanEntry = (e) => ({ id: e.id, date: day(e.date), kind: oneOf(e.kind, KINDS, 'note'), ph: between(e.ph, 0, 14),
    ...Object.fromEntries(Object.keys(LAB).map((key) => [key, text(e[key])])), what: text(e.what), amount: text(e.amount), notes: text(e.notes) });

  function cleanTray(t) {
    const cells = whole(t.cells, 1, 9999);
    const count = (v) => whole(v, 0, cells ?? 9999);
    return { id: t.id, name: text(t.name) || 'Tray', seedId: text(t.seedId), seedName: text(t.seedName), sown: day(t.sown), cells,
      ...Object.fromEntries(Object.keys(PLACES).map((key) => [key, t[key] === true])),
      sprouted: count(t.sprouted), potted: count(t.potted), lost: count(t.lost), harden: day(t.harden), out: day(t.out), notes: text(t.notes) };
  }

  /* Takes a record from a backup and keeps only what is valid. */
  const clean = (doc) => ({
    id: 'care',
    beds: list(doc?.beds).map((b) => ({ id: b.id, name: text(b.name) || 'Bed', log: list(b.log).map(cleanEntry).filter((e) => e.date) })),
    trays: list(doc?.trays).map(cleanTray).filter((t) => t.sown),
    tools: list(doc?.tools).map((t) => ({ id: t.id, name: text(t.name) || 'Tool', place: text(t.place), serviced: day(t.serviced), every: whole(t.every, 1, 120), notes: text(t.notes) })),
    piles: list(doc?.piles).map((p) => ({ id: p.id, name: text(p.name) || 'Compost', started: day(p.started), ready: p.ready === true,
      log: list(p.log).map((e) => ({ id: e.id, date: day(e.date), kind: oneOf(e.kind, PILE_KINDS, 'added'), temp: between(e.temp, 0, 250), what: text(e.what) })).filter((e) => e.date) })),
  });

  const load = async () => clean(await Store.getDoc('care'));
  /* Reads the newest copy, changes it and saves it. */
  async function change(edit) {
    const doc = await load();
    edit(doc);
    await Store.saveDoc(doc);
  }
  const put = (items, item) => {
    const at = items.findIndex((x) => x.id === item.id);
    if (at < 0) items.push(item); else items[at] = item;
  };
  const drop = (items, id) => items.filter((x) => x.id !== id);

  /* ---------- Small helpers ---------- */
  const iso = (d) => d.toLocaleDateString('en-CA'); // 2027-01-31
  const addDays = (from, days) => { const d = new Date(`${from}T12:00`); d.setDate(d.getDate() + days); return iso(d); };
  function addMonths(from, months) {
    const d = new Date(`${from}T12:00`);
    const last = new Date(d.getFullYear(), d.getMonth() + months + 1, 0, 12); // end of that month
    last.setDate(Math.min(d.getDate(), last.getDate()));
    return iso(last);
  }
  const newest = (log) => [...log].reverse().sort((a, b) => b.date.localeCompare(a.date));
  const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const num = (el) => (el.value === '' ? null : Number(el.value));
  const facts = (rows) => h('dl', {}, rows.filter(([, v]) => v !== '' && v !== null && v !== undefined).flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, String(v))]));
  const button = (label, onclick, className = 'second wide') => h('button', { type: 'button', className, onclick }, label);
  const backTo = (screen) => ({ closeLabel: 'Back', leave: async () => { await screen(); return false; } });
  const notesBox = (value, placeholder = '') => h('textarea', { rows: 4, value: value ?? '', placeholder });
  const wholeBox = (value, props) => textBox(value, { type: 'number', min: '0', step: '1', inputmode: 'numeric', ...props });
  const pick = (options, value) => {
    const el = h('select', {}, Object.entries(options).map(([v, label]) => h('option', { value: v }, label)));
    el.value = value;
    return el;
  };
  const row = (title, sub, onclick, flag = '') => h('li', {}, h('button', { type: 'button', className: 'card', onclick },
    h('span', { className: 'words' }, h('strong', {}, title), sub && h('span', { className: 'sub' }, sub)), flag && h('span', { className: 'flag low' }, flag)));
  const rows = (items) => items.length > 0 && h('ul', { className: 'cards' }, items);

  /* Screens read saved data first, so a problem there is shown instead of a blank page. */
  const screen = (make) => async (...args) => {
    try { await make(...args); } catch (err) { fail('Your garden records could not be opened. Try again.')(err); }
  };

  /* A form that warns before losing changes. `save` and `remove` change the record.
     `touched` lets buttons inside the form count as a change. */
  function formSheet(title, parts, { back, save, remove = null, what }) {
    let dirty = false;
    const done = h('button', { className: 'wide' }, 'Save');
    openSheet(title, h('form', { oninput: () => { dirty = true; }, onsubmit: async (e) => {
      e.preventDefault();
      done.disabled = true;
      try { await change(save); await back(); toast('Saved.'); } catch (err) { done.disabled = false; fail('This was not saved. Try again.')(err); }
    } }, parts, done, remove && button(`Delete ${what}`, async () => {
      if (!(await ask(`Delete ${what}?`, 'It can’t be undone.', 'Delete'))) return;
      try { await change(remove.edit); await (remove.back || back)(); toast('Deleted.'); } catch (err) { fail('This was not deleted. Try again.')(err); }
    }, 'plain red wide')), {
      closeLabel: 'Back',
      leave: async () => {
        if (!dirty || await ask('Discard your changes?', 'What you entered here has not been saved.', 'Discard', 'Keep editing')) await back();
        return false;
      },
    });
    return { touched: () => { dirty = true; } };
  }
  /* Stops a name made only of spaces. */
  const nameBox = (value, placeholder) => textBox(value, { required: true, maxLength: 60, pattern: '.*\\S.*', placeholder });

  /* ---------- Main screen ---------- */
  const show = screen(async () => {
    const doc = await load();
    const today = iso(new Date());
    openSheet('Garden care', rows([
      row('Bed records', 'Soil tests, compost, fertilizer, cover crops and pests', showBeds),
      row('Seed trays', doc.trays.length ? plural(doc.trays.length, 'tray') : 'Sowing, sprouting and planting out', showTrays, doc.trays.some((t) => needsCount(t, today)) && 'Count sprouts'),
      row('Tools and compost', doc.tools.length + doc.piles.length ? `${plural(doc.tools.length, 'tool')}, ${plural(doc.piles.length, 'compost pile')}` : 'Service dates and compost piles',
        showTools, doc.tools.some((t) => serviceDue(t, today)) && 'Service due'),
    ]));
  });

  /* ---------- Bed records ---------- */
  const latestTest = (log) => newest(log).find((e) => e.kind === 'test' && e.ph !== null);

  const showBeds = screen(async () => {
    const [doc, garden] = await Promise.all([load(), Store.getGarden()]);
    const beds = (garden?.beds || []).filter((b) => b.kind === 'bed');
    const logOf = (id) => doc.beds.find((b) => b.id === id)?.log || [];
    const gone = doc.beds.filter((b) => b.log.length && !beds.some((x) => x.id === b.id));
    const bedRow = (b) => {
      const test = latestTest(logOf(b.id));
      const count = logOf(b.id).length;
      return row(b.name, [test && `pH ${test.ph}`, count ? plural(count, 'entry', 'entries') : 'Nothing recorded yet'].filter(Boolean).join(' · '), () => showBedRecord(b));
    };
    openSheet('Bed records', [
      !beds.length && h('p', { className: 'notice' }, garden ? 'Your garden map has no growing beds yet. Label one, and its record will show up here.' : 'There is no garden map yet. Add one and label your beds, and each bed gets its own record here.'),
      !beds.length && button('Go to my garden', () => Garden.show(), 'wide'),
      rows(beds.map(bedRow)),
      gone.length > 0 && h('h3', {}, 'No longer on the map'),
      rows(gone.map(bedRow)),
      button('Work out how much soil to buy', () => showSoil(null, showBeds)),
    ], backTo(show));
  });

  /* One planned crop and how the bed's pH suits it. */
  function cropRow(name, type, ph) {
    const range = PH[type];
    const [low, high] = range || [];
    const likes = !range ? '' : high === null ? `pH ${low.toFixed(1)} or higher` : `pH ${low.toFixed(1)} to ${high.toFixed(1)}`;
    const remark = !range ? 'No single pH range for this type. Check the packet.'
      : ph === null ? '' : ph < low ? `This bed is too acidic for it, at pH ${ph}.` : high !== null && ph > high ? `This bed is too alkaline for it, at pH ${ph}.` : 'This bed suits it.';
    return h('li', {}, h('strong', {}, name), likes && h('span', { className: 'proof' }, likes), remark && h('span', { className: 'why' }, remark));
  }

  /* `back` is the screen to return to, so the garden map can open this too. */
  const showBedRecord = screen(async (wanted, back = showBeds) => {
    const [doc, garden] = await Promise.all([load(), Store.getGarden()]);
    const mapped = garden?.beds?.find((b) => b.id === wanted.id);
    const bed = mapped || wanted;
    const again = () => showBedRecord(bed, back);
    const log = doc.beds.find((b) => b.id === bed.id)?.log || [];
    const test = latestTest(log);
    const year = Guide.season();
    const crops = new Map((garden?.plans?.[year]?.[bed.id] || []).map((e) => {
      const seed = seeds.find((s) => s.id === e.seedId);
      return [e.seedId, [seed?.name || e.name, seed?.type || e.type]];
    }));
    openSheet(`${bed.name} record`, [
      h('h3', {}, 'Soil pH'),
      h('p', {}, test ? `pH ${test.ph}, tested ${longDay(test.date)}.` : 'No soil test recorded yet.'),
      test && (test.ph < 5.5 || test.ph > 7.5) && h('p', { className: 'notice' }, `Soil ${test.ph < 5.5 ? 'below pH 5.5' : 'above pH 7.5'} often needs correcting before vegetables do well.`),
      mapped && h('h3', {}, `Planned here, ${year}`),
      mapped && (crops.size ? h('ul', { className: 'pairs' }, [...crops.values()].map(([name, type]) => cropRow(name, type, test?.ph ?? null)))
        : h('p', { className: 'hint' }, 'Nothing is planned in this bed yet.')),
      h('p', { className: 'hint' }, 'The ranges are general guides from university extension services. To change your soil’s pH, follow your soil lab’s own recommendations for how much lime or sulfur to add.'),
      h('h3', {}, 'Log'),
      button('Add to this bed’s log', () => showBedEntry(bed, null, again), 'wide'),
      ...newest(log).map((e) => h('article', { className: 'entry' },
        h('div', { className: 'entry-top' }, h('strong', {}, longDay(e.date)),
          h('button', { type: 'button', className: 'plain small', 'aria-label': `Edit ${KINDS[e.kind].label.toLowerCase()} from ${longDay(e.date)}`, onclick: () => showBedEntry(bed, e, again) }, 'Edit')),
        h('p', {}, [KINDS[e.kind].label, e.kind === 'test' ? e.ph !== null && `pH ${e.ph}` : e.what].filter(Boolean).join(': ')),
        e.amount && h('p', {}, `Amount: ${e.amount}`),
        Object.keys(LAB).some((key) => e[key]) && facts(Object.entries(LAB).map(([key, label]) => [label, e[key]])),
        e.notes && h('p', { className: 'lines' }, e.notes))),
      button('Work out how much soil to buy', () => showSoil(bed, again)),
      !mapped && log.length > 0 && button('Delete this record', async () => {
        if (!(await ask(`Delete the record for ${bed.name}?`, 'This removes its whole log. It can’t be undone.', 'Delete record'))) return;
        try { await change((d) => { d.beds = drop(d.beds, bed.id); }); await back(); } catch (err) { fail('The record was not deleted. Try again.')(err); }
      }, 'plain red wide'),
    ], backTo(back));
  });

  function showBedEntry(bed, old, back) {
    const today = iso(new Date());
    const kind = pick(Object.fromEntries(Object.entries(KINDS).map(([key, k]) => [key, k.label])), old?.kind ?? 'test');
    const date = textBox(old?.date ?? today, { type: 'date', required: true, max: today });
    const ph = textBox(old?.ph, { type: 'number', required: true, min: '0', max: '14', step: 'any', inputmode: 'decimal', placeholder: '6.5' });
    const lab = Object.fromEntries(Object.keys(LAB).map((key) => [key, textBox(old?.[key])]));
    const what = textBox(old?.what, { required: true });
    const amount = textBox(old?.amount, { placeholder: '2 bags' });
    const notes = notesBox(old?.notes);
    const testPart = h('div', {}, field('pH', ph), h('p', { className: 'hint' }, 'If your report has these, copy them just as the lab wrote them.'),
      Object.entries(LAB).map(([key, label]) => field(label, lab[key])));
    const whatField = field('What', what);
    const amountField = field('How much?', amount);
    const sync = () => {
      const k = KINDS[kind.value];
      testPart.hidden = ph.disabled = kind.value !== 'test';
      whatField.hidden = what.disabled = !k.what;
      amountField.hidden = !k.amount;
      if (k.what) whatField.firstChild.textContent = k.what;
      notes.required = kind.value === 'note';
    };
    kind.addEventListener('change', sync);
    sync();
    const id = old?.id ?? crypto.randomUUID();
    formSheet(`${bed.name} log`, [field('What is this?', kind), field('Date', date), testPart, whatField, amountField, field('Notes', notes)], {
      back, what: 'this entry',
      save: (doc) => {
        let record = doc.beds.find((b) => b.id === bed.id);
        if (!record) doc.beds.push(record = { id: bed.id, name: bed.name, log: [] });
        record.name = bed.name;
        const isTest = kind.value === 'test';
        put(record.log, { id, date: date.value, kind: kind.value, ph: isTest ? num(ph) : null,
          ...Object.fromEntries(Object.keys(LAB).map((key) => [key, isTest ? lab[key].value.trim() : ''])),
          what: KINDS[kind.value].what ? what.value.trim() : '', amount: KINDS[kind.value].amount ? amount.value.trim() : '', notes: notes.value.trim() });
      },
      remove: old && { edit: (doc) => { const record = doc.beds.find((b) => b.id === bed.id); if (record) record.log = drop(record.log, id); } },
    });
  }

  /* ---------- Soil calculator ---------- */
  /* Feet, feet and inches in; bags are rounded up because you can't buy part of one. */
  function volume(length, width, depth, bag) {
    const feet = (length * width * depth) / 12;
    return { feet, yards: feet / 27, bags: Math.ceil(feet / bag - 1e-9) };
  }

  function showSoil(bed, back) {
    const size = (value, max) => textBox(value, { type: 'number', min: '0', max, step: 'any', inputmode: 'decimal' });
    const boxes = [size(bed?.length, '500'), size(bed?.width, '500'), size('', '120'), size(1.5, '100')];
    const answer = h('div', { role: 'status' });
    const work = () => {
      const values = boxes.map((b) => (b.validity.valid ? Number(b.value) : 0));
      if (values.some((v) => !(v > 0))) { answer.replaceChildren(h('p', { className: 'hint' }, 'Fill in all four boxes to see how much you need.')); return; }
      const { feet, yards, bags } = volume(...values);
      const show2 = (n) => (n < 0.01 ? 'less than 0.01' : n.toLocaleString('en-US', { maximumFractionDigits: 2 }));
      answer.replaceChildren(facts([['Cubic feet', show2(feet)], ['Cubic yards', show2(yards)], ['Bags to buy', bags.toLocaleString('en-US')]]));
    };
    boxes.forEach((b) => b.addEventListener('input', work));
    work();
    openSheet('How much soil?', [
      bed && h('p', { className: 'hint' }, `For ${bed.name}.`),
      h('div', { className: 'row' }, field('Length (feet)', boxes[0]), field('Width (feet)', boxes[1])),
      h('div', { className: 'row' }, field('Depth (inches)', boxes[2]), field('Bag (cubic feet)', boxes[3])),
      h('p', { className: 'hint' }, 'The bag size is printed on the bag. For a bed that already has soil, enter only the depth you want to add.'),
      answer,
    ], backTo(back));
  }

  /* ---------- Seed trays ---------- */
  const seedOf = (t) => seeds.find((s) => s.id === t.seedId);
  const seedName = (t) => seedOf(t)?.name || t.seedName;
  const sproutRate = (t) => (t.cells && t.sprouted !== null ? Math.round((t.sprouted / t.cells) * 100) : null);
  // A tray already planted out is finished, so it is left alone.
  const needsCount = (t, today) => t.sprouted === null && !(t.out && t.out <= today) && addDays(t.sown, COUNT_AFTER) <= today;

  const showTrays = screen(async () => {
    const { trays } = await load();
    const today = iso(new Date());
    openSheet('Seed trays', [
      !trays.length && h('p', {}, 'Keep track of each tray from sowing to planting out.'),
      button('Add a tray', () => showTrayForm(null, showTrays), 'wide'),
      h('h3', { hidden: !trays.length }, 'Your trays'),
      rows([...trays].sort((a, b) => b.sown.localeCompare(a.sown)).map((t) => row(t.name,
        [seedName(t), `sown ${longDay(t.sown)}`, sproutRate(t) !== null && `${sproutRate(t)}% sprouted`, t.out && t.out <= today && 'planted out'].filter(Boolean).join(' · '),
        () => showTray(t.id), needsCount(t, today) && 'Count sprouts'))),
    ], backTo(show));
  });

  const showTray = screen(async (id) => {
    const t = (await load()).trays.find((x) => x.id === id);
    if (!t) { await showTrays(); return; }
    const again = () => showTray(id);
    const rate = sproutRate(t);
    const seed = seedOf(t);
    const useRate = async () => {
      const before = seed.germ;
      if (Number.isFinite(before) && !(await ask('Change the germination rate?', `${seed.name} is set to ${before}%. This tray came up at ${rate}%.`, `Use ${rate}%`))) return;
      seed.germ = rate;
      try { await Store.saveSeed(seed); await again(); toast(`${seed.name} is now set to ${rate}%.`); } catch (err) { seed.germ = before; fail('The germination rate was not saved. Try again.')(err); }
    };
    openSheet(t.name, [
      needsCount(t, iso(new Date())) && h('p', { className: 'notice' }, `This tray was sown ${COUNT_AFTER} days ago or more. Count the sprouts and add the number under Edit tray.`),
      facts([['Seed', seedName(t)], ['Sown', longDay(t.sown)], ['Cells sown', t.cells],
        ['Where', Object.keys(PLACES).filter((key) => t[key]).map((key) => PLACES[key]).join(', ')],
        ['Sprouted', t.sprouted], ['Sprout rate', rate === null ? '' : `${rate}%`], ['Potted up', t.potted], ['Lost', t.lost],
        ['Hardening off from', t.harden && longDay(t.harden)], ['Planted out', t.out && longDay(t.out)], ['Notes', t.notes]]),
      rate !== null && h('p', { className: 'hint' }, 'The sprout rate counts one seed in each cell.'),
      rate !== null && seed && seed.germ !== rate && button(`Use ${rate}% as this seed’s germination rate`, useRate),
      rate !== null && seed && seed.germ === rate && h('p', { className: 'hint' }, `${seed.name} already uses ${rate}% as its germination rate.`),
      button('Edit tray', () => showTrayForm(t, again), 'wide'),
    ], backTo(showTrays));
  });

  function showTrayForm(old, back) {
    const today = iso(new Date());
    const name = nameBox(old?.name, 'Tray 1');
    const choices = seeds.filter((s) => !s.wish || s.id === old?.seedId).sort((a, b) => a.name.localeCompare(b.name));
    const kept = old?.seedId && !choices.some((s) => s.id === old.seedId); // the seed was deleted, but the tray remembers it
    const seed = h('select', {}, h('option', { value: '' }, 'Not in my seed list'),
      kept && h('option', { value: old.seedId }, old.seedName || 'Deleted seed'), choices.map((s) => h('option', { value: s.id }, s.name)));
    seed.value = old?.seedId ?? '';
    const sown = textBox(old?.sown ?? today, { type: 'date', required: true, max: today });
    const cells = wholeBox(old?.cells, { required: true, min: '1', max: '9999' });
    const sprouted = wholeBox(old?.sprouted);
    const potted = wholeBox(old?.potted);
    const lost = wholeBox(old?.lost);
    const harden = textBox(old?.harden, { type: 'date' });
    const out = textBox(old?.out, { type: 'date' });
    const notes = notesBox(old?.notes);
    // Keeps the counts and dates possible: no more sprouts than cells, nothing before sowing.
    const sync = () => {
      sprouted.max = cells.value;
      potted.max = lost.max = sprouted.value || cells.value;
      harden.min = sown.value;
      out.min = harden.value || sown.value;
    };
    [cells, sprouted, sown, harden].forEach((el) => el.addEventListener('input', sync));
    sync();
    const places = Object.fromEntries(Object.keys(PLACES).map((key) => [key, h('input', { type: 'checkbox', checked: old?.[key] === true })]));
    const id = old?.id ?? crypto.randomUUID();
    formSheet(old ? 'Edit tray' : 'Add a tray', [
      field('Tray name', name), field('Seed', seed),
      h('div', { className: 'row' }, field('Date sown', sown), field('Cells sown', cells)),
      h('fieldset', {}, h('legend', {}, 'Where is it?'), Object.entries(PLACES).map(([key, label]) => h('label', { className: 'check' }, places[key], label))),
      field('Number sprouted', sprouted, 'Leave this blank until you have counted.'),
      h('div', { className: 'row' }, field('Potted up', potted), field('Lost', lost)),
      field('Hardening off from', harden, 'The day you start getting the plants used to being outside.'),
      field('Date planted out', out), field('Notes', notes),
    ], {
      back, what: 'this tray',
      save: (doc) => put(doc.trays, { id, name: name.value.trim(), seedId: seed.value, seedName: seed.value ? seed.selectedOptions[0].textContent : '', sown: sown.value, cells: num(cells),
        ...Object.fromEntries(Object.keys(PLACES).map((key) => [key, places[key].checked])),
        sprouted: num(sprouted), potted: num(potted), lost: num(lost), harden: harden.value, out: out.value, notes: notes.value.trim() }),
      remove: old && { edit: (doc) => { doc.trays = drop(doc.trays, id); }, back: showTrays },
    });
  }

  /* ---------- Tools and compost ---------- */
  const nextService = (t) => (t.serviced && t.every ? addMonths(t.serviced, t.every) : '');
  const serviceDue = (t, today) => Boolean(nextService(t)) && nextService(t) <= today;

  const showTools = screen(async () => {
    const { tools, piles } = await load();
    const today = iso(new Date());
    openSheet('Tools and compost', [
      h('h3', {}, 'Tools'),
      rows([...tools].sort((a, b) => a.name.localeCompare(b.name)).map((t) => row(t.name,
        [t.place, nextService(t) && `next service ${longDay(nextService(t))}`].filter(Boolean).join(' · '), () => showToolForm(t), serviceDue(t, today) && 'Service due'))),
      button('Add a tool', () => showToolForm(null)),
      h('h3', {}, 'Compost'),
      rows(piles.map((p) => {
        const last = newest(p.log)[0];
        return row(p.name, [p.started && `started ${longDay(p.started)}`, last && `last entry ${longDay(last.date)}`].filter(Boolean).join(' · '), () => showPile(p.id), p.ready && 'Ready');
      })),
      button('Add a compost pile', () => showPileForm(null, showTools)),
    ], backTo(show));
  });

  function showToolForm(old) {
    const today = iso(new Date());
    const name = nameBox(old?.name, 'Tiller');
    const place = textBox(old?.place, { placeholder: 'Shed' });
    const serviced = textBox(old?.serviced, { type: 'date', max: today });
    const every = wholeBox(old?.every, { min: '1', max: '120' });
    const notes = notesBox(old?.notes, 'Oil type, blade size, where the manual is');
    const next = h('p', { className: 'hint', role: 'status' });
    const sync = () => {
      serviced.required = every.value !== '';
      const due = every.validity.valid && nextService({ serviced: serviced.value, every: num(every) });
      next.textContent = due ? `Next service due ${longDay(due)}.` : 'Fill in both to get a reminder. If it has never been serviced, use the day you got it.';
    };
    [serviced, every].forEach((el) => el.addEventListener('input', sync));
    sync();
    const id = old?.id ?? crypto.randomUUID();
    const form = formSheet(old ? 'Edit tool' : 'Add a tool', [
      field('Name', name), field('Where it’s kept', place), field('Last serviced', serviced),
      button('Serviced today', () => { serviced.value = today; sync(); form.touched(); }, 'second small'),
      field('Service every (months)', every), next, field('Notes', notes),
    ], {
      back: showTools, what: 'this tool',
      save: (doc) => put(doc.tools, { id, name: name.value.trim(), place: place.value.trim(), serviced: serviced.value, every: num(every), notes: notes.value.trim() }),
      remove: old && { edit: (doc) => { doc.tools = drop(doc.tools, id); } },
    });
  }

  const showPile = screen(async (id) => {
    const p = (await load()).piles.find((x) => x.id === id);
    if (!p) { await showTools(); return; }
    const again = () => showPile(id);
    const line = (e) => (e.kind === 'temp' ? [e.temp !== null && `${e.temp}°F`, e.what] : [e.what]).filter(Boolean).join('. ');
    openSheet(p.name, [
      p.ready && h('p', { className: 'notice' }, 'Ready to use.'),
      p.started && h('p', {}, `Started ${longDay(p.started)}.`),
      button('Add to the log', () => showPileEntry(p, null, again), 'wide'),
      button(p.ready ? 'Mark as not ready' : 'Mark as ready to use', async () => {
        try { await change((doc) => { const pile = doc.piles.find((x) => x.id === id); if (pile) pile.ready = !p.ready; }); await again(); } catch (err) { fail('This was not saved. Try again.')(err); }
      }),
      ...newest(p.log).map((e) => h('article', { className: 'entry' },
        h('div', { className: 'entry-top' }, h('strong', {}, longDay(e.date)),
          h('button', { type: 'button', className: 'plain small', 'aria-label': `Edit entry from ${longDay(e.date)}`, onclick: () => showPileEntry(p, e, again) }, 'Edit')),
        h('p', { className: 'lines' }, [PILE_KINDS[e.kind], line(e)].filter(Boolean).join(': ')))),
      button('Edit name or start date', () => showPileForm(p, again)),
    ], backTo(showTools));
  });

  function showPileForm(old, back) {
    const today = iso(new Date());
    const name = nameBox(old?.name, 'Pile by the shed');
    const started = textBox(old ? old.started : today, { type: 'date', max: today });
    const id = old?.id ?? crypto.randomUUID();
    formSheet(old ? 'Edit compost pile' : 'Add a compost pile', [field('Name', name), field('Date started', started)], {
      back, what: 'this pile',
      save: (doc) => {
        const now = doc.piles.find((p) => p.id === id);
        put(doc.piles, { id, name: name.value.trim(), started: started.value, ready: now?.ready ?? false, log: now?.log ?? [] });
      },
      remove: old && { edit: (doc) => { doc.piles = drop(doc.piles, id); }, back: showTools },
    });
  }

  function showPileEntry(pile, old, back) {
    const today = iso(new Date());
    const kind = pick(PILE_KINDS, old?.kind ?? 'added');
    const date = textBox(old?.date ?? today, { type: 'date', required: true, max: today });
    const temp = textBox(old?.temp, { type: 'number', required: true, min: '0', max: '250', step: 'any', inputmode: 'decimal' });
    const what = textBox(old?.what);
    const tempField = field('Temperature (°F)', temp);
    const whatField = field('What', what);
    const sync = () => {
      tempField.hidden = temp.disabled = kind.value !== 'temp';
      what.required = kind.value === 'added';
      what.placeholder = what.required ? 'Leaves, kitchen scraps' : '';
      whatField.firstChild.textContent = what.required ? 'What did you add?' : 'Notes';
    };
    kind.addEventListener('change', sync);
    sync();
    const id = old?.id ?? crypto.randomUUID();
    formSheet(`${pile.name} log`, [field('What did you do?', kind), field('Date', date), tempField, whatField], {
      back, what: 'this entry',
      save: (doc) => {
        const now = doc.piles.find((p) => p.id === pile.id);
        if (!now) throw new Error('That compost pile is gone');
        put(now.log, { id, date: date.value, kind: kind.value, temp: kind.value === 'temp' ? num(temp) : null, what: what.value.trim() });
      },
      remove: old && { edit: (doc) => { const now = doc.piles.find((p) => p.id === pile.id); if (now) now.log = drop(now.log, id); } },
    });
  }

  /* ---------- Reminders ---------- */
  /* `today` is a Date or '2027-04-01'. Gives [{ text, date: '2027-04-01' }], oldest first. */
  async function due(today = new Date()) {
    const now = typeof today === 'string' ? today : iso(today);
    const { tools, trays } = await load();
    return [
      ...tools.filter((t) => serviceDue(t, now)).map((t) => ({ text: `Service ${t.name}`, date: nextService(t) })),
      ...trays.filter((t) => needsCount(t, now)).map((t) => ({ text: `Count the sprouts in ${t.name}`, date: addDays(t.sown, COUNT_AFTER) })),
    ].sort((a, b) => a.date.localeCompare(b.date));
  }

  return { show, showBedRecord, showTray, clean, due };
})();
