/* Month by month, and the photo album. Both are worked out from the garden map, the
   plans, the calendar and the journal. Nothing here is saved or changed. */
const Months = (() => {
  const FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  /* How a bed or a crop stands in a month. The map shape changes too, but the words always say it. */
  const STATE = {
    pick: 'Ready to pick', bloom: 'In bloom', fresh: 'Just planted', grow: 'Growing', done: 'Finished', empty: 'Empty and ready', undated: 'No dates known',
  };
  const NEW_DAYS = 21; // a crop counts as just planted for three weeks
  const TALLER = 12;   // inches of extra height worth a warning
  const NO_BED = { id: '', name: 'Not in a bed', kind: 'none' };

  /* ---------- Small helpers ---------- */
  const button = (label, onclick, className = 'second wide', more = {}) => h('button', { type: 'button', className, onclick, ...more }, label);
  const hint = (words) => h('p', { className: 'hint' }, words);
  const screen = (open) => async (...args) => {
    try { await open(...args); } catch (err) { fail('That could not be opened. Try again.')(err); }
  };
  const backTo = (previous) => ({ closeLabel: 'Back', leave: async () => { previous(); return false; } });
  function svg(tag, props, ...kids) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(props).forEach(([k, v]) => el.setAttribute(k, v));
    el.append(...kids);
    return el;
  }
  const midnight = () => new Date(new Date().setHours(0, 0, 0, 0));
  const plants = (n) => `${n} ${n === 1 ? 'plant' : 'plants'}`;
  const on = (d, year) => `${shortDay(d)}${d.getFullYear() === year ? '' : `, ${d.getFullYear()}`}`;
  const isFlower = (c) => categoryOf(c.seed) === 'Flower';

  /* ---------- When each crop is in the ground ---------- */
  /* Dates you checked off come first, then the calendar. A seed that was used up or
     deleted is no longer on the calendar, so its dates come from the planting guide. */
  function timing(entry, bed, year, jobs) {
    const seed = seeds.find((s) => s.id === entry.seedId) || { id: entry.seedId, name: entry.name, type: entry.type, months: [] };
    const c = { entry, bed, year, seed, name: seed.name, round: entry.round, count: entry.plants, plant: null, end: null, pick: null };
    const key = entry.round === 2 ? `out2|${bed.id}` : 'out';
    if (Today.markOf({ seed, year, k: key }) === 'skip') return { ...c, skipped: true };
    const planted = Today.doneOn(seed.id, year, key);
    const mine = jobs.filter((j) => j.seed.id === seed.id);
    let from; let to;
    if (entry.round === 2) {
      [from, to] = [new Date(entry.from), new Date(entry.to)];
      if (Number.isNaN(+from) || Number.isNaN(+to)) ({ from, to } = Guide.second(seed, year).find((j) => j.k === 'out2') || {});
    } else {
      const month = seed.months?.length ? Math.min(...seed.months) - 1 : null;
      ({ from, to } = mine.find((j) => j.k === 'out') || Guide.jobs(seed, year).find((j) => j.k === 'out')
        || (month === null ? {} : { from: new Date(year, month, 1), to: new Date(year, month + 1, 0) }));
    }
    const plant = planted || from;
    if (!plant) return c;
    const days = harvestDays(seed);
    const usual = pickDates(seed, plant, planted || to);
    let pick = (entry.round === 1 && mine.find((j) => j.k === 'pick')) || usual;
    const frost = Guide.day(year, Guide.fallFrost(), 0);
    const spring = plant < frost; // planted before the fall frost, so that frost matters to it
    let end = pick ? pick.to : spring ? frost : new Date(year, 11, 31);
    if (Planner.CROPS[entry.type]?.stays && spring && frost > end) end = frost;
    let cold = false;
    if ((seed.hardy || Plants.find(seed)?.hardy) === 'No' && spring && end > frost) {
      end = frost;
      if (pick?.from >= frost) { pick = null; cold = true; }
    }
    return { ...c, plant, planted: Boolean(planted), end, cold, pick: pick && { from: pick.from, to: end } };
  }

  /* Everything in the ground in a year, bed by bed: that year's plan, what stayed over the
     winter from the plan before (garlic does), and planted seeds that are in no bed. */
  function cropsFor(garden, year) {
    const made = (y) => {
      const jobs = yearJobs(y);
      const plan = garden?.plans?.[y] || {};
      const listed = (garden?.beds || []).filter((b) => b.kind === 'bed').flatMap((bed) => (plan[bed.id] || [])
        .filter((e) => Planner.CROPS[e.type]).map((e) => {
          // The garden screen may have counted this year's plants again, so use its number.
          const now = Garden.placesFor(e.seedId, y).find((p) => p.bed.id === bed.id && p.entry.round === e.round);
          return timing(now?.entry || e, bed, y, jobs);
        }));
      const placed = new Set(listed.map((c) => c.seed.id));
      const loose = seeds.filter((s) => !placed.has(s.id) && Today.doneOn(s.id, y, 'out'))
        .map((s) => timing({ seedId: s.id, name: s.name, type: s.type, round: 1 }, NO_BED, y, jobs));
      return [...listed, ...loose];
    };
    const start = new Date(year, 0, 1);
    return [...made(year - 1).filter((c) => c.end >= start && c.plant), ...made(year)];
  }

  function stateOf(c, from, to) {
    if (c.skipped) return 'skipped';
    if (!c.plant) return 'undated';
    if (c.plant > to) return 'later';
    if (c.end < from) return 'done';
    if (c.pick && c.pick.from <= to) return isFlower(c) ? 'bloom' : 'pick';
    return addDays(c.plant, NEW_DAYS - 1) >= from ? 'fresh' : 'grow';
  }
  function bedState(crops, from, to) {
    const all = crops.map((c) => stateOf(c, from, to));
    return ['pick', 'bloom', 'fresh', 'grow', 'undated'].find((s) => all.includes(s)) || (all.includes('done') && !all.includes('later') ? 'done' : 'empty');
  }

  /* One crop in one month, in words. */
  function tell(c, state, year) {
    const ready = c.pick ? `${isFlower(c) ? 'in bloom' : 'ready'} about ${on(c.pick.from, year)}` : c.cold ? 'frost will likely come before it is ready' : 'no picking time is known';
    const set = () => `${c.planted ? 'planted' : 'plant about'} ${on(c.plant, year)}`;
    const picking = () => `${isFlower(c) ? 'in bloom' : 'ready to pick'} about ${on(c.pick.from, year)} to ${on(c.end, year)}`;
    const what = {
      skipped: () => 'you skipped planting this one', undated: () => 'no planting dates are known, so follow the packet',
      later: set, fresh: () => `${set()}, ${ready}`, grow: () => `growing, ${ready}`, done: () => `finished about ${on(c.end, year)}`, pick: picking, bloom: picking,
    }[state]();
    const about = [c.count && plants(c.count), c.round === 2 && 'second round', c.year < year && `from ${c.year}`].filter(Boolean).join(', ');
    return `${c.name}${about ? ` (${about})` : ''}: ${what}.`;
  }

  /* Second rounds that go in before the crop ahead of them is out. */
  const crowds = (crops) => crops.filter((c) => c.round === 2 && c.plant).flatMap((c) => {
    const ahead = crops.find((x) => x.year === c.year && x.round === 1 && x.entry.name === c.entry.after && x.plant);
    return ahead && c.plant < ahead.end ? [{ c, ahead }] : [];
  });

  /* ---------- Open beds and what could go in ---------- */
  /* The open part of a month in a bed: { from, until }. Less than a week isn't worth planting. */
  function gap(crops, from, to) {
    if (crops.some((c) => !c.plant && !c.skipped)) return null;
    const live = crops.filter((c) => c.plant);
    const last = live.filter((c) => c.plant <= to && c.end >= from).reduce((d, c) => (c.end >= d ? addDays(c.end, 1) : d), from);
    if (last > addDays(to, -6)) return null;
    const next = live.filter((c) => c.plant > to).sort((a, b) => a.plant - b.plant)[0];
    return { from: last, until: next?.plant || null };
  }

  /* Seeds you have that suit the bed, the date and the rotation. */
  function ideas(bed, crops, open, to, year, garden) {
    const today = midnight();
    const start = open.from > today ? open.from : today;
    if (start > to) return [];
    const grown = new Set(crops.map((c) => Planner.familyOf(c.entry.type)).filter(Boolean));
    return seeds.filter((s) => {
      const crop = Planner.CROPS[s.type];
      return crop && s.qty > 0 && !s.wish && (bed.sun === 'full' || (bed.sun === 'part' && crop.shade)) && Planner.need(s.type) <= Planner.area(bed) + 1e-6
        && !grown.has(crop.family) && !Planner.lastGrown(crop.family, bed, year, garden.plans || {});
    }).flatMap((s) => {
      const days = harvestDays(s);
      for (const j of [...Guide.jobs(s, year), ...Guide.second(s, year)].filter((x) => x.k.startsWith('out'))) {
        const from = j.from > start ? j.from : start;
        const last = j.to < to ? j.to : to;
        const fits = !open.until || (days && !Planner.CROPS[s.type].stays && addDays(from, days + 14) <= open.until);
        if (from <= last && fits) return [{ s, from, to: last, sow: j.sow, ready: days && addDays(from, days) }];
      }
      return [];
    }).sort((a, b) => a.from - b.from || a.s.name.localeCompare(b.s.name)).slice(0, 6);
  }

  /* ---------- Shade and height ---------- */
  /* Reads "5 to 6 feet", "18 inches", "1 1/2 to 3 feet" or 5'6" as inches: { low, high }, or null. */
  function readHeight(words, climbs = false) {
    const parts = String(words || '').replace(/½/g, ' 1/2').replace(/¼/g, ' 1/4').replace(/¾/g, ' 3/4').split(',').filter((p) => /\d/.test(p));
    const part = (climbs && parts.find((p) => /pole/i.test(p))) || parts[0] || '';
    const found = [...part.matchAll(/(?:(\d+)[ -]+)?(\d+)\/(\d+)|\d+(?:\.\d+)?/g)].map((m) => {
      const after = part.slice(m.index + m[0].length);
      const unit = /^\s*-?(?:(f(?:ee|oo)?t\b|['’′](?!['’′]))|(in(?:ch(?:es)?)?\b|["”″]|''|’’)|(cm\b))/i.exec(after);
      return { n: m[3] ? Number(m[1] || 0) + m[2] / m[3] : Number(m[0]), by: unit && (unit[1] ? 12 : unit[2] ? 1 : 1 / 2.54), at: m.index, end: m.index + m[0].length + (unit ? unit[0].length : 0) };
    });
    const sizes = [];
    found.forEach((x, i) => {
      const by = x.by || found.slice(i).find((y) => y.by)?.by;
      const before = found[i - 1];
      if (!by || !Number.isFinite(x.n)) return;
      if (before?.by === 12 && by === 1 && !part.slice(before.end, x.at).trim()) sizes[sizes.length - 1] += x.n; // 5 feet 6 inches
      else sizes.push(x.n * by);
    });
    return sizes.length && Math.max(...sizes) > 0 ? { low: Math.min(...sizes), high: Math.max(...sizes) } : null;
  }
  const climbs = (s) => /\b(?:pole|runner|climbing|vining)\b/i.test(s.name);
  const heightOf = (s) => readHeight(s.height, climbs(s)) || readHeight(Plants.find(s)?.height, climbs(s));
  const middle = (size) => (size.low + size.high) / 2;
  function sizeWords({ low, high }) {
    const feet = high >= 24;
    const say = (n) => String(feet ? Math.round(n / 6) / 2 : Math.round(n));
    return `${say(low) === say(high) ? say(low) : `${say(low)} to ${say(high)}`} ${feet ? 'feet' : 'inches'}`;
  }

  /* The bed drawing puts the first crop on the north side and each later one further south.
     A second round takes over the strip of the crop before it. */
  function inOrder(crops) {
    const first = crops.filter((c) => c.round === 1);
    return crops.filter((c) => !c.skipped).map((c) => {
      const row = c.round === 1 ? first.indexOf(c) : first.findIndex((x) => x.entry.name === c.entry.after);
      return { c, row: row < 0 ? first.length : row, size: heightOf(c.seed) };
    }).sort((a, b) => a.row - b.row || a.c.round - b.c.round);
  }
  const together = (a, b) => !a.plant || !b.plant || (a.plant <= b.end && b.plant <= a.end);
  const shading = (order) => order.flatMap((north) => order.filter((south) => south.row > north.row && north.size && south.size
    && middle(south.size) - middle(north.size) >= TALLER && together(north.c, south.c)).map((south) => ({ north, south })));

  function shadePart(bed, crops) {
    const order = inOrder(crops);
    if (!order.length) return [hint('Nothing is planned in this bed for this year.')];
    const unknown = order.filter((x) => !x.size).map((x) => x.c.name);
    const warnings = shading(order);
    const bush = order.some((x) => x.c.entry.type === 'Bean' && !climbs(x.c.seed) && !readHeight(x.c.seed.height) && !/\bbush\b/i.test(x.c.name));
    return [
      ...warnings.map(({ north, south }) => h('p', { className: 'notice' },
        `${south.c.name} (usually ${sizeWords(south.size)}) is on the south side of ${north.c.name} (usually ${sizeWords(north.size)}), so it will likely shade it. ${Planner.CROPS[north.c.entry.type].shade
          ? `${north.c.name} copes with some shade, so this can be fine. For full sun, trade their places.` : `When you plant, put ${south.c.name} on the north side instead.`}`)),
      !warnings.length && order.some((x) => x.size) && h('p', {}, 'No tall plant was found on the south side of a much shorter one.'),
      h('p', { className: 'compass' }, `North side (${bed.north === 'short' ? 'a short end' : 'a long side'} of the bed)`),
      h('ul', { className: 'pairs' }, order.map((x) => h('li', {}, h('strong', {}, x.c.name),
        h('span', { className: 'proof' }, x.size ? sizeWords(x.size) : 'height not known'),
        x.c.round === 2 && h('span', { className: 'why' }, `Second round, in the place of ${x.c.entry.after || 'the first crop'}`)))),
      h('p', { className: 'compass' }, 'South side'),
      hint('Shade falls to the north. Heights come from your packet, or from growing guides if the packet has none, so they are estimates.'),
      bush && hint('Beans are counted as bush beans. If yours is a pole bean, type its height under Edit seed.'),
      unknown.length > 0 && hint(`Not checked: ${[...new Set(unknown)].join(', ')}. Add the full-grown height under Edit seed.`),
    ];
  }

  /* ---------- Map ---------- */
  /* Returns the map and a way to change what it says without loading the picture again. */
  function drawMap(garden, describe) {
    const layer = svg('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    const labels = h('div', { className: 'labels' });
    const url = URL.createObjectURL(garden.photo);
    const img = h('img', { src: url, alt: 'Your garden from above' });
    for (const type of ['load', 'error']) img.addEventListener(type, () => URL.revokeObjectURL(url), { once: true });
    const board = h('div', { className: 'board' }, img, layer, labels);
    const map = h('div', { className: 'map' }, board);
    let zoom = 1;
    const SHAPE = { pick: ['trace', 1], bloom: ['trace', 1], fresh: ['bed', 0.5], grow: ['bed', 1], done: ['other', 1], empty: ['bed', 0], undated: ['bed', 0] };
    const draw = () => {
      layer.replaceChildren();
      labels.replaceChildren(...garden.beds.map((bed) => {
        const { state, crops, tap } = describe(bed);
        const [look, fill] = SHAPE[state] || ['other', 1];
        layer.append(svg('polygon', { points: bed.points.map((p) => `${p[0] * 100},${p[1] * 100}`).join(' '), class: look, 'fill-opacity': fill }));
        const tag = h(tap ? 'button' : 'span', { className: `tag ${bed.kind}`, ...(tap ? { type: 'button', onclick: tap } : {}) },
          h('b', {}, bed.name), state && h('span', {}, STATE[state]), zoom > 1 && crops.length > 0 && h('span', {}, crops.join(', ')));
        const at = (i) => `${(bed.points.reduce((sum, p) => sum + p[i], 0) / bed.points.length) * 100}%`;
        tag.style.left = at(0); tag.style.top = at(1);
        return tag;
      }));
    };
    const bigger = button('Zoom in', () => {
      const spot = [(map.scrollLeft + map.clientWidth / 2) / map.scrollWidth, (map.scrollTop + map.clientHeight / 2) / map.scrollHeight];
      zoom = zoom === 4 ? 1 : zoom * 2;
      board.style.width = `${zoom * 100}%`;
      bigger.textContent = zoom === 4 ? 'Zoom out' : 'Zoom in';
      draw();
      map.scrollLeft = spot[0] * map.scrollWidth - map.clientWidth / 2;
      map.scrollTop = spot[1] * map.scrollHeight - map.clientHeight / 2;
    }, 'second small');
    return { parts: [map, h('div', { className: 'row' }, bigger)], draw };
  }

  /* ---------- Year strips ---------- */
  const inWords = (c, year) => (c.skipped ? `${c.name}: skipped.` : !c.plant ? `${c.name}: no planting dates known.`
    : `${c.name}${c.round === 2 ? ', second round' : ''}: in the ground ${c.planted ? 'from' : 'from about'} ${on(c.plant, year)} to about ${on(c.end, year)}${c.pick ? `, ${isFlower(c) ? 'in bloom' : 'picking'} from about ${on(c.pick.from, year)}` : ''}.`);

  /* Twelve months across. Each crop has its name, then a pale bar for growing and a solid one for picking. */
  function strip(bed, crops, year, month) {
    const shown = crops.filter((c) => c.plant);
    if (!shown.length) return [];
    const [width, top, row] = [342, 24, 42];
    const height = top + shown.length * row + 4;
    const begin = new Date(year, 0, 1);
    const length = new Date(year + 1, 0, 1) - begin;
    const x = (d) => Math.min(width, Math.max(0, ((d - begin) / length) * width));
    const bar = (from, to, y, more) => svg('rect', { x: x(from), y, width: Math.max(3, x(addDays(to, 1)) - x(from)), height: 12, fill: 'currentColor', ...more });
    return [svg('svg', { viewBox: `0 0 ${width} ${height}`, width: '100%', role: 'img', 'aria-label': `${bed.name}, ${year}. ${crops.map((c) => inWords(c, year)).join(' ')}` },
      svg('rect', { x: x(new Date(year, month, 1)), y: 0, width: width / 12, height, fill: 'currentColor', 'fill-opacity': 0.1 }),
      ...FULL.map((m, i) => svg('text', { x: (x(new Date(year, i, 1)) + x(new Date(year, i + 1, 1))) / 2, y: 16, 'text-anchor': 'middle', 'font-size': 15, fill: 'currentColor', 'font-weight': i === month ? 700 : 400 }, m[0])),
      ...shown.flatMap((c, i) => {
        const y = top + i * row;
        const label = `${c.name}${c.round === 2 ? ' (second)' : ''}`;
        return [
          svg('text', { x: 0, y: y + 16, 'font-size': 15, fill: 'currentColor' }, label.length > 40 ? `${label.slice(0, 39)}…` : label),
          bar(c.plant, c.end, y + 22, { 'fill-opacity': 0.3 }),
          ...(c.pick ? [bar(c.pick.from, c.pick.to, y + 22)] : []).filter(() => c.pick.from.getFullYear() <= year),
        ];
      }))];
  }

  /* ---------- Month by month ---------- */
  const show = screen(async (asked) => {
    const garden = await Store.getGarden();
    const beds = (garden?.beds || []).filter((b) => b.kind === 'bed');
    const now = new Date();
    const planned = Object.keys(garden?.plans || {}).filter((y) => Object.values(garden.plans[y]).some((l) => l?.length)).map(Number);
    const years = [...new Set([...planned, now.getFullYear(), Guide.season()])].sort((a, b) => b - a);
    let year = years.includes(Number(asked)) ? Number(asked)
      : planned.includes(now.getFullYear()) || !planned.includes(Guide.season()) ? now.getFullYear() : Guide.season();
    let month = year === now.getFullYear() ? now.getMonth() : 0;
    let crops = [];
    const inBed = (bed) => crops.filter((c) => c.bed.id === bed.id);
    const span = () => [new Date(year, month, 1), new Date(year, month + 1, 0)];

    const chips = h('div', { className: 'months', role: 'group', 'aria-label': 'Month' }, MONTHS.map((m, i) => h('button', {
      type: 'button', className: 'chip', 'aria-label': FULL[i], onclick: () => { month = i; draw(); },
    }, m)));
    const heading = h('h3', { 'aria-live': 'polite' });
    const list = h('div', {});
    const strips = h('div', {});
    const shade = h('div', { role: 'status' });
    const rows = new Map(); // each bed's line in the list, so a tap on the map can go to it
    const map = garden?.photo && beds.length ? drawMap(garden, (bed) => (bed.kind === 'bed' ? {
      state: bedState(inBed(bed), ...span()),
      crops: inBed(bed).filter((c) => ['pick', 'bloom', 'fresh', 'grow'].includes(stateOf(c, ...span()))).map((c) => c.name),
      tap: () => rows.get(bed.id)?.scrollIntoView({ block: 'center' }),
    } : { crops: [] })) : null;

    const whichYear = h('select', {}, years.map((y) => h('option', { value: y }, String(y))));
    whichYear.value = String(year);
    whichYear.addEventListener('change', () => { year = Number(whichYear.value); crops = cropsFor(garden, year); draw(); });
    const whichBed = h('select', {}, beds.map((b) => h('option', { value: b.id }, b.name)));
    const drawShade = () => {
      const bed = beds.find((b) => b.id === whichBed.value);
      if (bed) shade.replaceChildren(...shadePart(bed, inBed(bed)).filter(Boolean));
    };
    whichBed.addEventListener('change', drawShade);

    function bedRow(bed) {
      const mine = inBed(bed);
      const [from, to] = span();
      const el = h('li', {}, h('strong', {}, bed.name),
        bed.id && h('span', { className: 'proof' }, STATE[bedState(mine, from, to)]),
        mine.map((c) => h('span', { className: 'why' }, tell(c, stateOf(c, from, to), year))),
        !mine.length && h('span', { className: 'why' }, 'Nothing planned.'),
        crowds(mine).filter(({ c, ahead }) => c.plant <= to && ahead.end >= from).map(({ c, ahead }) => h('span', { className: 'have' }, `${c.name} goes in before ${ahead.name} is finished, so check there is room.`)));
      rows.set(bed.id, el);
      return el;
    }
    function openBeds() {
      const [from, to] = span();
      const past = to < midnight();
      const free = beds.map((bed) => ({ bed, open: gap(inBed(bed), from, to) })).filter((x) => x.open);
      if (!free.length) return [hint('No bed is open this month.')];
      return [
        h('ul', { className: 'pairs' }, free.map(({ bed, open }) => {
          const next = ideas(bed, inBed(bed), open, to, year, garden);
          return h('li', {}, h('strong', {}, bed.name),
            h('span', { className: 'proof' }, `${open.from > from ? `open from about ${shortDay(open.from)}` : 'open all month'}${open.until ? `, until about ${on(open.until, year)}` : ''}`),
            next.map((x) => h('span', { className: 'why' }, `${x.s.name}: ${x.sow ? 'sow' : 'set out young plants'} ${+x.from === +x.to ? shortDay(x.from) : `${shortDay(x.from)} to ${shortDay(x.to)}`}${x.ready ? `, ready about ${on(x.ready, year)}` : ''}.`)),
            !next.length && !past && h('span', { className: 'why' }, bed.sun === 'shade' ? 'This bed is mostly shade, so nothing is suggested.' : 'None of your seeds fit this bed and month. It can rest.'));
        })),
        !past && hint(`Only seeds you have are listed, and only if they suit the bed’s sun and their plant family has not grown there in the last ${Planner.ROTATE} years.`),
      ];
    }
    function draw() {
      const loose = crops.some((c) => c.bed === NO_BED) ? [NO_BED] : [];
      const all = [...beds, ...loose];
      [...chips.children].forEach((el, i) => el.setAttribute('aria-pressed', String(i === month)));
      heading.textContent = `${FULL[month]} ${year}`;
      map?.draw();
      list.replaceChildren(...[
        !planned.includes(year) && beds.length > 0 && h('p', { className: 'notice' }, `There is no plan for ${year} yet. Open My garden to make one.`),
        all.length > 0 && h('ul', { className: 'pairs' }, all.map(bedRow)),
        ...(beds.length ? [h('h3', {}, 'Open beds'), ...openBeds()] : []),
      ].flat().filter(Boolean));
      const charts = all.map((bed) => ({ bed, mine: inBed(bed) })).filter((x) => x.mine.length);
      strips.replaceChildren(...(charts.length ? [
        h('h3', {}, `All of ${year}`), hint('The pale bar is when a crop is in the ground. The solid part is when to pick it, or when it blooms. The shaded month is the one you chose.'),
        ...charts.map(({ bed, mine }) => h('div', { className: 'entry' }, h('strong', {}, bed.name), strip(bed, mine, year, month),
          h('details', {}, h('summary', {}, 'Read it in words'), mine.map((c) => h('p', {}, inWords(c, year)))))),
      ] : []));
      drawShade();
    }
    crops = cropsFor(garden, year);
    draw();

    const printed = () => [h('section', {}, h('h1', {}, 'Beds through the year'), h('p', { className: 'year' }, String(year)),
      h('table', {}, h('thead', {}, h('tr', {}, ['Bed', 'Crop', 'In the ground', 'Pick or bloom'].map((x) => h('th', {}, x)))),
        h('tbody', {}, crops.map((c) => h('tr', {}, [c.bed.name, `${c.name}${c.round === 2 ? ' (second round)' : ''}`,
          c.skipped ? 'Skipped' : c.plant ? `${on(c.plant, year)} to ${on(c.end, year)}` : 'No dates known',
          c.pick ? `${on(c.pick.from, year)} to ${on(c.pick.to, year)}` : ''].map((x) => h('td', {}, x)))))),
      h('p', {}, 'Dates you did not check off are estimates.'))];
    openSheet('Month by month', [
      !garden && h('p', { className: 'notice' }, 'Add a picture of your garden and label the beds. Then this page can show what each bed holds every month.'),
      garden && !beds.length && h('p', { className: 'notice' }, 'No growing beds are labeled yet. Add them on the garden map.'),
      !(beds.length && planned.length) && button('Open My garden', () => Garden.show(), 'wide'),
      ...(beds.length || crops.length ? [
        field('Year', whichYear), h('div', { className: 'field' }, chips), heading, ...(map ? map.parts : []), list,
        hint('Dates you checked off on the Today screen are used first. The rest are estimates from your frost dates and the days to harvest.'),
        strips,
      ] : []),
      ...(beds.length ? [h('h3', {}, 'Shade and height'), field('Bed', whichBed), shade] : []),
      crops.length > 0 && Library.printButton('Print this year', printed),
      button('Photo album', () => photos(() => show(year))),
    ]);
  });

  /* ---------- Photo album ---------- */
  const PAGE = 24;     // photos added at a time
  const SMALL = 480;   // pixels on the long side of the little copies
  const EACH = 2500;   // milliseconds on each photo while playing
  const when = (p) => (p.date ? longDay(p.date) : 'No date saved');
  const newest = (a, b) => b.date.localeCompare(a.date) || a.key.localeCompare(b.key); // no date goes last
  const oldest = (a, b) => a.date.localeCompare(b.date) || a.key.localeCompare(b.key);

  /* Every photo: { key, blob, seedId, name, date, note, beds }. Packet photos have no date. */
  async function gather() {
    const garden = await Store.getGarden();
    const years = new Map();
    const bedsOn = (seedId, date) => {
      const year = Number(date.slice(0, 4));
      if (!years.has(year)) years.set(year, cropsFor(garden, year));
      const mine = years.get(year).filter((c) => c.seed.id === seedId && c.bed !== NO_BED);
      const day = new Date(`${date}T00:00`);
      const then = mine.filter((c) => c.plant <= day && c.end >= day && c.plant);
      return [...new Set((then.length ? then : mine).map((c) => c.bed.name))];
    };
    const [entries, packets] = await Promise.all([Store.allEntries(), Promise.all(seeds.map((s) => Store.photosFor(s.id)))]);
    const nameOf = (id) => seeds.find((s) => s.id === id)?.name || 'A seed you deleted';
    return [
      ...entries.flatMap((e) => (e.photos || []).map((blob, i) => ({ key: `${e.id}:${String(i).padStart(3, '0')}`, blob, seedId: e.seedId, name: nameOf(e.seedId), date: e.date || '',
        note: [e.notes, e.harvest && `Harvest: ${e.harvest}`].filter(Boolean).join('\n'), beds: e.date ? bedsOn(e.seedId, e.date) : [] }))),
      ...packets.flat().map((p) => ({ key: p.id, blob: p.blob, seedId: p.seedId, name: nameOf(p.seedId), date: '', note: seeds.find((s) => s.id === p.seedId)?.notes || '', beds: [] })),
    ].sort(newest);
  }

  const GROUPED = {
    plant: { label: 'By plant', of: (p) => [[p.seedId, p.name]] },
    year: { label: 'By year', of: (p) => [[p.date.slice(0, 4), p.date.slice(0, 4) || 'No date saved']] },
    bed: { label: 'By bed', of: (p) => (p.beds.length ? p.beds.map((b) => [b, b]) : [['', 'No bed known']]) },
  };
  /* Groups keep the order their newest photo gives them. A leftover group goes last. */
  function group(items, how) {
    const groups = new Map();
    for (const p of items) for (const [key, label] of GROUPED[how].of(p)) groups.set(key, { key, label, items: [...(groups.get(key)?.items || []), p] });
    return [...groups.values()].sort((a, b) => !a.key - !b.key);
  }

  const photos = screen(async (previous = null) => {
    const view = { items: await gather(), how: 'plant', words: '', shown: PAGE, chosen: null, small: new Map(), at: 0 };
    album(view, previous);
  });

  function album(view, previous) {
    const urls = [];
    const again = () => album(view, previous);
    const go = (open) => () => { view.at = sheet.scrollTop; open(); };
    let round = 0; // goes up on every redraw, so old work stops
    const area = h('div', {});
    const status = h('div', { role: 'status' });
    const search = h('input', { type: 'search', value: view.words, autocomplete: 'off', placeholder: 'Search names and notes', 'aria-label': 'Search photos' });
    const chips = h('div', { className: 'chips wrap', role: 'group', 'aria-label': 'Group photos' }, Object.entries(GROUPED).map(([how, g]) => button(g.label, () => {
      Object.assign(view, { how, shown: PAGE }); draw();
    }, 'chip', { 'aria-pressed': 'false' })));
    search.addEventListener('input', () => { Object.assign(view, { words: search.value, shown: PAGE }); draw(); });

    /* Makes little copies one at a time, so a big album never opens every photo at once. */
    async function load(tiles, mine) {
      for (const { p, img } of tiles) {
        if (mine !== round) return;
        try {
          if (!view.small.has(p.key)) view.small.set(p.key, await Store.shrink(p.blob, SMALL));
          if (mine !== round) return;
          const url = URL.createObjectURL(view.small.get(p.key));
          urls.push(url);
          img.src = url;
        } catch (err) { console.warn(err); img.alt = `${p.name}: this photo could not be opened`; }
      }
    }
    const release = () => { round += 1; urls.splice(0).forEach((u) => URL.revokeObjectURL(u)); };

    function choose(p) {
      view.chosen = view.chosen.includes(p) ? view.chosen.filter((x) => x !== p) : [...view.chosen, p];
      if (view.chosen.length === 2) { const pair = view.chosen; view.chosen = null; go(() => compare(pair, again))(); } else draw();
    }
    function tile(p) {
      const picked = view.chosen?.includes(p);
      const tap = () => (view.chosen ? choose(p) : go(() => large(p, view, again))());
      const img = h('img', { alt: `${p.name}, ${when(p)}`, role: 'button', tabIndex: 0, onclick: tap, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } } });
      if (view.chosen) img.setAttribute('aria-pressed', String(picked));
      return { p, img, el: h('figure', {}, img, h('figcaption', {}, picked && h('strong', {}, '✓ Chosen. '), h('span', {}, p.name), h('br'), when(p))) };
    }
    function draw() {
      release();
      [...chips.children].forEach((el, i) => el.setAttribute('aria-pressed', String(Object.keys(GROUPED)[i] === view.how)));
      const words = view.words.toLowerCase().split(/\s+/).filter(Boolean);
      const found = view.items.filter((p) => { const hay = `${p.name} ${p.note}`.toLowerCase(); return words.every((w) => hay.includes(w)); });
      const groups = group(found, view.how);
      const total = groups.reduce((sum, g) => sum + g.items.length, 0);
      const tiles = [];
      const parts = [];
      for (const g of groups) {
        const some = g.items.slice(0, Math.max(0, view.shown - tiles.length)).map(tile);
        if (!some.length) break;
        tiles.push(...some);
        parts.push(h('h3', {}, `${g.label} (${g.items.length})`),
          view.how === 'plant' && g.items.length > 1 && !view.chosen && button(`Play ${g.label}`, go(() => play(g.label, [...g.items].sort(oldest), again)), 'second small'),
          h('div', { className: 'examples' }, some.map((t) => t.el)));
      }
      status.replaceChildren(...[
        view.chosen && h('p', { className: 'notice' }, view.chosen.length ? 'Now tap the second photo.' : 'Tap the first photo, then the second.'),
        view.items.length > 1 && (view.chosen ? button('Stop choosing', () => { view.chosen = null; draw(); }) : button('Then and now', () => { view.chosen = []; draw(); })),
        words.length > 0 && hint(`${found.length} ${found.length === 1 ? 'photo' : 'photos'} found`),
      ].filter(Boolean));
      area.replaceChildren(...[...parts,
        total > tiles.length && button(`Show ${Math.min(PAGE, total - tiles.length)} more`, () => { view.shown += PAGE; draw(); }),
        !found.length && h('p', { className: 'empty' }, view.items.length ? 'No photos match.' : 'No photos yet. Open a seed and tap Add to journal to take one.'),
        view.how === 'bed' && found.length > 0 && hint('The bed comes from that year’s plan. A plant that was in two beds shows under both.'),
      ].filter(Boolean));
      load(tiles, round);
    }
    draw();
    openSheet('Photo album', [view.items.length > 0 && search, view.items.length > 0 && chips, status, area],
      { ...(previous ? backTo(previous) : {}), cleanup: release });
    sheet.scrollTop = view.at;
  }

  /* A full-size photo. Its link is let go when the screen closes. */
  function full(p, urls) {
    const url = URL.createObjectURL(p.blob);
    urls.push(url);
    const img = h('img', { src: url, alt: `${p.name}, ${when(p)}` });
    img.addEventListener('error', () => { img.alt = 'This photo could not be opened'; });
    return img;
  }
  const letGo = (urls) => () => urls.forEach((u) => URL.revokeObjectURL(u));

  function large(p, view, back) {
    const urls = [];
    openSheet(p.name, [
      h('div', { className: 'board' }, full(p, urls)),
      h('h3', {}, when(p)),
      p.beds.length > 0 && h('p', {}, `In ${p.beds.join(' and ')}`),
      p.note ? h('p', { className: 'lines' }, p.note) : hint('No note with this photo.'),
      seeds.some((s) => s.id === p.seedId) && button(`Open ${p.name}`, () => showSeed(p.seedId), 'wide'),
      view.items.length > 1 && button('Compare with another photo', () => { view.chosen = [p]; back(); }),
    ], { ...backTo(back), cleanup: letGo(urls) });
  }

  function compare(pair, back) {
    const urls = [];
    openSheet('Then and now', [
      h('div', { className: 'examples' }, [...pair].sort(oldest).map((p) => {
        const img = full(p, urls);
        img.style.height = 'auto';
        return h('figure', {}, img, h('figcaption', {}, h('strong', {}, when(p)), h('br'), p.name));
      })),
      pair.every((p) => p.date) && pair[0].date !== pair[1].date && h('p', {}, `${Math.abs(Math.round((new Date(pair[0].date) - new Date(pair[1].date)) / 86400000)).toLocaleString('en-US')} days apart`),
    ], { ...backTo(back), cleanup: letGo(urls) });
  }

  /* One plant's photos, oldest first. If the phone is set to reduce motion it waits for a tap. */
  function play(name, items, back) {
    let i = 0;
    let timer = null;
    let url = null;
    let going = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const img = h('img', {});
    const words = h('p', { className: 'compass' });
    const note = h('p', { className: 'lines' });
    const toggle = button('Pause', () => {
      going = !going;
      if (going && i === items.length - 1) { i = 0; draw(); }
      wait();
    }, '');
    const step = (by) => () => { going = false; i += by; draw(); wait(); };
    const earlier = button('Earlier', step(-1), 'second');
    const later = button('Later', step(1), 'second');
    function wait() {
      clearTimeout(timer);
      if (i === items.length - 1) going = false;
      toggle.textContent = going ? 'Pause' : 'Play';
      if (going) timer = setTimeout(() => { if (!document.hidden) { i += 1; draw(); } wait(); }, EACH);
    }
    function draw() {
      const old = url;
      url = URL.createObjectURL(items[i].blob);
      img.src = url;
      img.alt = `${name}, ${when(items[i])}`;
      if (old) URL.revokeObjectURL(old);
      words.textContent = `${when(items[i])} (${i + 1} of ${items.length})`;
      note.textContent = items[i].note;
      earlier.disabled = i === 0;
      later.disabled = i === items.length - 1;
    }
    draw();
    wait();
    openSheet(name, [words, h('div', { className: 'row' }, earlier, toggle, later), h('div', { className: 'field' }, h('div', { className: 'board' }, img)), note],
      { ...backTo(back), cleanup: () => { clearTimeout(timer); URL.revokeObjectURL(url); } });
  }

  return { show, photos: (previous) => photos(typeof previous === 'function' ? previous : null), readHeight };
})();
