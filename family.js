/* The family: children's gardens, jobs around the house and a care sheet for trips.
   Everything is kept in one saved record with the id 'family':
   { people, jobs, trip, water, otherWater }. Names are only ever typed on the phone. */
const Family = (() => {
  const ID = 'family';
  const AGES = { small: '3 to 5', middle: '6 to 8', big: '9 to 12' };
  const PHOTO_MAX = 120000; // characters, about 90 KB for one photo

  /* ---------- Ideas for children ----------
     Jobs follow South Dakota State University Extension, Ages & Stages in the Garden:
       https://extension.sdstate.edu/ages-stages-garden-4-5-year-olds
       https://extension.sdstate.edu/ages-stages-garden-ages-6-8
       https://extension.sdstate.edu/ages-stages-garden-ages-9-11
     and KidsGardening, Garden by Age: https://kidsgardening.org/garden-activities-garden-age/ */
  const JOBS = {
    small: [['s1', 'Water plants with a small can'], ['s2', 'Push big seeds into the soil'], ['s3', 'Dig with a plastic shovel'], ['s4', 'Pick ripe vegetables with a grown-up'],
      ['s5', 'Look for bugs, without touching'], ['s6', 'Draw what you saw today']],
    middle: [['m1', 'Water the garden'], ['m2', 'Pull weeds a grown-up points out'], ['m3', 'Help plant seeds or seedlings'], ['m4', 'Pick what is ripe'],
      ['m5', 'Rake the soil smooth'], ['m6', 'Check leaves for bugs'], ['m7', 'Make plant labels']],
    big: [['b1', 'Water slowly so it soaks down to the roots'], ['b2', 'Weed a whole bed'], ['b3', 'Pick carefully so the plant isn’t hurt'], ['b4', 'Measure and write down plant heights'],
      ['b5', 'Start seeds in pots'], ['b6', 'Draw a plan for a bed on grid paper'], ['b7', 'Show a younger child how to do a job']],
  };

  /* Checks are saved by place in the list, so add new things at the end of a hunt. */
  const HUNTS = [
    { id: 'spring1', name: 'Waking up', season: 'Spring', items: ['A seedling just coming up', 'A worm', 'A bud on a branch', 'A yellow flower', 'A bird carrying something', 'A puddle', 'A leaf smaller than your thumb', 'Something that smells good'] },
    { id: 'spring2', name: 'Seeds and soil', season: 'Spring', items: ['A round seed', 'A flat seed', 'Crumbly soil', 'A rock with a stripe', 'A root', 'A plant label', 'A watering can', 'Something an animal left behind'] },
    { id: 'summer1', name: 'Color hunt', season: 'Summer', items: ['Something red', 'Something orange', 'Something yellow', 'Something purple', 'Something white', 'Three different greens', 'A striped thing', 'A spotted thing'] },
    { id: 'summer2', name: 'Busy bugs', season: 'Summer', items: ['A bee on a flower', 'A butterfly or moth', 'A ladybug', 'An ant carrying something', 'A spider web', 'A leaf with holes', 'Something that hops', 'A bug with wings'] },
    { id: 'fall1', name: 'Harvest time', season: 'Fall', items: ['A dry seed pod', 'A red leaf', 'A yellow leaf', 'An acorn or nut', 'Something bumpy', 'A pumpkin or squash', 'A vine', 'The biggest leaf you can find'] },
    { id: 'fall2', name: 'Getting ready for winter', season: 'Fall', items: ['A squirrel', 'A pile of leaves', 'A seed that blows in the wind', 'A plant that has finished growing', 'A bird in the sky', 'Something brown and crunchy', 'A bare spot in the garden', 'Something still green'] },
    { id: 'winter1', name: 'Winter walk', season: 'Winter', items: ['Animal tracks', 'An evergreen tree', 'A bird’s nest, just to look at', 'Ice or frost', 'A bare branch', 'A pine cone', 'A bird', 'A dry flower head'] },
    { id: 'winter2', name: 'Indoor garden', season: 'Winter', items: ['A seed packet', 'A plant growing inside', 'A sunny window', 'A food made from a seed', 'A food that grew under the ground', 'A picture of a flower', 'A garden tool', 'Something in the kitchen that is a leaf'] },
  ];

  /* The bean activity: Penn State Extension, https://extension.psu.edu/growing-gardeners-mighty-seed-activity
     Seeds and children under three: Penn State Better Kid Care (link under SAFETY). */
  const BEAN = 'https://extension.psu.edu/growing-gardeners-mighty-seed-activity';
  const ACTIVITIES = [
    { name: 'Bean in a bag', need: ['3 or 4 bean or pumpkin seeds', 'Paper towel', 'Clear plastic bag that seals', 'Tape', 'Water'],
      steps: ['Wet the paper towel and lay it flat.', 'Put the seeds on it and fold the towel over them.', 'Slide it into the bag and seal it.', 'Tape the bag to a sunny window.', 'Look every day and draw what you see. Most seeds sprout within a week.', 'When the shoot starts to show, move it to a pot of soil.'], from: ['Penn State Extension', BEAN] },
    { name: 'Leaf rubbings', need: ['A few leaves', 'Thin paper', 'Crayons with the paper peeled off'],
      steps: ['Ask a grown-up which leaves are fine to pick.', 'Lay a leaf on the table with the bumpy side up.', 'Put the paper on top.', 'Rub gently with the side of a crayon.', 'Write the name of the plant beside it.'] },
    { name: 'Painted plant markers', need: ['Flat stones or craft sticks', 'Outdoor paint or paint pens', 'Newspaper for the table'],
      steps: ['Wash the stones and let them dry.', 'Paint the name or a picture of each plant.', 'Let the paint dry all the way.', 'Set each marker beside its plant.'] },
    { name: 'Seed sorting', need: ['A few kinds of big seeds', 'An egg carton', 'Paper and a pencil'],
      steps: ['Mix the seeds in a bowl.', 'Sort them into the egg carton by size, color or shape.', 'Count each kind.', 'Guess which plant each one grows into, then check the packets.'] },
    { name: 'Draw my garden', need: ['Grid paper', 'Pencil and crayons', 'Seed packets'],
      steps: ['Draw the shape of your bed.', 'Read on each packet how far apart the plants go.', 'Draw a circle for each plant.', 'Color the plan and hang it up.'] },
    { name: 'Window weather chart', need: ['Paper', 'Crayons', 'Ruler'],
      steps: ['Draw a box for each day of the week.', 'Each day, draw the weather in that day’s box.', 'Touch the soil and write down wet or dry.', 'At the end of the week, decide which days the garden needed water.'] },
  ];
  const AWARDS = ['Junior Gardener', 'Harvest Helper', 'Super Waterer', 'Bug Detective', 'Seed Starter', 'Scavenger Hunt Champion', 'Growth Tracker', 'Helping Hands'];
  const LOOKS = { color: 'Color', farmhouse: 'Black and white farmhouse' };

  /* [heading, what to do, who says so, link]. Poison Help number checked January 2027 on
     poisoncenters.org, the site of the centers that answer it, and again on poison.org. */
  const POISON = '1-800-222-1222';
  const UMD = ['University of Maryland Extension', 'https://extension.umd.edu/resource/food-safety-your-school-gardens-classrooms-and-greenhouses-fs-1077'];
  const SAFETY = [
    ['Sharp tools', 'Decide which tools only grown-ups may use, and say so. Stay close when a child uses a trowel, clippers or scissors. No running with tools, and keep them below the waist.', ...UMD],
    ['Power tools', 'Give younger children hand tools, not power tools.', 'Penn State Extension', 'https://extension.psu.edu/children-and-safety-on-the-farm'],
    ['Tools for ages 4 and 5', 'Choose sturdy plastic tools over metal ones.', 'South Dakota State University Extension', 'https://extension.sdstate.edu/ages-stages-garden-4-5-year-olds'],
    ['Hot jars and pots', 'Canning is a grown-up job. Keep hot pans and dishes out of reach, turn pot handles in from the edge of the stove, and keep the path clear when you carry hot liquid.', 'Penn State Extension', 'https://extension.psu.edu/preventing-kitchen-accidents-when-preserving-food'],
    ['Sprays and bug baits', 'Only grown-ups spray. Move children, toys and pets away first, and keep them away until it is dry or as long as the label says. Lock sprays up, and never pour them into a drink bottle.', 'Environmental Protection Agency', 'https://www.epa.gov/safepestcontrol/ten-tips-protect-children-pesticides-and-lead-poisoning'],
    ['Fertilizer', 'Grown-ups handle it, not children.', ...UMD],
    ['Berries, plants and mushrooms', 'Teach children to ask a grown-up before they eat anything outside. If anyone eats a wild mushroom, or a plant or berry that may be poisonous, call Poison Help right away. Don’t wait for them to feel sick.', 'Poison Control', 'https://www.poison.org/articles/plant'],
    ['Seeds', 'Some seeds and bulbs are coated with chemicals. Keep seeds away from children under three.', 'Penn State Better Kid Care', 'https://extension.psu.edu/programs/betterkidcare/early-care/tip-pages/all/gardening'],
    ['Clean hands', 'Wash with soap for at least 20 seconds before and after picking, and before eating.', ...UMD],
  ];
  const VACATION = 'https://www.uvm.edu/extension/news/getting-garden-ready-vacation';

  const PICKED_IN = ['pieces', 'pounds', 'cups', 'baskets', 'handfuls'];
  const REPEAT = { once: 'Just once', daily: 'Every day', weekly: 'Every week' };

  /* ---------- Saved record ---------- */
  const text = (v, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : '');
  const object = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  /* Things with an id, each id once. */
  const list = (v) => [...new Map((Array.isArray(v) ? v : []).filter((x) => x && typeof x === 'object' && text(x.id)).map((x) => [x.id, x])).values()];
  const isDay = (v) => {
    const d = typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) ? new Date(`${v}T00:00Z`) : null;
    return Boolean(d) && !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
  };
  const day = (v) => (isDay(v) ? v : '');
  const above = (v, most) => (typeof v === 'number' && v > 0 && v <= most ? v : null);
  const oneOf = (v, options, other) => (typeof v === 'string' && Object.hasOwn(options, v) ? v : other);
  const isPhoto = (v) => typeof v === 'string' && v.length <= PHOTO_MAX && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(v);

  function cleanPerson(p) {
    const own = list(p.own).filter((j) => text(j.text)).map((j) => ({ id: j.id, text: text(j.text, 120) }));
    const keys = new Set([...Object.values(JOBS).flat().map(([id]) => id), ...own.map((j) => j.id)]);
    return {
      id: p.id, name: text(p.name, 60), role: p.role === 'child' ? 'child' : 'grown', age: oneOf(p.age, AGES, 'middle'),
      bedId: text(p.bedId), bedName: text(p.bedName, 60), own,
      done: Object.fromEntries(Object.entries(object(p.done)).filter(([k, v]) => keys.has(k) && Array.isArray(v)).map(([k, v]) => [k, [...new Set(v.filter(isDay))].sort().slice(-400)])),
      journal: list(p.journal).filter((e) => isDay(e.date) && text(e.plant)).map((e) => ({ id: e.id, date: e.date, plant: text(e.plant, 60), height: above(e.height, 999), note: text(e.note), photo: isPhoto(e.photo) ? e.photo : '' })),
      goals: list(p.goals).filter((g) => text(g.what) && above(g.target, 99999)).map((g) => ({ id: g.id, what: text(g.what, 60), target: g.target, unit: PICKED_IN.includes(g.unit) ? g.unit : PICKED_IN[0],
        picked: (Array.isArray(g.picked) ? g.picked : []).filter((x) => above(x, 99999)) })),
      hunts: Object.fromEntries(HUNTS.map((x) => [x.id, [...new Set(Array.isArray(object(p.hunts)[x.id]) ? p.hunts[x.id] : [])].filter((i) => Number.isInteger(i) && i >= 0 && i < x.items.length)])),
    };
  }

  /* Takes a record from a backup and keeps only what is valid. */
  function clean(doc) {
    const people = list(doc?.people).filter((p) => text(p.name)).map(cleanPerson);
    const trip = object(doc?.trip);
    const dated = isDay(trip.leave) && isDay(trip.back) && trip.leave <= trip.back && new Date(trip.back) - new Date(trip.leave) <= 366 * 864e5;
    return {
      id: ID, people,
      jobs: list(doc?.jobs).filter((j) => text(j.text) && isDay(j.date)).map((j) => ({ id: j.id, text: text(j.text, 120), who: people.some((p) => p.id === j.who) ? j.who : '',
        date: j.date, repeat: oneOf(j.repeat, REPEAT, 'once'), done: day(j.done), was: day(j.was) })),
      trip: { leave: dated ? trip.leave : '', back: dated ? trip.back : '', phone: text(trip.phone, 40), where: text(trip.where), notes: text(trip.notes) },
      water: Object.fromEntries(Object.entries(object(doc?.water)).filter(([, v]) => text(v)).map(([k, v]) => [k, text(v)])),
      otherWater: text(doc?.otherWater),
    };
  }

  const load = async () => clean(await Store.getDoc(ID));
  /* Changes wait their turn, so quick taps are all counted. */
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
  const put = (items, item) => {
    const at = items.findIndex((x) => x.id === item.id);
    if (at < 0) items.push(item); else items[at] = { ...items[at], ...item };
  };
  const drop = (items, id) => items.filter((x) => x.id !== id);
  /* Changes one child, if that child is still there. */
  const changeChild = (id, edit) => change((doc) => { const p = doc.people.find((x) => x.id === id); if (p) edit(p); });

  /* ---------- Small helpers ---------- */
  const iso = (d) => d.toLocaleDateString('en-CA'); // 2027-01-31
  const later = (from, days) => iso(addDays(new Date(`${from}T12:00`), days));
  const short = (date) => shortDay(new Date(`${date}T12:00`));
  const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const tidy = (n) => Math.round(n * 100) / 100;
  const sum = (items) => tidy(items.reduce((a, b) => a + b, 0));
  const button = (label, onclick, className = 'second wide') => h('button', { type: 'button', className, onclick }, label);
  const backTo = (to) => ({ closeLabel: 'Back', leave: async () => { await to(); return false; } });
  const choose = (options, value) => {
    const el = h('select', {}, options.map(([v, label]) => h('option', { value: v }, label)));
    el.value = value;
    return el;
  };
  const row = (title, sub, onclick, flag = '') => h('li', {}, h('button', { type: 'button', className: 'card', onclick },
    h('span', { className: 'words' }, h('strong', {}, title), sub && h('span', { className: 'sub' }, sub)), flag && h('span', { className: 'flag low' }, flag)));
  const rows = (items) => items.length > 0 && h('ul', { className: 'cards' }, items);
  const hint = (...words) => h('p', { className: 'hint' }, ...words);
  const link = (label, href) => h('a', { href, target: '_blank', rel: 'noopener' }, label);
  const nameBox = (value, placeholder = '') => textBox(value, { required: true, maxLength: 60, pattern: '.*\\S.*', placeholder });
  const notesBox = (value, placeholder = '', lines = 4) => h('textarea', { rows: lines, maxLength: 2000, value, placeholder });

  /* Screens read saved data first, so a problem there is shown instead of a blank page. */
  const screen = (make) => async (...args) => {
    try { await make(...args); } catch (err) { fail('Your family records could not be opened. Try again.')(err); }
  };
  /* Saves a tap, then draws the screen again at the same spot unless you have moved on.
     Goes by the title, because a quick second tap may sit on a screen already redrawn. */
  async function tapped(el, edit, again) {
    const here = $('sheet-title').textContent;
    el.disabled = true;
    try {
      await edit();
      if (!sheet.open || $('sheet-title').textContent !== here) return;
      const at = sheet.scrollTop;
      await again();
      sheet.scrollTop = at;
    } catch (err) {
      if (el.type === 'checkbox') el.checked = !el.checked;
      el.disabled = false;
      fail('That was not saved. Try again.')(err);
    }
  }
  const tick = (checked, label, edit, again) => h('input', { type: 'checkbox', checked, 'aria-label': label, onchange: (e) => tapped(e.target, () => edit(e.target.checked), again) });
  const check = (label, checked, edit, again) => h('label', { className: 'check' }, tick(checked, label, edit, again), h('span', {}, label));

  /* A form that warns before losing changes. `save` and `remove` change the record. */
  function formSheet(title, parts, { back, save, remove = null, gone = back, what = '', warn = 'It can’t be undone.' }) {
    let dirty = false;
    const done = h('button', { className: 'wide' }, 'Save');
    openSheet(title, h('form', { oninput: () => { dirty = true; }, onsubmit: async (e) => {
      e.preventDefault();
      if (done.disabled) return;
      done.disabled = true;
      try { await change(save); await back(); toast('Saved.'); } catch (err) { done.disabled = false; fail('This was not saved. Try again.')(err); }
    } }, parts, done, remove && button(`Delete ${what}`, async () => {
      if (!(await ask(`Delete ${what}?`, warn, 'Delete'))) return;
      try { await change(remove); await gone(); toast('Deleted.'); } catch (err) { fail('This was not deleted. Try again.')(err); }
    }, 'plain red wide')), {
      closeLabel: 'Back',
      leave: async () => {
        if (!dirty || await ask('Discard your changes?', 'What you entered here has not been saved.', 'Discard', 'Keep editing')) await back();
        return false;
      },
    });
    return { touched: () => { dirty = true; }, busy: (on) => { done.disabled = on; } };
  }

  async function share(words) {
    try {
      if (navigator.share) await navigator.share({ text: words }); else { await navigator.clipboard.writeText(words); toast('Copied. Paste it into a message.'); }
    } catch (err) { if (err.name !== 'AbortError') fail('It could not be shared.')(err); }
  }

  /* ---------- Main screen ---------- */
  const isDue = (j, now) => j.date <= now && !(j.repeat === 'once' && j.done);
  const mapBeds = (garden) => (garden?.beds || []).filter((b) => b.kind === 'bed');

  const show = screen(async () => {
    const doc = await load();
    const now = iso(new Date());
    const late = doc.jobs.filter((j) => isDue(j, now)).length;
    const children = doc.people.filter((p) => p.role === 'child');
    openSheet('Family', [
      rows([
        row('Household jobs', doc.jobs.length ? plural(doc.jobs.length, 'job') : 'Who does what, and when', showJobs, late > 0 && `${late} due`),
        row('Vacation care', doc.trip.leave ? `${short(doc.trip.leave)} to ${short(doc.trip.back)}` : 'A care sheet for whoever helps', showTrip),
        row('People', doc.people.length ? plural(doc.people.length, 'person', 'people') : 'Add your family first', showPeople),
        row('Safety for children', 'Jobs for grown-ups only, and Poison Help', () => showSafety(show)),
      ]),
      h('h3', {}, 'Children’s gardens'),
      rows(children.map((p) => row(p.name, `Ages ${AGES[p.age]}`, () => showChild(p.id)))) || hint('Add a child under People to start their garden.'),
      button('Add a child', () => editPerson(null, show, 'child')),
    ]);
  });

  /* ---------- People ---------- */
  const showPeople = screen(async () => {
    const { people } = await load();
    openSheet('People', [
      hint('Names stay in this app on your phone, and in any backup you make.'),
      rows(people.map((p) => row(p.name, p.role === 'child' ? `Child, ${AGES[p.age]}` : 'Grown-up', () => editPerson(p.id, showPeople)))) || h('p', { className: 'empty' }, 'No one added yet.'),
      button('Add a person', () => editPerson(null, showPeople), 'wide'),
    ], backTo(show));
  });

  const editPerson = screen(async (id, back, role = 'grown', gone = back) => {
    const [doc, garden] = await Promise.all([load(), Store.getGarden()]);
    const old = doc.people.find((p) => p.id === id);
    const beds = mapBeds(garden);
    const name = nameBox(old?.name);
    const kind = choose([['grown', 'Grown-up'], ['child', 'Child']], old?.role ?? role);
    const age = choose(Object.entries(AGES), old?.age ?? 'middle');
    const known = beds.some((b) => b.id === old?.bedId);
    const bed = choose([['', 'None yet'], ...beds.map((b) => [b.id, b.name]), ['own', 'Type it in']], known ? old.bedId : old?.bedName ? 'own' : '');
    const typed = textBox(known ? '' : old?.bedName, { maxLength: 60, placeholder: 'Pot by the back door' });
    const typedField = field('Name of their bed or pot', typed);
    const child = h('div', {}, field('Age', age), field('Their own bed', bed, beds.length ? '' : 'Beds from your garden map show up here.'), typedField);
    const sync = () => { child.hidden = kind.value !== 'child'; typedField.hidden = bed.value !== 'own'; };
    [kind, bed].forEach((el) => el.addEventListener('change', sync));
    sync();
    const key = old?.id ?? crypto.randomUUID();
    formSheet(old ? 'Edit person' : kind.value === 'child' ? 'Add a child' : 'Add a person', [field('Name', name), field('Child or grown-up', kind), child], {
      back, gone, what: 'this person', warn: 'Their journal, challenges and checks go too. Household jobs they had stay on the list for anyone.',
      save: (d) => put(d.people, { ...(old ? {} : cleanPerson({ id: key })), id: key, name: name.value.trim(), role: kind.value, age: age.value,
        bedId: bed.value === 'own' ? '' : bed.value, bedName: bed.value === 'own' ? typed.value.trim() : beds.find((b) => b.id === bed.value)?.name ?? '' }),
      remove: old && ((d) => { d.people = drop(d.people, key); }),
    });
  });

  /* ---------- One child ---------- */
  const jobsOf = (p) => [...JOBS[p.age], ...p.own.map((j) => [j.id, j.text])];
  const timesDone = (p) => Object.values(p.done).reduce((n, days) => n + days.length, 0);
  /* A screen for one child. Goes back to the start if the child was deleted. */
  const childScreen = (make) => screen(async (id, ...more) => {
    const p = (await load()).people.find((x) => x.id === id && x.role === 'child');
    if (p) await make(p, ...more); else await show();
  });

  const showChild = childScreen(async (p) => {
    const garden = await Store.getGarden();
    const now = iso(new Date());
    const bed = mapBeds(garden).find((b) => b.id === p.bedId)?.name || p.bedName;
    const jobs = jobsOf(p);
    const met = p.goals.filter((g) => sum(g.picked) >= g.target).length;
    const fullHunts = HUNTS.filter((x) => p.hunts[x.id].length === x.items.length).length;
    openSheet(p.name, [
      h('p', {}, bed ? `Their bed: ${bed}` : 'No bed of their own yet.'),
      rows([
        row('Garden jobs', `${jobs.filter(([key]) => p.done[key]?.includes(now)).length} of ${jobs.length} done today`, () => showKidJobs(p.id)),
        row('Growth journal', p.journal.length ? plural(p.journal.length, 'entry', 'entries') : 'Measure and draw how plants grow', () => showGrowth(p.id)),
        row('Harvest challenges', p.goals.length ? `${met} of ${p.goals.length} reached` : 'Pick a goal and count up to it', () => showGoals(p.id)),
        row('Scavenger hunts', fullHunts ? `${plural(fullHunts, 'hunt')} finished` : 'Lists for every season', () => showHunts(p.id)),
        row('Things to make and do', plural(ACTIVITIES.length, 'activity', 'activities'), () => showActivities(p.id)),
        row('Certificates', 'Print one to hang up', () => showAward(p.id)),
        row('Safety for children', 'Read this together', () => showSafety(() => showChild(p.id))),
      ]),
      button('Edit name, age or bed', () => editPerson(p.id, () => showChild(p.id), 'child', show)),
    ], backTo(show));
  });

  const showKidJobs = childScreen((p) => {
    const now = iso(new Date());
    const again = () => showKidJobs(p.id);
    const line = ([key, label]) => check(label, Boolean(p.done[key]?.includes(now)), (on) => changeChild(p.id, (x) => {
      const days = (x.done[key] || []).filter((d) => d !== now);
      x.done[key] = on ? [...days, now] : days;
    }), again);
    const box = textBox('', { required: true, maxLength: 120, pattern: '.*\\S.*', placeholder: 'Feed the birds' });
    const add = h('button', { className: 'second wide' }, 'Add job');
    openSheet('Garden jobs', [
      hint(`Ideas for ages ${AGES[p.age]}. Checks start fresh each day. ${plural(timesDone(p), 'job')} done so far.`),
      ...JOBS[p.age].map(line),
      p.own.length > 0 && h('h3', {}, 'Your own jobs'),
      ...p.own.map((j) => h('div', { className: 'entry-top' }, line([j.id, j.text]), h('button', { type: 'button', className: 'plain small', 'aria-label': `Remove ${j.text}`, onclick: async (e) => {
        const el = e.currentTarget;
        if (await ask('Remove this job?', 'Its checks go too.', 'Remove')) await tapped(el, () => changeChild(p.id, (x) => { x.own = drop(x.own, j.id); }), again);
      } }, 'Remove'))),
      h('form', { onsubmit: (e) => {
        e.preventDefault();
        const words = box.value.trim();
        if (words && !add.disabled) tapped(add, () => changeChild(p.id, (x) => { x.own.push({ id: crypto.randomUUID(), text: words }); }), again);
      } }, field('Add a job', box), add),
      hint('Ideas follow ', link('South Dakota State University Extension', 'https://extension.sdstate.edu/ages-stages-garden-ages-6-8'), ' and ', link('KidsGardening', 'https://kidsgardening.org/garden-activities-garden-age/'), '. You know best what your child is ready for.'),
    ], backTo(() => showChild(p.id)));
  });

  /* ---------- Growth journal ---------- */
  function svg(tag, props, ...kids) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(props).forEach(([k, v]) => el.setAttribute(k, v));
    el.append(...kids);
    return el;
  }
  const byDay = (items) => [...items].sort((a, b) => a.date.localeCompare(b.date));

  /* One line for one plant, starting from zero so the slope is honest. */
  function heightLine(plant, entries) {
    const [left, right, top, bottom] = [14, 306, 26, 128];
    const first = entries[0];
    const last = entries.at(-1);
    const span = new Date(last.date) - new Date(first.date);
    const tallest = Math.max(...entries.map((e) => e.height));
    const points = entries.map((e, i) => [
      left + (right - left) * (span ? (new Date(e.date) - new Date(first.date)) / span : i / (entries.length - 1)),
      bottom - (bottom - top) * (e.height / tallest)]);
    const words = (x, y, anchor, label) => svg('text', { x, y, 'text-anchor': anchor, 'font-size': 13, fill: 'currentColor' }, label);
    return h('div', { className: 'entry' },
      h('strong', {}, plant),
      svg('svg', { viewBox: '0 0 320 150', width: '100%', role: 'img', 'aria-label': `${plant} went from ${first.height} inches on ${short(first.date)} to ${last.height} inches on ${short(last.date)}` },
        svg('line', { x1: left, x2: right, y1: bottom, y2: bottom, stroke: 'currentColor', 'stroke-opacity': 0.3 }),
        svg('polyline', { points: points.map((x) => x.join(',')).join(' '), fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linejoin': 'round' }),
        ...points.map(([cx, cy], i) => svg('circle', { cx, cy, r: 4, fill: 'currentColor' }, svg('title', {}, `${short(entries[i].date)}: ${entries[i].height} inches`))),
        words(left, points[0][1] - 10, 'start', `${first.height} in`), words(right, points.at(-1)[1] - 10, 'end', `${last.height} in`),
        words(left, 145, 'start', short(first.date)), words(right, 145, 'end', short(last.date))));
  }

  const showGrowth = childScreen((p) => {
    const plants = new Map();
    for (const e of byDay(p.journal).filter((x) => x.height)) {
      const key = e.plant.trim().toLowerCase();
      plants.set(key, [...(plants.get(key) || []), e]);
    }
    openSheet('Growth journal', [
      button('Add an entry', () => editGrowth(p.id, null), 'wide'),
      ...[...plants.values()].filter((list) => list.length > 1).map((list) => heightLine(list.at(-1).plant, list)),
      ...byDay(p.journal).reverse().map((e) => h('div', { className: 'entry' },
        h('div', { className: 'entry-top' }, h('strong', {}, e.plant), button('Edit', () => editGrowth(p.id, e.id), 'plain small')),
        h('p', { className: 'sub' }, [longDay(e.date), e.height && `${e.height} inches tall`].filter(Boolean).join(' · ')),
        e.note && h('p', { className: 'lines' }, e.note),
        e.photo && h('div', { className: 'photos' }, h('img', { src: e.photo, alt: `${e.plant} on ${longDay(e.date)}` })))),
      !p.journal.length && h('p', { className: 'empty' }, 'Nothing written yet. Measure a plant today, and again next week. Two heights make a line.'),
    ], backTo(() => showChild(p.id)));
  });

  const toDataUrl = (blob) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  /* A small copy of a photo. Very busy pictures fall back to the tiny square one. */
  async function smallPhoto(file) {
    const url = await toDataUrl(await Store.shrink(file, 480));
    return isPhoto(url) ? url : Store.thumbnail(file);
  }

  const editGrowth = childScreen((p, id) => {
    const old = p.journal.find((e) => e.id === id);
    const back = () => showGrowth(p.id);
    const date = textBox(old?.date ?? iso(new Date()), { type: 'date', required: true });
    const plant = nameBox(old?.plant, 'Sunflower');
    plant.setAttribute('list', 'family-plants');
    const names = [...new Set([...p.journal.map((e) => e.plant), ...seeds.filter((s) => !s.wish).map((s) => s.name)])].sort((a, b) => a.localeCompare(b));
    const height = textBox(old?.height, { type: 'number', min: '0.1', max: '999', step: 'any', inputmode: 'decimal' });
    const note = notesBox(old?.note ?? '', 'The first flower opened');
    let photo = old?.photo ?? '';
    const strip = h('div', { className: 'photos' });
    const drawPhoto = () => strip.replaceChildren(...(photo ? [h('figure', {}, h('img', { src: photo, alt: 'Photo for this entry' }), button('Remove photo', () => { photo = ''; form.touched(); drawPhoto(); }, 'second small'))] : []));
    const read = async ([file]) => {
      form.touched(); form.busy(true);
      try { photo = await smallPhoto(file); drawPhoto(); } catch (err) { fail('That photo could not be read. Try another.')(err); }
      form.busy(false);
    };
    const key = old?.id ?? crypto.randomUUID();
    const form = formSheet(old ? 'Edit entry' : 'Add an entry', [
      field('Date', date), field('Plant', plant, 'Use the same name each time to get a line drawing.'), h('datalist', { id: 'family-plants' }, names.map((n) => h('option', { value: n }))),
      field('Height in inches', height), field('What did you notice?', note), strip,
      h('div', { className: 'row' }, fileButton('Take photo', { accept: 'image/*', capture: 'environment' }, read), fileButton('Choose photo', { accept: 'image/*' }, read)),
      hint('A small copy of the photo is kept here. One photo for each entry.'),
    ], {
      back, what: 'this entry',
      save: (doc) => { const x = doc.people.find((y) => y.id === p.id); if (x) put(x.journal, { id: key, date: date.value, plant: plant.value.trim(), height: Number(height.value) || null, note: note.value.trim(), photo }); },
      remove: old && ((doc) => { const x = doc.people.find((y) => y.id === p.id); if (x) x.journal = drop(x.journal, key); }),
    });
    drawPhoto();
  });

  /* ---------- Harvest challenges ---------- */
  const showGoals = childScreen((p) => {
    const again = () => showGoals(p.id);
    const edit = (id, work) => changeChild(p.id, (x) => { const g = x.goals.find((y) => y.id === id); if (g) work(g); });
    const part = (g) => {
      const so = sum(g.picked);
      const box = textBox('', { type: 'number', min: '0.01', max: '9999', step: 'any', inputmode: 'decimal', required: true });
      const add = h('button', { className: 'second' }, 'Add');
      return h('div', { className: 'entry' },
        h('div', { className: 'entry-top' }, h('strong', {}, g.what), so >= g.target && h('span', { className: 'flag rating' }, 'Goal reached'), button('Edit', () => editGoal(p.id, g.id), 'plain small')),
        h('p', {}, `${so} of ${g.target} ${g.unit}`),
        h('progress', { className: 'wide', max: g.target, value: Math.min(so, g.target), 'aria-label': `${g.what}: ${so} of ${g.target}` }),
        h('form', { className: 'row typed', onsubmit: (e) => {
          e.preventDefault();
          const n = Number(box.value);
          if (n > 0 && !add.disabled) tapped(add, () => edit(g.id, (x) => x.picked.push(n)), again);
        } }, field('Picked now', box), add),
        g.picked.length > 0 && button(`Take back the last ${g.picked.at(-1)}`, (e) => tapped(e.currentTarget, () => edit(g.id, (x) => x.picked.pop()), again), 'plain small'));
    };
    openSheet('Harvest challenges', [
      button('Add a challenge', () => editGoal(p.id, null), 'wide'), ...p.goals.map(part),
      !p.goals.length && h('p', { className: 'empty' }, 'No challenges yet. Try 20 cherry tomatoes or 3 pounds of beans.'),
      p.goals.length > 0 && hint('This count is just for fun. Write the real harvest under Kitchen.'),
    ], backTo(() => showChild(p.id)));
  });

  const editGoal = childScreen((p, id) => {
    const old = p.goals.find((g) => g.id === id);
    const what = nameBox(old?.what, 'Cherry tomatoes');
    const target = textBox(old?.target, { type: 'number', min: '0.1', max: '99999', step: 'any', inputmode: 'decimal', required: true });
    const unit = choose(PICKED_IN.map((u) => [u, u]), old?.unit ?? PICKED_IN[0]);
    const key = old?.id ?? crypto.randomUUID();
    const on = (doc, work) => { const x = doc.people.find((y) => y.id === p.id); if (x) work(x); };
    formSheet(old ? 'Edit challenge' : 'Add a challenge', [field('What to pick', what), h('div', { className: 'row' }, field('How many', target), field('Counted in', unit))], {
      back: () => showGoals(p.id), what: 'this challenge',
      save: (doc) => on(doc, (x) => put(x.goals, { ...(old ? {} : { picked: [] }), id: key, what: what.value.trim(), target: Number(target.value), unit: unit.value })),
      remove: old && ((doc) => on(doc, (x) => { x.goals = drop(x.goals, key); })),
    });
  });

  /* ---------- Scavenger hunts ---------- */
  const seasonOf = (date) => ['Winter', 'Spring', 'Summer', 'Fall'][Math.floor(((date.getMonth() + 1) % 12) / 3)];

  const showHunts = childScreen((p) => {
    const now = seasonOf(new Date());
    const order = [now, ...['Spring', 'Summer', 'Fall', 'Winter'].filter((s) => s !== now)];
    openSheet('Scavenger hunts', order.flatMap((season) => [h('h3', {}, season === now ? `${season}, right now` : season),
      rows(HUNTS.filter((x) => x.season === season).map((x) => row(x.name, `${p.hunts[x.id].length} of ${x.items.length} found`, () => showHunt(p.id, x.id), p.hunts[x.id].length === x.items.length && 'Finished')))]),
    backTo(() => showChild(p.id)));
  });

  const showHunt = childScreen((p, huntId) => {
    const hunt = HUNTS.find((x) => x.id === huntId);
    const found = p.hunts[huntId];
    const again = () => showHunt(p.id, huntId);
    openSheet(hunt.name, [
      h('p', {}, found.length === hunt.items.length ? 'You found them all!' : `${found.length} of ${hunt.items.length} found`),
      hint('Look, but don’t taste. Ask a grown-up before you pick or eat anything.'),
      ...hunt.items.map((item, i) => check(item, found.includes(i), (on) => changeChild(p.id, (x) => {
        const others = x.hunts[huntId].filter((n) => n !== i);
        x.hunts[huntId] = on ? [...others, i] : others;
      }), again)),
      found.length > 0 && button('Start this hunt over', async (e) => {
        const el = e.currentTarget;
        if (await ask('Start this hunt over?', 'All its checks will be cleared.', 'Start over')) await tapped(el, () => changeChild(p.id, (x) => { x.hunts[huntId] = []; }), again);
      }),
      Library.printButton('Print this hunt', () => [h('section', {}, h('h1', {}, hunt.name), h('p', { className: 'year' }, `${hunt.season} scavenger hunt`), printRows(hunt.items.map((what) => ({ what }))))]),
    ], backTo(() => showHunts(p.id)));
  });

  /* ---------- Activities ---------- */
  const showActivities = childScreen((p) => openSheet('Things to make and do', [
    hint('Do these together. Keep seeds and small things away from children under three.'),
    rows(ACTIVITIES.map((a) => row(a.name, a.need.slice(0, 3).join(', '), () => showActivity(p.id, a)))),
  ], backTo(() => showChild(p.id))));

  function showActivity(id, a) {
    const parts = () => [h('h3', {}, 'You need'), h('ul', {}, a.need.map((x) => h('li', {}, x))), h('h3', {}, 'Steps'), h('ol', {}, a.steps.map((x) => h('li', {}, x)))];
    openSheet(a.name, [
      ...parts(), a.from && hint('From ', link(...a.from), '.'),
      Library.printButton('Print this activity', () => [h('section', {}, h('h1', {}, a.name), ...parts())]),
    ], backTo(() => showActivities(id)));
  }

  /* ---------- Certificates ---------- */
  function certificate({ title, name, why, date, signed, look }) {
    return h('div', { className: `printout ${look}` }, h('section', { className: look === 'color' ? 'have' : '', style: `border: ${look === 'color' ? '6pt solid' : '6pt double'} currentColor; padding: 90pt 28pt; text-align: center; font-size: 15pt;` },
      h('p', {}, 'This certificate goes to'), h('h1', { style: 'font-size: 38pt; overflow-wrap: anywhere;' }, name), h('h3', { style: 'font-size: 24pt;' }, title),
      why && h('p', { style: 'overflow-wrap: anywhere;' }, why), h('p', { style: 'margin-top: 40pt;' }, longDay(date)), h('p', {}, `Signed: ${signed || '______________________'}`)));
  }

  const showAward = childScreen((p) => {
    const title = choose(AWARDS.map((x) => [x, x]), AWARDS[0]);
    const why = textBox('', { maxLength: 120, placeholder: 'For watering all summer' });
    const date = textBox(iso(new Date()), { type: 'date', required: true });
    const signed = textBox('', { maxLength: 60 });
    const look = choose(Object.entries(LOOKS), 'color');
    const tall = Math.max(0, ...p.journal.map((e) => e.height || 0));
    openSheet('Certificates', [
      hint(`So far ${p.name} has done ${plural(timesDone(p), 'garden job')}${tall ? ` and measured a plant ${tall} inches tall` : ''}.`),
      field('Certificate', title), field('What it is for', why, 'You can leave this blank.'), field('Date', date), field('Signed by', signed, 'Leave it blank to sign with a pen.'), field('Style', look),
      // The inside page carries the style you picked here, which wins over the planner's.
      Library.printButton('Print certificate', () => [certificate({ title: title.value, name: p.name, why: why.value.trim(), date: date.value || iso(new Date()), signed: signed.value.trim(), look: look.value })], () => look.value),
    ], backTo(() => showChild(p.id)));
  });

  /* ---------- Safety ---------- */
  function showSafety(back) {
    openSheet('Safety for children', [
      h('div', { className: 'glance' }, h('h3', {}, 'Poison Help'), h('a', { className: 'button wide', href: `tel:+${POISON.replaceAll('-', '')}` }, `Call ${POISON}`),
        h('p', {}, 'Free, day and night. Call 911 instead if someone collapses, has a seizure, has trouble breathing or can’t be woken up.'),
        hint('From ', link('America’s Poison Centers', 'https://poisoncenters.org/'), ' and ', link('Poison Control', 'https://www.poison.org/'), '.')),
      h('ul', { className: 'pairs' }, SAFETY.map(([name, words, from, href]) => h('li', {}, h('strong', {}, name), h('span', {}, words), hint('From ', link(from, href))))),
    ], backTo(back));
  }

  /* ---------- Household jobs ---------- */
  /* The next turn of a repeating job after `now`. */
  function nextDate(j, now) {
    const step = { daily: 1, weekly: 7 }[j.repeat];
    let next = later(j.date, step);
    if (next <= now) next = later(next, step * (Math.floor(Math.round((new Date(now) - new Date(next)) / 86400000) / step) + 1));
    return next;
  }
  /* Checking off a repeating job moves it to its next day. Unchecking puts it back. */
  function checkOff(j, on, now) {
    if (on === (j.done === now)) return;
    if (on) { j.was = j.date; j.done = now; if (j.repeat !== 'once') j.date = nextDate(j, now); } else { j.date = j.was || j.date; j.done = ''; j.was = ''; }
  }
  const nameOf = (doc, j) => doc.people.find((p) => p.id === j.who)?.name || 'Anyone';

  const showJobs = screen(async () => {
    const doc = await load();
    const now = iso(new Date());
    const jobs = byDay(doc.jobs);
    const line = (j) => {
      const done = j.done === now || (j.repeat === 'once' && Boolean(j.done));
      const when = done ? `Done ${short(j.done)}${j.repeat === 'once' ? '' : `, next ${short(j.date)}`}` : j.date < now ? `Was due ${short(j.date)}` : j.date === now ? 'Due today' : `Due ${short(j.date)}`;
      return h('li', { className: `job${done ? ' past' : ''}` },
        tick(done, `${j.text}, ${nameOf(doc, j)}`, (on) => change((d) => {
          const x = d.jobs.find((y) => y.id === j.id);
          if (x && !on && x.repeat === 'once') { x.done = ''; x.was = ''; } else if (x) checkOff(x, on, now);
        }), showJobs),
        h('div', {}, button(j.text, () => editJob(j.id), 'plain link'), h('span', { className: 'why' }, `${nameOf(doc, j)} · ${when}${j.repeat === 'once' ? '' : ` · ${REPEAT[j.repeat]}`}`)));
    };
    const part = (title, items) => items.length > 0 && h('div', {}, h('h3', {}, title), h('ul', { className: 'pairs' }, items.map(line)));
    const finished = jobs.filter((j) => j.done === now || (j.repeat === 'once' && j.done));
    const open = jobs.filter((j) => !finished.includes(j));
    const ahead = jobs.filter((j) => j.repeat !== 'once' || !j.done); // repeating jobs still have a next day
    openSheet('Household jobs', [
      button('Add a job', () => editJob(null), 'wide'),
      part('Due now', open.filter((j) => j.date <= now)), part('Coming up', open.filter((j) => j.date > now)), part('Done', finished),
      !jobs.length && h('p', { className: 'empty' }, 'No jobs yet. Add one and choose who does it.'),
      ahead.length > 0 && button('Share the list', () => share(listWords(doc, ahead))),
      ahead.length > 0 && hint('The list goes out as a plain message. It doesn’t update on its own, so send it again when things change.'),
      hint('Some jobs are for grown-ups only. See Safety for children on the Family screen.'),
    ], backTo(show));
  });

  function listWords(doc, jobs) {
    const names = [...new Set(jobs.map((j) => nameOf(doc, j)))].sort((a, b) => (a === 'Anyone') - (b === 'Anyone') || a.localeCompare(b));
    return ['Jobs to do', ...names.flatMap((name) => ['', name, ...jobs.filter((j) => nameOf(doc, j) === name)
      .map((j) => `- ${j.text} (${short(j.date)}${j.repeat === 'once' ? '' : `, ${REPEAT[j.repeat].toLowerCase()}`})`)])].join('\n');
  }

  const editJob = screen(async (id) => {
    const doc = await load();
    const old = doc.jobs.find((j) => j.id === id);
    const what = textBox(old?.text, { required: true, maxLength: 120, pattern: '.*\\S.*', placeholder: 'Water the pots' });
    const who = choose([['', 'Anyone'], ...doc.people.map((p) => [p.id, p.name])], old?.who ?? '');
    const date = textBox(old?.date ?? iso(new Date()), { type: 'date', required: true });
    const repeat = choose(Object.entries(REPEAT), old?.repeat ?? 'once');
    const key = old?.id ?? crypto.randomUUID();
    formSheet(old ? 'Edit job' : 'Add a job', [field('Job', what), field('Who', who, doc.people.length ? '' : 'Add names under People to choose one.'), field('When', date), field('Repeat', repeat)], {
      back: showJobs, what: 'this job',
      // A new date or repeat starts the job over, so an old check mark can't hide it.
      save: (d) => put(d.jobs, { id: key, text: what.value.trim(), who: who.value, date: date.value, repeat: repeat.value, ...(old && old.date === date.value && old.repeat === repeat.value ? {} : { done: '', was: '' }) }),
      remove: old && ((d) => { d.jobs = drop(d.jobs, key); }),
    });
  });

  /* ---------- Vacation care ---------- */
  const EXTRA = 14; // days before leaving that count as "before you leave", and days that count as picked lately

  /* Sorts the year's garden jobs around a trip. `start` is today or later. */
  function sortJobs(leave, back, today) {
    const [L, B] = [leave, back].map((d) => new Date(`${d}T00:00`));
    const from = addDays(L, -EXTRA);
    const out = { before: [], away: [], pick: [], wait: [] };
    const years = Array.from({ length: B.getFullYear() - L.getFullYear() + 2 }, (x, i) => L.getFullYear() - 1 + i);
    for (const j of years.flatMap((y) => yearJobs(y))) {
      if (Today.markOf(j) || j.to < today || j.to < from || j.from > B) continue;
      if (j.year < L.getFullYear() && !(j.k === 'pick' && Today.begun(j.seed.id, j.year))) continue; // only garlic and the like run into the next year
      if (j.k.startsWith('inside') && Today.doneOn(j.seed.id, j.year, j.k.replace('inside', 'out'))) continue;
      const item = { what: `${j.k === 'pick' ? '' : `${j.job}: `}${j.seed.name}${j.where ? `, ${j.where}` : ''}${j.job.startsWith('Should bloom') ? ' (flowers)' : ''}`, when: dates(j) };
      if (j.k === 'pick') { if (j.to >= L) out.pick.push(item); } else if (j.to > B) out.wait.push(item); else out[j.from <= L ? 'before' : 'away'].push(item);
    }
    return out;
  }

  /* When a household job comes up between the day after leaving and the day back. */
  function turns(j, leave, back) {
    const first = later(leave, 1);
    if (j.repeat === 'once') return !j.done && j.date > leave && j.date <= back ? short(j.date) : '';
    let date = j.date;
    if (date < first) date = nextDate(j, leave);
    if (date > back) return '';
    if (j.repeat === 'daily') return date > first ? `Every day from ${short(date)}` : 'Every day';
    const days = [];
    for (; date <= back; date = later(date, 7)) days.push(short(date));
    return days.join(', ');
  }

  /* What other parts of the app would remind you of on a day. One that fails is left out. */
  async function reminders(part, date) {
    try { return (await part.due(new Date(`${date}T00:00`))).map((r) => r.text).filter(Boolean); } catch (err) { console.error(err); return []; }
  }

  async function careSheet(doc) {
    const { leave, back, phone, where, notes } = doc.trip;
    const today = new Date(new Date().setHours(0, 0, 0, 0));
    const [garden, tasks, kitchen] = await Promise.all([Store.getGarden(), Store.getTasks(), Store.getDoc('kitchen')]);
    const jobs = sortJobs(leave, back, today);
    const own = tasks.own.filter((o) => !o.done).map((o) => ({ what: o.text, when: short(o.date), date: o.date }));
    const home = doc.jobs.map((j) => ({ what: j.text, when: turns(j, leave, back) })).filter((x) => x.when);
    const homeFirst = doc.jobs.filter((j) => j.repeat !== 'daily' && !(j.repeat === 'once' && j.done) && j.date <= leave).map((j) => ({ what: j.text, when: `${nameOf(doc, j)}, ${short(j.date)}` }));
    const due = async (part) => {
      const first = await reminders(part, leave);
      return { first, next: (await reminders(part, back)).filter((x) => !first.includes(x)) };
    };
    const beds = await due(Care);
    // Orders and the like can name other people, so these stay on your own list.
    const mine = await Promise.all([Market, Grounds, Doctor, Preserve].map(due));
    const lines = (items) => items.map((what) => ({ what }));
    const lately = iso(addDays(today, -EXTRA));
    const near = leave <= iso(addDays(today, EXTRA));
    const picked = near ? [...new Set(Kitchen.clean(kitchen).harvests.filter((x) => x.date >= lately).map((x) => seeds.find((s) => s.id === x.seedId)?.name || x.name))] : [];
    const known = mapBeds(garden);
    return {
      before: [...homeFirst, ...own.filter((o) => o.date <= leave), ...jobs.before, ...lines([...beds.first, ...mine.flatMap((x) => x.first)]), ...mine.flatMap((x) => x.next).map((what) => ({ what, when: 'Comes up while you’re away' }))],
      away: [...home, ...own.filter((o) => o.date > leave && o.date <= back), ...jobs.away, ...lines(beds.next)],
      pick: [...jobs.pick, ...picked.filter((name) => !jobs.pick.some((x) => x.what === name || x.what.startsWith(`${name}, `))).map((what) => ({ what, when: 'Picked lately, so look for more' }))],
      wait: jobs.wait,
      water: [...known.filter((b) => doc.water[b.id]).map((b) => ({ what: b.name, when: doc.water[b.id] })), ...(doc.otherWater ? [{ what: 'Everything else', when: doc.otherWater }] : [])],
      dry: known.filter((b) => !doc.water[b.id]).map((b) => b.name),
      phone, where, notes,
    };
  }

  /* The helper's part, in order: [heading, items or words, what to say when empty]. */
  const helperParts = (s) => [
    ['While you’re away', s.away, 'Nothing is planned for these days.'], ['Watering', s.water, 'No watering notes yet.'], ['May be ready to pick', s.pick, 'Nothing is expected to start.'],
    ['Where things are', s.where], ['Other notes', s.notes], ['Phone', s.phone],
  ].filter(([, body, empty]) => body.length || empty);
  const tripDates = (t) => `${short(t.leave)} to ${short(t.back)}`;
  const forHelper = (title) => title.replace('you’re', 'we’re');

  const careWords = (doc, s) => [`Garden care, ${tripDates(doc.trip)}`, ...helperParts(s).filter(([, body]) => body.length)
    .flatMap(([title, body]) => ['', forHelper(title), ...(typeof body === 'string' ? [body] : body.map((x) => `- ${x.what}${x.when ? `: ${x.when}` : ''}`))])].join('\n');

  const printRows = (items) => h('table', {}, h('tbody', {}, items.map((x) => h('tr', {}, h('td', {}, h('span', { className: 'tick' })), h('td', {}, x.what), h('td', {}, x.when ?? '')))));
  const carePages = (doc, s) => [
    h('section', {}, h('h1', {}, 'Garden care'), h('p', { className: 'year' }, tripDates(doc.trip)),
      ...helperParts(s).filter(([, body]) => body.length).flatMap(([title, body]) => [h('h3', {}, forHelper(title)), typeof body === 'string' ? h('p', { className: 'lines', style: 'white-space: pre-line;' }, body) : printRows(body)])),
    s.before.length > 0 && h('section', {}, h('h1', {}, 'Do before you leave'), h('p', { className: 'year' }, tripDates(doc.trip)), printRows(s.before)),
  ].filter(Boolean);

  const showTrip = screen(async () => {
    const doc = await load();
    if (!doc.trip.leave) {
      openSheet('Vacation care', [
        h('p', {}, 'Put in the dates you’ll be gone. You get a list to do before you leave, and a care sheet to send or print for your helper.'),
        button('Plan a trip', editTrip, 'wide'), button('Watering notes', editWater),
      ], backTo(show));
      return;
    }
    const s = await careSheet(doc);
    const items = (list, empty) => (list.length ? h('ul', { className: 'pairs' }, list.map((x) => h('li', {}, h('strong', {}, x.what), x.when && h('span', { className: 'why lines' }, x.when)))) : hint(empty));
    openSheet('Vacation care', [
      h('p', { className: 'hello' }, tripDates(doc.trip)),
      doc.trip.back < iso(new Date()) && h('p', { className: 'notice' }, 'This trip is over. Change the dates to plan the next one.'),
      h('h3', {}, 'Do before you leave'), items(s.before, 'Nothing from your lists is due by then.'),
      hint('Also pick everything ripe, pull weeds, and water well if dry days are coming. Skip fertilizer right before you go. From ', link('University of Vermont Extension', VACATION), '.'),
      ...helperParts(s).flatMap(([title, body, empty]) => [h('h3', {}, title), typeof body === 'string' ? h('p', { className: 'lines' }, body) : items(body, empty)]),
      s.pick.length > 0 && hint('Picking dates are estimates, counted from planting and the days to harvest for each seed.'),
      s.dry.length > 0 && hint(`No watering note yet for ${s.dry.join(', ')}.`),
      ...(s.wait.length ? [h('h3', {}, 'Can wait until you’re back'), items(s.wait)] : []),
      button('Change dates, phone and notes', editTrip), button('Watering notes', editWater),
      button('Share the care sheet', () => share(careWords(doc, s))),
      Library.printButton('Print the care sheet', () => carePages(doc, s)),
      hint('Your helper gets everything from “While you’re away” down through the phone number. Your own list prints on a second page.'),
    ], backTo(show));
  });

  const editTrip = screen(async () => {
    const { trip } = await load();
    const leave = textBox(trip.leave, { type: 'date', required: true });
    const back = textBox(trip.back, { type: 'date', required: true });
    const phone = textBox(trip.phone, { type: 'tel', maxLength: 40 });
    const where = notesBox(trip.where, 'Hose by the shed, baskets on the porch');
    const notes = notesBox(trip.notes, 'Keep what you pick');
    const sync = () => back.setCustomValidity(leave.value && back.value && back.value < leave.value ? 'Choose a day after you leave.' : new Date(back.value) - new Date(leave.value) > 366 * 864e5 ? 'That is more than a year away. Check the year.' : '');
    [leave, back].forEach((el) => el.addEventListener('input', sync));
    formSheet('Your trip', [
      h('div', { className: 'row' }, field('Leaving', leave), field('Coming back', back)),
      field('Phone number to call', phone, 'This goes on the sheet your helper gets.'), field('Where things are', where), field('Other notes', notes),
    ], {
      back: showTrip, what: 'this trip', warn: 'The dates are cleared. Your phone number and notes are kept for next time.',
      save: (d) => { d.trip = { leave: leave.value, back: back.value, phone: phone.value.trim(), where: where.value.trim(), notes: notes.value.trim() }; },
      remove: trip.leave && ((d) => { d.trip.leave = d.trip.back = ''; }),
    });
  });

  const editWater = screen(async () => {
    const [doc, garden] = await Promise.all([load(), Store.getGarden()]);
    const boxes = mapBeds(garden).map((b) => [b, notesBox(doc.water[b.id] ?? '', 'Every other morning, 10 minutes', 2)]);
    const other = notesBox(doc.otherWater, 'Pots on the porch, every day', 3);
    formSheet('Watering notes', [
      hint(boxes.length ? 'How should each bed be watered while you’re gone? Blank it out to remove a note.' : 'Beds from your garden map show up here once you add them under Garden.'),
      ...boxes.map(([b, box]) => field(b.name, box)), field(boxes.length ? 'Everything else' : 'What to water, and how', other),
    ], {
      back: showTrip,
      save: (d) => { boxes.forEach(([b, box]) => { d.water[b.id] = box.value.trim(); }); d.otherWater = other.value.trim(); },
    });
  });

  /* Household jobs for the Today screen. */
  async function due(today = new Date()) {
    try {
      const now = iso(today);
      const doc = await load();
      return byDay(doc.jobs).filter((j) => isDue(j, now)).map((j) => ({ text: `${nameOf(doc, j)}: ${j.text}${j.date < now && j.repeat !== 'daily' ? ` (late, was due ${short(j.date)})` : ''}` }));
    } catch (err) { console.error(err); return []; }
  }

  return { show: () => show(), showTrip: () => showTrip(), clean, due };
})();
