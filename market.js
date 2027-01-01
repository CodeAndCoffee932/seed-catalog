/* Selling: crop costs, products, batches, orders, profit and records for a small
   market garden. Everything is kept in one saved record with the id 'market'.
   Money is kept in whole cents, so adding it up never goes off by a penny. */
const Market = (() => {
  const ID = 'market';
  /* Official pages opened to check that they cover selling home-made foods and produce. */
  const RULES = [
    ['Pennsylvania Department of Agriculture: foods made in a home kitchen', 'https://www.pa.gov/agencies/pda/food/food-safety/limited-food-establishment-'],
    ['Penn State Extension: making food at home to sell', 'https://extension.psu.edu/food-for-profit-home-style-kitchen-food-processing-limited-food-establishments'],
    ['Penn State Extension: selling at farmers markets', 'https://extension.psu.edu/dos-and-donts-for-selling-at-farmers-markets'],
  ];
  const UNITS = ['pounds', 'ounces', 'bunches', 'bags', 'jars', 'half-pints', 'pints', 'quarts', 'bottles', 'packages', 'heads', 'ears', 'pieces', 'dozens', 'plants'];
  const STATUS = { ordered: 'Ordered', delivered: 'Delivered, not paid', paid: 'Delivered and paid' };
  const LOGS = { clean: 'Cleaning', water: 'Water test', temp: 'Temperature', label: 'Label checked', other: 'Other' };
  const PLACES = { shop: 'Shop', market: 'Market', other: 'Other' };
  const SPENT = { seeds: 'Seeds', soil: 'Soil', water: 'Water', other: 'Other' };
  const SHARED = 'Whole garden'; // costs that belong to no single crop
  const MOST = 1000000; // the largest amount or number of dollars a box takes
  const DUE = 3;      // days ahead an order shows on the Today screen
  const UNPAID = 14;  // days after delivery before a reminder to collect
  const PER_PAGE = 6; // labels on one sheet of paper

  /* ---------- Checking and saving ---------- */
  const text = (v) => (typeof v === 'string' ? v : '');
  const number = (v, most = MOST) => (typeof v === 'number' && v >= 0 && v <= most ? v : 0);
  const two = (n) => Math.round(n * 100) / 100;
  const size = (v) => two(number(v));
  const cents = (v) => Math.round(number(v, MOST * 100));
  const oneOf = (v, options, other) => (typeof v === 'string' && Object.hasOwn(options, v) ? v : other);
  const unitOf = (v) => (UNITS.includes(v) ? v : UNITS[0]);
  const isYear = (v) => Number.isInteger(v) && v >= 1900 && v <= 9999;
  const day = (v) => {
    const d = /^\d{4}-\d\d-\d\d$/.test(text(v)) ? new Date(`${v}T00:00Z`) : null;
    return d && !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v) ? v : '';
  };
  /* Keeps items with an id of their own; a second one with the same id is dropped. */
  function list(v) {
    const seen = new Set();
    return (Array.isArray(v) ? v : []).filter((x) => x && typeof x === 'object' && text(x.id) && !seen.has(x.id) && seen.add(x.id));
  }

  function cleanSale(s) {
    const status = oneOf(s.status, STATUS, 'ordered');
    const amount = size(s.amount);
    return { id: s.id, date: day(s.date), customer: text(s.customer) || 'Customer', productId: text(s.productId), name: text(s.name) || 'Product', unit: unitOf(s.unit),
      amount, price: cents(s.price), cost: cents(s.cost), batchId: text(s.batchId), status, due: day(s.due), notes: text(s.notes),
      delivered: status === 'ordered' ? '' : day(s.delivered) || day(s.date), took: status === 'ordered' ? 0 : Math.min(size(s.took), amount) };
  }

  /* Takes anything, such as a record from a backup, and keeps only what is valid. */
  function clean(doc) {
    const d = doc && typeof doc === 'object' ? doc : {};
    const batches = list(d.batches).map((b) => ({ id: b.id, code: text(b.code) || 'No code', productId: text(b.productId), name: text(b.name) || 'Product', unit: unitOf(b.unit),
      date: day(b.date), amount: size(b.amount), notes: text(b.notes),
      from: list(b.from).filter((f) => ['harvest', 'bed', 'pantry'].includes(f.kind) && text(f.name)).map((f) => ({ id: f.id, kind: f.kind, name: f.name, bed: text(f.bed) })) }))
      .filter((b) => b.date && b.amount > 0);
    const costs = new Set();
    const goals = new Set();
    return {
      id: ID,
      costs: list(d.costs).filter((c) => isYear(c.year) && text(c.type) && !costs.has(`${c.year} ${c.type}`) && costs.add(`${c.year} ${c.type}`)).map((c) => ({
        id: c.id, year: c.year, type: c.type, ...Object.fromEntries(Object.keys(SPENT).map((k) => [k, cents(c[k])])), hours: size(c.hours), rate: cents(c.rate), notes: text(c.notes) })),
      products: list(d.products).filter((p) => text(p.name)).map((p) => ({
        id: p.id, name: p.name, type: text(p.type), made: p.made === true, unit: unitOf(p.unit), price: cents(p.price), ingredients: cents(p.ingredients), packaging: cents(p.packaging),
        minutes: size(p.minutes), rate: cents(p.rate), perUnit: size(p.perUnit), stock: size(p.stock), sale: p.sale === true })),
      batches,
      // The highest batch number ever used, so a code on a label is never given out twice.
      made: Math.max(Math.floor(number(d.made)), ...batches.map((b) => number(Number(/^\d{6}-(\d+)$/.exec(b.code)?.[1])))),
      sales: list(d.sales).map(cleanSale).filter((s) => s.date && s.amount > 0),
      places: list(d.places).filter((p) => text(p.name)).map((p) => ({ id: p.id, name: p.name, kind: oneOf(p.kind, PLACES, 'other'), contact: text(p.contact), notes: text(p.notes) })),
      goals: (Array.isArray(d.goals) ? d.goals : []).filter((g) => g && isYear(g.year) && text(g.productId) && size(g.units) > 0 && !goals.has(`${g.year} ${g.productId}`) && goals.add(`${g.year} ${g.productId}`))
        .map((g) => ({ year: g.year, productId: g.productId, units: size(g.units) })),
      logs: list(d.logs).map((l) => ({ id: l.id, date: day(l.date), kind: oneOf(l.kind, LOGS, 'other'), what: text(l.what), result: text(l.result), notes: text(l.notes) })).filter((l) => l.date),
    };
  }

  const load = async () => clean(await Store.getDoc(ID));

  /* Changes wait their turn, so quick taps never lose anything. */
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
  const byId = (items, id) => items.find((x) => x.id === id);
  const drop = (items, id) => items.filter((x) => x.id !== id);
  const put = (items, item) => {
    const at = items.findIndex((x) => x.id === item.id);
    if (at < 0) items.push(item); else items[at] = item;
  };

  /* Harvests and pantry from the Kitchen and beds from the Garden. Only read, never changed. */
  async function around() {
    const { harvests, pantry } = Kitchen.clean(await Store.getDoc('kitchen'));
    return { harvests, pantry, garden: await Store.getGarden() };
  }

  /* ---------- Stock ---------- */
  function addStock(d, productId, by) {
    const p = byId(d.products, productId);
    if (p) p.stock = Math.max(0, two(p.stock + by));
  }
  /* Saves a sale and keeps the stock right. `took` is what really came off the shelf,
     so undoing a delivery gives back exactly that and nothing more. */
  /* Takes a batch back off the shelf. What was already sold can't come off twice, so those sales let go of it. */
  function dropStock(d, productId, by, batchId) {
    let short = two(by - (byId(d.products, productId)?.stock ?? by));
    addStock(d, productId, -by);
    for (const s of d.sales.filter((x) => x.productId === productId && x.took > 0).sort((a, b) => (b.batchId === batchId) - (a.batchId === batchId))) {
      if (short <= 0) break;
      const n = Math.min(short, s.took);
      s.took = two(s.took - n);
      short = two(short - n);
    }
  }

  function putSale(d, next) {
    const old = byId(d.sales, next.id);
    const out = next.status !== 'ordered';
    const same = old && out && old.status !== 'ordered' && old.productId === next.productId && old.amount === next.amount;
    next.took = same ? old.took : 0;
    if (!same) {
      if (old) addStock(d, old.productId, old.took);
      if (out) {
        next.took = Math.min(byId(d.products, next.productId)?.stock ?? 0, next.amount);
        addStock(d, next.productId, -next.took);
      }
    }
    put(d.sales, next);
  }
  const waitingFor = (doc, productId) => two(doc.sales.filter((s) => s.status === 'ordered' && s.productId === productId).reduce((sum, s) => sum + s.amount, 0));
  const batchLeft = (doc, b) => Math.max(0, two(b.amount - doc.sales.filter((s) => s.batchId === b.id && s.status !== 'ordered').reduce((sum, s) => sum + s.amount, 0)));

  /* ---------- Money ---------- */
  const labor = (hours, rate) => Math.round(hours * rate);
  const costTotal = (c) => Object.keys(SPENT).reduce((sum, k) => sum + c[k], 0) + labor(c.hours, c.rate);
  const makeCost = (p) => p.ingredients + p.packaging + labor(p.minutes / 60, p.rate);
  const saleTotal = (s) => Math.round((Math.round(s.amount * 100) * s.price) / 100);
  const yearOf = (date) => Number(date.slice(0, 4));

  function poundsPicked(harvests, type, year) {
    return two(harvests.filter((x) => yearOf(x.date) === year && (byId(seeds, x.seedId)?.type || x.type) === type)
      .reduce((sum, x) => sum + (x.unit === 'pounds' ? x.amount : x.unit === 'ounces' ? x.amount / 16 : 0), 0));
  }
  /* Cents for each pound picked, or null when the costs or the pounds are missing. */
  function poundCost(doc, harvests, type, year) {
    const c = doc.costs.find((x) => x.type === type && x.year === year);
    const pounds = c && type !== SHARED ? poundsPicked(harvests, type, year) : 0;
    return pounds ? costTotal(c) / pounds : null;
  }
  /* One unit of a product, with growing costs from the newest year that has them. */
  function unitMath(p, doc, harvests) {
    const make = makeCost(p);
    const year = p.perUnit > 0 ? doc.costs.filter((c) => c.type === p.type && poundCost(doc, harvests, c.type, c.year) !== null).map((c) => c.year).sort((a, b) => b - a)[0] : undefined;
    const grow = year ? Math.round(p.perUnit * poundCost(doc, harvests, p.type, year)) : null;
    const profit = p.price - make - (grow ?? 0);
    return { make, grow, year, profit, margin: p.price ? Math.round((profit / p.price) * 100) : null };
  }

  /* One year of sales that were delivered. Products come most profitable first.
     Product costs use the cost saved with each sale, plus the growing cost of the pounds
     used. The year's own total counts every crop cost, including food that was kept. */
  function yearMath(doc, harvests, year) {
    const rows = new Map();
    for (const s of doc.sales.filter((x) => x.status !== 'ordered' && yearOf(x.delivered) === year)) {
      const p = byId(doc.products, s.productId);
      const key = s.productId || s.name;
      const r = rows.get(key) || rows.set(key, { product: p, name: p?.name || s.name, unit: s.unit || p?.unit, sales: 0, units: 0, revenue: 0, make: 0, grow: 0, known: true }).get(key);
      const each = p?.type && p.perUnit ? poundCost(doc, harvests, p.type, year) : null;
      r.sales += 1;
      r.units = two(r.units + s.amount);
      r.revenue += saleTotal(s);
      r.make += Math.round(s.amount * s.cost);
      if (each === null) r.known = r.known && Boolean(p) && !p.type; else r.grow += Math.round(s.amount * p.perUnit * each);
    }
    const products = [...rows.values()].map((r) => ({ ...r, profit: r.revenue - r.make - r.grow })).sort((a, b) => b.profit - a.profit || a.name.localeCompare(b.name));
    const sum = (key) => products.reduce((total, r) => total + r[key], 0);
    const crops = doc.costs.filter((c) => c.year === year).reduce((total, c) => total + costTotal(c), 0);
    return { products, revenue: sum('revenue'), make: sum('make'), crops, profit: sum('revenue') - sum('make') - crops };
  }

  /* What to do next year, and why. Stock on hand only says something about this year. */
  function advice(r, products, thisYear) {
    const crop = r.product?.type;
    const does = (how) => (crop ? `Grow ${how} ${crop} for ${r.name}` : `Make ${how} ${r.name}`);
    const stock = thisYear ? r.product?.stock : undefined;
    if (r.profit <= 0) return { what: does('less'), why: `It ${r.profit ? `lost ${money(-r.profit)}` : 'made no profit'}. A higher price or lower costs could change that.` };
    if (stock > r.units) return { what: does('less'), why: `You sold ${many(r.units, r.unit)} and still have ${many(stock, r.unit)}.` };
    if (products.length > 1 && r === products[0]) return { what: does('more'), why: `It was your most profitable product, with ${money(r.profit)} of profit.` };
    if (stock === 0) return { what: does('more'), why: `It made ${money(r.profit)} and you have none left.` };
    return { what: does('about the same amount of'), why: `It made ${money(r.profit)}.` };
  }

  /* ---------- Small helpers ---------- */
  const iso = (d) => d.toLocaleDateString('en-CA'); // 2027-08-14
  const today = () => iso(new Date());
  const thisYear = () => new Date().getFullYear();
  const addDays = (from, days) => iso(new Date(from.getFullYear(), from.getMonth(), from.getDate() + days));
  const money = (c) => (c / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  const gain = (c) => (c < 0 ? `Loss of ${money(-c)}` : money(c));
  const tidy = (n) => two(n).toLocaleString('en-US');
  const one = (unit) => unit.replace(/(che)?s$/, (end) => (end === 'ches' ? 'ch' : ''));
  const many = (n, unit) => `${tidy(n)} ${n === 1 ? one(unit) : unit}`;
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const newest = (items) => [...items].reverse().sort((a, b) => b.date.localeCompare(a.date));
  const button = (label, onclick, className = 'second wide') => h('button', { type: 'button', className, onclick }, label);
  const hint = (words) => h('p', { className: 'hint' }, words);
  const why = (words) => words && h('span', { className: 'why' }, words);
  const pairs = (items) => items.length > 0 && h('ul', { className: 'pairs' }, items);
  const facts = (rows) => h('dl', {}, rows.filter(([, v]) => v).flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]));
  const choose = (options, value) => {
    const el = h('select', {}, options.map(([v, label]) => h('option', { value: v }, label)));
    el.value = value;
    return el;
  };
  const sizeBox = (value, more = {}) => textBox(value || '', { type: 'number', min: '0', max: String(MOST), step: '0.01', inputmode: 'decimal', ...more });
  const moneyBox = (value, more = {}) => sizeBox(value && (value / 100).toFixed(2), more);
  const readMoney = (el) => Math.round(Number(el.value) * 100);
  const notesBox = (value, placeholder = '') => h('textarea', { rows: 3, value: value ?? '', placeholder });
  const dayBox = (value, more = {}) => textBox(value, { type: 'date', ...more });
  const cropTypes = (extra = []) => [...new Set([...Object.keys(SEED_LIFE), ...extra.filter(Boolean)])].map((t) => [t, t]);
  const yearBox = (years, value, go) => {
    const el = choose([...new Set([...years, value])].sort((a, b) => b - a).map((y) => [y, String(y)]), String(value));
    el.addEventListener('change', () => go(Number(el.value)));
    return field('Year', el);
  };
  const table = (heads, rows, className = '') => h('table', { className }, h('thead', {}, h('tr', {}, heads.map((t) => h('th', {}, t)))),
    h('tbody', {}, rows.map((r) => h('tr', {}, r.map((c) => h('td', {}, c || ''))))));
  const ruleLinks = () => h('div', {}, RULES.map(([name, url]) => h('a', { className: 'button second wide', href: url, target: '_blank', rel: 'noopener' }, name)));
  const lastRate = (doc) => [...doc.products, ...doc.costs].map((x) => x.rate).filter(Boolean).pop() || 0;

  const backTo = (previous) => ({ closeLabel: 'Back', leave: async () => { await previous(); return false; } });
  /* Opens a screen, or says so when the saved record can't be read. */
  const screen = (make) => async (...args) => {
    try { await make(...args); } catch (err) { fail('Your selling records could not be opened. Try again.')(err); }
  };

  /* A form that warns before losing changes. `check` can stop the save, `save` and
     `remove` change the record, and `after` opens something other than the last screen. */
  function formSheet(title, parts, { back, save, check = () => true, after = null, remove = null, what = '', warn = 'It can’t be undone.', extra = null }) {
    let dirty = false;
    const buttons = [h('button', { className: 'wide' }, 'Save'), extra && h('button', { className: 'second wide', value: 'more' }, extra)].filter(Boolean);
    const busy = (on) => buttons.forEach((b) => { b.disabled = on; });
    openSheet(title, h('form', { oninput: () => { dirty = true; }, onsubmit: async (e) => {
      e.preventDefault();
      if (buttons[0].disabled) return;
      const again = e.submitter?.value === 'more';
      busy(true);
      try {
        if (!(await check())) { busy(false); return; }
        const doc = await change(save);
        const news = after ? await after(doc, again) : await back();
        toast(news || 'Saved.');
      } catch (err) { busy(false); fail('This was not saved. Try again.')(err); }
    } }, parts, buttons, remove && button(`Delete ${what}`, async () => {
      if (!(await ask(`Delete this ${what}?`, warn, 'Delete'))) return;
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
  /* A name made only of spaces is not a name. */
  const named = (el) => {
    if (el.value.trim()) return true;
    el.value = '';
    el.reportValidity();
    return false;
  };

  /* ---------- Main screen ---------- */
  const show = screen(async () => {
    const doc = await load();
    const { harvests } = await around();
    const year = thisYear();
    const sums = yearMath(doc, harvests, year);
    const open = doc.sales.filter((s) => s.status === 'ordered').length;
    const unpaid = doc.sales.filter((s) => s.status === 'delivered').reduce((sum, s) => sum + saleTotal(s), 0);
    const short = doc.products.filter((p) => waitingFor(doc, p.id) > p.stock);
    const fact = (value, label) => h('div', {}, h('strong', {}, value), h('span', {}, label));
    openSheet('Selling', [
      h('div', { className: 'facts' }, fact(money(sums.revenue), `sold in ${year}`), fact(money(unpaid), 'still to be paid'),
        fact(String(open), open === 1 ? 'order to deliver' : 'orders to deliver'), fact(String(doc.products.filter((p) => p.sale).length), 'products for sale')),
      short.length > 0 && h('div', { className: 'notice' }, short.map((p) => h('p', {}, `${p.name}: orders need ${many(waitingFor(doc, p.id), p.unit)} and you have ${tidy(p.stock)}.`))),
      button('Add a sale or order', () => showSale(null, show), 'wide'),
      button('Orders and sales', () => showSales(show)),
      button('Products and stock', () => showProducts(show)),
      button('Share what’s for sale', () => showShare(show)),
      h('h3', {}, 'Batches'),
      button('Batches and labels', () => showBatches(show)),
      button('Follow a batch from bed to buyer', () => showTrace(show)),
      h('h3', {}, 'Planning and profit'),
      button('Crop costs', () => showCosts(show)),
      button('Profit', () => showProfit(show)),
      button('Goals for the year', () => showGoals(show)),
      button('Last year’s sales by month', () => showMonths(show)),
      h('h3', {}, 'Places and records'),
      button('Places you sell', () => showPlaces(show)),
      button('Record keeping', () => showLogs(show)),
      hint('For your own records only. This does not do your taxes.'),
    ]);
  });

  /* ---------- Crop costs ---------- */
  const showCosts = screen(async (previous, year = thisYear()) => {
    const doc = await load();
    const { harvests } = await around();
    const again = () => showCosts(previous, year);
    const mine = doc.costs.filter((c) => c.year === year).sort((a, b) => a.type.localeCompare(b.type));
    openSheet('Crop costs', [
      yearBox([thisYear(), ...doc.costs.map((c) => c.year), ...harvests.map((x) => yearOf(x.date))], year, (y) => showCosts(previous, y)),
      pairs(mine.map((c) => {
        const pounds = poundsPicked(harvests, c.type, year);
        const each = poundCost(doc, harvests, c.type, year);
        return h('li', {}, button(c.type, () => showCost(c, year, again), 'plain link'), h('span', {}, money(costTotal(c))),
          why(c.type === SHARED ? 'Shared by all crops, so it is counted in the year but not in any one crop.'
            : each === null ? 'No weighed harvest in the Kitchen yet, so there is no cost for each pound.' : `About ${money(each)} for each pound, from ${many(pounds, 'pounds')} picked.`));
      })),
      mine.length > 0 ? h('p', {}, h('strong', {}, `Total for ${year}: ${money(mine.reduce((sum, c) => sum + costTotal(c), 0))}`)) : hint(`No costs for ${year} yet.`),
      button('Add a crop', () => showCost(null, year, again), 'wide'),
      hint('Pounds come from harvests weighed in pounds or ounces in the Kitchen. Harvests written only in a seed’s journal are not counted here.'),
    ], backTo(previous));
  });

  const showCost = screen(async (old, year, previous) => {
    const doc = await load();
    const taken = doc.costs.filter((c) => c.year === year && c.id !== old?.id).map((c) => c.type);
    const type = choose([[SHARED, `${SHARED} (shared costs)`], ...cropTypes([old?.type, ...seeds.map((s) => s.type)])].filter(([t], i, all) => !taken.includes(t) && all.findIndex((x) => x[0] === t) === i), old?.type);
    if (!old) type.selectedIndex = Math.min(1, type.options.length - 1);
    const boxes = Object.fromEntries(Object.keys(SPENT).map((k) => [k, moneyBox(old?.[k])]));
    const hours = sizeBox(old?.hours);
    const rate = moneyBox(old ? old.rate : lastRate(doc));
    const notes = notesBox(old?.notes);
    const paid = h('small', {});
    const total = h('p', { className: 'total', role: 'status' });
    const read = () => ({ id: old?.id ?? id, year, type: type.value, ...Object.fromEntries(Object.entries(boxes).map(([k, el]) => [k, readMoney(el)])), hours: two(Number(hours.value)), rate: readMoney(rate), notes: notes.value.trim() });
    const id = crypto.randomUUID();
    const work = () => {
      total.textContent = `Total: ${money(costTotal(read()))}`;
      const bought = seeds.filter((s) => s.type === type.value && s.price && s.bought?.startsWith(`${year}-`));
      paid.textContent = bought.length ? `Your seed list shows ${money(Math.round(bought.reduce((sum, s) => sum + s.price, 0) * 100))} in prices for ${type.value} seed bought in ${year}.` : '';
    };
    [type, hours, rate, ...Object.values(boxes)].forEach((el) => el.addEventListener('input', work));
    work();
    formSheet(old ? `${old.type} costs, ${year}` : `Add crop costs, ${year}`, [
      field('Crop', type), hint('In dollars, for the whole year. Leave a box blank if it cost nothing.'),
      h('div', { className: 'row' }, field('Seeds', boxes.seeds), field('Soil', boxes.soil)), paid,
      h('div', { className: 'row' }, field('Water', boxes.water), field('Other', boxes.other)),
      h('div', { className: 'row' }, field('Hours you worked', hours), field('Pay for an hour', rate)),
      hint('Count your growing and picking time here. Time spent making a product goes with the product.'),
      total, field('Notes', notes),
    ], { back: previous, what: 'crop cost',
      save: (d) => {
        // Two taps on Add can't make the same crop twice.
        d.costs = d.costs.filter((c) => c.id === old?.id || c.year !== year || c.type !== type.value);
        put(d.costs, read());
      },
      remove: old && ((d) => { d.costs = drop(d.costs, old.id); }) });
  });

  /* ---------- Products ---------- */
  function mathWords(p, doc, harvests) {
    const m = unitMath(p, doc, harvests);
    return [`Costs ${money(m.make + (m.grow ?? 0))} each. Profit: ${gain(m.profit)}${m.margin === null ? '' : ` (${m.margin}% of the price)`}.`,
      m.grow !== null ? `Growing cost is an estimate from your ${m.year} crop costs and harvests.` : p.type ? 'Growing cost is not counted yet. It needs crop costs, a weighed harvest, and the pounds in each one.' : ''];
  }

  const showProducts = screen(async (previous) => {
    const doc = await load();
    const { harvests } = await around();
    const again = () => showProducts(previous);
    openSheet('Products and stock', [
      button('Add a product', () => showProduct(null, again), 'wide'),
      pairs([...doc.products].sort((a, b) => b.sale - a.sale || a.name.localeCompare(b.name)).map((p) => {
        const wait = waitingFor(doc, p.id);
        return h('li', {}, button(p.name, () => showProduct(p, again), 'plain link'), h('span', {}, `${money(p.price)} a ${one(p.unit)}`),
          p.sale ? h('span', { className: 'flag rating' }, 'For sale') : false,
          wait > p.stock ? h('span', { className: 'flag out' }, 'Short') : false,
          h('span', { className: 'have' }, `${many(p.stock, p.unit)} on hand${wait ? `, ${tidy(wait)} ordered` : ''}`), why(mathWords(p, doc, harvests)[0]));
      })),
      !doc.products.length && h('p', { className: 'empty' }, 'No products yet. Add what you sell, fresh or made.'),
    ], backTo(previous));
  });

  const showProduct = screen(async (old, previous) => {
    const doc = await load();
    const { harvests } = await around();
    const id = old?.id ?? crypto.randomUUID();
    const name = textBox(old?.name, { required: true, maxLength: 80, placeholder: 'Freeze-dried basil' });
    const made = choose([['fresh', 'Fresh'], ['made', 'Made']], old?.made ? 'made' : 'fresh');
    const type = choose([['', 'Not from one crop'], ...cropTypes([old?.type, ...seeds.map((s) => s.type)])], old?.type ?? '');
    const unit = choose(UNITS.map((u) => [u, u]), old?.unit ?? UNITS[0]);
    const price = moneyBox(old?.price, { required: true });
    if (old) price.value = (old.price / 100).toFixed(2); // a price of 0 still shows
    const ingredients = moneyBox(old?.ingredients);
    const packaging = moneyBox(old?.packaging);
    const minutes = sizeBox(old?.minutes);
    const rate = moneyBox(old ? old.rate : lastRate(doc));
    const perUnit = sizeBox(old?.perUnit);
    const stock = sizeBox(String(old?.stock ?? 0));
    const sale = h('input', { type: 'checkbox', checked: old ? old.sale : true });
    const answer = h('div', { role: 'status' });
    const read = () => ({ id, name: name.value.trim(), made: made.value === 'made', type: type.value, unit: unit.value, price: readMoney(price), ingredients: readMoney(ingredients), packaging: readMoney(packaging),
      minutes: two(Number(minutes.value)), rate: readMoney(rate), perUnit: two(Number(perUnit.value)), stock: two(Number(stock.value)), sale: sale.checked });
    const work = () => answer.replaceChildren(...mathWords(read(), doc, harvests).filter(Boolean).map((t, i) => (i ? hint(t) : h('p', { className: 'notice' }, t))));
    [type, price, ingredients, packaging, minutes, rate, perUnit].forEach((el) => el.addEventListener('input', work));
    work();
    formSheet(old ? 'Edit product' : 'Add a product', [
      field('Name', name),
      h('div', { className: 'row' }, field('Fresh or made', made), field('Sold by', unit)),
      field('Crop it comes from', type),
      h('div', { className: 'row' }, field('Price for one', price), field('Number on hand', stock)),
      h('label', { className: 'check' }, sale, 'For sale now'),
      h('h3', {}, 'What one costs to make'),
      h('div', { className: 'row' }, field('Ingredients', ingredients), field('Packaging', packaging)),
      h('div', { className: 'row' }, field('Minutes of work', minutes), field('Pay for an hour', rate)),
      field('Pounds of crop in each one', perUnit, 'Fresh weight, before drying or cooking. Used for goals and growing cost.'),
      answer,
    ], { back: previous, what: 'product', check: () => named(name),
      warn: 'Its batches and sales stay in your records, but its stock count and goals go. It can’t be undone.',
      save: (d) => {
        const saved = byId(d.products, id);
        const next = read();
        if (saved && next.stock === old.stock) next.stock = saved.stock; // only change the count if you did
        put(d.products, next);
      },
      remove: old && ((d) => { d.products = drop(d.products, id); d.goals = d.goals.filter((g) => g.productId !== id); }) });
  });

  /* Batches and sales both need a product first. */
  const needProduct = (title, previous, next) => openSheet(title, [
    h('p', { className: 'empty' }, 'Add a product first, then come back here.'),
    button('Add a product', () => showProduct(null, async () => ((await load()).products.length ? next() : previous())), 'wide'),
  ], backTo(previous));

  /* ---------- Batches ---------- */
  /* Beds a seed was in that year, from the garden plan. */
  function bedsFor(garden, seedId, date) {
    const plan = (seedId && date && garden?.plans?.[yearOf(date)]) || {};
    return (garden?.beds || []).filter((b) => Array.isArray(plan[b.id]) && plan[b.id].some((e) => e.seedId === seedId)).map((b) => b.name).join(', ');
  }
  /* Everything a batch can come from. The words are saved with the batch, so it can
     still be followed after a harvest is deleted or next year's plan is made. */
  function sources({ harvests, pantry, garden }, type) {
    const kind = (x) => byId(seeds, x.seedId)?.type || x.type;
    const name = (x) => byId(seeds, x.seedId)?.name || x.name;
    return [
      ...newest(harvests).sort((a, b) => (kind(b) === type) - (kind(a) === type)).slice(0, 150)
        .map((x) => ({ id: x.id, kind: 'harvest', name: `${name(x)}, ${many(x.amount, x.unit)} picked ${longDay(x.date)}`, bed: bedsFor(garden, x.seedId, x.date) })),
      ...(garden?.beds || []).filter((b) => b.kind !== 'other').map((b) => ({ id: b.id, kind: 'bed', name: b.name, bed: '' })),
      ...newest(pantry).map((x) => ({ id: x.id, kind: 'pantry', name: [x.name, x.batch && `batch ${x.batch}`, x.date && `put up ${longDay(x.date)}`].filter(Boolean).join(', '), bed: bedsFor(garden, x.seedId, x.date) })),
    ];
  }
  const KIND = { harvest: 'Harvest', bed: 'Bed', pantry: 'Pantry' };

  const showBatches = screen(async (previous) => {
    const doc = await load();
    const again = () => showBatches(previous);
    openSheet('Batches and labels', [
      button('Make a batch', () => showBatch(null, again), 'wide'),
      pairs(newest(doc.batches).map((b) => h('li', {}, button(b.name, () => showBatch(b, again), 'plain link'), h('span', {}, many(b.amount, b.unit)),
        why(`Batch ${b.code}, made ${longDay(b.date)}. ${tidy(batchLeft(doc, b))} not sold yet.`),
        button('Print labels', () => showLabels(b, again), 'second small')))),
      !doc.batches.length && h('p', { className: 'empty' }, 'No batches yet. Make one each time you pack or cook something to sell.'),
    ], backTo(previous));
  });

  const showBatch = screen(async (old, previous) => {
    const doc = await load();
    if (!old && !doc.products.length) { needProduct('Make a batch', previous, () => showBatch(null, previous)); return; }
    const near = await around();
    const id = old?.id ?? crypto.randomUUID();
    const products = [...doc.products].sort((a, b) => a.name.localeCompare(b.name));
    if (old && !byId(products, old.productId)) products.push({ id: old.productId, name: `${old.name} (deleted)`, unit: old.unit });
    const product = choose(products.map((p) => [p.id, p.name]), old?.productId ?? products[0].id);
    product.disabled = Boolean(old);
    const date = dayBox(old?.date ?? today(), { required: true, max: today() });
    const amount = sizeBox(old?.amount, { required: true, min: '0.01' });
    const notes = notesBox(old?.notes);
    const counted = h('small', {});
    let from = [...(old?.from ?? [])];
    const chosen = h('div', {});
    const add = h('select', {});
    let form;
    const drawFrom = () => {
      const all = sources(near, byId(doc.products, product.value)?.type).filter((x) => !from.some((f) => f.id === x.id));
      add.replaceChildren(h('option', { value: '' }, all.length ? 'Choose one' : 'Nothing more to choose'), ...all.map((x) => h('option', { value: x.id }, `${KIND[x.kind]}: ${x.name}`)));
      add.onchange = () => {
        const x = byId(all, add.value);
        if (x) { from.push(x); drawFrom(); }
      };
      chosen.replaceChildren(...[pairs(from.map((f) => h('li', {}, h('strong', {}, KIND[f.kind]), why([f.name, f.bed && `Planned in ${f.bed}`].filter(Boolean).join('. ')),
        h('button', { type: 'button', className: 'plain small', 'aria-label': `Remove ${f.name}`, onclick: () => { from = drop(from, f.id); form.touched(); drawFrom(); } }, 'Remove'))))].filter(Boolean));
      counted.textContent = `Counted in ${byId(products, product.value).unit}.`;
    };
    product.addEventListener('change', drawFrom);
    drawFrom();
    const sold = old ? doc.sales.filter((s) => s.batchId === id).length : 0;
    if (old) { // what is already gone can't be taken back out of the batch
      const least = two(old.amount - (byId(doc.products, old.productId)?.stock ?? old.amount));
      amount.addEventListener('input', () => amount.setCustomValidity(amount.value !== '' && Number(amount.value) < least ? `${many(least, old.unit)} of this are already sold or used, so it can’t be less than that.` : ''));
    }
    form = formSheet(old ? `Batch ${old.code}` : 'Make a batch', [
      field('Product', product, old && 'To change the product, delete this batch and make a new one.'),
      h('div', { className: 'row' }, field('Date made', date), field('Amount made', amount)), counted,
      h('h3', {}, 'Where it came from'), chosen, field('Add a harvest, bed or pantry item', add, 'You can add more than one.'),
      field('Notes', notes), !old && hint('The batch code is made for you when you save. The amount is added to your stock.'),
    ], { back: previous, what: 'batch',
      warn: `The ${many(old?.amount ?? 0, old?.unit ?? UNITS[0])} come off your stock.${sold ? ` ${plural(sold, 'sale')} will no longer say which batch ${sold === 1 ? 'it' : 'they'} came from.` : ''} It can’t be undone.`,
      save: (d) => {
        const saved = byId(d.batches, id);
        const p = byId(d.products, product.value);
        const next = { id, productId: product.value, name: p?.name ?? old.name, unit: saved?.unit ?? p.unit, date: date.value, amount: two(Number(amount.value)), from, notes: notes.value.trim(),
          code: saved?.code ?? `${date.value.slice(2).replaceAll('-', '')}-${d.made += 1}` };
        addStock(d, next.productId, next.amount - (saved?.amount ?? 0));
        put(d.batches, next);
      },
      after: !old && (async (d) => { await previous(); return `Batch ${byId(d.batches, id).code} saved.`; }),
      remove: old && ((d) => {
        const saved = byId(d.batches, id);
        if (!saved) return;
        dropStock(d, saved.productId, saved.amount, id);
        d.batches = drop(d.batches, id);
        d.sales.forEach((s) => { if (s.batchId === id) s.batchId = ''; });
      }) });
  });

  /* Bed, harvest, batch and buyer together. The search finds every batch from one bed or harvest. */
  const showTrace = screen(async (previous) => {
    const doc = await load();
    const search = h('input', { type: 'search', placeholder: 'Search bed, crop, batch or buyer', 'aria-label': 'Search batches', autocomplete: 'off' });
    const rows = newest(doc.batches).map((b) => {
      const named = b.from.filter((f) => f.kind === 'bed').map((f) => f.name);
      const planned = [...new Set(b.from.map((f) => f.bed).filter(Boolean))];
      const buyers = newest(doc.sales.filter((s) => s.batchId === b.id)).map((s) => `${s.customer}, ${many(s.amount, s.unit)}, ${s.status === 'ordered' ? `ordered ${longDay(s.date)}` : `delivered ${longDay(s.delivered)}`}`);
      const parts = [
        ['Bed', [...named, ...planned.map((t) => `${t} (from the garden plan)`)].join('\n') || 'Not known'],
        ['Came from', b.from.filter((f) => f.kind !== 'bed').map((f) => `${KIND[f.kind]}: ${f.name}`).join('\n') || 'No harvest or pantry item chosen'],
        ['Batch', `${b.code}, ${many(b.amount, b.unit)} made ${longDay(b.date)}`],
        ['Bought by', buyers.join('\n') || 'No one yet'],
      ];
      return { hay: [b.name, ...parts.flat()].join(' ').toLowerCase(), el: h('div', { className: 'entry' }, h('div', { className: 'entry-top' }, h('strong', {}, b.name)), facts(parts)) };
    });
    const found = h('div', {});
    const drawRows = () => {
      const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
      const shown = rows.filter((r) => words.every((t) => r.hay.includes(t)));
      found.replaceChildren(...(shown.length ? shown.map((r) => r.el) : [h('p', { className: 'empty' }, rows.length ? 'Nothing matches. Clear the search to see every batch.' : 'No batches yet.')]));
    };
    search.addEventListener('input', drawRows);
    drawRows();
    const loose = doc.sales.filter((s) => !s.batchId).length;
    openSheet('Bed to buyer', [
      hint('Follow each batch from the bed it grew in to the person who bought it.'), h('div', { className: 'field' }, search), found,
      loose > 0 && hint(`${plural(loose, 'sale')} ${loose === 1 ? 'has' : 'have'} no batch chosen, so ${loose === 1 ? 'it is' : 'they are'} not shown here.`),
    ], backTo(previous));
  });

  function showLabels(b, previous) {
    const count = textBox(String(PER_PAGE), { type: 'number', min: '1', max: '200', step: '1', inputmode: 'numeric' });
    const line = '_'.repeat(26);
    const label = () => [h('strong', {}, b.name), h('p', {}, `Batch ${b.code}`), h('p', {}, `Made ${longDay(b.date)}`), h('p', {}, 'Ingredients:'), h('p', {}, line), h('p', {}, line), h('p', {}, 'Net weight:'), h('p', {}, line)];
    openSheet('Print labels', [
      h('p', {}, `${b.name}, batch ${b.code}`), field('How many labels?', count, `${PER_PAGE} fit on one page. Cut along the lines.`),
      h('p', { className: 'notice' }, 'These labels are only a start. Check the wording your product must have before you sell it.'), ruleLinks(),
      Library.printButton('Print labels', () => {
        const total = Math.min(200, Math.max(1, Math.floor(Number(count.value)) || 1));
        return Array.from({ length: Math.ceil(total / PER_PAGE) }, (_, page) => {
          const here = Math.min(PER_PAGE, total - page * PER_PAGE);
          return h('section', {}, h('table', { className: 'log' }, h('tbody', {}, Array.from({ length: Math.ceil(here / 2) }, (x, r) => h('tr', {}, [0, 1].map((c) => h('td', {}, r * 2 + c < here ? label() : '')))))));
        });
      }),
    ], backTo(previous));
  }

  /* ---------- Orders and sales ---------- */
  const shortWords = (p, amount) => `You have ${many(p?.stock ?? 0, p?.unit ?? UNITS[0])} on hand and this needs ${tidy(amount)}. Your stock will go to zero.`;

  let part = 'ordered'; // the part of the sales list last looked at
  const showSales = screen(async (previous) => {
    let doc = await load();
    const again = () => showSales(previous);
    const search = h('input', { type: 'search', placeholder: 'Search customer, product or batch', 'aria-label': 'Search sales', autocomplete: 'off' });
    const chips = h('div', { className: 'chips wrap' });
    const rows = h('ul', { className: 'pairs' });
    const words = { ordered: 'To deliver', delivered: 'To be paid', paid: 'Finished' };
    let shown = []; // stays put while you work, so a row never moves under your finger

    function row(saved) {
      const s = byId(doc.sales, saved);
      const p = byId(doc.products, s.productId);
      const batch = byId(doc.batches, s.batchId);
      async function move(to) {
        if (s.status === 'ordered' && (p?.stock ?? 0) < s.amount && !(await ask('Not enough on hand', shortWords(p, s.amount), 'Deliver anyway'))) return;
        try {
          doc = await change((d) => {
            const now = byId(d.sales, s.id);
            if (now?.status === s.status) putSale(d, { ...now, status: to, delivered: to === 'ordered' ? '' : now.delivered || today() });
          });
          drawRows();
          // A second quick tap would land on the next step, so the buttons rest for a moment.
          const buttons = [...rows.querySelectorAll('button')];
          buttons.forEach((b) => { b.disabled = true; });
          setTimeout(() => buttons.forEach((b) => { b.disabled = false; }), 500);
        } catch (err) { fail('That was not saved. Try again.')(err); }
      }
      const step = (label, to, className = 'second small') => button(label, async (e) => {
        const el = e.currentTarget;
        el.disabled = true;
        await move(to);
        el.disabled = false; // for when you choose Cancel; otherwise the row was drawn again
      }, className);
      return h('li', {}, button(s.customer, () => showSale(s, again), 'plain link'), h('span', {}, money(saleTotal(s))),
        why(`${many(s.amount, s.unit)} of ${s.name}${batch ? `, batch ${batch.code}` : ''}`),
        why(s.status === 'ordered' ? `Ordered ${longDay(s.date)}${s.due ? `. Needed by ${longDay(s.due)}` : ''}` : `${STATUS[s.status]}, ${longDay(s.delivered)}`),
        s.status === 'ordered' && (p?.stock ?? 0) < waitingFor(doc, s.productId) ? h('span', { className: 'flag out' }, `Only ${tidy(p?.stock ?? 0)} on hand`) : false,
        s.status === 'ordered' && step('Mark delivered', 'delivered'),
        s.status === 'delivered' && [step('Mark paid', 'paid'), step('Undo delivered', 'ordered', 'plain small')],
        s.status === 'paid' && step('Undo paid', 'delivered', 'plain small'));
    }
    const drawRows = () => rows.replaceChildren(...(shown.length ? shown.map(row) : [h('li', { className: 'empty' }, doc.sales.length ? 'Nothing here.' : 'No sales or orders yet.')]));
    function pick() {
      const wanted = search.value.toLowerCase().split(/\s+/).filter(Boolean);
      shown = newest(doc.sales.filter((s) => s.status === part && wanted.every((t) => [s.customer, s.name, byId(doc.batches, s.batchId)?.code].join(' ').toLowerCase().includes(t))))
        .sort((a, b) => (part === 'ordered' ? (a.due || '9999').localeCompare(b.due || '9999') : 0)).map((s) => s.id);
      chips.replaceChildren(...Object.entries(words).map(([key, label]) => h('button', { type: 'button', className: 'chip', 'aria-pressed': String(key === part), onclick: () => { part = key; pick(); } },
        `${label} ${doc.sales.filter((s) => s.status === key).length}`)));
      drawRows();
    }
    search.addEventListener('input', pick);
    pick();
    openSheet('Orders and sales', [
      button('Add a sale or order', () => showSale(null, again), 'wide'), chips, h('div', { className: 'field' }, search), rows,
      Library.printButton('Print the order list', async () => {
        const open = (await load()).sales.filter((s) => s.status === 'ordered').sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
        return [h('section', {}, h('h1', {}, 'Orders to deliver'), h('p', { className: 'year' }, longDay(today())),
          open.length ? table(['Done', 'Needed by', 'Customer', 'Product', 'Amount', 'Total'], open.map((s) => [h('span', { className: 'tick' }), s.due && longDay(s.due), s.customer, s.name, many(s.amount, s.unit), money(saleTotal(s))])) : h('p', {}, 'No open orders.'))];
      }),
    ], backTo(previous));
  });

  const showSale = screen(async (old, previous, start = {}) => {
    const doc = await load();
    if (!old && !doc.products.length) { needProduct('Add a sale or order', previous, () => showSale(null, previous)); return; }
    const first = old ?? { date: today(), status: 'ordered', ...start };
    const id = old?.id ?? crypto.randomUUID();
    const products = [...doc.products].sort((a, b) => b.sale - a.sale || a.name.localeCompare(b.name));
    if (old && !byId(products, old.productId)) products.push({ id: old.productId, name: `${old.name} (deleted)`, unit: old.unit, price: old.price, stock: 0 });
    const people = [...new Set([...doc.places.map((p) => p.name), ...newest(doc.sales).map((s) => s.customer)])].slice(0, 50);
    const customer = textBox(first.customer, { required: true, maxLength: 80 });
    customer.setAttribute('list', 'market-people');
    const product = choose(products.map((p) => [p.id, p.name]), old?.productId ?? products[0].id);
    const amount = sizeBox(old?.amount, { required: true, min: '0.01' });
    const price = moneyBox(0, { required: true });
    const batch = h('select', {});
    const status = choose(Object.entries(STATUS), first.status);
    const date = dayBox(first.date, { required: true });
    const due = dayBox(first.due);
    const delivered = dayBox(first.delivered || first.date);
    const notes = notesBox(old?.notes);
    const total = h('p', { className: 'total', role: 'status' });
    const dueField = field('Needed by', due, 'You get a reminder 3 days ahead on the Today screen.');
    const deliveredField = field('Delivered on', delivered);
    const chosen = () => byId(products, product.value);

    function fitProduct(keep) {
      const p = chosen();
      price.value = ((keep ? old.price : p.price) / 100).toFixed(2);
      const mine = newest(doc.batches.filter((b) => b.productId === p.id));
      batch.replaceChildren(h('option', { value: '' }, 'Not chosen'), ...mine.map((b) => h('option', { value: b.id }, `${b.code}, made ${longDay(b.date)}, ${tidy(batchLeft(doc, b))} left`)));
      batch.value = keep && byId(mine, old.batchId) ? old.batchId : '';
    }
    const work = () => {
      const p = chosen();
      total.textContent = `Total: ${money(saleTotal({ amount: Number(amount.value), price: readMoney(price) }))}. ${many(p.stock, p.unit)} on hand.`;
      dueField.hidden = status.value !== 'ordered';
      deliveredField.hidden = !dueField.hidden;
      delivered.required = dueField.hidden;
    };
    product.addEventListener('change', () => { fitProduct(false); work(); });
    [amount, price, status].forEach((el) => el.addEventListener('input', work));
    // A sale made on the spot is delivered the day it happens.
    date.addEventListener('change', () => { if (old?.status !== 'delivered' && old?.status !== 'paid') delivered.value = date.value; });
    fitProduct(Boolean(old));
    work();

    formSheet(old ? 'Edit sale' : 'Add a sale or order', [
      field('Customer or shop', customer), h('datalist', { id: 'market-people' }, people.map((n) => h('option', { value: n }))),
      field('Product', product), h('div', { className: 'row' }, field('Amount', amount), field('Price for one', price)), total,
      field('Batch', batch, 'Choose one so you can follow it from bed to buyer.'),
      field('Where it stands', status), field('Date of order or sale', date), dueField, deliveredField, field('Notes', notes),
    ], { back: previous, what: 'sale', extra: !old && 'Save and add another for this customer',
      warn: old?.took ? `The ${many(old.took, old.unit)} it took go back into your stock. It can’t be undone.` : 'It can’t be undone.',
      check: async () => {
        if (!named(customer)) return false;
        if (status.value === 'ordered') {
          if (due.value && due.value < date.value) { toast('The day it is needed is before the day it was ordered.'); return false; }
          return true;
        }
        if (delivered.value < date.value) { toast('The delivery day is before the day it was ordered.'); return false; }
        const was = old && old.status !== 'ordered' && old.productId === product.value;
        if (was && old.amount === two(Number(amount.value))) return true; // the stock was taken already
        const p = { ...chosen(), stock: two(chosen().stock + (was ? old.took : 0)) };
        return p.stock >= Number(amount.value) || ask('Not enough on hand', shortWords(p, Number(amount.value)), 'Save anyway');
      },
      save: (d) => {
        const p = byId(d.products, product.value);
        const keep = old?.productId === product.value;
        putSale(d, { id, date: date.value, customer: customer.value.trim(), productId: product.value, name: p?.name ?? old.name, unit: keep ? old.unit : p.unit, amount: two(Number(amount.value)), price: readMoney(price),
          cost: keep ? old.cost : makeCost(p), // the cost on the day of the sale, so later changes don't rewrite the past
          batchId: batch.value, status: status.value, due: due.value, delivered: status.value === 'ordered' ? '' : delivered.value, notes: notes.value.trim() });
      },
      after: async (d, more) => {
        const p = byId(d.products, product.value);
        const need = p ? waitingFor(d, p.id) : 0;
        if (more) await showSale(null, previous, { customer: customer.value.trim(), date: date.value, status: status.value, due: due.value, delivered: delivered.value }); else await previous();
        return status.value === 'ordered' && p && need > p.stock ? `Saved. Orders need ${many(need, p.unit)} of ${p.name} and you have ${tidy(p.stock)}.` : 'Saved.';
      },
      remove: old && ((d) => {
        const saved = byId(d.sales, id);
        if (!saved) return;
        addStock(d, saved.productId, saved.took);
        d.sales = drop(d.sales, id);
      }) });
  });

  /* ---------- Places ---------- */
  const showPlaces = screen(async (previous) => {
    const doc = await load();
    const again = () => showPlaces(previous);
    openSheet('Places you sell', [
      button('Add a place', () => showPlace(null, again), 'wide'),
      [...doc.places].sort((a, b) => a.name.localeCompare(b.name)).map((p) => {
        const mine = doc.sales.filter((s) => sameName(s.customer, p.name));
        const open = mine.filter((s) => s.status === 'ordered').sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
        const sold = mine.filter((s) => s.status !== 'ordered' && yearOf(s.delivered) === thisYear()).reduce((sum, s) => sum + saleTotal(s), 0);
        return h('div', { className: 'entry' },
          h('div', { className: 'entry-top' }, button(p.name, () => showPlace(p, again), 'plain link')),
          h('p', { className: 'hint' }, `${PLACES[p.kind]}. ${money(sold)} sold this year.`),
          (p.contact || p.notes) && h('p', { className: 'lines' }, [p.contact, p.notes].filter(Boolean).join('\n')),
          open.length ? pairs(open.map((s) => h('li', {}, button(`${many(s.amount, s.unit)} of ${s.name}`, () => showSale(s, again), 'plain link'), why(s.due ? `Needed by ${longDay(s.due)}` : 'No date set')))) : hint('No open orders.'),
          button('Add an order', () => showSale(null, again, { customer: p.name }), 'second small'));
      }),
      !doc.places.length && h('p', { className: 'empty' }, 'No places yet. Add the shops and markets where you sell.'),
    ], backTo(previous));
  });

  const showPlace = screen(async (old, previous) => {
    const doc = await load();
    const id = old?.id ?? crypto.randomUUID();
    const name = textBox(old?.name, { required: true, maxLength: 80 });
    const kind = choose(Object.entries(PLACES), old?.kind ?? 'shop');
    const contact = notesBox(old?.contact, 'Who to talk to, phone, best time to call');
    const notes = notesBox(old?.notes, 'Delivery days, what they like');
    formSheet(old ? 'Edit place' : 'Add a place', [
      field('Name', name, 'Orders are matched to a place by this name.'), field('Kind of place', kind), field('Contact', contact), field('Notes', notes),
    ], { back: previous, what: 'place', warn: 'Its orders and sales stay in your records. It can’t be undone.',
      check: () => {
        if (!named(name)) return false;
        if (!doc.places.some((p) => p.id !== id && sameName(p.name, name.value))) return true;
        toast('You already have a place with that name.');
        return false;
      },
      save: (d) => {
        const next = { id, name: name.value.trim(), kind: kind.value, contact: contact.value.trim(), notes: notes.value.trim() };
        if (old) d.sales.forEach((s) => { if (sameName(s.customer, old.name)) s.customer = next.name; }); // orders follow a new name
        put(d.places, next);
      },
      remove: old && ((d) => { d.places = drop(d.places, id); }) });
  });

  /* ---------- Profit ---------- */
  const costWords = (r) => `${many(r.units, r.unit)} sold for ${money(r.revenue)}. Costs ${money(r.make + r.grow)}.`;
  const showProfit = screen(async (previous, year = thisYear()) => {
    const doc = await load();
    const { harvests } = await around();
    const m = yearMath(doc, harvests, year);
    const best = m.products[0];
    const worst = m.products.at(-1);
    const tips = m.products.map((r) => ({ ...advice(r, m.products, year === thisYear()), few: r.sales < 3 && r.sales }));
    const sums = [['Sales', money(m.revenue)], ['Making what you sold', money(m.make)], ['Crop costs', money(m.crops)], ['Profit', gain(m.profit)]];
    openSheet('Profit', [
      yearBox([thisYear(), ...doc.costs.map((c) => c.year), ...doc.sales.filter((s) => s.delivered).map((s) => yearOf(s.delivered))], year, (y) => showProfit(previous, y)),
      facts(sums),
      hint('Counts what was delivered, paid or not. Crop costs are everything you spent that year, even on food you kept.'),
      m.products.length > 1 && facts([['Most profitable', `${best.name}, ${gain(best.profit)}`], ['Least profitable', `${worst.name}, ${gain(worst.profit)}`]]),
      m.products.length > 0 && h('h3', {}, 'Each product'),
      pairs(m.products.map((r) => h('li', {}, h('strong', {}, r.name), h('span', {}, gain(r.profit)), why(costWords(r)), !r.known && why('Growing cost is not counted. It needs crop costs and a weighed harvest for this year, and the pounds in each one.')))),
      m.products.length > 0 && hint('Growing cost is an estimate: the pounds in each one times your cost for each pound picked that year.'),
      !m.products.length && h('p', { className: 'empty' }, `Nothing delivered in ${year} yet.`),
      tips.length > 0 && h('h3', {}, 'For next year'),
      pairs(tips.map((t) => h('li', {}, h('strong', {}, t.what), why(t.why), t.few && why(`Based on only ${plural(t.few, 'sale')}, so take it lightly.`)))),
      tips.length > 0 && hint('These ideas come only from your own sales and costs. You know your garden and customers best.'),
      Library.printButton('Print the year summary', () => [h('section', {}, h('h1', {}, `Selling in ${year}`), h('p', { className: 'year' }, `Made ${longDay(today())}`),
        table(['Year total', 'Amount'], sums),
        h('h3', {}, 'Products'), m.products.length ? table(['Product', 'Sold', 'Sales', 'Costs', 'Profit'], m.products.map((r) => [`${r.name}${r.known ? '' : ' *'}`, many(r.units, r.unit), money(r.revenue), money(r.make + r.grow), gain(r.profit)])) : h('p', {}, 'Nothing delivered.'),
        m.products.some((r) => !r.known) && h('p', {}, '* Growing cost is not counted, because something is missing.'),
        h('h3', {}, 'Crop costs'), m.crops ? table(['Crop', 'Seeds', 'Soil', 'Water', 'Labor', 'Other', 'Total'], doc.costs.filter((c) => c.year === year).map((c) => [c.type, money(c.seeds), money(c.soil), money(c.water), money(labor(c.hours, c.rate)), money(c.other), money(costTotal(c))])) : h('p', {}, 'No crop costs.'))]),
    ], backTo(previous));
  });

  const showMonths = screen(async (previous) => {
    const doc = await load();
    const year = thisYear() - 1;
    const rows = new Map();
    for (const s of doc.sales.filter((x) => x.delivered && yearOf(x.delivered) === year)) {
      const key = s.productId || s.name;
      const r = rows.get(key) || rows.set(key, { name: byId(doc.products, s.productId)?.name || s.name, unit: s.unit, months: Array(12).fill(0) }).get(key);
      r.months[Number(s.delivered.slice(5, 7)) - 1] += s.amount;
    }
    openSheet('Last year by month', [
      h('p', { className: 'notice' }, `These are your real sales from ${year}. They are last year’s numbers, not a prediction.`),
      [...rows.values()].sort((a, b) => a.name.localeCompare(b.name)).map((r) => h('div', { className: 'entry' }, h('div', { className: 'entry-top' }, h('strong', {}, r.name)),
        facts([...r.months.map((n, i) => [MONTHS[i], n > 0 && many(two(n), r.unit)]), ['Whole year', many(two(r.months.reduce((a, b) => a + b, 0)), r.unit)]]))),
      !rows.size && h('p', { className: 'empty' }, `No sales were delivered in ${year}.`),
    ], backTo(previous));
  });

  /* ---------- Goals ---------- */
  const showGoals = screen(async (previous, year = thisYear()) => {
    const doc = await load();
    const { harvests } = await around();
    const again = () => showGoals(previous, year);
    const goals = doc.goals.filter((g) => g.year === year && byId(doc.products, g.productId)).map((g) => ({ ...g, product: byId(doc.products, g.productId) }));
    const crops = new Map();
    goals.forEach(({ product: p, units }) => { if (p.type && p.perUnit) crops.set(p.type, (crops.get(p.type) || 0) + units * p.perUnit); });
    const sold = (id) => two(doc.sales.filter((s) => s.productId === id && s.delivered && yearOf(s.delivered) === year).reduce((sum, s) => sum + s.amount, 0));
    openSheet('Goals for the year', [
      yearBox([thisYear(), thisYear() + 1, ...doc.goals.map((g) => g.year)], year, (y) => showGoals(previous, y)),
      pairs(goals.map(({ product: p, units }) => h('li', {}, h('strong', {}, p.name), h('span', {}, `${tidy(sold(p.id))} of ${many(units, p.unit)} sold`),
        p.type && why(p.perUnit ? `Takes ${many(two(units * p.perUnit), 'pounds')} of ${p.type}.` : 'Add the pounds in each one on the product page to see how much to grow.')))),
      !goals.length && hint(doc.products.length ? `No goals for ${year} yet.` : 'Add a product first, then set a goal for it here.'),
      crops.size > 0 && h('h3', {}, 'Pounds to grow'),
      pairs([...crops].sort().map(([type, pounds]) => h('li', {}, h('strong', {}, type), h('span', {}, many(two(pounds), 'pounds')), why(`${many(poundsPicked(harvests, type, year), 'pounds')} picked so far in ${year}.`)))),
      crops.size > 0 && hint('An estimate: the number to sell times the pounds in each one. Grow extra for what spoils and what you eat.'),
      doc.products.length > 0 && button(`Set goals for ${year}`, () => showGoalForm(year, again), 'wide'),
    ], backTo(previous));
  });

  const showGoalForm = screen(async (year, previous) => {
    const doc = await load();
    const boxes = [...doc.products].sort((a, b) => a.name.localeCompare(b.name)).map((p) => [p, sizeBox(doc.goals.find((g) => g.year === year && g.productId === p.id)?.units)]);
    formSheet(`Goals for ${year}`, [h('p', {}, 'How many of each do you want to sell? Leave the rest blank.'), ...boxes.map(([p, el]) => field(`${p.name} (${p.unit})`, el))], { back: previous,
      save: (d) => { d.goals = [...d.goals.filter((g) => g.year !== year), ...boxes.filter(([, el]) => Number(el.value) > 0).map(([p, el]) => ({ year, productId: p.id, units: two(Number(el.value)) }))]; } });
  });

  /* ---------- Record keeping ---------- */
  const showLogs = screen(async (previous) => {
    const doc = await load();
    const again = () => showLogs(previous);
    openSheet('Record keeping', [
      button('Add a record', () => showLog(null, again), 'wide'),
      pairs(newest(doc.logs).map((l) => h('li', {}, button(LOGS[l.kind], () => showLog(l, again), 'plain link'), h('span', {}, longDay(l.date)), why([l.what, l.result, l.notes].filter(Boolean).join('. '))))),
      !doc.logs.length && h('p', { className: 'empty' }, 'No records yet. Write down cleaning, water tests, temperatures and labels you checked.'),
      h('h3', {}, 'Rules for selling'),
      h('p', {}, 'Rules vary by state, by product and by where you sell, and they change. This list does not tell you which records you must keep. Check with the offices below before you sell.'), ruleLinks(),
    ], backTo(previous));
  });

  function showLog(old, previous) {
    const id = old?.id ?? crypto.randomUUID();
    const kind = choose(Object.entries(LOGS), old?.kind ?? 'clean');
    const date = dayBox(old?.date ?? today(), { required: true, max: today() });
    const what = textBox(old?.what, { required: true, maxLength: 120, placeholder: 'Packing table' });
    const result = textBox(old?.result, { maxLength: 120, placeholder: 'Done, passed, or 38 degrees' });
    const notes = notesBox(old?.notes);
    formSheet(old ? 'Edit record' : 'Add a record', [field('Kind of record', kind), field('Date', date), field('What was it?', what), field('Result', result), field('Notes', notes)], { back: previous, what: 'record',
      check: () => named(what),
      save: (d) => put(d.logs, { id, date: date.value, kind: kind.value, what: what.value.trim(), result: result.value.trim(), notes: notes.value.trim() }),
      remove: old && ((d) => { d.logs = drop(d.logs, id); }) });
  }

  /* ---------- Share what's for sale ---------- */
  /* Only what is marked for sale and not already promised to an order. */
  function saleText(doc) {
    const items = doc.products.filter((p) => p.sale).map((p) => ({ ...p, free: two(p.stock - waitingFor(doc, p.id)) })).filter((p) => p.free > 0).sort((a, b) => a.name.localeCompare(b.name));
    return items.length ? ['For sale now', ...items.map((p) => `${p.name}: ${money(p.price)} a ${one(p.unit)}, ${many(p.free, p.unit)} available`)].join('\n') : '';
  }
  const showShare = screen(async (previous) => {
    const words = saleText(await load());
    openSheet('What’s for sale', words ? [
      hint('Send this list, or paste it on your website. Anything already promised to an order is left out.'),
      h('p', { className: 'notice lines' }, words),
      button('Share this list', async () => {
        try {
          if (navigator.share) await navigator.share({ text: words }); else { await navigator.clipboard.writeText(words); toast('List copied.'); }
        } catch (err) { if (err.name !== 'AbortError') fail('The list could not be shared.')(err); }
      }, 'wide'),
    ] : [h('p', { className: 'empty' }, 'Nothing to share yet. Mark a product “For sale now” and give it some stock.')], backTo(previous));
  });

  /* ---------- Reminders for the Today screen ---------- */
  async function due(now) {
    try {
      const doc = await load();
      const at = iso(now);
      const soon = addDays(now, DUE);
      const late = addDays(now, -UNPAID);
      const what = (s) => `${many(s.amount, s.unit)} of ${s.name}`;
      return [
        ...doc.sales.filter((s) => s.status === 'ordered' && s.due && s.due <= soon).sort((a, b) => a.due.localeCompare(b.due))
          .map((s) => ({ text: `Order for ${s.customer}: ${what(s)}, ${s.due < at ? 'was needed' : 'needed'} ${s.due === at ? 'today' : longDay(s.due)}` })),
        ...doc.sales.filter((s) => s.status === 'delivered' && s.delivered <= late).sort((a, b) => a.delivered.localeCompare(b.delivered))
          .map((s) => ({ text: `${s.customer} still owes ${money(saleTotal(s))} for ${what(s)}, delivered ${longDay(s.delivered)}` })),
      ];
    } catch (err) { console.error(err); return []; }
  }

  return { show: () => show(), clean, due };
})();
