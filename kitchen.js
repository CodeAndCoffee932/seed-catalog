/* The kitchen: what was picked, how much to grow for the jars you want, and what
   is on the shelf. Everything is kept in one saved record with the id 'kitchen'. */
const Kitchen = (() => {
  const ID = 'kitchen';
  const SAFE = 'https://nchfp.uga.edu/';
  const HOW = ['Canned', 'Frozen', 'Freeze-dried', 'Dehydrated', 'Fermented', 'Root cellar', 'Dried herb', 'Fresh'];
  const PICKED_IN = ['pounds', 'ounces', 'pieces', 'heads', 'ears', 'bunches'];
  const KEPT_IN = ['pints', 'quarts', 'half-pints', 'jars', 'bags', 'packages', 'pounds', 'ounces', 'pieces'];
  const WENT = { eaten: 'Eaten', preserved: 'Preserved', shared: 'Shared', sold: 'Sold' };
  const SOON = 30; // days ahead that count as "use soon"

  /* ---------- Grow enough for ----------
     lb = pounds of each crop in one jar, as bought or picked. From the USDA Complete
     Guide to Home Canning at the National Center for Home Food Preservation:
       Guide 3, tomatoes and salsa: https://nchfp.uga.edu/papers/guide/GUIDE03_HomeCan_rev0715.pdf
       Guide 4, vegetables: https://nchfp.uga.edu/papers/guide/GUIDE04_HomeCan_rev0715.pdf
       Guide 6, pickles: https://nchfp.uga.edu/papers/guide/GUIDE06_HomeCan_rev0715.pdf
     Salsa is the Chile Salsa there: 5 lb tomatoes and 2 lb peppers make 6 to 8 pints.
     Pickles are the quick dills there: 8 lb makes 7 to 9 pints, and a quart is counted as two pints. */
  const JARS = {
    sauce: { name: 'Tomato sauce, thin', jar: 'quart', lb: { Tomato: 5 } },
    thick: { name: 'Tomato sauce, thick', jar: 'quart', lb: { Tomato: 6.5 } },
    crushed: { name: 'Crushed tomatoes', jar: 'quart', lb: { Tomato: 2.75 } },
    whole: { name: 'Whole tomatoes', jar: 'quart', lb: { Tomato: 3 } },
    juice: { name: 'Tomato juice', jar: 'quart', lb: { Tomato: 3.25 } },
    salsa: { name: 'Salsa', jar: 'pint', lb: { Tomato: 0.7, Pepper: 0.3 } },
    beans: { name: 'Green beans', jar: 'quart', lb: { Bean: 2 } },
    beansPint: { name: 'Green beans', jar: 'pint', lb: { Bean: 1 } },
    pickles: { name: 'Dill pickles', jar: 'quart', lb: { Cucumber: 2 } },
    picklesPint: { name: 'Dill pickles', jar: 'pint', lb: { Cucumber: 1 } },
    beets: { name: 'Beets', jar: 'quart', lb: { Beet: 3 }, note: ', weighed without tops' },
    carrots: { name: 'Carrots', jar: 'quart', lb: { Carrot: 2.5 }, note: ', weighed without tops' },
    okra: { name: 'Okra', jar: 'quart', lb: { Okra: 1.5 } },
    peppers: { name: 'Peppers', jar: 'pint', lb: { Pepper: 1 } },
  };
  /* each = pounds from one plant, apart = inches between plants in the row.
     Rutgers FS129 gives pounds for a 10-foot row; divided here by the plants in that row.
       https://njaes.rutgers.edu/FS129/
     Tomato pounds: University of Maine Extension, https://extension.umaine.edu/gardening/?p=8915
     Okra, and the other tomato range: Virginia Cooperative Extension SPES-673, middle of its range,
       https://www.pubs.ext.vt.edu/content/dam/pubs_ext_vt_edu/426/426-331/SPES-673.pdf */
  const YIELD = {
    Tomato: { each: 8, apart: 24, from: 'University of Maine Extension. Other guides run from about 2 to 10 pounds' },
    Pepper: { each: 1.5, apart: 15, from: 'Rutgers Extension, 12 pounds from a 10-foot row' },
    Cucumber: { each: 2.4, apart: 36, from: 'Rutgers Extension, 8 pounds from a 10-foot row' },
    Bean: { each: 0.2, apart: 4, from: 'Rutgers Extension, bush beans, 6 pounds from a 10-foot row' },
    Beet: { each: 0.35, apart: 3, from: 'Rutgers Extension, 14 pounds from a 10-foot row' },
    Carrot: { each: 0.25, apart: 3, from: 'Rutgers Extension, 10 pounds from a 10-foot row' },
    Okra: { each: 0.9, apart: 15, from: 'Virginia Extension, 5 to 10 pounds from a 10-foot row' },
  };
  const CUSHION = 1.2;
  const SPROUT = 75; // percent, when the seed has no rate of its own
  const up = (n) => Math.ceil(n - 1e-9); // stops 12.000000001 becoming 13

  function grow(jars, lb, each, germ) {
    const pounds = jars * lb;
    const plants = up((pounds / each) * CUSHION);
    return { pounds, plants, start: germ > 0 ? up(plants / (germ / 100)) : null };
  }

  /* ---------- Saved record ---------- */
  const list = (v) => (Array.isArray(v) ? v : []).filter((x) => x && typeof x === 'object');
  const text = (v) => (typeof v === 'string' ? v : '');
  const number = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);
  const pick = (v, options) => (options.includes(v) ? v : options[0]);
  const isDay = (v) => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v));
  /* Keeps only the entries of a plain { key: value } list that pass the check. */
  const only = (v, ok) => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter(([k, x]) => ok(k, x)));
  const positive = (k, v) => number(v) > 0;

  function clean(doc) {
    const d = doc && typeof doc === 'object' ? doc : {};
    const calc = d.calc && typeof d.calc === 'object' ? d.calc : {};
    return {
      id: ID,
      harvests: list(d.harvests).filter((x) => text(x.id) && isDay(x.date) && number(x.amount) > 0).map((x) => ({
        id: x.id, seedId: text(x.seedId), name: text(x.name) || 'Harvest', type: text(x.type) || 'Other', date: x.date,
        amount: x.amount, unit: pick(x.unit, PICKED_IN), ...Object.fromEntries(Object.keys(WENT).map((k) => [k, number(x[k])])),
      })),
      goals: Object.fromEntries(Object.entries(only(d.goals, (year) => /^\d{4}$/.test(year))).map(([year, g]) => [year, only(g, positive)])),
      skip: (Array.isArray(d.skip) ? d.skip : []).filter(text), // journal entries left out of the totals
      pantry: list(d.pantry).filter((x) => text(x.id) && text(x.name)).map((x) => ({
        id: x.id, name: x.name, how: pick(x.how, HOW), amount: number(x.amount), unit: pick(x.unit, KEPT_IN),
        date: isDay(x.date) ? x.date : '', useBy: isDay(x.useBy) ? x.useBy : '', place: text(x.place), batch: text(x.batch), seedId: text(x.seedId),
      })),
      calc: {
        last: Object.hasOwn(JARS, text(calc.last)) ? calc.last : 'sauce',
        jars: only(calc.jars, positive), lb: only(calc.lb, positive), each: only(calc.each, positive), seed: only(calc.seed, (k, v) => Boolean(text(v))),
      },
    };
  }

  const load = async () => clean(await Store.getDoc(ID));

  /* Changes wait their turn, so quick taps on plus and minus are all counted. */
  let turn = Promise.resolve();
  function change(edit) {
    const job = turn.then(async () => {
      const doc = await load();
      edit(doc);
      await Store.saveDoc(doc);
      return doc;
    });
    turn = job.catch(() => {});
    return job;
  }

  /* ---------- Small helpers ---------- */
  const today = (add = 0) => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + add).toLocaleDateString('en-CA'); // 2027-08-14
  };
  const tidy = (n) => (Math.round(n * 100) / 100).toLocaleString('en-US');
  const many = (n, unit) => `${tidy(n)} ${n === 1 ? unit.replace(/(che)?s$/, (end) => (end === 'ches' ? 'ch' : '')) : unit}`;
  const seedOf = (x) => seeds.find((s) => s.id === x.seedId);
  const nameOf = (x) => seedOf(x)?.name || x.name;
  const typeOf = (x) => seedOf(x)?.type || x.type;
  const button = (label, className, onclick, more = {}) => h('button', { type: 'button', className, onclick, ...more }, label);
  const choose = (options, value) => {
    const el = h('select', {}, options.map((o) => h('option', { value: o[0] ?? '' }, o[1])));
    el.value = value;
    return el;
  };
  const same = (words) => words.map((w) => [w, w]);
  const seedChoices = (first, some = seeds) => [['', first], ...[...some].sort((a, b) => a.name.localeCompare(b.name)).map((s) => [s.id, s.name])];
  const amountBox = (value, more = {}) => textBox(value || '', { type: 'number', min: '0', step: 'any', inputmode: 'decimal', ...more });
  const safeLink = () => h('p', { className: 'hint' }, 'For tested recipes and safe directions, use the ',
    h('a', { href: SAFE, target: '_blank', rel: 'noopener' }, 'National Center for Home Food Preservation'), '.');

  /* Opens a screen, or says so when the saved record can't be read. */
  const open = (screen) => async (...args) => {
    try { await screen(...args); } catch (err) { fail('The kitchen could not be opened. Try again.')(err); }
  };
  const back = (previous, isDirty = () => false) => ({
    closeLabel: 'Back',
    leave: async () => {
      if (!isDirty() || await ask('Discard your changes?', 'What you entered here has not been saved.', 'Discard', 'Keep editing')) previous();
      return false;
    },
  });

  /* ---------- Totals ---------- */
  const pounds = (x) => (x.unit === 'pounds' ? x.amount : x.unit === 'ounces' ? x.amount / 16 : 0);

  /* Pounds at the start of a journal harvest note: "12 pounds", "3.5 lb", "1 1/2 lbs". */
  function readPounds(words) {
    const m = /^\s*(?:(\d+)\s+)?(?:(\d+)\/([1-9]\d*)|(\d[\d,]*(?:\.\d+)?|\.\d+))\s*(?:lbs?|pounds?)\b/i.exec(words || '');
    if (!m || (m[1] && m[4])) return 0;
    return m[4] ? Number(m[4].replaceAll(',', '')) : Number(m[1] || 0) + m[2] / m[3];
  }

  /* Journal harvests in pounds. One is not counted when the same seed has a weighed
     harvest logged for the same day, or when you chose to leave it out. */
  async function fromJournal(doc, year) {
    return (await Store.allEntries()).filter((e) => e.date.startsWith(`${year}-`) && seedOf(e)).map((e) => ({
      id: e.id, seedId: e.seedId, date: e.date, amount: readPounds(e.harvest), unit: 'pounds', journal: true,
      twin: doc.harvests.some((x) => x.seedId === e.seedId && x.date === e.date && pounds(x) > 0), skipped: doc.skip.includes(e.id),
    })).filter((e) => e.amount > 0);
  }

  /* One row for each crop type: { type, pounds, journal, other: { ears: 12 }, goal }. */
  async function totals(doc, year) {
    const rows = new Map();
    const row = (type) => rows.get(type) || rows.set(type, { type, pounds: 0, journal: 0, other: {}, goal: 0 }).get(type);
    for (const x of doc.harvests.filter((y) => y.date.startsWith(`${year}-`))) {
      const r = row(typeOf(x));
      if (pounds(x)) r.pounds += pounds(x); else r.other[x.unit] = (r.other[x.unit] || 0) + x.amount;
    }
    for (const e of await fromJournal(doc, year)) {
      if (e.twin || e.skipped) continue;
      const r = row(typeOf(e));
      r.pounds += e.amount;
      r.journal += e.amount;
    }
    for (const [type, goal] of Object.entries(doc.goals[year] || {})) row(type).goal = goal;
    return [...rows.values()].sort((a, b) => a.type.localeCompare(b.type));
  }

  async function seasonPounds(year) {
    return Math.round((await totals(await load(), year)).reduce((sum, r) => sum + r.pounds, 0) * 100) / 100;
  }

  const firstOut = (doc) => doc.pantry.filter((x) => x.useBy && x.amount > 0).sort((a, b) => a.useBy.localeCompare(b.useBy) || a.name.localeCompare(b.name));
  const dueWithin = (doc, days) => firstOut(doc).filter((x) => x.useBy <= today(days)); // past dates count too
  const useSoon = async (days) => dueWithin(await load(), days);

  /* ---------- Main screen ---------- */
  const show = open(async (year = new Date().getFullYear()) => {
    const doc = await load();
    const rows = await totals(doc, year);
    const due = dueWithin(doc, SOON);
    const now = new Date().getFullYear();
    const again = () => show(year);
    const years = choose([...new Set([now, year, ...doc.harvests.map((x) => Number(x.date.slice(0, 4))), ...(await Store.allEntries()).filter((e) => readPounds(e.harvest)).map((e) => Number(e.date.slice(0, 4))),
      ...Object.keys(doc.goals).map(Number)])].sort((a, b) => b - a).map((y) => [y, String(y)]), String(year));
    years.addEventListener('change', () => show(Number(years.value)));

    openSheet('Kitchen', [
      button('Log a harvest', 'wide', () => showHarvest(null, again)),
      button('Grow enough for…', 'second wide', () => showGrow(again)),
      button('Pantry', 'second wide', () => showPantry(again)),
      due.length > 0 && h('h3', {}, 'Use soon'),
      due.length > 0 && firstList(due.slice(0, 5), again),
      h('h3', {}, 'Harvest totals'),
      field('Year', years),
      h('ul', { className: 'pairs' }, rows.map((r) => h('li', {},
        h('strong', {}, r.type),
        h('span', {}, r.goal ? `${tidy(r.pounds)} of ${many(r.goal, 'pounds')} (${Math.floor((r.pounds / r.goal) * 100)}%)` : r.pounds ? many(r.pounds, 'pounds') : ''),
        r.goal > 0 && r.pounds >= r.goal && h('span', { className: 'have' }, 'Goal reached'),
        Object.keys(r.other).length > 0 && h('span', { className: 'why' }, `Not weighed: ${Object.entries(r.other).map(([unit, n]) => many(n, unit)).join(', ')}`),
        r.journal > 0 && h('span', { className: 'why' }, `Includes ${many(r.journal, 'pounds')} from the journal`)))),
      !rows.length && h('p', { className: 'hint' }, `No harvests or goals for ${year} yet.`),
      button(`Goals for ${year}`, 'second wide', () => showGoals(year, again)),
      button(`Every harvest in ${year}`, 'second wide', () => showHarvests(year, again)),
    ]);
  });

  /* ---------- Harvests ---------- */
  const showHarvests = open(async (year, previous) => {
    const doc = await load();
    const again = () => showHarvests(year, previous);
    const all = [...doc.harvests.filter((x) => x.date.startsWith(`${year}-`)), ...await fromJournal(doc, year)].sort((a, b) => b.date.localeCompare(a.date));
    const went = (x) => Object.keys(WENT).filter((k) => x[k] > 0).map((k) => `${WENT[k]} ${tidy(x[k])}`).join(', ');
    openSheet(`${year} harvests`, [
      h('ul', { className: 'pairs' }, all.map((x) => h('li', {},
        x.journal ? h('strong', {}, nameOf(x)) : button(nameOf(x), 'plain link', () => showHarvest(x, again)),
        h('span', {}, many(x.amount, x.unit)),
        h('span', { className: 'why' }, [longDay(x.date), x.journal ? 'from the journal' : went(x)].filter(Boolean).join('. ')),
        x.twin && h('span', { className: 'why' }, 'Not counted, because a harvest is logged for the same day.'),
        x.skipped && !x.twin && h('span', { className: 'why' }, 'Left out of the totals.'),
        x.journal && !x.twin && button(x.skipped ? 'Count it' : 'Leave out', 'second small', async () => {
          try {
            await change((d) => { d.skip = x.skipped ? d.skip.filter((id) => id !== x.id) : [...d.skip, x.id]; });
            again();
          } catch (err) { fail('That was not saved. Try again.')(err); }
        }, { 'aria-label': `${x.skipped ? 'Count' : 'Leave out'} ${nameOf(x)}, ${longDay(x.date)}` })))),
      !all.length && h('p', { className: 'empty' }, `Nothing picked in ${year} yet.`),
      all.some((x) => x.journal) && h('p', { className: 'hint' }, 'Journal harvests count when they start with pounds, like “12 pounds”. Leave one out if you also logged it here on another day.'),
      button('Log a harvest', 'wide', () => showHarvest(null, again)),
    ], back(previous));
  });

  function showHarvest(old, previous) {
    let dirty = false;
    const seed = choose(seedChoices('Something else'), (old && seedOf(old)?.id) || '');
    const name = textBox(old?.name, { placeholder: 'Strawberries' });
    const type = choose(same([...new Set([...Object.keys(SEED_LIFE), old?.type || 'Other'])]), old?.type || 'Other');
    const other = h('div', {}, field('What did you pick?', name), field('Type', type));
    const pickSeed = () => { other.hidden = Boolean(seed.value); name.required = !seed.value; };
    seed.addEventListener('change', pickSeed);
    pickSeed();
    const date = textBox(old?.date ?? today(), { type: 'date', required: true, max: today() });
    const amount = amountBox(old?.amount, { required: true, min: '0.01' });
    const unit = choose(same(PICKED_IN), old?.unit || 'pounds');
    const went = Object.fromEntries(Object.keys(WENT).map((k) => [k, amountBox(old?.[k])]));
    const save = h('button', { className: 'wide' }, old ? 'Save changes' : 'Save harvest');

    openSheet(old ? 'Edit harvest' : 'Log a harvest', h('form', { oninput: () => { dirty = true; }, onsubmit: async (e) => {
      e.preventDefault();
      if (!seed.value && !name.value.trim()) { toast('Say what you picked first.'); name.focus(); return; }
      const parts = Object.fromEntries(Object.entries(went).map(([k, el]) => [k, Number(el.value)]));
      if (Object.values(parts).reduce((a, b) => a + b, 0) > Number(amount.value) + 0.001) { toast('Where it went adds up to more than you picked.'); return; }
      const s = seeds.find((x) => x.id === seed.value);
      const next = { id: old?.id ?? crypto.randomUUID(), seedId: seed.value, name: s?.name ?? name.value.trim(), type: s?.type ?? type.value,
        date: date.value, amount: Number(amount.value), unit: unit.value, ...parts };
      save.disabled = true;
      try {
        await change((d) => { d.harvests = [...d.harvests.filter((x) => x.id !== next.id), next]; });
        if (!old && next.preserved) {
          showItem({ name: next.name, seedId: next.seedId, date: next.date }, previous, `Harvest saved. Add the ${many(next.preserved, next.unit)} you preserved to the pantry, or tap Back to skip.`);
        } else { previous(); toast('Harvest saved.'); }
      } catch (err) { save.disabled = false; fail('The harvest was not saved. Try again.')(err); }
    } },
    field('Seed', seed), other, field('Date', date),
    h('div', { className: 'row' }, field('How much', amount), field('Counted in', unit)),
    h('h3', {}, 'Where it went'),
    h('p', { className: 'hint' }, 'Leave these blank if you like. Use the same measure as above.'),
    h('div', { className: 'row' }, field('Eaten', went.eaten), field('Preserved', went.preserved)),
    h('div', { className: 'row' }, field('Shared', went.shared), field('Sold', went.sold)),
    save,
    old && button('Delete harvest', 'plain red wide', async () => {
      if (!(await ask('Delete this harvest?', 'It comes off your totals. It can’t be undone.', 'Delete harvest'))) return;
      try { await change((d) => { d.harvests = d.harvests.filter((x) => x.id !== old.id); }); previous(); toast('Harvest deleted.'); } catch (err) { fail('The harvest was not deleted. Try again.')(err); }
    })), back(previous, () => dirty));
  }

  /* ---------- Goals ---------- */
  const showGoals = open(async (year, previous) => {
    const doc = await load();
    const goals = doc.goals[year] || {};
    let dirty = false;
    // Types you grow come first, so the ones that matter are at the top.
    const mine = new Set([...seeds.map((s) => s.type), ...Object.keys(goals)]);
    const types = [...new Set([...Object.keys(SEED_LIFE), ...mine])].sort((a, b) => mine.has(b) - mine.has(a) || a.localeCompare(b));
    const boxes = types.map((type) => [type, amountBox(goals[type])]);
    const save = h('button', { className: 'wide' }, 'Save goals');
    openSheet(`Goals for ${year}`, h('form', { oninput: () => { dirty = true; }, onsubmit: async (e) => {
      e.preventDefault();
      save.disabled = true;
      try {
        await change((d) => { d.goals[year] = Object.fromEntries(boxes.map(([type, el]) => [type, Number(el.value)]).filter(([, n]) => n > 0)); });
        previous(); toast('Goals saved.');
      } catch (err) { save.disabled = false; fail('The goals were not saved. Try again.')(err); }
    } },
    h('p', {}, 'How many pounds of each would you like to pick? Leave the rest blank.'),
    ...boxes.map(([type, el]) => field(`${type} (pounds)`, el)), save), back(previous, () => dirty));
  });

  /* ---------- Grow enough for ---------- */
  const showGrow = open(async (previous) => {
    const { calc } = await load();
    const product = choose(Object.entries(JARS).map(([key, p]) => [key, `${p.name} (${p.jar}s)`]), calc.last);
    const parts = h('div', {});
    const answer = h('div', { role: 'status' });
    // Each change is saved as it is made, so there is nothing to lose by going back.
    const keep = () => change((d) => { d.calc = calc; }).catch(fail('Your numbers were not saved. Try again.'));

    function draw() {
      const key = product.value;
      const p = JARS[key];
      const jars = amountBox(calc.jars[key] || 20, { min: '1', step: '1', inputmode: 'numeric' });
      const crops = Object.entries(p.lb).map(([type, usual]) => {
        const mine = seeds.filter((s) => s.type === type);
        const lb = amountBox(calc.lb[`${key} ${type}`] || usual, { min: '0.01' });
        const each = amountBox(calc.each[type] || YIELD[type].each, { min: '0.01' });
        const seed = choose(seedChoices('No seed chosen', mine), mine.some((s) => s.id === calc.seed[type]) ? calc.seed[type] : '');
        return { type, usual, lb, each, seed };
      });
      const work = () => {
        const n = Number(jars.value);
        const ready = [jars, ...crops.flatMap((c) => [c.lb, c.each])].every((el) => Number(el.value) > 0 && el.validity.valid);
        if (!ready) { answer.replaceChildren(h('p', { className: 'hint' }, 'Fill in every number above, using whole jars, to see the answer.')); return; }
        answer.replaceChildren(...crops.flatMap((c) => {
          const s = seeds.find((x) => x.id === c.seed.value);
          const known = Number.isFinite(s?.germ);
          const germ = known ? s.germ : SPROUT;
          const r = grow(n, Number(c.lb.value), Number(c.each.value), germ);
          const y = YIELD[c.type];
          return [
            h('h3', {}, `${c.type}: about ${r.plants.toLocaleString('en-US')} ${r.plants === 1 ? 'plant' : 'plants'}`),
            h('dl', {},
              h('dt', {}, 'Pounds needed'), h('dd', {}, tidy(r.pounds)),
              h('dt', {}, 'Seeds to start'), h('dd', {}, r.start === null ? 'This seed’s germination rate is 0%, so choose another.' : r.start.toLocaleString('en-US')),
              h('dt', {}, 'Row length'), h('dd', {}, `About ${up((r.plants * y.apart) / 12).toLocaleString('en-US')} feet`)),
            h('ul', { className: 'pairs' }, [
              `${many(Number(c.lb.value), 'pounds')} in each ${p.jar}${p.note || ''}${Number(c.lb.value) === c.usual ? ', from National Center for Home Food Preservation figures' : ', your number'}.`,
              `${many(Number(c.each.value), 'pounds')} from each plant${Number(c.each.value) === y.each ? ` (${y.from})` : ', your number'}.`,
              '20% more plants than the bare minimum, in case some do poorly.',
              known ? `${germ}% of the seeds sprout, the rate saved for ${s.name}.` : `${SPROUT}% of the seeds sprout. This is a guess, because ${s ? `${s.name} has no germination rate saved` : 'no seed is chosen'}.`,
              `Plants ${y.apart} inches apart in the row.`,
            ].map((t) => h('li', {}, h('span', { className: 'why' }, t)))),
          ];
        }));
      };
      // Only numbers that differ from the usual ones are kept.
      const note = (group, name, el, usual) => {
        if (Number(el.value) > 0 && Number(el.value) !== usual) calc[group][name] = Number(el.value); else delete calc[group][name];
      };
      const listen = (el, store) => {
        el.addEventListener('input', work);
        el.addEventListener('change', () => { store(); keep(); });
      };
      listen(jars, () => note('jars', key, jars));
      crops.forEach((c) => {
        listen(c.lb, () => note('lb', `${key} ${c.type}`, c.lb, c.usual));
        listen(c.each, () => note('each', c.type, c.each, YIELD[c.type].each));
        listen(c.seed, () => { if (c.seed.value) calc.seed[c.type] = c.seed.value; else delete calc.seed[c.type]; });
      });
      parts.replaceChildren(
        field(`How many ${p.jar}s do you want?`, jars),
        ...crops.flatMap((c) => [
          field(`${c.type} seed`, c.seed),
          h('div', { className: 'row' }, field(`${c.type} pounds per ${p.jar}`, c.lb), field(`${c.type} pounds per plant`, c.each)),
        ]),
        ...(key === 'salsa' ? [h('p', { className: 'hint' }, 'Salsa recipes differ. These pounds fit one tested recipe, so change them to match the tested recipe you use.')] : []),
        button('Use the usual numbers', 'plain small', () => {
          crops.forEach((c) => { delete calc.lb[`${key} ${c.type}`]; delete calc.each[c.type]; });
          keep();
          draw();
        }));
      work();
    }
    product.addEventListener('change', () => { calc.last = product.value; keep(); draw(); });
    draw();

    openSheet('Grow enough for', [
      field('What do you want to put up?', product), parts,
      answer,
      h('p', { className: 'notice' }, 'These are estimates. Weather, variety and soil can change a harvest a lot, so use your own numbers once you have them.'),
      safeLink(),
    ], back(previous));
  });

  /* ---------- Pantry ---------- */
  function firstList(items, again) {
    return h('ul', { className: 'pairs' }, items.map((x) => h('li', {},
      button(x.name, 'plain link', () => showItem(x, again)),
      x.useBy < today() ? h('span', { className: 'flag old' }, 'Past date') : x.useBy <= today(SOON) && h('span', { className: 'flag low' }, 'Soon'),
      h('span', { className: 'why' }, `${many(x.amount, x.unit)}. Use by ${longDay(x.useBy)}.${x.place ? ` In ${x.place}.` : ''}`))));
  }

  const showPantry = open(async (previous, words = '') => {
    let doc = await load();
    const search = h('input', { type: 'search', placeholder: 'Search name, place or batch', 'aria-label': 'Search the pantry', autocomplete: 'off', value: words });
    const again = () => showPantry(previous, search.value);
    const first = h('div', {});
    const shelf = h('ul', { className: 'pairs' });

    const drawFirst = () => {
      const items = firstOut(doc);
      first.replaceChildren(...(items.length && !search.value.trim() ? [h('h3', {}, 'Use first'), firstList(items.slice(0, 10), again)] : []));
    };
    function shelfRow(x) {
      const count = h('output', { className: 'count' });
      const less = button('−', 'second', () => step(-1), { 'aria-label': `One less ${x.name}` });
      const draw = () => { count.textContent = x.amount ? many(x.amount, x.unit) : 'Used up'; less.disabled = !x.amount; };
      async function step(by) {
        try {
          doc = await change((d) => {
            const saved = d.pantry.find((y) => y.id === x.id);
            if (saved) saved.amount = Math.max(0, Math.round((saved.amount + by) * 100) / 100);
          });
          x.amount = doc.pantry.find((y) => y.id === x.id)?.amount ?? 0;
          draw();
          drawFirst();
        } catch (err) { fail('The new count was not saved. Try again.')(err); }
      }
      draw();
      return h('li', {},
        button(x.name, 'plain link', () => showItem(x, again)), h('span', { className: 'proof' }, x.how),
        h('span', { className: 'why' }, [x.date && `Put up ${longDay(x.date)}`, x.place && `In ${x.place}`, x.batch && `Batch ${x.batch}`, x.useBy && `Use by ${longDay(x.useBy)}`].filter(Boolean).join('. ')),
        h('div', { className: 'stepper wide' }, less, count, button('+', 'second', () => step(1), { 'aria-label': `One more ${x.name}` })));
    }
    function drawShelf() {
      const wanted = search.value.toLowerCase().split(/\s+/).filter(Boolean);
      const shown = doc.pantry.filter((x) => {
        const hay = [x.name, x.how, x.place, x.batch, x.unit, seedOf(x)?.name].join(' ').toLowerCase();
        return wanted.every((w) => hay.includes(w));
      }).sort((a, b) => (b.amount > 0) - (a.amount > 0) || a.name.localeCompare(b.name) || a.date.localeCompare(b.date));
      shelf.replaceChildren(...shown.map(shelfRow));
      if (!shown.length) shelf.append(h('li', { className: 'empty' }, doc.pantry.length ? 'Nothing matches. Clear the search to see everything.' : 'Nothing here yet. Add what you canned, froze, dried or stored.'));
      drawFirst();
    }
    search.addEventListener('input', drawShelf);
    drawShelf();

    openSheet('Pantry', [
      button('Add to the pantry', 'wide', () => showItem(null, again)),
      h('div', { className: 'field' }, search), first,
      h('h3', {}, 'On the shelf'), shelf, safeLink(),
    ], back(previous));
  });

  /* `old` can be a saved item, or just a few starting facts from a harvest. */
  function showItem(old, previous, news = '') {
    const saved = Boolean(old?.id);
    let dirty = false;
    const name = textBox(old?.name, { required: true, placeholder: 'Tomato sauce' });
    const how = choose(same(HOW), old?.how || HOW[0]);
    const amount = amountBox(old?.amount, { required: true });
    if (saved) amount.value = String(old.amount); // 0 means used up, so show it
    const unit = choose(same(KEPT_IN), old?.unit || KEPT_IN[0]);
    const date = textBox(saved ? old.date : old?.date || today(), { type: 'date', max: today() });
    const useBy = textBox(old?.useBy, { type: 'date' });
    const place = textBox(old?.place, { placeholder: 'Basement shelf 2' });
    const batch = textBox(old?.batch, { placeholder: '3' });
    const seed = choose(seedChoices('None'), (old && seedOf(old)?.id) || '');
    const save = h('button', { className: 'wide' }, saved ? 'Save changes' : 'Add to the pantry');

    openSheet(saved ? 'Edit pantry item' : 'Add to the pantry', h('form', { oninput: () => { dirty = true; }, onsubmit: async (e) => {
      e.preventDefault();
      if (!name.value.trim()) { name.value = ''; name.reportValidity(); return; }
      if (date.value && useBy.value && useBy.value < date.value) { toast('The use-by date is before the day it was put up.'); return; }
      const next = { id: old?.id ?? crypto.randomUUID(), name: name.value.trim(), how: how.value, amount: Number(amount.value), unit: unit.value,
        date: date.value, useBy: useBy.value, place: place.value.trim(), batch: batch.value.trim(), seedId: seed.value };
      save.disabled = true;
      try {
        await change((d) => { d.pantry = [...d.pantry.filter((x) => x.id !== next.id), next]; });
        previous(); toast(`${next.name} saved.`);
      } catch (err) { save.disabled = false; fail('The pantry item was not saved. Try again.')(err); }
    } },
    news && h('p', { className: 'notice' }, news),
    field('Name', name), field('How it was put up', how),
    h('div', { className: 'row' }, field('How many', amount), field('Counted in', unit)),
    field('Date put up', date), field('Use by', useBy, 'Add a date to see this in the “Use first” list.'),
    h('div', { className: 'row' }, field('Where it’s kept', place), field('Batch number', batch)),
    field('Seed it came from', seed), save,
    saved && button('Delete from the pantry', 'plain red wide', async () => {
      if (!(await ask(`Delete ${old.name}?`, 'This removes it from the pantry list. It can’t be undone.', 'Delete item'))) return;
      try { await change((d) => { d.pantry = d.pantry.filter((x) => x.id !== old.id); }); previous(); toast(`${old.name} deleted.`); } catch (err) { fail('The item was not deleted. Try again.')(err); }
    })), back(previous, () => dirty));
  }

  /* ---------- For the other sections ---------- */
  /* Puts a finished batch on the pantry shelf. */
  async function addItem(x) {
    const item = { id: crypto.randomUUID(), ...x };
    if (!clean({ pantry: [item] }).pantry.length) throw new Error('That pantry item needs a name.');
    await change((d) => { d.pantry = [...d.pantry, item]; });
    return item.id;
  }
  /* How many plants for some jars, using your own numbers where you changed them. */
  async function plantsFor(key, jars) {
    const p = Object.hasOwn(JARS, key) ? JARS[key] : null;
    if (!p || !(jars > 0)) return null;
    const { calc } = await load();
    const parts = Object.entries(p.lb).map(([type, usual]) => {
      const r = grow(jars, calc.lb[`${key} ${type}`] || usual, calc.each[type] || YIELD[type].each, SPROUT);
      return `${type}: about ${r.plants.toLocaleString('en-US')} ${r.plants === 1 ? 'plant' : 'plants'} (${many(r.pounds, 'pounds')})`;
    });
    return { text: `For ${many(jars, `${p.jar}s`)} of ${p.name.toLowerCase()}: ${parts.join(', ')}. That includes 20% extra.` };
  }
  /* Pounds picked of each crop in a year, journal harvests included: { Tomato: 42 }. */
  const poundsByType = async (year) => Object.fromEntries((await totals(await load(), year)).filter((r) => r.pounds > 0).map((r) => [r.type, r.pounds]));

  return { show: () => show(), clean, seasonPounds, useSoon, addItem, plantsFor, poundsByType };
})();
