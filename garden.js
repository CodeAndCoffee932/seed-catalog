/* The garden map: a photo with traced, labeled areas, and a plan for each bed. */
const Garden = (() => {
  let garden = null; // { id, photo, beds, plans, left }
  const SUN = { full: 'Full sun (6 hours or more)', part: 'Part sun (3 to 6 hours)', shade: 'Mostly shade' };

  const load = async () => { garden = await Store.getGarden(); };
  const beds = () => garden?.beds || [];
  const planFor = (year) => garden?.plans?.[year] || {};
  const nameOf = (e) => seeds.find((s) => s.id === e.seedId)?.name || e.name;

  async function keep(next) {
    await Store.saveGarden(next);
    garden = next;
  }

  /* Where a seed is planned this year: [{ bed, entry }]. */
  const placesFor = (seedId, year) => beds().flatMap((bed) => (planFor(year)[bed.id] || [])
    .filter((e) => e.seedId === seedId).map((entry) => ({ bed, entry })));

  /* ---------- Map ---------- */
  function svg(tag, props, ...kids) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(props).forEach(([k, v]) => el.setAttribute(k, v));
    el.append(...kids);
    return el;
  }
  const middle = (points) => points.reduce((m, p) => [m[0] + p[0] / points.length, m[1] + p[1] / points.length], [0, 0]);
  const path = (points) => points.map((p) => `${p[0] * 100},${p[1] * 100}`).join(' ');

  function drawMap({ trace = null, onTap = null, onBed = null, zoom = 1 } = {}) {
    const url = URL.createObjectURL(garden.photo);
    const layer = svg('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    const labels = h('div', { className: 'labels' });
    for (const bed of beds()) {
      layer.append(svg('polygon', { points: path(bed.points), class: bed.kind === 'bed' ? 'bed' : 'other' }));
      const [x, y] = middle(bed.points);
      const crops = (planFor(Guide.season())[bed.id] || []).filter((e) => e.round === 1).map(nameOf);
      const tag = h(onBed ? 'button' : 'span', { className: `tag ${bed.kind}`, ...(onBed ? { type: 'button', onclick: () => onBed(bed) } : {}) },
        h('b', {}, bed.name), crops.length > 0 && zoom > 1 && h('span', {}, crops.join(', ')));
      tag.style.left = `${x * 100}%`;
      tag.style.top = `${y * 100}%`;
      labels.append(tag);
    }
    const line = svg('polygon', { class: 'trace', points: '' });
    const dots = h('div', { className: 'labels' });
    layer.append(line);
    const drawTrace = () => {
      line.setAttribute('points', path(trace));
      dots.replaceChildren(...trace.map(([x, y], i) => {
        const dot = h('span', { className: 'dot' }, String(i + 1));
        dot.style.left = `${x * 100}%`;
        dot.style.top = `${y * 100}%`;
        return dot;
      }));
    };
    const img = h('img', { src: url, alt: 'Your garden from above' });
    img.addEventListener('load', () => URL.revokeObjectURL(url), { once: true });
    const board = h('div', { className: `board${trace ? ' tracing' : ''}` }, img, layer, labels, dots);
    board.style.width = `${zoom * 100}%`;
    if (trace) {
      drawTrace();
      board.addEventListener('click', (e) => {
        const box = board.getBoundingClientRect();
        trace.push([(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height]);
        drawTrace();
        onTap();
      });
    }
    return { el: h('div', { className: 'map' }, board), drawTrace };
  }

  /* Swaps in a map at the next zoom, keeping the middle of the view in place. */
  function zoomer(make) {
    const spot = h('div', {});
    let zoom = 1;
    const button = h('button', { type: 'button', className: 'second small', onclick: () => {
      const old = spot.firstChild;
      const at = [(old.scrollLeft + old.clientWidth / 2) / old.scrollWidth, (old.scrollTop + old.clientHeight / 2) / old.scrollHeight];
      zoom = zoom === 4 ? 1 : zoom * 2;
      draw();
      const now = spot.firstChild;
      now.scrollLeft = at[0] * now.scrollWidth - now.clientWidth / 2;
      now.scrollTop = at[1] * now.scrollHeight - now.clientHeight / 2;
    } });
    const draw = () => {
      spot.replaceChildren(make(zoom));
      button.textContent = zoom === 4 ? 'Zoom out' : 'Zoom in';
    };
    draw();
    return { spot, button };
  }

  /* ---------- Garden screen ---------- */
  function show() {
    if (!garden) { showStart(); return; }
    const year = Guide.season();
    const plan = planFor(year);
    const growing = beds().filter((b) => b.kind === 'bed');
    const planned = growing.some((b) => plan[b.id]?.length);
    const { spot, button } = zoomer((zoom) => drawMap({ zoom, onBed: showBed }).el);
    const left = garden.left?.year === year ? garden.left.list : [];

    openSheet('My garden', [
      spot,
      h('div', { className: 'row' }, button, h('button', { type: 'button', className: 'second small', onclick: () => trace() }, 'Add a bed or label')),
      !beds().length && h('p', {}, 'Now label your garden. Tap Add a bed or label, then tap each corner of a bed on the picture.'),
      growing.length > 0 && h('button', { type: 'button', className: 'wide', onclick: () => suggest(year) }, planned ? `Suggest a new ${year} plan` : `Suggest a ${year} plan`),
      growing.length > 0 && !seeds.some((s) => s.qty > 0) && h('p', { className: 'hint' }, 'Add some seeds first, so there is something to plan with.'),
      ...(planned ? growing.flatMap((b) => [
        h('h3', {}, h('button', { type: 'button', className: 'plain link', onclick: () => showBed(b) }, b.name)),
        cropList(b, plan[b.id] || []),
      ]) : []),
      ...(left.length ? [h('h3', {}, 'No room this year'), h('ul', { className: 'pairs' }, left.map((l) => h('li', {},
        h('strong', {}, l.name), h('span', { className: 'why' }, l.why))))] : []),
      ...(planned ? rotationTable(year, growing) : []),
      h('h3', {}, 'Garden picture'),
      fileButton('Use a newer picture', { accept: 'image/*' }, async ([file]) => {
        if (beds().length && !(await ask('Change the picture?', 'Your labels stay where they are, so use a picture taken from the same angle.', 'Change picture'))) return;
        try { await keep({ ...garden, photo: await Store.shrink(file, 2000) }); show(); } catch (err) { fail('That picture could not be used. Try another.')(err); }
      }),
      h('button', { type: 'button', className: 'plain red wide', onclick: async () => {
        if (!(await ask('Delete the garden map?', 'This removes the picture, labels and planting plans, including past years. Your seeds stay. It can’t be undone.', 'Delete map'))) return;
        try { await Store.saveGarden(null); garden = null; closeSheet(); toast('Garden map deleted.'); } catch (err) { fail('The map was not deleted. Try again.')(err); }
      } }, 'Delete garden map'),
    ]);
  }

  function showStart() {
    const begin = async (blob) => {
      try { await keep({ id: 'garden', photo: blob, beds: [], plans: {}, left: null }); show(); } catch (err) { fail('The map was not saved. Try again.')(err); }
    };
    openSheet('My garden', [
      h('p', {}, 'Add a picture of your garden from above. You label the beds on it once, and the app suggests what to plant in each one from the seeds you have.'),
      fileButton('Choose a picture', { accept: 'image/*' }, async ([file]) => {
        try { await begin(await Store.shrink(file, 2000)); } catch (err) { fail('That picture could not be used. Try another.')(err); }
      }),
      h('p', { className: 'hint' }, 'A drone photo, a picture from an upstairs window or a screenshot of a satellite map all work. It stays on this phone.'),
      h('button', { type: 'button', className: 'second wide', onclick: () => {
        const c = document.createElement('canvas');
        c.width = 1200; c.height = 1200;
        const pen = c.getContext('2d');
        pen.fillStyle = '#e7dcc0'; pen.fillRect(0, 0, 1200, 1200);
        pen.strokeStyle = '#cdbb94'; pen.lineWidth = 2;
        for (let i = 0; i <= 1200; i += 60) { pen.strokeRect(i, -5, 0, 1210); pen.strokeRect(-5, i, 1210, 0); }
        c.toBlob(begin, 'image/jpeg', 0.8);
      } }, 'No picture? Use a blank grid'),
    ]);
  }

  function cropList(bed, entries) {
    if (!entries.length) return h('p', { className: 'hint' }, 'Nothing planned. Rest it, or tap the name to add a seed.');
    return h('ul', { className: 'pairs' }, entries.map((e) => h('li', {},
      h('strong', {}, nameOf(e)), h('span', { className: 'proof' }, `about ${e.plants} ${e.plants === 1 ? 'plant' : 'plants'}`),
      h('span', { className: 'why' }, e.round === 1 ? partners(e, entries) : `Second round, after ${e.after}: ${shortDay(new Date(e.from))} to ${shortDay(new Date(e.to))}`))));
  }

  function partners(e, entries) {
    const good = entries.filter((x) => x !== e && x.round === 1 && Guide.match(e, x).score > 0).map(nameOf);
    return good.length ? `Good next to ${good.join(' and ')}` : e.type;
  }

  function rotationTable(year, growing) {
    const years = Planner.rotation(seeds, beds(), year, garden.plans);
    const families = (entries) => [...new Set((entries || []).map((e) => Planner.familyOf(e.type)).filter(Boolean))].join(', ') || 'Open or resting';
    return [
      h('h3', {}, 'Crop rotation'),
      h('p', { className: 'hint' }, `Keeping a plant family out of a bed for ${Planner.ROTATE} years or more helps with pests and disease. With only a few beds, the plan allows two years, but never two in a row. Later years are a preview using the seeds you have now.`),
      ...growing.map((b) => h('dl', { className: 'rotation' }, h('dt', { className: 'full' }, b.name),
        years.flatMap((y) => [h('dt', {}, String(y.year)), h('dd', {}, families(y.beds[b.id]))]))),
    ];
  }

  async function suggest(year) {
    const has = Object.values(planFor(year)).some((l) => l.length);
    if (has && !(await ask(`Replace the ${year} plan?`, 'Any changes you made to this year’s beds will be replaced. Past years stay.', 'Replace plan'))) return;
    try {
      const { beds: plan, left } = Planner.suggest(seeds, beds(), year, garden.plans);
      await keep({ ...garden, plans: { ...garden.plans, [year]: plan }, left: { year, list: left } });
      show(); toast(`Your ${year} plan is ready.`);
    } catch (err) { fail('The plan was not saved. Try again.')(err); }
  }

  /* ---------- Tracing ---------- */
  const backTo = (screen) => async () => { screen(); return false; }; // "Back" opens the last screen instead of closing

  function trace(points = []) {
    let map;
    const next = h('button', { type: 'button', className: 'wide', disabled: true, onclick: () => showBedForm({ points }) }, 'Next');
    const undo = h('button', { type: 'button', className: 'second small', disabled: true, onclick: () => { points.pop(); map.drawTrace(); check(); } }, 'Undo corner');
    const check = () => { next.disabled = points.length < 3; undo.disabled = !points.length; };
    const { spot, button } = zoomer((zoom) => { map = drawMap({ zoom, trace: points, onTap: check }); return map.el; });
    check();
    openSheet('Mark an area', [
      h('p', {}, 'Tap each corner in order, going around the edge. Zoom in for small beds.'),
      spot, h('div', { className: 'row' }, button, undo), next,
    ], { closeLabel: 'Back', leave: backTo(show) });
  }

  function showBedForm(bed) {
    const isNew = !bed.id;
    const count = beds().filter((b) => b.kind === 'bed').length + 1;
    const name = textBox(bed.name ?? `Bed ${count}`, { required: true, maxLength: 30 });
    const pick = (options, value) => {
      const el = h('select', {}, Object.entries(options).map(([v, label]) => h('option', { value: v }, label)));
      el.value = value;
      return el;
    };
    const kind = pick({ bed: 'Growing bed', other: 'Something else (path, shed, tree)' }, bed.kind ?? 'bed');
    const size = { type: 'number', min: '0.5', max: '500', step: 'any', inputmode: 'decimal', required: true };
    const length = textBox(bed.length ?? 8, size);
    const width = textBox(bed.width ?? 4, size);
    const sun = pick(SUN, bed.sun ?? 'full');
    const year = Guide.season();
    const past = pick({ '': 'Nothing, or not sure', ...Object.fromEntries(Planner.FAMILIES.map((f) => [f, f])) }, bed.past?.year === year - 1 ? bed.past.family : '');
    const details = h('div', {},
      h('div', { className: 'row' }, field('Length (feet)', length), field('Width (feet)', width)),
      field('Sunlight in summer', sun),
      !garden.plans?.[year - 1]?.[bed.id] && field(`What grew here in ${year - 1}?`, past, 'Used for crop rotation. Pick the main one.'));
    const sync = () => {
      details.hidden = kind.value !== 'bed';
      length.disabled = width.disabled = details.hidden;
    };
    kind.addEventListener('change', sync);
    sync();

    openSheet(isNew ? 'Label this area' : `Edit ${bed.name}`, h('form', { onsubmit: async (e) => {
      e.preventDefault();
      const next = { id: bed.id ?? crypto.randomUUID(), points: bed.points, name: name.value.trim() || 'Bed', kind: kind.value,
        length: Number(length.value), width: Number(width.value), sun: sun.value, past: past.value ? { year: year - 1, family: past.value } : null };
      const list = isNew ? [...beds(), next] : beds().map((b) => (b.id === next.id ? next : b));
      const plans = { ...garden.plans };
      if (plans[year]?.[next.id]) {
        plans[year] = { ...plans[year], [next.id]: next.kind === 'bed' ? rebuild(next, plans[year][next.id], year) : [] };
      }
      try { await keep({ ...garden, beds: list, plans }); show(); toast(`${next.name} saved.`); } catch (err) { fail('The label was not saved. Try again.')(err); }
    } },
    field('Name', name), field('What is it?', kind), details, h('button', { className: 'wide' }, isNew ? 'Save label' : 'Save changes'),
    !isNew && h('button', { type: 'button', className: 'plain red wide', onclick: async () => {
      if (!(await ask(`Delete ${bed.name}?`, 'This removes the label and what was planned there, including past years.', 'Delete'))) return;
      const plans = Object.fromEntries(Object.entries(garden.plans).map(([y, p]) => [y, Object.fromEntries(Object.entries(p).filter(([id]) => id !== bed.id))]));
      try { await keep({ ...garden, beds: beds().filter((b) => b.id !== bed.id), plans }); show(); } catch (err) { fail('The label was not deleted. Try again.')(err); }
    } }, 'Delete label')), { closeLabel: 'Back', leave: backTo(isNew ? () => trace(bed.points) : show) });
  }

  /* ---------- One bed ---------- */
  /* Works out plant counts and second sowings again after a bed changes. */
  function rebuild(bed, entries, year) {
    const first = Planner.share(bed, entries.filter((e) => e.round === 1));
    return [...first, ...Planner.summer(bed, first, seeds.filter((s) => s.qty > 0 && Planner.CROPS[s.type]), year, garden.plans)];
  }

  /* Brings this year's plan up to date after a seed's type or days, or a frost date, changes. */
  async function refresh(seedId = null) {
    const year = Guide.season();
    if (!garden?.plans?.[year]) return;
    const plan = { ...planFor(year) };
    for (const bed of beds()) {
      const entries = plan[bed.id];
      if (!entries?.length || (seedId && !entries.some((e) => e.seedId === seedId))) continue;
      const now = entries.map((e) => ({ ...e, type: seeds.find((s) => s.id === e.seedId)?.type ?? e.type }))
        .filter((e) => Planner.CROPS[e.type]);
      plan[bed.id] = rebuild(bed, now, year);
    }
    await keep({ ...garden, plans: { ...garden.plans, [year]: plan } });
  }

  function showBed(bed) {
    if (bed.kind !== 'bed') { showBedForm(bed); return; }
    const year = Guide.season();
    const entries = planFor(year)[bed.id] || [];
    const first = entries.filter((e) => e.round === 1);
    const change = async (next) => {
      try {
        const plan = { ...planFor(year), [bed.id]: rebuild(bed, next, year) };
        await keep({ ...garden, plans: { ...garden.plans, [year]: plan } });
        showBed(bed);
      } catch (err) { fail('The change was not saved. Try again.')(err); }
    };

    const warnings = [];
    if (first.reduce((sum, e) => sum + Planner.need(e.type), 0) > Planner.area(bed) + 1e-6) warnings.push('This bed is too full. Take something out.');
    first.forEach((e, i) => {
      first.slice(i + 1).forEach((x) => { const m = Guide.match(e, x); if (m.score < 0) warnings.push(`Keep ${nameOf(e)} and ${nameOf(x)} apart. ${m.why}.`); });
      const ago = Planner.lastGrown(Planner.familyOf(e.type), bed, year, garden.plans);
      if (ago) warnings.push(`${nameOf(e)} is from the ${Planner.familyOf(e.type).toLowerCase()} group, which grew here ${ago === 1 ? 'last year' : `${ago} years ago`}.`);
      if (bed.sun !== 'full' && !Planner.CROPS[e.type].shade) warnings.push(`${nameOf(e)} wants full sun.`);
    });

    const add = h('select', { 'aria-label': 'Seed to add' }, h('option', { value: '' }, 'Add a seed to this bed'),
      seeds.filter((s) => s.qty > 0 && Planner.CROPS[s.type] && !first.some((e) => e.seedId === s.id))
        .sort((a, b) => a.name.localeCompare(b.name)).map((s) => h('option', { value: s.id }, s.name)));
    add.addEventListener('change', () => {
      const s = seeds.find((x) => x.id === add.value);
      if (s) change([...first, { seedId: s.id, name: s.name, type: s.type, round: 1 }]);
    });

    const strips = first.map((e) => {
      const strip = h('div', {}, h('b', {}, nameOf(e)), h('span', {}, `${e.plants} ${e.plants === 1 ? 'plant' : 'plants'}, ${Planner.CROPS[e.type].spacing} in apart`));
      strip.style.flexGrow = String(e.part);
      return strip;
    });

    openSheet(bed.name, [
      h('p', { className: 'hint' }, `${bed.length} by ${bed.width} feet. ${SUN[bed.sun]}.`),
      ...warnings.map((w) => h('p', { className: 'notice' }, w)),
      first.length > 0 && h('h3', {}, `Where to plant, ${year}`),
      first.length > 0 && h('p', { className: 'compass' }, 'North side'),
      first.length > 0 && h('div', { className: 'strips' }, strips),
      first.length > 0 && h('p', { className: 'hint' }, 'Taller plants go on the north side so they don’t shade the others. Counts are the most that fit at that spacing, up to a family-sized amount.'),
      cropList(bed, entries),
      first.length > 0 && h('div', { className: 'chips wrap' }, first.map((e) => h('button', { type: 'button', className: 'chip', onclick: () => change(first.filter((x) => x !== e)) }, `Take out ${nameOf(e)}`))),
      h('div', { className: 'field' }, add),
      h('button', { type: 'button', className: 'second wide', onclick: () => Care.showBedRecord(bed, () => showBed(bed)) }, 'Soil and bed record'),
      h('button', { type: 'button', className: 'second wide', onclick: () => showBedForm(bed) }, 'Edit bed size, sun or name'),
    ], { closeLabel: 'Back', leave: backTo(show) });
  }

  return { load, show, placesFor, refresh };
})();
