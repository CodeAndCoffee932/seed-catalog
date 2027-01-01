/* The year report: reads what is already saved in the seed list, garden plan, kitchen, bed
   records and journal, and turns it into a review of each year. Nothing here changes those
   records. What you type here is kept in one saved record with the id 'report'. */
const Report = (() => {
  const ID = 'report';
  const KEPT_IN = ['pints', 'quarts', 'half-pints', 'jars', 'bags', 'packages', 'pounds', 'ounces', 'pieces'];
  const WENT = { eaten: 'Eaten', preserved: 'Preserved', shared: 'Shared', sold: 'Sold' };
  const NOT_YET = 'Not enough records yet.';
  /* When a record is strong enough to suggest something. Change a number here to suit you. */
  const PLENTY = 0.5;   // this share of a batch left over means grow less
  const WELL_OVER = 1.5; // this many times the goal means grow less
  const WASTE = 0.1;    // this share of the harvest thrown away means grow less
  const WEAK = 0.5;     // a variety giving less than this share of the best one
  const SPROUTED = 50;  // percent; below this, buy fresh seed

  /* ---------- Saved record ---------- */
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const text = (v) => (typeof v === 'string' ? v : '');
  const list = (v) => (Array.isArray(v) ? v : []).filter((x) => x && typeof x === 'object' && text(x.id));
  const number = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
  const isDay = (v) => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v));
  const isYear = (v) => /^\d{4}$/.test(v);
  const amounts = (v) => Object.fromEntries(Object.entries(obj(v)).filter(([k, n]) => k && number(n) > 0));
  const cleanPlan = (v) => list(v).map((b) => ({ id: b.id, name: text(b.name) || 'Bed',
    crops: (Array.isArray(b.crops) ? b.crops : []).filter((c) => c && text(c.name) && text(c.type) && number(c.plants) > 0)
      .map((c) => ({ name: c.name, type: c.type, round: c.round === 2 ? 2 : 1, plants: c.plants })) }));

  /* Takes a record from a backup and keeps only what is valid.
     years: what was typed for each year. copies: saved layouts. each: typed pounds from one plant. */
  function clean(doc) {
    const d = obj(doc);
    return {
      id: ID,
      years: Object.fromEntries(Object.entries(obj(d.years)).filter(([y]) => isYear(y)).map(([y, v]) => [y, {
        prices: amounts(v?.prices), costs: number(v?.costs), waste: amounts(v?.waste), done: isDay(v?.done) ? v.done : '',
        counts: list(v?.counts).filter((c) => text(c.name) && number(c.made) > 0 && number(c.left) !== null && c.left <= c.made)
          .map((c) => ({ id: c.id, name: c.name, type: text(c.type) || 'Other', unit: KEPT_IN.includes(c.unit) ? c.unit : 'jars', made: c.made, left: c.left })),
        ideas: list(v?.ideas).filter((i) => text(i.text)).map((i) => ({ id: i.id, text: i.text, why: text(i.why), own: i.own === true, state: i.state === 'drop' ? 'drop' : 'keep' })),
      }])),
      copies: list(d.copies).filter((c) => text(c.name)).map((c) => ({ id: c.id, name: c.name, year: isYear(String(c.year)) ? Number(c.year) : null, saved: isDay(c.saved) ? c.saved : '', beds: cleanPlan(c.beds) })),
      each: amounts(d.each),
    };
  }
  const load = async () => clean(await Store.getDoc(ID));
  const blankYear = () => ({ prices: {}, costs: null, waste: {}, done: '', counts: [], ideas: [] });
  const typed = (doc, year) => doc.years[year] || blankYear();
  const ofYear = (doc, year) => (doc.years[year] ||= blankYear());

  /* Changes wait their turn, so quick taps are never lost. */
  let turn = Promise.resolve();
  function change(edit) {
    const job = turn.then(async () => {
      const doc = await load();
      edit(doc);
      await Store.saveDoc(doc);
    });
    turn = job.catch(() => {});
    return job;
  }

  /* ---------- Small helpers ---------- */
  const thisYear = () => new Date().getFullYear();
  const today = () => new Date().toLocaleDateString('en-CA');
  const tidy = (n) => (Math.round(n * 100) / 100).toLocaleString('en-US');
  const many = (n, unit) => `${tidy(n)} ${n === 1 ? unit.replace(/(che)?s$/, (end) => (end === 'ches' ? 'ch' : '')) : unit}`;
  const plural = (n, one, more = `${one}s`) => `${tidy(n)} ${n === 1 ? one : more}`;
  const lb = (n) => many(Math.round(n * 100) / 100, 'pounds');
  const money = (n) => `${n < 0 ? '−' : ''}$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const sum = (items, of) => items.reduce((total, x) => total + of(x), 0);
  const onDay = (iso) => shortDay(new Date(`${iso}T12:00`));
  const button = (label, onclick, className = 'second wide') => h('button', { type: 'button', className, onclick }, label);
  const hint = (words) => h('p', { className: 'hint' }, words);
  const why = (words) => words && h('span', { className: 'why' }, words);
  const pairs = (items) => h('ul', { className: 'pairs' }, items);
  const choose = (options, value) => {
    const el = h('select', {}, options.map(([v, label]) => h('option', { value: v }, label)));
    el.value = value;
    return el;
  };
  const amountBox = (value, more = {}) => textBox(value ?? '', { type: 'number', min: '0', step: 'any', inputmode: 'decimal', ...more });
  const nameBox = (value, more = {}) => textBox(value, { required: true, maxLength: 80, pattern: '.*\\S.*', ...more });
  const filled = (boxes) => boxes.map(([type, el]) => [type, Number(el.value)]).filter(([, n]) => n > 0);
  const card = (title, sub, onclick) => h('li', {}, h('button', { type: 'button', className: 'card', onclick },
    h('span', { className: 'words' }, h('strong', {}, title), h('span', { className: 'sub' }, sub))));

  const backTo = (screen) => ({ closeLabel: 'Back', leave: async () => { await screen(); return false; } });
  const open = (screen) => async (...args) => {
    try { await screen(...args); } catch (err) { fail('The year report could not be opened. Try again.')(err); }
  };

  /* A form that warns before losing changes. `save` and `remove` change the record. */
  function formSheet(title, parts, { back, save, check = () => '', remove = null, what = '' }) {
    let dirty = false;
    const done = h('button', { className: 'wide' }, 'Save');
    openSheet(title, h('form', { oninput: () => { dirty = true; }, onsubmit: async (e) => {
      e.preventDefault();
      const problem = check();
      if (problem) { toast(problem); return; }
      done.disabled = true;
      try { await change(save); await back(); toast('Saved.'); } catch (err) { done.disabled = false; fail('This was not saved. Try again.')(err); }
    } }, parts, done, remove && button(`Delete ${what}`, async () => {
      if (!(await ask(`Delete ${what}?`, 'It can’t be undone.', 'Delete'))) return;
      try { await change(remove); await back(); toast('Deleted.'); } catch (err) { fail('This was not deleted. Try again.')(err); }
    }, 'plain red wide')), {
      closeLabel: 'Back',
      leave: async () => {
        if (!dirty || await ask('Discard your changes?', 'What you entered here has not been saved.', 'Discard', 'Keep editing')) await back();
        return false;
      },
    });
    return { touched: () => { dirty = true; } };
  }

  /* A bar for each row, with its name and number above it. rows = [{ label, value, words }]. */
  function chart(title, rows) {
    const wide = 320; const tall = 50;
    const most = Math.max(...rows.map((r) => r.value), 0) || 1;
    const make = (tag, props, ...kids) => {
      const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
      Object.entries(props).forEach(([k, v]) => el.setAttribute(k, v));
      el.append(...kids);
      return el;
    };
    const el = make('svg', { viewBox: `0 0 ${wide} ${rows.length * tall}`, width: '100%', role: 'img', 'aria-label': `${title}. ${rows.map((r) => `${r.label}: ${r.words}`).join('. ')}.` },
      ...rows.flatMap((r, i) => [
        make('text', { x: 0, y: i * tall + 20, fill: 'currentColor' }, r.label),
        make('text', { x: wide, y: i * tall + 20, fill: 'currentColor', 'text-anchor': 'end' }, r.words),
        make('rect', { x: 0, y: i * tall + 28, width: wide, height: 12, rx: 4, fill: 'var(--cream)' }),
        r.value > 0 && make('rect', { x: 0, y: i * tall + 28, width: Math.max(4, (r.value / most) * wide), height: 12, rx: 4, fill: 'var(--willow)' }),
      ]).filter(Boolean));
    el.style.maxWidth = '480px';
    return el;
  }

  /* ---------- Reading the other records ---------- */
  const seedOf = (x) => seeds.find((s) => s.id === x.seedId);
  const nameOf = (x) => seedOf(x)?.name || x.name;
  const typeOf = (x) => seedOf(x)?.type || x.type;
  const keyOf = (x) => x.seedId || `${typeOf(x)}:${sameName(x.name) || x.name}`;

  /* Pounds at the start of a journal harvest note. The same rule as the Kitchen uses. */
  function readPounds(words) {
    const m = /^\s*(?:(\d+)\s+)?(?:(\d+)\/([1-9]\d*)|(\d[\d,]*(?:\.\d+)?|\.\d+))\s*(?:lbs?|pounds?)\b/i.exec(words || '');
    if (!m || (m[1] && m[4])) return 0;
    return m[4] ? Number(m[4].replaceAll(',', '')) : Number(m[1] || 0) + m[2] / m[3];
  }

  /* Every harvest in pounds, counted the way the Kitchen counts them: a journal harvest is
     skipped when one was weighed the same day, or when you left it out there. */
  function picksFrom(kitchen, entries) {
    const logged = kitchen.harvests.map((x) => {
      const each = x.unit === 'pounds' ? 1 : x.unit === 'ounces' ? 1 / 16 : 0;
      return { ...x, year: Number(x.date.slice(0, 4)), pounds: x.amount * each, ...Object.fromEntries(Object.keys(WENT).map((k) => [k, x[k] * each])) };
    });
    const noted = entries.filter((e) => seedOf(e) && isDay(e.date) && readPounds(e.harvest) > 0 && !kitchen.skip.includes(e.id)
      && !logged.some((x) => x.seedId === e.seedId && x.date === e.date && x.pounds > 0))
      .map((e) => ({ seedId: e.seedId, name: nameOf(e), type: typeOf(e), date: e.date, year: Number(e.date.slice(0, 4)), pounds: readPounds(e.harvest), unit: 'pounds', amount: readPounds(e.harvest), eaten: 0, preserved: 0, shared: 0, sold: 0 }));
    return [...logged, ...noted];
  }

  /* Pests and diseases noted in bed records and by the garden doctor: [{ bedId, bed, name, date }]. */
  function problemsFrom(care, doctor, beds) {
    const bedName = (id) => beds.find((b) => b.id === id)?.name || care.beds.find((b) => b.id === id)?.name || 'A bed no longer on the map';
    const cases = (Array.isArray(doctor?.cases) ? doctor.cases : []).filter((c) => c && text(c.bedId) && isDay(c.date))
      .map((c) => ({ bedId: c.bedId, date: c.date, name: [Doctor.problemName?.(c.problem), c.problem, c.problem?.name, c.problemName, c.name].map(text).find(Boolean) || 'Plant problem' }));
    const logs = care.beds.flatMap((b) => b.log.filter((e) => e.kind === 'pest').map((e) => ({ bedId: b.id, date: e.date, name: e.what || 'Pest or disease' })));
    const seen = new Set(); // the same thing written down in both places counts once
    return [...logs, ...cases].filter((p) => {
      const key = `${p.bedId}|${p.date}|${p.name.trim().toLowerCase()}`;
      return !seen.has(key) && seen.add(key);
    }).map((p) => ({ ...p, bed: bedName(p.bedId) })).sort((a, b) => a.date.localeCompare(b.date));
  }

  async function gather() {
    const [doc, kitchen, care, garden, entries, doctor] = await Promise.all([load(), Store.getDoc('kitchen'), Store.getDoc('care'), Store.getGarden(), Store.allEntries(), Store.getDoc('doctor')]);
    const k = Kitchen.clean(kitchen);
    const beds = garden?.beds || [];
    return { doc, goals: k.goals, pantry: k.pantry, entries, beds, plans: garden?.plans || {}, started: garden?.started || {},
      picks: picksFrom(k, entries), problems: problemsFrom(Care.clean(care), doctor, beds) };
  }

  /* One row for each crop in a year, with its varieties. `plants` and `feet` come from the plan. */
  function crops(g, year) {
    const rows = new Map();
    const fresh = (more) => ({ ...more, pounds: 0, plants: 0, feet: 0, other: {}, days: [] });
    const both = (x) => {
      const type = typeOf(x);
      if (!rows.has(type)) rows.set(type, fresh({ type, goal: 0, kinds: new Map() }));
      const crop = rows.get(type);
      if (!crop.kinds.has(keyOf(x))) crop.kinds.set(keyOf(x), fresh({ key: keyOf(x), seedId: x.seedId, name: nameOf(x) }));
      return [crop, crop.kinds.get(keyOf(x))];
    };
    for (const x of g.picks.filter((p) => p.year === year)) {
      for (const r of both(x)) {
        r.pounds += x.pounds;
        r.days.push(x.date);
        if (!x.pounds) r.other[x.unit] = (r.other[x.unit] || 0) + x.amount;
      }
    }
    for (const bed of g.beds) {
      for (const e of g.plans[year]?.[bed.id] || []) {
        for (const r of both(e)) { r.plants += e.plants; r.feet += (e.part ?? 1) * bed.length * bed.width; }
      }
    }
    for (const [type, goal] of Object.entries(g.goals[year] || {})) {
      if (!rows.has(type)) rows.set(type, fresh({ type, goal: 0, kinds: new Map() }));
      rows.get(type).goal = goal;
    }
    const finish = (r) => ({ ...r, days: r.days.sort(), each: r.pounds > 0 && r.plants > 0 ? r.pounds / r.plants : null });
    return [...rows.values()].map((r) => ({ ...finish(r), kinds: [...r.kinds.values()].map(finish).sort((a, b) => b.pounds - a.pounds || a.name.localeCompare(b.name)) }))
      .sort((a, b) => b.pounds - a.pounds || a.type.localeCompare(b.type));
  }
  const picked = (g, year) => sum(g.picks.filter((p) => p.year === year), (p) => p.pounds);
  const unweighed = (r) => Object.entries(r.other).map(([unit, n]) => many(n, unit)).join(', ');

  /* Pounds that saved a trip to the store: what was eaten and preserved. When neither was
     filled in, everything except what was shared or sold. */
  const keptPounds = (x) => x.eaten + x.preserved || Math.max(0, x.pounds - x.shared - x.sold);
  function saved(g, year) {
    const { prices } = typed(g.doc, year);
    const at = new Map();
    for (const x of g.picks.filter((p) => p.year === year && p.pounds > 0)) at.set(typeOf(x), (at.get(typeOf(x)) || 0) + keptPounds(x));
    const rows = [...at].filter(([, pounds]) => pounds > 0).map(([type, pounds]) => ({ type, pounds, price: Object.hasOwn(prices, type) ? prices[type] : null }));
    const known = rows.filter((r) => r.price !== null);
    return { rows, missing: rows.filter((r) => r.price === null).map((r) => r.type), total: known.length ? sum(known, (r) => r.pounds * r.price) : null };
  }
  /* Dollars saved at the store in a year, or null when no prices are typed for what was picked. */
  async function savings(year) {
    const { total } = saved(await gather(), Number(year));
    return total === null ? null : Math.round(total * 100) / 100;
  }

  const yearsIn = (g) => [...new Set([thisYear(), ...g.picks.map((p) => p.year), ...g.entries.filter((e) => isDay(e.date)).map((e) => Number(e.date.slice(0, 4))),
    ...Object.keys(g.plans).map(Number), ...Object.keys(g.doc.years).map(Number)])].sort((a, b) => b - a);
  /* This year once something is picked; before that, the last year with a harvest. */
  const usualYear = (g) => Math.max(...g.picks.map((p) => p.year).filter((y) => y <= thisYear()), 0) || thisYear();

  /* ---------- Main screen ---------- */
  const show = open(async (wanted = null) => {
    const g = await gather();
    const year = wanted ?? usualYear(g);
    const now = typed(g.doc, year);
    const again = () => show(year);
    const years = choose(yearsIn(g).map((y) => [y, String(y)]), String(year));
    years.addEventListener('change', () => show(Number(years.value)));
    const days = g.picks.filter((p) => p.year === year).map((p) => p.date).sort();
    const total = picked(g, year);
    const { total: dollars, missing } = saved(g, year);
    const kept = typed(g.doc, thisYear() - 1).ideas.filter((i) => i.state === 'keep');
    const fact = (value, label) => h('div', {}, h('strong', {}, value), h('span', {}, label));
    const go = (title, sub, screen) => card(title, sub, () => screen(year, again));

    openSheet('Year report', [
      kept.length > 0 && h('h3', {}, `What you chose to change in ${thisYear()}`),
      kept.length > 0 && pairs(kept.map((i) => h('li', {}, h('strong', {}, i.text), why(i.why)))),
      field('Year', years),
      h('div', { className: 'facts' },
        fact(tidy(total), 'pounds picked'),
        fact(dollars === null ? 'Not yet' : money(dollars), dollars === null ? 'store prices needed for savings' : 'saved at the store, about'),
        fact(days.length ? onDay(days[0]) : 'None', 'first picking'),
        fact(days.length ? onDay(days.at(-1)) : 'None', year === thisYear() ? 'latest picking' : 'last picking')),
      !days.length && hint(`Nothing picked in ${year} yet. Log harvests in the Kitchen and they show up here.`),
      dollars !== null && missing.length > 0 && hint(`Savings leave out ${missing.join(', ')}, because no store price is typed.`),
      h('ul', { className: 'cards' },
        go('Harvest', 'Pounds, goals and what each plant gave', showHarvest),
        go('Savings and costs', 'Store prices and what the garden cost', showMoney),
        go('Where it went', 'Eaten, preserved, shared, sold and wasted', showWent),
        go('Seeds and ratings', 'Started, sprouted and how they did', showSeeds),
        go('Pantry count', 'What you made and what you used', showCounts),
        go('What to change next year', 'Suggestions from your records', showIdeas),
        go('Compare years', 'Totals, best varieties and planting dates', showYears),
        go('Beds with repeated problems', 'Pests and diseases that came back', showProblems),
        go('What-if layouts', 'Save and compare garden plans', showCopies)),
      Library.printButton('Print this report', () => pages(year)),
      now.done ? h('p', { className: 'notice' }, `You finished this review on ${longDay(now.done)}.`) : hint('Looked it all over? Mark it finished.'),
      button(now.done ? 'Open this review again' : `Mark the ${year} review finished`, async (e) => {
        e.currentTarget.disabled = true;
        try { await change((d) => { ofYear(d, year).done = now.done ? '' : today(); }); await again(); toast(now.done ? 'The review is open again.' : 'Review finished.'); } catch (err) { await again(); fail('That was not saved. Try again.')(err); }
      }),
    ]);
  });

  /* ---------- Harvest ---------- */
  const numbers = (r) => [r.each !== null && `About ${lb(r.each)} a plant from ${many(r.plants, 'plants')}`, r.pounds > 0 && r.feet > 0 && `about ${lb(r.pounds / r.feet)} from each square foot of bed`].filter(Boolean).join(', ');
  const goalWords = (r) => (!r.goal ? '' : r.pounds >= r.goal ? `Goal of ${lb(r.goal)} reached` : `${Math.floor((r.pounds / r.goal) * 100)}% of the ${lb(r.goal)} goal`);
  const pickDays = (r) => (r.days.length ? `Picked ${r.days[0] === r.days.at(-1) ? `on ${onDay(r.days[0])}` : `from ${onDay(r.days[0])} to ${onDay(r.days.at(-1))}`}` : '');
  const PLAN_NOTE = 'Plants and square feet come from your garden plan, so these are estimates. If you planted more or fewer than planned, the real numbers differ.';

  const showHarvest = open(async (year, back) => {
    const g = await gather();
    const all = crops(g, year);
    const got = all.filter((r) => r.days.length || r.goal);
    const silent = all.flatMap((r) => r.kinds.filter((v) => v.plants && !v.days.length).map((v) => v.name));
    const weighed = got.filter((r) => r.pounds > 0);
    openSheet(`${year} harvest`, [
      weighed.length > 0 && chart(`Pounds picked in ${year}`, weighed.map((r) => ({ label: r.type, value: r.pounds, words: lb(r.pounds) }))),
      ...got.flatMap((r) => [
        h('h3', {}, r.type),
        h('p', {}, [`${lb(r.pounds)} picked`, unweighed(r) && `plus ${unweighed(r)} not weighed`].filter(Boolean).join(', ')),
        r.goal > 0 && h('p', { className: r.pounds >= r.goal ? 'have' : 'why' }, goalWords(r)),
        numbers(r) && hint(`${numbers(r)}.`),
        pickDays(r) && hint(`${pickDays(r)}.`),
        r.kinds.some((v) => v.days.length) && pairs(r.kinds.filter((v) => v.days.length).map((v) => h('li', {},
          h('strong', {}, v.name), h('span', {}, v.pounds ? lb(v.pounds) : unweighed(v)), why(numbers(v))))),
      ]),
      !got.length && h('p', { className: 'empty' }, `Nothing picked in ${year} yet.`),
      silent.length > 0 && h('h3', {}, 'Planned, but nothing logged'),
      silent.length > 0 && h('p', {}, silent.join(', ')),
      got.some((r) => r.feet) && h('p', { className: 'notice' }, PLAN_NOTE),
    ], backTo(back));
  });

  /* ---------- Savings and costs ---------- */
  const showMoney = open(async (year, back) => {
    const g = await gather();
    const now = typed(g.doc, year);
    const before = typed(g.doc, year - 1).prices;
    const { rows, missing, total } = saved(g, year);
    const pounds = picked(g, year);
    const types = [...new Set([...crops(g, year).map((r) => r.type), ...Object.keys(now.prices)])].sort();
    const boxes = types.map((type) => [type, amountBox(now.prices[type])]);
    const costs = amountBox(now.costs);
    const bought = sum(seeds.filter((s) => s.price && s.bought?.startsWith(`${year}-`)), (s) => s.price);
    const form = formSheet(`${year} savings and costs`, [
      h('div', { role: 'status' },
        total !== null && h('p', { className: 'hello' }, `About ${money(total)} saved at the store`),
        total !== null && now.costs !== null && h('p', {}, `After garden costs of ${money(now.costs)}: ${money(total - now.costs)}`),
        now.costs !== null && pounds > 0 && h('p', {}, `Each pound you picked cost about ${money(now.costs / pounds)} to grow.`),
        now.costs === null && hint('Type your garden costs to see what each pound cost to grow.')),
      rows.length > 0 && pairs(rows.map((r) => h('li', {}, h('strong', {}, r.type),
        h('span', {}, r.price === null ? 'No price yet' : money(r.pounds * r.price)),
        why(`${lb(r.pounds)} eaten or preserved${r.price === null ? '' : `, at ${money(r.price)} a pound`}`)))),
      missing.length > 0 && h('p', { className: 'notice' }, `Still needs a store price: ${missing.join(', ')}.`),
      h('h3', {}, 'Store prices'),
      types.length > 0 ? hint('What does a pound cost at the store? Look at a receipt or a shelf tag. Leave the rest blank.') : hint(`Crops show up here once they are picked or planned for ${year}.`),
      ...boxes.map(([type, el]) => field(`${type}, a pound ($)`, el)),
      boxes.some(([type, el]) => before[type] && !el.value) && button(`Fill the blanks with ${year - 1} prices`, () => {
        for (const [type, el] of boxes) if (!el.value && before[type]) el.value = String(before[type]);
        form.touched();
      }),
      h('h3', {}, 'Garden costs'),
      field(`All garden costs in ${year} ($)`, costs, `Optional. Seeds, soil, fertilizer, tools and jars.${bought ? ` Prices saved with seeds you bought in ${year} add up to ${money(bought)}.` : ''}`),
      hint('Savings are an estimate: pounds eaten and preserved, times your store price. If you didn’t note where a harvest went, all of it counts except what was shared or sold. Food thrown away is not taken off.'),
    ], { back, save: (d) => { Object.assign(ofYear(d, year), { prices: Object.fromEntries(filled(boxes)), costs: costs.value === '' ? null : Number(costs.value) }); } });
  });

  /* ---------- Where it went ---------- */
  function wentRows(g, year) {
    const list = g.picks.filter((p) => p.year === year && p.pounds > 0);
    const rows = Object.entries(WENT).map(([k, label]) => ({ label, value: sum(list, (p) => p[k]) }));
    const rest = sum(list, (p) => Math.max(0, p.pounds - p.eaten - p.preserved - p.shared - p.sold));
    return [...rows, { label: 'Not noted', value: rest }].map((r) => ({ ...r, value: Math.round(r.value * 100) / 100, words: lb(r.value) }));
  }

  const showWent = open(async (year, back) => {
    const g = await gather();
    const now = typed(g.doc, year);
    const got = crops(g, year).filter((r) => r.pounds > 0);
    const boxes = [...new Set([...got.map((r) => r.type), ...Object.keys(now.waste)])].map((type) => [type, amountBox(now.waste[type])]);
    const lost = sum(Object.values(now.waste), (n) => n);
    formSheet(`Where ${year} went`, [
      got.length ? chart(`Where the ${year} harvest went`, wentRows(g, year)) : h('p', { className: 'empty' }, `Nothing weighed in ${year} yet.`),
      got.length > 0 && hint('From the harvests you logged in the Kitchen. Only harvests in pounds or ounces are counted.'),
      boxes.length > 0 && h('h3', {}, 'Food thrown away'),
      boxes.length > 0 && hint(`Optional. Your best guess in pounds.${lost ? ` So far: ${lb(lost)}.` : ''}`),
      ...boxes.map(([type, el]) => field(`${type} (pounds)`, el)),
    ], { back, save: (d) => { ofYear(d, year).waste = Object.fromEntries(filled(boxes)); } });
  });

  /* ---------- Seeds and ratings ---------- */
  function startRows(g, year) {
    const rows = new Map();
    const row = (x) => rows.get(x.seedId) || rows.set(x.seedId, { seedId: x.seedId, name: nameOf(x), plants: 0, taken: 0, date: '' }).get(x.seedId);
    for (const bed of g.beds) for (const e of g.plans[year]?.[bed.id] || []) row(e).plants += e.plants;
    for (const [key, x] of Object.entries(g.started[year] || {})) {
      const seedId = key.replace(/:\d$/, '');
      if (!rows.has(seedId) && !seedOf({ seedId })) continue;
      const r = row({ seedId });
      r.taken += x.seeds;
      r.date = !r.date || x.date < r.date ? x.date : r.date;
    }
    return [...rows.values()].map((r) => {
      const seed = seedOf(r);
      return { ...r, began: r.taken > 0 || Today.begun(r.seedId, year),
        planned: r.plants ? `${many(r.plants, 'plants')} planned${seed ? `, about ${seedWords(seedsToStart(seed, r.plants))} needed` : ''}` : 'Not in the plan',
        did: r.taken ? `${seedWords(r.taken)} taken, starting ${onDay(r.date)}` : Today.begun(r.seedId, year) ? 'Checked off as sown' : 'Not marked as started' };
    }).sort((a, b) => a.name.localeCompare(b.name));
  }
  const testsIn = (year) => seeds.flatMap((s) => (s.tests || []).filter((t) => t.date.startsWith(`${year}-`)).map((t) => ({ seed: s, ...t, percent: Math.round((t.sprouted / t.planted) * 100) })))
    .sort((a, b) => a.seed.name.localeCompare(b.seed.name) || a.date.localeCompare(b.date));
  function ratingRows(g, year) {
    const rows = new Map();
    for (const e of g.entries.filter((x) => x.rating && seedOf(x) && x.date.startsWith(`${year}-`)).sort((a, b) => a.date.localeCompare(b.date))) {
      rows.set(e.seedId, [...(rows.get(e.seedId) || []), e]);
    }
    return [...rows].map(([seedId, list]) => ({ seedId, name: nameOf({ seedId }), last: list.at(-1).rating, all: list.map((e) => `${e.rating} on ${onDay(e.date)}`).join(', ') })).sort((a, b) => a.name.localeCompare(b.name));
  }

  const showSeeds = open(async (year, back) => {
    const g = await gather();
    const starts = startRows(g, year);
    const planned = starts.filter((r) => r.plants);
    const tests = testsIn(year);
    const ratings = ratingRows(g, year);
    openSheet(`${year} seeds and ratings`, [
      h('h3', {}, 'Started and planned'),
      planned.length > 0 && h('p', {}, `${planned.filter((r) => r.began).length} of ${plural(planned.length, 'planned variety', 'planned varieties')} started.`),
      starts.length ? pairs(starts.map((r) => h('li', {}, h('strong', {}, r.name), why(r.planned), h('span', { className: r.began ? 'have' : 'why' }, r.did)))) : hint(`No garden plan for ${year}.`),
      h('h3', {}, 'Sprout tests'),
      tests.length ? pairs(tests.map((t) => h('li', {}, h('strong', {}, t.seed.name), h('span', {}, `${t.percent}% sprouted`), why(`${t.sprouted} of ${t.planted} on ${onDay(t.date)}`)))) : hint(`No sprout tests in ${year}.`),
      h('h3', {}, 'Journal ratings'),
      ratings.length ? pairs(ratings.map((r) => h('li', {}, h('strong', {}, r.name), h('span', { className: 'flag rating' }, r.last), why(r.all)))) : hint(`No ratings in ${year}. Add one from a seed’s journal.`),
    ], backTo(back));
  });

  /* ---------- Pantry count ---------- */
  const usedWords = (c) => `Used ${many(c.made - c.left, c.unit)} of ${tidy(c.made)}. ${c.left ? `${tidy(c.left)} left.` : 'None left.'}`;

  const showCounts = open(async (year, back) => {
    const g = await gather();
    const again = () => showCounts(year, back);
    const { counts } = typed(g.doc, year);
    const shelf = g.pantry.filter((x) => !x.date || x.date.startsWith(`${year}-`)).sort((a, b) => a.name.localeCompare(b.name));
    const types = [...new Set(counts.map((c) => c.type))].sort();
    const grown = new Map(crops(g, year).map((r) => [r.type, r]));
    const put = (type) => sum(g.picks.filter((p) => p.year === year && typeOf(p) === type), (p) => p.preserved);
    openSheet(`${year} pantry count`, [
      h('p', {}, 'The pantry only knows what is left now. At the end of the year, note how much you made and how much is left, and this works out what you used.'),
      button('Add a count', () => countForm(year, null, again, shelf), 'wide'),
      ...types.flatMap((type) => {
        const way = amountsWanted(g, year).get(type);
        return [
          h('h3', {}, type),
          grown.get(type)?.pounds > 0 && hint(`${lb(grown.get(type).pounds)} picked, ${lb(put(type))} noted as preserved.`),
          pairs(counts.filter((c) => c.type === type).map((c) => h('li', {}, button(c.name, () => countForm(year, c, again), 'plain link'), why(usedWords(c))))),
          h('p', {}, way ? `${wantWords(way)}. ${way.why.join(' ')}` : 'About the right amount. Some was used and some is left.'),
        ];
      }),
      !counts.length && h('p', { className: 'empty' }, 'No counts yet.'),
      counts.length > 0 && hint('These are only suggestions. Your plan and goals stay as they are.'),
    ], backTo(back));
  });

  /* `shelf` = pantry items a new count can start from. */
  function countForm(year, old, back, shelf = []) {
    const name = nameBox(old?.name, { placeholder: 'Tomato sauce' });
    const type = choose(Object.keys(SEED_LIFE).map((t) => [t, t]), Object.hasOwn(SEED_LIFE, old?.type || '') ? old.type : 'Other');
    const unit = choose(KEPT_IN.map((u) => [u, u]), old?.unit || 'quarts');
    const made = amountBox(old?.made, { required: true, min: '0.01' });
    const left = amountBox(old?.left, { required: true });
    const id = old?.id ?? crypto.randomUUID();
    const from = choose([['', 'Type it myself'], ...shelf.map((x) => [x.id, `${x.name}, ${many(x.amount, x.unit)}`])], '');
    from.addEventListener('change', () => {
      const x = shelf.find((y) => y.id === from.value);
      if (!x) return;
      name.value = x.name; unit.value = x.unit; left.value = String(x.amount);
      type.value = seedOf(x)?.type || 'Other';
    });
    formSheet(old ? 'Edit count' : 'Add a count', [
      shelf.length > 0 && field('Start from the pantry', from, 'Fills in the name and what is left now.'),
      field('What you put up', name), field('Crop it was made from', type), field('Counted in', unit),
      h('div', { className: 'row' }, field('How much you made', made), field('How much is left', left)),
      hint(`Count only what you put up in ${year}.`),
    ], { back, what: 'this count', check: () => (Number(left.value) > Number(made.value) ? 'More is left than you made. Check the two numbers.' : ''),
      save: (d) => {
        const y = ofYear(d, year);
        y.counts = [...y.counts.filter((c) => c.id !== id), { id, name: name.value.trim(), type: type.value, unit: unit.value, made: Number(made.value), left: Number(left.value) }];
      },
      remove: old && ((d) => { const y = ofYear(d, year); y.counts = y.counts.filter((c) => c.id !== id); }) });
  }

  /* ---------- What to change ---------- */
  const isOver = (year) => year < thisYear() || (year === thisYear() && new Date().getMonth() >= 9);
  const wantWords = (w) => (w.up && w.down ? 'Think about how much to grow' : w.up ? 'Grow more' : 'Grow less');

  /* Crops to grow more or less of: Map of type to { up, down, why: [reasons] }. */
  function amountsWanted(g, year) {
    const { counts, waste } = typed(g.doc, year);
    const want = new Map();
    const add = (type, way, reason) => {
      const w = want.get(type) || want.set(type, { up: false, down: false, why: [] }).get(type);
      w[way] = true;
      w.why.push(reason);
    };
    for (const c of counts) {
      if (!c.left) add(c.type, 'up', `You used all ${many(c.made, c.unit)} of ${c.name}.`);
      else if (c.left / c.made >= PLENTY) add(c.type, 'down', `${tidy(c.left)} of ${many(c.made, c.unit)} of ${c.name} were left.`);
    }
    for (const r of crops(g, year)) {
      const lost = waste[r.type] || 0;
      if (r.pounds > 0 && lost / r.pounds >= WASTE) add(r.type, 'down', `About ${lb(lost)} of ${lb(r.pounds)} were thrown away.`);
      if (!r.goal || !isOver(year) || unweighed(r)) continue; // a part that wasn't weighed could have met the goal
      if (r.pounds < r.goal) {
        add(r.type, 'up', `You picked ${lb(r.pounds)} and the goal was ${lb(r.goal)}.${r.each ? ` At about ${lb(r.each)} from each plant, the goal takes about ${many(Math.ceil(r.goal / r.each - 1e-9), 'plants')}. The plan had ${tidy(r.plants)}.` : ''}`);
      } else if (r.pounds >= r.goal * WELL_OVER) add(r.type, 'down', `You picked ${lb(r.pounds)} and the goal was ${lb(r.goal)}.`);
    }
    return want;
  }

  /* Beds where something was written down twice or more, up to the end of a year. */
  function troubled(g, year) {
    const beds = new Map();
    for (const p of g.problems.filter((x) => Number(x.date.slice(0, 4)) <= year)) beds.set(p.bedId, [...(beds.get(p.bedId) || []), p]);
    return [...beds].filter(([, seen]) => seen.length > 1).map(([id, seen]) => ({ id, bed: seen[0].bed, seen, years: [...new Set(seen.map((p) => p.date.slice(0, 4)))] }))
      .sort((a, b) => b.seen.length - a.seen.length || a.bed.localeCompare(b.bed));
  }

  /* Suggestions worked out from a year's records: [{ id, text, why }]. */
  function suggestions(g, year) {
    const ideas = [...amountsWanted(g, year)].map(([type, w]) => ({ id: `amount:${type}`, text: `${type}: ${wantWords(w).toLowerCase()}`, why: w.why.join(' ') }));
    const poor = new Map();
    const note = (key, name, reason) => poor.set(key, { name, why: [...(poor.get(key)?.why || []), reason] });
    for (const r of crops(g, year)) {
      const known = r.kinds.filter((v) => v.each !== null).sort((a, b) => b.each - a.each);
      for (const v of known.slice(1)) if (v.each < known[0].each * WEAK) note(v.key, v.name, `It gave about ${lb(v.each)} from each plant. ${known[0].name} gave about ${lb(known[0].each)}. Plants are counted from your plan.`);
    }
    const ratings = ratingRows(g, year);
    for (const r of ratings.filter((x) => x.last === 'Poor')) note(r.seedId, r.name, `Your last rating in ${year} was Poor.`);
    for (const [key, v] of poor) ideas.push({ id: `swap:${key}`, text: `${v.name}: think about another variety`, why: v.why.join(' ') });
    for (const r of ratings.filter((x) => x.last === 'Great' && !poor.has(x.seedId))) ideas.push({ id: `again:${r.seedId}`, text: `${r.name}: grow it again`, why: `Your last rating in ${year} was Great.` });
    const newest = new Map(testsIn(year).map((t) => [t.seed.id, t])); // in date order, so the last one wins
    for (const t of newest.values()) if (t.seed.qty > 0 && t.percent < SPROUTED) ideas.push({ id: `seed:${t.seed.id}`, text: `${t.seed.name}: buy fresh seed`, why: `Only ${t.sprouted} of ${t.planted} sprouted on ${onDay(t.date)}.` });
    for (const b of troubled(g, year)) ideas.push({ id: `bed:${b.id}`, text: `${b.bed}: watch for problems early`, why: `Problems were written down ${b.seen.length} times, in ${b.years.join(' and ')}.` });
    return ideas;
  }

  const showIdeas = open(async (year, back, at = 0) => {
    const g = await gather();
    const again = () => showIdeas(year, back, sheet.scrollTop);
    const { ideas } = typed(g.doc, year);
    const kept = ideas.filter((i) => i.state === 'keep');
    const dropped = ideas.filter((i) => i.state === 'drop');
    const fresh = suggestions(g, year).filter((s) => !ideas.some((i) => i.id === s.id));
    const act = (edit) => async (e) => {
      e.currentTarget.disabled = true;
      let problem = null;
      try { await change((d) => { const y = ofYear(d, year); y.ideas = edit(y.ideas); }); } catch (err) { problem = err; }
      await again(); // a new screen clears the message, so it comes after
      if (problem) fail('That was not saved. Try again.')(problem);
    };
    const answer = (s, state) => act((all) => [...all.filter((i) => i.id !== s.id), { ...s, own: false, state }]);
    openSheet('What to change next year', [
      h('p', {}, `From your ${year} records. Keep the ones you like, and they show at the top of this report in ${year + 1}. Nothing in your garden changes by itself.`),
      h('h3', {}, 'Suggestions'),
      fresh.length ? pairs(fresh.map((s) => h('li', {}, h('strong', {}, s.text), why(s.why),
        h('div', { className: 'row' }, button('Keep', answer(s, 'keep'), 'small'), button('Dismiss', answer(s, 'drop'), 'second small'))))) : hint('No new suggestions. They come from goals, pantry counts, ratings, sprout tests and bed records.'),
      !isOver(year) && hint('Goals are left out until October, while there is still time to pick more.'),
      dropped.length > 0 && button(`Bring back ${plural(dropped.length, 'dismissed suggestion')}`, act((all) => all.filter((i) => i.state !== 'drop'))),
      h('h3', {}, `Kept for ${year + 1}`),
      kept.length ? pairs(kept.map((i) => h('li', {}, i.own ? button(i.text, () => ideaForm(year, i, () => showIdeas(year, back)), 'plain link') : h('strong', {}, i.text), why(i.why),
        !i.own && button('Stop keeping it', act((all) => all.filter((x) => x.id !== i.id)), 'second small')))) : hint('Nothing kept yet.'),
      button('Add your own', () => ideaForm(year, null, () => showIdeas(year, back))),
    ], backTo(back));
    sheet.scrollTop = at;
  });

  function ideaForm(year, old, back) {
    const id = old?.id ?? crypto.randomUUID();
    const what = nameBox(old?.text, { maxLength: 120, placeholder: 'Put up the pea trellis sooner' });
    const reason = textBox(old?.why, { maxLength: 300 });
    formSheet(old ? 'Edit your change' : 'Add your own', [field('What to change', what), field('Why', reason, 'Optional.')], { back, what: 'this change',
      save: (d) => { const y = ofYear(d, year); y.ideas = [...y.ideas.filter((i) => i.id !== id), { id, text: what.value.trim(), why: reason.value.trim(), own: true, state: 'keep' }]; },
      remove: old && ((d) => { const y = ofYear(d, year); y.ideas = y.ideas.filter((i) => i.id !== id); }) });
  }

  /* ---------- Compare years ---------- */
  const yearsPicked = (g) => [...new Set(g.picks.filter((p) => p.pounds > 0 && p.year <= thisYear()).map((p) => p.year))].sort();

  /* Each variety's pounds and plants in the years where both are known, grouped by crop. */
  function varieties(g) {
    const types = new Map();
    for (const year of yearsPicked(g)) {
      for (const r of crops(g, year)) {
        for (const v of r.kinds.filter((x) => x.each !== null)) {
          const kinds = types.get(r.type) || types.set(r.type, new Map()).get(r.type);
          const row = kinds.get(v.key) || kinds.set(v.key, { name: v.name, seedId: v.seedId, years: [] }).get(v.key);
          row.years.push({ year, pounds: v.pounds, plants: v.plants, each: v.each });
        }
      }
    }
    return [...types].map(([type, kinds]) => ({ type, kinds: [...kinds.values()].map((v) => ({ ...v, each: sum(v.years, (y) => y.pounds) / sum(v.years, (y) => y.plants) })).sort((a, b) => b.each - a.each) }))
      .sort((a, b) => a.type.localeCompare(b.type));
  }

  /* Did planting outside earlier go with more pounds? Needs 3 plantings of a crop. The earlier
     half is set beside the later half, and with an odd number the middle one is left out. */
  function plantingDates(g) {
    return varieties(g).map(({ type, kinds }) => {
      const points = kinds.flatMap((v) => v.years.map((y) => ({ ...y, name: v.name, on: v.seedId ? Today.doneOn(v.seedId, y.year, 'out') : null }))).filter((p) => p.on)
        .map((p) => ({ ...p, at: p.on.getMonth() * 100 + p.on.getDate() })).sort((a, b) => a.at - b.at);
      const half = Math.floor(points.length / 2);
      const early = points.slice(0, half);
      const late = points.slice(-half);
      const mean = (part) => sum(part, (p) => p.each) / part.length;
      return { type, points, words: points.length < 3 ? '' : early.at(-1).at === late[0].at ? 'Your planting dates were too close together to compare.'
        : `In your records, those planted by ${shortDay(early.at(-1).on)} gave about ${lb(mean(early))} from each plant. Those planted ${shortDay(late[0].on)} or later gave about ${lb(mean(late))}.` };
    }).filter((x) => x.points.length >= 3);
  }

  const showYears = open(async (year, back) => {
    const g = await gather();
    const years = yearsPicked(g);
    const totals = years.map((y) => ({ label: String(y), value: picked(g, y), words: lb(picked(g, y)) }));
    const dollars = years.map((y) => [y, saved(g, y)]).filter(([, s]) => s.total !== null);
    const part = dollars.filter(([, s]) => s.missing.length).map(([y]) => y);
    const all = varieties(g);
    const rivals = all.filter((t) => t.kinds.length > 1);
    const repeat = all.flatMap((t) => t.kinds.filter((v) => v.years.length > 1));
    const planted = plantingDates(g);
    const from = (v) => `${lb(v.each)} from each plant, ${v.years.map((y) => y.year).join(' and ')}`;
    openSheet('Compare years', [
      h('h3', {}, 'Pounds picked'),
      years.length > 1 ? chart('Pounds picked each year', totals) : hint(NOT_YET),
      years.length > 1 && years.includes(thisYear()) && hint(`${thisYear()} isn’t over yet.`),
      h('h3', {}, 'Saved at the store'),
      dollars.length > 1 ? chart('Saved at the store each year', dollars.map(([y, s]) => ({ label: String(y), value: s.total, words: `about ${money(s.total)}` }))) : hint(`${NOT_YET} This needs store prices for 2 years.`),
      dollars.length > 1 && part.length > 0 && hint(`Some prices are missing for ${part.join(' and ')}, so the real savings are higher.`),
      h('h3', {}, 'Best and worst varieties'),
      rivals.length ? pairs(rivals.map((t) => h('li', {}, h('strong', {}, t.type),
        h('span', { className: 'have' }, `Most: ${t.kinds[0].name}`), why(from(t.kinds[0])),
        why(`Least: ${t.kinds.at(-1).name}`), why(from(t.kinds.at(-1)))))) : hint(`${NOT_YET} This needs 2 varieties of a crop, each with a plan and pounds picked.`),
      h('h3', {}, 'The same variety, year by year'),
      repeat.length ? pairs(repeat.map((v) => h('li', {}, h('strong', {}, v.name), why(v.years.map((y) => `${y.year}: ${lb(y.each)} from each plant`).join('. '))))) : hint(`${NOT_YET} This needs the same variety in 2 years.`),
      h('h3', {}, 'Did planting earlier do better?'),
      ...(planted.length ? [...planted.flatMap((p) => [h('p', {}, h('strong', {}, `${p.type}. `), p.words),
        pairs(p.points.map((x) => h('li', {}, h('span', {}, `${shortDay(x.on)}, ${x.year}`), h('span', {}, lb(x.each)), why(x.name))))]),
      h('p', { className: 'notice' }, 'This only shows what happened in your records. Weather, soil and variety change a harvest too, so it isn’t proof that the date made the difference.')]
        : [hint(`${NOT_YET} This needs 3 plantings of one crop, checked off on the Today screen, with a plan and pounds picked.`)]),
      (rivals.length > 0 || repeat.length > 0) && hint(PLAN_NOTE),
    ], backTo(back));
  });

  /* ---------- Beds with repeated problems ---------- */
  const showProblems = open(async (year, back) => {
    const beds = troubled(await gather(), year);
    openSheet('Repeated problems', [
      h('p', {}, `Beds where a pest, disease or other problem was written down 2 or more times, up to the end of ${year}.`),
      ...beds.flatMap((b) => [h('h3', {}, b.bed), h('p', {}, `${b.seen.length} times, in ${b.years.join(' and ')}`),
        pairs([...b.seen].reverse().map((p) => h('li', {}, h('strong', {}, p.name), why(longDay(p.date)))))]),
      !beds.length && h('p', { className: 'empty' }, 'No repeated problems in your records. Add what you see under Garden care, Bed records.'),
    ], backTo(back));
  });

  /* ---------- What-if layouts ---------- */
  const planned = (g, year) => g.beds.filter((b) => b.kind === 'bed').map((b) => ({ id: b.id, name: b.name,
    crops: (g.plans[year]?.[b.id] || []).filter((e) => e.plants > 0).map((e) => ({ name: nameOf(e), type: typeOf(e), round: e.round === 2 ? 2 : 1, plants: e.plants })) }));
  const bedsUsed = (c) => c.beds.filter((b) => b.crops.length).length;
  const plantsOf = (c, type) => sum(c.beds.flatMap((b) => b.crops).filter((x) => x.type === type), (x) => x.plants);

  const showCopies = open(async (year, back) => {
    const g = await gather();
    const again = () => showCopies(year, back);
    const { copies } = g.doc;
    const ready = Object.keys(g.plans).filter((y) => planned(g, y).some((b) => b.crops.length)).sort().reverse();
    openSheet('What-if layouts', [
      h('p', {}, 'Save a copy of your garden plan, try a different plan in the Garden, save that too, then compare the two.'),
      h('p', { className: 'notice' }, 'Copies are only for looking. A copy can’t be put back into the Garden from here.'),
      ready.length ? button('Save a copy of a plan', () => copyForm(g, ready, again), 'wide') : hint('Make a plan in the Garden first.'),
      copies.length > 1 ? button('Compare two copies', () => showCompare(again)) : hint('You need 2 saved copies to compare.'),
      h('h3', {}, 'Saved copies'),
      copies.length ? h('ul', { className: 'cards' }, copies.map((c) => card(c.name, [c.year && `${c.year} plan`, c.saved && `saved ${longDay(c.saved)}`].filter(Boolean).join(', '), () => showCopy(c, again)))) : hint('None yet.'),
    ], backTo(back));
  });

  function copyForm(g, ready, back) {
    const id = crypto.randomUUID();
    const name = nameBox('', { placeholder: 'More tomatoes' });
    const from = choose(ready.map((y) => [y, y]), ready.includes(String(Guide.season())) ? String(Guide.season()) : ready[0]);
    formSheet('Save a copy', [field('Name for this copy', name), field('Which plan?', from)], { back,
      save: (d) => { d.copies = [...d.copies, { id, name: name.value.trim(), year: Number(from.value), saved: today(), beds: planned(g, from.value) }]; } });
  }

  function showCopy(copy, back) {
    const name = nameBox(copy.name);
    formSheet('Saved copy', [
      field('Name', name),
      ...copy.beds.flatMap((b) => [h('h3', {}, b.name), b.crops.length ? pairs(b.crops.map((c) => h('li', {}, h('strong', {}, c.name), h('span', { className: 'proof' }, many(c.plants, 'plants')), c.round === 2 && why('Second round')))) : hint('Nothing planned.')]),
    ], { back, what: 'this copy',
      save: (d) => { const c = d.copies.find((x) => x.id === copy.id); if (c) c.name = name.value.trim(); },
      remove: (d) => { d.copies = d.copies.filter((x) => x.id !== copy.id); } });
  }

  /* Pounds from one plant in the newest year where both are known: { each, year }. */
  function recorded(g, type) {
    for (const year of yearsPicked(g).reverse()) {
      const r = crops(g, year).find((x) => x.type === type);
      if (r?.each) return { each: Math.round(r.each * 100) / 100, year };
    }
    return null;
  }

  const showCompare = open(async (back) => {
    const g = await gather();
    const { copies, each } = g.doc;
    const options = copies.map((c) => [c.id, c.name]);
    const first = choose(options, copies.at(-2).id);
    const second = choose(options, copies.at(-1).id);
    const answer = h('div', { role: 'status' });
    const boxes = h('div', {});

    function draw() {
      const pair = [first, second].map((el) => copies.find((c) => c.id === el.value));
      const types = [...new Set(pair.flatMap((c) => c.beds.flatMap((b) => b.crops.map((x) => x.type))))].sort();
      const rows = types.map((type) => {
        const known = recorded(g, type);
        return { type, known, el: amountBox(each[type] ?? known?.each, { min: '0.01' }) };
      });
      const work = () => {
        const rate = (r) => (r.el.validity.valid ? Number(r.el.value) : 0);
        const missing = rows.filter((r) => !rate(r)).map((r) => r.type);
        const line = (c, r) => `${c.name}: ${many(plantsOf(c, r.type), 'plants')}${rate(r) ? `, about ${lb(plantsOf(c, r.type) * rate(r))}` : ''}`;
        answer.replaceChildren(
          ...(pair[0] === pair[1] ? [h('p', { className: 'notice' }, 'You chose the same copy twice. Pick another to compare.')] : []),
          pairs(pair.map((c) => h('li', {}, h('strong', {}, c.name), why(`${many(bedsUsed(c), 'beds')} used. ${many(sum(rows, (r) => plantsOf(c, r.type)), 'plants')}. ${rows.some((r) => rate(r) && plantsOf(c, r.type)) ? `About ${lb(sum(rows, (r) => plantsOf(c, r.type) * rate(r)))}.` : 'No pounds estimate yet.'}`)))),
          ...(missing.length && rows.length > missing.length ? [hint(`Pounds leave out ${missing.join(', ')}.`)] : []),
          h('h3', {}, 'Crop by crop'),
          pairs(rows.map((r) => h('li', {}, h('strong', {}, r.type), ...pair.map((c) => why(line(c, r)))))));
      };
      boxes.replaceChildren(...rows.map((r) => {
        r.el.addEventListener('input', work);
        // Only numbers that differ from your records are kept. Each is saved as it is typed.
        r.el.addEventListener('change', () => {
          const n = r.el.validity.valid ? Number(r.el.value) : 0;
          if (n && n !== r.known?.each) each[r.type] = n; else delete each[r.type];
          change((d) => { if (each[r.type]) d.each[r.type] = each[r.type]; else delete d.each[r.type]; }).catch(fail('That number was not saved. Try again.'));
        });
        return field(`${r.type}, pounds from each plant`, r.el, r.known ? `Your ${r.known.year} records say about ${tidy(r.known.each)}.` : 'Nothing in your records yet. Type a number if you have one.');
      }));
      work();
    }
    first.addEventListener('change', draw);
    second.addEventListener('change', draw);
    draw();
    openSheet('Compare two copies', [
      field('First', first), field('Second', second), answer,
      h('h3', {}, 'What each plant gives'), boxes,
      h('p', { className: 'notice' }, 'Pounds are estimates: planned plants times the numbers above. Weather and variety can change a harvest a lot.'),
    ], backTo(back));
  });

  /* ---------- Printing ---------- */
  const table = (heads, rows) => h('table', {}, h('thead', {}, h('tr', {}, heads.map((x) => h('th', {}, x)))),
    h('tbody', {}, rows.map((r) => h('tr', {}, r.map((x) => h('td', {}, x || ''))))));
  const tableOr = (heads, rows, none) => (rows.length ? table(heads, rows) : h('p', {}, none));

  async function pages(year) {
    const g = await gather();
    const now = typed(g.doc, year);
    const all = crops(g, year);
    const store = saved(g, year);
    const pounds = picked(g, year);
    const years = yearsPicked(g);
    const ideas = [...now.ideas.filter((i) => i.state === 'keep').map((i) => [i.text, i.why, 'Kept']), ...suggestions(g, year).filter((s) => !now.ideas.some((i) => i.id === s.id)).map((s) => [s.text, s.why, 'Suggested'])];
    const page = (title, ...parts) => h('section', {}, h('h1', {}, title), h('p', { className: 'year' }, `Year report ${year}`), ...parts);
    const span = (r) => (r.days.length ? [...new Set([r.days[0], r.days.at(-1)])].map(onDay).join(' to ') : '');
    return [
      page('Harvest', h('p', {}, `${lb(pounds)} picked in all.`),
        tableOr(['Crop', 'Picked', 'Each plant', 'Each square foot', 'Goal', 'Dates'], all.filter((r) => r.days.length || r.goal).flatMap((r) => [
          [h('strong', {}, r.type), [r.pounds && lb(r.pounds), unweighed(r)].filter(Boolean).join(', ') || '0', r.each && lb(r.each), r.pounds && r.feet && lb(r.pounds / r.feet), goalWords(r), span(r)],
          ...r.kinds.filter((v) => v.days.length).map((v) => [v.name, v.pounds ? lb(v.pounds) : unweighed(v), v.each && lb(v.each), v.pounds && v.feet && lb(v.pounds / v.feet), '', span(v)]),
        ]), 'Nothing picked.'), h('p', {}, PLAN_NOTE)),
      page('Savings and where it went',
        h('p', {}, store.total === null ? 'No store prices typed yet.' : `About ${money(store.total)} saved at the store.${store.missing.length ? ` Leaves out ${store.missing.join(', ')}.` : ''}`),
        h('p', {}, now.costs === null ? 'Garden costs not typed.' : `Garden costs ${money(now.costs)}.${pounds ? ` About ${money(now.costs / pounds)} for each pound picked.` : ''}`),
        tableOr(['Crop', 'Eaten or preserved', 'Store price', 'Saved', 'Thrown away'], [...new Set([...store.rows.map((r) => r.type), ...Object.keys(now.waste)])].map((type) => {
          const r = store.rows.find((x) => x.type === type);
          return [type, r && lb(r.pounds), r?.price && money(r.price), r?.price && money(r.pounds * r.price), now.waste[type] && lb(now.waste[type])];
        }), 'Nothing weighed.'),
        h('h3', {}, 'Where it went'), table(['', 'Pounds'], wentRows(g, year).map((r) => [r.label, tidy(r.value)])),
        h('h3', {}, 'Pantry'), tableOr(['Put up', 'Made', 'Used', 'Left'], now.counts.map((c) => [c.name, many(c.made, c.unit), tidy(c.made - c.left), tidy(c.left)]), 'No counts.')),
      page('Seeds and ratings',
        tableOr(['Seed', 'Planned', 'Started'], startRows(g, year).map((r) => [r.name, r.planned, r.did]), 'No garden plan.'),
        h('h3', {}, 'Sprout tests'), tableOr(['Seed', 'Date', 'Sprouted'], testsIn(year).map((t) => [t.seed.name, onDay(t.date), `${t.sprouted} of ${t.planted} (${t.percent}%)`]), 'No tests.'),
        h('h3', {}, 'Journal ratings'), tableOr(['Seed', 'Ratings'], ratingRows(g, year).map((r) => [r.name, r.all]), 'No ratings.')),
      page('Years, beds and changes',
        h('h3', {}, 'Each year'), years.length > 1 ? table(['Year', 'Pounds', 'Saved at the store'], years.map((y) => [String(y), tidy(picked(g, y)), saved(g, y).total === null ? '' : `about ${money(saved(g, y).total)}`])) : h('p', {}, NOT_YET),
        h('h3', {}, 'Beds with repeated problems'), tableOr(['Bed', 'What was seen'], troubled(g, year).map((b) => [b.bed, b.seen.map((p) => `${p.name}, ${longDay(p.date)}`).join('. ')]), 'None in your records.'),
        h('h3', {}, `What to change in ${year + 1}`), tableOr(['Change', 'Why', ''], ideas, 'Nothing yet.')),
    ];
  }

  /* One reminder in November and December, once something was picked and until the review is finished. */
  async function due(date) {
    try {
      if (date.getMonth() < 10) return [];
      const year = date.getFullYear();
      const g = await gather();
      if (typed(g.doc, year).done || !g.picks.some((p) => p.year === year)) return [];
      return [{ text: `Look over your ${year} garden. It’s under More, Year report.` }];
    } catch (err) { console.error(err); return []; }
  }

  return { show: () => show(), clean, due, savings };
})();
