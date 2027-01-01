/* The Today screen: what to do now, what is coming, and a shopping list.
   Jobs are worked out from your seeds each time; only the check marks are saved. */
const Today = (() => {
  let tasks = { id: 'tasks', done: {}, own: [] };
  const ME = 'seed-catalog-me';
  const DAY = 86400000;

  const load = async () => { tasks = await Store.getTasks(); };
  const midnight = () => new Date(new Date().setHours(0, 0, 0, 0));
  const iso = (d) => d.toLocaleDateString('en-CA');

  /* Your name and garden name stay on this phone. */
  function me() {
    try { const m = JSON.parse(localStorage.getItem(ME)) || {}; return { name: String(m.name || ''), place: String(m.place || '') }; } catch { return { name: '', place: '' }; }
  }
  const setMe = (m) => localStorage.setItem(ME, JSON.stringify(m));

  const keyOf = (j) => `${j.seed.id}|${j.year}|${j.k}${j.bedId ? `|${j.bedId}` : ''}`;
  const markOf = (j) => tasks.done[keyOf(j)];
  /* The day a job was done, or null if it is open or was skipped. */
  function doneOn(seedId, year, k) {
    const at = tasks.done[`${seedId}|${year}|${k}`];
    return at && at !== 'skip' ? new Date(`${at}T00:00`) : null;
  }
  const begun = (seedId, year) => ['inside', 'out', 'inside2', 'out2'].some((k) => Object.keys(tasks.done)
    .some((key) => key.startsWith(`${seedId}|${year}|${k}`) && tasks.done[key] !== 'skip'));

  async function keep(next) {
    await Store.saveTasks(next);
    tasks = next;
  }
  async function mark(j, value) {
    const done = { ...tasks.done };
    if (value) done[keyOf(j)] = value; else delete done[keyOf(j)];
    await keep({ ...tasks, done });
  }

  /* Sorts every job into now, missed and coming soon. */
  function sort() {
    const today = midnight();
    const soon = addDays(today, 21);
    const old = addDays(today, -30);
    const year = today.getFullYear();
    const years = [...new Set([year - 1, year, Guide.season()])]; // in fall, both this year and next
    // From last year, only what was planted and carries over: garlic is picked the summer after.
    const jobs = years.flatMap((y) => yearJobs(y).filter((j) => y >= year || (j.to.getFullYear() >= year && doneOn(j.seed.id, y, 'out'))));
    const now = jobs.filter((j) => j.from <= today && j.to >= today).sort((a, b) => a.to - b.to);
    const missed = jobs.filter((j) => j.to < today && j.to >= old && !markOf(j) && /^(?:inside|out)/.test(j.k)
      // Starting indoors no longer matters once the plant is in the ground.
      && !(j.k.startsWith('inside') && doneOn(j.seed.id, j.year, j.k.replace('inside', 'out'))));
    const next = jobs.filter((j) => j.from > today && j.from <= soon && !markOf(j)).sort((a, b) => a.from - b.from);
    return { now, missed, next };
  }
  const ownDue = () => tasks.own.filter((o) => !o.done && o.date <= iso(midnight()));
  const waiting = () => sort().now.filter((j) => !markOf(j)).length + ownDue().length;

  const toBuy = () => seeds.filter((s) => s.wish || s.qty === 0 || isLow(s)).sort((a, b) => Boolean(b.wish) - Boolean(a.wish) || a.name.localeCompare(b.name));

  const tick = (label, checked, onChange) => {
    const box = h('input', { type: 'checkbox', checked, 'aria-label': label });
    box.addEventListener('change', async () => {
      box.disabled = true;
      try { await onChange(box.checked); await show(true); } catch (err) { box.checked = !box.checked; box.disabled = false; fail('That was not saved. Try again.')(err); }
    });
    return box;
  };

  function jobRow(j, note, open = false) {
    const done = markOf(j);
    return h('li', { className: `job${done ? ' past' : ''}` },
      tick(`${j.job}: ${j.seed.name}`, Boolean(done), (on) => mark(j, on ? iso(midnight()) : null)),
      h('div', {},
        h('button', { type: 'button', className: 'plain link', onclick: () => showSeed(j.seed.id) }, j.seed.name),
        h('span', { className: 'why' }, `${j.job}${j.where ? ` in ${j.where}` : ''}. ${note}`),
        open && h('button', { type: 'button', className: 'plain small', onclick: async () => {
          try { await mark(j, 'skip'); await show(true); } catch (err) { fail('That was not saved. Try again.')(err); }
        } }, 'Skip it')));
  }

  function ownRow(o) {
    return h('li', { className: `job${o.done ? ' past' : ''}` },
      tick(o.text, Boolean(o.done), (on) => keep({ ...tasks, own: tasks.own.map((x) => (x.id === o.id ? { ...x, done: on ? iso(midnight()) : '' } : x)) })),
      h('div', {}, h('strong', {}, o.text), h('span', { className: 'why' }, longDay(o.date)),
        h('button', { type: 'button', className: 'plain small', 'aria-label': `Remove ${o.text}`, onclick: async () => {
          try { await keep({ ...tasks, own: tasks.own.filter((x) => x.id !== o.id) }); await show(true); } catch (err) { fail('That was not removed. Try again.')(err); }
        } }, 'Remove')));
  }

  function shopping() {
    const list = toBuy();
    if (!list.length) return [h('p', { className: 'hint' }, 'Nothing to buy. Seeds that run low and your wish list show up here.')];
    const line = (s) => `${s.name} (${[s.type, s.brand].filter(Boolean).join(', ')})`;
    return [
      h('ul', { className: 'pairs' }, list.map((s) => h('li', {},
        h('button', { type: 'button', className: 'plain link', onclick: () => showSeed(s.id) }, s.name), h('span', { className: 'flags' }, flags(s)),
        h('span', { className: 'why' }, [s.type, s.brand, s.price && `$${s.price.toFixed(2)} last time`].filter(Boolean).join(' · '))))),
      h('button', { type: 'button', className: 'second wide', onclick: async () => {
        const text = `Seeds to buy\n${list.map((s) => `- ${line(s)}`).join('\n')}`;
        try {
          if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('List copied.'); }
        } catch (err) { if (err.name !== 'AbortError') fail('The list could not be shared.')(err); }
      } }, 'Share this list'),
    ];
  }

  function addOwn() {
    const what = textBox('', { required: true, maxLength: 120, placeholder: 'Check the drip lines' });
    const when = textBox(iso(midnight()), { type: 'date', required: true });
    return h('form', { onsubmit: async (e) => {
      e.preventDefault();
      if (!what.value.trim()) { what.value = ''; what.reportValidity(); return; }
      try { await keep({ ...tasks, own: [...tasks.own, { id: crypto.randomUUID(), text: what.value.trim(), date: when.value, done: '' }] }); await show(true); toast('Job added.'); } catch (err) { fail('The job was not saved. Try again.')(err); }
    } }, field('Your own job', what), field('When', when), h('button', { className: 'second wide' }, 'Add job'));
  }

  function aboutYou() {
    const now = me();
    const name = textBox(now.name, { maxLength: 40 });
    const place = textBox(now.place, { maxLength: 40 });
    return h('details', {}, h('summary', {}, 'Your name and garden name'), h('form', { onsubmit: (e) => {
      e.preventDefault();
      setMe({ name: name.value.trim(), place: place.value.trim() });
      show(); toast('Saved on this phone.');
    } }, field('Your name', name), field('Garden name', place, 'Used for the greeting. Both stay on this phone.'), h('button', { className: 'second wide' }, 'Save names')));
  }

  async function show(stay = false) {
    const at = stay ? sheet.scrollTop : 0;
    const today = midnight();
    const year = today.getFullYear();
    const { now, missed, next } = sort();
    let beds = 0; let pounds = 0; let reminders = []; let useFirst = []; let saved = null; let sky = null;
    // One section that can't be read must not hide the rest.
    let failed = null;
    const part = async (work, other) => { try { return await work(); } catch (err) { failed = err; return other; } };
    beds = await part(async () => ((await Store.getGarden())?.beds || []).filter((b) => b.kind === 'bed').length, 0);
    pounds = await part(() => Kitchen.seasonPounds(year), 0);
    reminders = (await Promise.all([Care, Market, Family, Grounds, Doctor, Preserve, Weather, Report].map((x) => part(() => x.due(today), [])))).flat();
    useFirst = await part(() => Kitchen.useSoon(30), []);
    saved = await part(() => Report.savings(year), null);
    sky = await part(() => Weather.summary(), null);
    const open = now.filter((j) => !markOf(j)).length + ownDue().length;
    const mine = [...tasks.own].filter((o) => !o.done || o.done === iso(today)).sort((a, b) => a.date.localeCompare(b.date));
    const hour = new Date().getHours();
    const hello = `Good ${hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'}`;
    const { name, place } = me();
    const fact = (value, label) => h('div', {}, h('strong', {}, String(value)), h('span', {}, label));
    const last = (j) => `Last day ${shortDay(j.to)}`;

    openSheet(place || 'Today', [
      h('p', { className: 'hello' }, `${hello}${name ? `, ${name}` : ''}!`),
      h('p', { className: 'hint' }, new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })),
      sky && h('button', { type: 'button', className: 'card', onclick: () => Weather.show() }, h('span', { className: 'words' }, h('strong', {}, sky.line), sky.advice && h('span', { className: 'sub' }, sky.advice))),
      h('div', { className: 'facts' }, fact(seeds.filter((s) => !s.wish).length, 'seed varieties'), fact(beds, beds === 1 ? 'garden bed' : 'garden beds'),
        fact(Math.round(pounds * 10) / 10, `pounds picked in ${year}`), fact(open, open === 1 ? 'job to do' : 'jobs to do'),
        saved !== null && fact(`$${Math.round(saved).toLocaleString('en-US')}`, 'saved at the store, about')),
      h('h3', {}, 'To do now'),
      now.length + mine.length > 0 ? h('ul', { className: 'pairs' }, mine.map(ownRow), now.map((j) => jobRow(j, last(j))))
        : h('p', { className: 'hint' }, 'Nothing is due today.'),
      ...(reminders.length ? [h('h3', {}, 'Reminders'), h('ul', { className: 'pairs' }, reminders.map((r) => h('li', {}, h('strong', {}, r.text))))] : []),
      ...(missed.length ? [h('h3', {}, 'Missed'), h('p', { className: 'hint' }, 'Check one off if you did it, or skip it.'),
        h('ul', { className: 'pairs' }, missed.map((j) => jobRow(j, Guide.late(j.seed, j, j.year, Planner.CROPS[j.seed.type]?.days), true)))] : []),
      ...(next.length ? [h('h3', {}, 'Coming in the next 3 weeks'), h('ul', { className: 'pairs' }, next.map((j) => h('li', {},
        h('button', { type: 'button', className: 'plain link', onclick: () => showSeed(j.seed.id) }, j.seed.name),
        h('span', { className: 'why' }, `${j.job}${j.where ? ` in ${j.where}` : ''}: ${dates(j)}`))))] : []),
      ...(useFirst.length ? [h('h3', {}, 'Use first from the pantry'), h('p', {}, useFirst.map((i) => i.name).join(', '))] : []),
      h('button', { type: 'button', className: 'second wide', onclick: showPlan }, 'See the whole year'),
      h('h3', {}, 'Add a job'), addOwn(),
      h('h3', {}, 'Shopping list'), ...shopping(),
      aboutYou(),
    ]);
    if (failed) fail('Some of your garden records could not be opened.')(failed);
    sheet.scrollTop = at;
    draw();
  }

  return { load, show, me, setMe, doneOn, begun, markOf, waiting, toBuy };
})();
