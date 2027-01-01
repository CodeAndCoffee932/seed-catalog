/* Ask a question: finds answers in your own records by looking for key words. It
   isn't an AI, it works with no signal, and it never changes or saves anything.
   When it doesn't understand, it says so and shows questions it can answer.

   Facts that aren't already in the other files were read on these pages (January 2027):
     Winter sowing, University of Minnesota Extension (January for seeds that need cold, through March for hardy annuals, how to set up a jug):
       https://extension.umn.edu/about/our-stories/news/yard-and-garden-news/jug-it-and-grow-winter-sowing-for-pollinator-gardens
     Winter sowing, University of Illinois Extension (which vegetables and flowers can take the cold, and which wait):
       https://extension.illinois.edu/news-releases/winter-seed-sowing
       https://extension.illinois.edu/blogs/over-garden-fence/2024-01-15-how-try-winter-sowing
     Plant families: https://extension.psu.edu/plant-rotation-in-the-garden-based-on-plant-families
     Garlic is dug around July 1 in central Maryland: https://extension.umd.edu/resource/growing-garlic-home-garden
     Annuals and herbs for pollinators, University of New Hampshire Extension:
       https://extension.unh.edu/resource/pollinator-plants-northern-new-england-gardens-fact-sheet */
const Ask = (() => {
  const JUGS = 'https://extension.umn.edu/about/our-stories/news/yard-and-garden-news/jug-it-and-grow-winter-sowing-for-pollinator-gardens';
  const COLD = 'https://extension.illinois.edu/news-releases/winter-seed-sowing';
  const ROTATION = 'https://extension.psu.edu/plant-rotation-in-the-garden-based-on-plant-families';
  const GARLIC = 'https://extension.umd.edu/resource/growing-garlic-home-garden';
  const BEES = 'https://extension.unh.edu/resource/pollinator-plants-northern-new-england-gardens-fact-sheet';

  /* Vegetables named by Illinois Extension as able to take an early start outside. */
  const TOUGH = ['Kale', 'Broccoli', 'Spinach', 'Brussels sprouts'];
  const NOT_SOWN = ['Garlic', 'Potato', 'Sweet potato']; // planted as cloves, tubers or slips
  /* Plants Penn State puts in a family that planner.js only knows by vegetable type. */
  const FAMILY = {
    Onions: ['Garlic', 'Leek', 'Chives'], 'Beets and spinach': ['Swiss chard'], 'Tomato family': ['Tomatillo', 'Potato'], 'Squash family': ['Gourd'],
    'Cabbage family': ['Cauliflower', 'Brussels sprouts', 'Collards', 'Kohlrabi', 'Rutabaga', 'Turnip', 'Mustard greens', 'Bok choy'],
    Carrots: ['Celery', 'Parsnip', 'Dill', 'Cilantro', 'Parsley', 'Fennel'], 'Lettuce and sunflowers': ['Endive', 'Radicchio'],
  };
  const VISITED = ['Sweet alyssum', 'Borage', 'Cosmos', 'Cleome', 'Sunflower', 'Zinnia', 'Black-eyed Susan', 'Coneflower (echinacea)',
    'Basil', 'Chives', 'Lavender', 'Oregano', 'Rosemary'];
  /* The same keys as JARS in kitchen.js, which has the numbers. */
  const PRODUCTS = {
    sauce: ['Tomato sauce, thin', 'quart'], thick: ['Tomato sauce, thick', 'quart'], crushed: ['Crushed tomatoes', 'quart'], whole: ['Whole tomatoes', 'quart'],
    juice: ['Tomato juice', 'quart'], salsa: ['Salsa', 'pint'], beans: ['Green beans', 'quart'], beansPint: ['Green beans', 'pint'],
    pickles: ['Dill pickles', 'quart'], picklesPint: ['Dill pickles', 'pint'], beets: ['Beets', 'quart'], carrots: ['Carrots', 'quart'], okra: ['Okra', 'quart'], peppers: ['Peppers', 'pint'],
  };
  const LATELY = 14; // days back that count as "picked lately", and days before a trip

  /* ---------- Small helpers ---------- */
  const DAY_NAME = { weekday: 'long', month: 'long', day: 'numeric' };
  const iso = (d) => d.toLocaleDateString('en-CA');
  const dayOf = (text) => new Date(`${text}T00:00`);
  const today = () => new Date(new Date().setHours(0, 0, 0, 0));
  const button = (label, onclick, className = 'second wide') => h('button', { type: 'button', className, onclick }, label);
  const link = (href, label) => h('a', { href, target: '_blank', rel: 'noopener' }, label);
  const hint = (...words) => h('p', { className: 'hint' }, ...words);
  const seedLink = (s) => button(s.name, () => showSeed(s.id), 'plain link');
  const why = (words) => words && h('span', { className: 'why' }, words);
  const MANY = { Bean: 'beans', Beet: 'beets', Carrot: 'carrots', Cucumber: 'cucumbers', Melon: 'melons', Onion: 'onions', Pea: 'peas', Pepper: 'peppers', Pumpkin: 'pumpkins', Radish: 'radishes', Sunflower: 'sunflowers', Tomato: 'tomatoes', Watermelon: 'watermelons' };
  const lower = (name) => MANY[name] || (name === 'Swiss chard' ? name : name.toLowerCase()).replace('brussels', 'Brussels');
  const owned = () => seeds.filter((s) => s.qty > 0 && !s.wish);
  const byName = (a, b) => a.name.localeCompare(b.name);
  const sayDays = (a, b) => (iso(a) === iso(b) ? shortDay(a) : `${shortDay(a)} to ${shortDay(b)}`);

  /* A list that starts short, with the rest folded away. */
  const SHORT = 12;
  const list = (items) => (items.length <= SHORT + 3 ? [h('ul', { className: 'pairs' }, items)] : [
    h('ul', { className: 'pairs' }, items.slice(0, SHORT)),
    h('details', {}, h('summary', {}, `Show ${items.length - SHORT} more`), h('ul', { className: 'pairs' }, items.slice(SHORT)))]);
  const group = (title, items) => (items.length ? [h('h3', {}, title), ...list(items)] : []);

  /* ---------- Reading the question ---------- */
  /* Words that are spelled right, so they aren't "corrected" into something else. */
  const TOPIC = 'weekend week month today tonight tomorrow winter stratify jars quarts pints sauce salsa pickles canning enough garden layout design rotation pollinators butterflies hummingbirds monarchs herbal vacation holiday travel leaving companion beside alongside neighbors together harvest gather ready inches apart spacing distance depth packets seeds variety varieties stored plant plants planting start starting sow sowing grow growing where which when after follow following before deep leave space close';
  const COMMON = 'about again along another anything been berries beach better black blue bought brown carry cherry children could during early every everything first fresh friends giant goes going golden gold good green have heirloom house keep kinds large later leaves left lemon little long many might much need needs never next orange organic other peach pears pink place please plane plate purple quick really red right round should small something still supper sweet thank their there these thing things think those three through time under until using water weeds what wheat white whole will with without would yellow year years your';
  const KNOWN = new Set(`${TOPIC} ${COMMON}`.split(' '));
  const STOP = new Set([...KNOWN, ...'a an and any are at be bed beds by can did do does for from get got how i if in into is it its me mix my of old on or our out put seed so some spot than that the them then to too more most jobs job tea teas bee bees away home gone trip pick deep next low ran run sale up us was we why you'.split(' ')]);

  const plain = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']s\b/g, '').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

  /* How many letters are wrong, added, missing or swapped. */
  function slips(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j += 1) d[0][j] = j;
    for (let i = 1; i <= a.length; i += 1) {
      for (let j = 1; j <= b.length; j += 1) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[a.length][b.length];
  }
  const isPlantWord = (w) => Plants.LIST.some((p) => p.match.exec(w)?.[0] === w);

  /* Mends small typing slips in longer words, like "tomatos" or "polinators". */
  function mend(text) {
    const words = new Set([...KNOWN, ...[...Plants.LIST, ...seeds].flatMap((x) => plain(x.name).split(' '))].filter((w) => w.length > 4));
    return plain(text).split(' ').map((w) => {
      if (w.length < 5 || /\d/.test(w) || KNOWN.has(w) || words.has(w) || isPlantWord(w)) return w;
      const near = [...words].filter((x) => x[0] === w[0] && Math.abs(x.length - w.length) < 3).map((x) => [slips(w, x), x]).sort((a, b) => a[0] - b[0])[0];
      return near && near[0] <= (w.length > 7 ? 2 : 1) ? near[1] : w;
    }).join(' ');
  }

  /* The plants named in the question, in order. Longer names win, so "sweet pea" isn't a pea. */
  function plantsIn(q) {
    const hits = Plants.LIST.flatMap((plant) => { const m = plant.match.exec(q); return m ? [{ plant, at: m.index, end: m.index + m[0].length }] : []; })
      .sort((a, b) => (b.end - b.at) - (a.end - a.at));
    const kept = [];
    for (const x of hits) if (!kept.some((k) => x.at < k.end && k.at < x.end)) kept.push(x);
    return kept.sort((a, b) => a.at - b.at);
  }

  /* Your own varieties named in the question, by full name or by a word only they would have. */
  function seedsIn(q, plants) {
    const padded = ` ${q} `;
    const isJustPlant = (name) => isPlantWord(name);
    const full = seeds.filter((s) => plain(s.name) && !isJustPlant(plain(s.name)) && padded.includes(` ${plain(s.name)} `));
    if (full.length) { const most = Math.max(...full.map((s) => plain(s.name).length)); return full.filter((s) => plain(s.name).length === most); }
    const part = seeds.map((s) => ({ s, n: plain(s.name).split(' ').filter((w) => w.length > 2 && !STOP.has(w) && !isPlantWord(w) && padded.includes(` ${w} `)).length }))
      .filter((x) => x.n && (!plants.length || plants.some((p) => p.plant === Plants.find(x.s))));
    const best = Math.max(0, ...part.map((x) => x.n));
    return part.filter((x) => x.n === best).map((x) => x.s);
  }

  function read(text) {
    const q = mend(text);
    const plants = plantsIn(q);
    const named = seedsIn(q, plants);
    // What is left once the names are taken out, so "Winter Density lettuce" isn't about winter.
    let rest = named.reduce((words, s) => ` ${words} `.replace(` ${plain(s.name)} `, '  '), q);
    for (const p of plantsIn(rest).reverse()) rest = `${rest.slice(0, p.at)} ${rest.slice(p.end)}`;
    const names = new Set(named.flatMap((s) => plain(s.name).split(' ')));
    rest = rest.split(' ').filter((w) => w && !(names.has(w) && !STOP.has(w))).join(' ');
    return { raw: text.toLowerCase(), q, rest: ` ${rest} `, plants: plants.map((p) => p.plant), named };
  }

  /* What the question is about: your seeds by that name, or a stand-in for the plant. */
  const standIn = (plant) => ({ id: '', name: plant.name, type: plant.type, months: [], qty: 0, guide: true });
  const sameKind = (plant) => seeds.filter((s) => Plants.find(s) === plant);
  const label = (r) => (r.named.length === 1 ? r.named[0].name : r.named.length ? 'those seeds' : lower(r.plants[0].name));
  function about(r) {
    if (r.named.length) return r.named;
    const mine = sameKind(r.plants[0]);
    const have = mine.filter((s) => s.qty > 0);
    return have.length ? have : mine.length ? mine : [standIn(r.plants[0])];
  }
  const nameLine = (s) => (s.guide ? h('strong', {}, s.name) : seedLink(s));
  const noneSaved = (items) => items[0].guide && hint('This one isn’t in your seed list, so this comes from growing guides only.');

  const MONTH = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
  const monthNumber = (word) => MONTHS.findIndex((m) => word.startsWith(m.toLowerCase()));

  /* The days a question means: "this weekend", "next week", "in April". */
  function daysMeant(rest, now = today()) {
    const dow = now.getDay();
    const saturday = addDays(now, dow === 0 ? 6 : 6 - dow);
    const monday = addDays(now, dow === 0 ? 1 : 8 - dow);
    const named = new RegExp(`\\b(?:in|during|for|by) ${MONTH}\\b`).exec(rest);
    if (/\bnext weekend\b/.test(rest)) { const from = dow === 0 ? saturday : addDays(saturday, 7); return ['next weekend', from, addDays(from, 1)]; }
    if (/\bweekend\b/.test(rest)) return dow === 0 ? ['this weekend', now, now] : ['this weekend', saturday, addDays(saturday, 1)];
    if (/\bnext week\b/.test(rest)) return ['next week', monday, addDays(monday, 6)];
    if (/\bnext month\b/.test(rest)) return ['next month', new Date(now.getFullYear(), now.getMonth() + 1, 1), new Date(now.getFullYear(), now.getMonth() + 2, 0)];
    if (/\bmonth\b/.test(rest)) return ['this month', now, new Date(now.getFullYear(), now.getMonth() + 1, 0)];
    if (named) {
      const m = monthNumber(named[1]);
      const year = now.getFullYear() + (m < now.getMonth() ? 1 : 0);
      const first = new Date(year, m, 1);
      return [`in ${first.toLocaleDateString('en-US', { month: 'long' })}`, first < now ? now : first, new Date(year, m + 1, 0)];
    }
    if (/\btomorrow\b/.test(rest)) return ['tomorrow', addDays(now, 1), addDays(now, 1)];
    if (/\b(today|tonight|now)\b/.test(rest)) return ['today', now, now];
    return ['in the next 7 days', now, addDays(now, 6)];
  }

  /* Two dates from words like "June 5 to 12", "6/5 to 6/12" or "a week from June 5". Blank when it can't tell. */
  function tripDates(raw, now = today()) {
    const real = (y, m, d) => { const x = new Date(y, m, d); return x.getMonth() === m && x.getDate() === d ? x : null; };
    const next = (m, d, year, after) => {
      if (year) return real(year < 100 ? 2000 + year : year, m, d);
      const x = real(after.getFullYear(), m, d);
      return x && x < after ? real(after.getFullYear() + 1, m, d) : x;
    };
    const ending = '(?:st|nd|rd|th)?';
    const found = [];
    const look = (re, make) => { for (const m of raw.matchAll(re)) if (!found.some((f) => m.index < f.end && f.at < m.index + m[0].length)) found.push({ at: m.index, end: m.index + m[0].length, ...make(m) }); };
    look(/\b(\d{4})-(\d\d)-(\d\d)\b/g, (m) => ({ year: +m[1], m: m[2] - 1, d: +m[3] }));
    look(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d\d))?\b/g, (m) => ({ m: m[1] - 1, d: +m[2], year: +m[3] || 0 }));
    look(new RegExp(`\\b${MONTH}\\.? (?:the )?(\\d{1,2})${ending}\\b(?:,? (\\d{4})\\b)?`, 'g'), (m) => ({ m: monthNumber(m[1]), d: +m[2], year: +m[3] || 0 }));
    look(new RegExp(`\\b(\\d{1,2})${ending} (?:of )?${MONTH}\\b(?:,? (\\d{4})\\b)?`, 'g'), (m) => ({ m: monthNumber(m[2]), d: +m[1], year: +m[3] || 0 }));
    found.sort((a, b) => a.at - b.at);
    const long = /\b(?:for )?(a|one|two|three|\d{1,2}) (day|week)s?\b/.exec(raw);
    const days = long ? ({ a: 1, one: 1, two: 2, three: 3 }[long[1]] || Number(long[1])) * (long[2] === 'week' ? 7 : 1) : 0;
    let from = null; let to = null;
    if (found.length) {
      const [a, b] = found;
      from = next(a.m, a.d, a.year, now);
      const same = new RegExp(`^\\s*(?:to|through|thru|until|till|and|-|–)\\s*(?:the )?(\\d{1,2})${ending}\\b`).exec(raw.slice(a.end));
      if (from && b) to = next(b.m, b.d, b.year, from);
      else if (from && same) to = real(from.getFullYear(), from.getMonth(), Number(same[1]));
      else if (from && days) to = addDays(from, days);
    } else if (/\btomorrow\b/.test(raw)) { from = addDays(now, 1); to = days ? addDays(from, days) : null; }
    else if (/\b(?:next week|weekend)\b/.test(raw)) [, from, to] = daysMeant(` ${raw} `, now);
    return [from && iso(from), to && from && to >= from ? iso(to) : ''].map((x) => x || '');
  }

  const NUMBERS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, dozen: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100 };
  function numberIn(q) {
    const digits = /\b\d{1,4}\b/.exec(q);
    if (digits) return Number(digits[0]);
    const words = q.split(' ').filter((w) => NUMBERS[w]);
    return words.at(-1) === 'dozen' && words.length > 1 ? NUMBERS[words.at(-2)] * 12 : NUMBERS[words[0]] || 0;
  }

  /* ---------- Jobs ---------- */
  /* Open jobs that overlap these days, the soonest to end first. */
  function jobsIn(from, to) {
    const years = Array.from({ length: to.getFullYear() - from.getFullYear() + 2 }, (_, i) => from.getFullYear() - 1 + i);
    return years.flatMap((y) => yearJobs(y)).filter((j) => j.to >= from && j.from <= to && !Today.markOf(j)
      && (j.year >= from.getFullYear() || (j.k === 'pick' && Today.begun(j.seed.id, j.year))) // only garlic and the like run into the next year
      && !(j.k.startsWith('inside') && Today.doneOn(j.seed.id, j.year, j.k.replace('inside', 'out')))).sort((a, b) => a.to - b.to || byName(a.seed, b.seed));
  }
  const jobLine = (j) => h('li', {}, seedLink(j.seed), why(`${j.job}${j.where ? ` in ${j.where}` : ''}: ${dates(j)}`));
  const ownLine = (o) => h('li', {}, h('strong', {}, o.text), why(`Your own job, ${longDay(o.date)}`));
  const ownJobs = async (from, to) => (await Store.getTasks()).own.filter((o) => !o.done && o.date >= from && o.date <= to).sort((a, b) => a.date.localeCompare(b.date));
  const FROM_JOBS = 'Your seed list, your garden plan, what you have checked off, and planting times counted from your average frost dates.';

  /* ---------- Answers ----------
     Each gives { title, body, based, go }. `based` says where it comes from and
     `go` is the buttons: [label, what it opens]. */
  function winter() {
    const now = today();
    const month = now.getMonth();
    const open = month < 3 || (month === 11 && now.getDate() >= 21);
    const rows = { cold: [], hardy: [], later: [] };
    let others = 0;
    for (const s of owned().sort(byName)) {
      const plant = Plants.find(s);
      const treat = s.treat || plant?.treat || '';
      const hardy = s.hardy || plant?.hardy || '';
      const kind = categoryOf(s);
      const fact = treat.startsWith('Cold') ? 'cold' : hardy === 'Yes' && (kind === 'Flower' || kind === 'Herb' || TOUGH.includes(plant?.name)) ? 'hardy' : hardy.startsWith('Yes') ? 'later' : '';
      if (!fact || NOT_SOWN.includes(plant?.name)) { others += 1; continue; }
      const own = fact === 'cold' ? s.treat : s.hardy;
      rows[fact].push(h('li', {}, seedLink(s), why(`${fact === 'cold' ? 'Needs a cold spell to sprout' : `Frost hardy: ${hardy.toLowerCase()}`}, from ${own ? 'your seed’s page' : 'growing guides'}`), Today.doneOn(s.id, Guide.season(), 'jug') && h('span', { className: 'have' }, 'Already in a winter jug')));
    }
    const any = rows.cold.length + rows.hardy.length + rows.later.length;
    return {
      title: 'Winter sowing',
      body: [
        !open && h('p', { className: 'notice' }, 'It isn’t the season now. Winter sowing starts around January and runs through March. These are the ones to save for it.'),
        !any && h('p', {}, 'None of the seeds you have are known to need cold or to be frost hardy.'),
        ...group(!open ? 'Need a cold spell' : month === 1 || month === 2 ? 'Need a cold spell. January is best, so don’t wait' : 'Sow now: they need a cold spell', rows.cold),
        ...group(open ? 'Hardy enough to sow now through March' : 'Hardy, for January through March', rows.hardy),
        ...group(month === 2 ? 'Can take a light frost, so sow these now' : 'Wait until closer to spring, about March', rows.later),
        others > 0 && hint(`${others} of your other ${others === 1 ? 'seeds is' : 'seeds are'} left out, because frost can hurt them or no hardiness is known.`),
        any > 0 && h('p', {}, 'How: cut a clear milk jug most of the way around. Make holes in the bottom and leave the cap off. Add 3 inches of damp potting soil, sow, tape it shut and set it outside in the snow and rain.'),
      ],
      based: ['Your seed list, plus winter sowing advice from ', link(JUGS, 'University of Minnesota Extension'), ' and ', link(COLD, 'University of Illinois Extension'), '. The guides name only some plants. The rest are sorted by how hardy they are, so try a few first.'],
      go: [['See the whole year', showPlan]],
    };
  }

  async function start(r) {
    const [words, from, to] = daysMeant(r.rest);
    const jobs = jobsIn(from, to);
    const planting = jobs.filter((j) => j.sow || /^(inside|out|jug|chill|more)/.test(j.k));
    const other = jobs.filter((j) => !planting.includes(j));
    const mine = await ownJobs(iso(from), iso(to));
    const months = new Set();
    for (let d = new Date(from); d <= to; d = addDays(d, 1)) months.add(d.getMonth() + 1);
    const chosen = owned().filter((s) => s.months?.some((m) => months.has(m)) && !planting.some((j) => j.seed.id === s.id)).sort(byName);
    return {
      title: `What to start ${words}`,
      body: [
        hint(iso(from) === iso(to) ? from.toLocaleDateString('en-US', DAY_NAME) : `${from.toLocaleDateString('en-US', DAY_NAME)} to ${to.toLocaleDateString('en-US', DAY_NAME)}`),
        !planting.length && !chosen.length && h('p', {}, 'None of your seeds are due to be started or planted then.'),
        ...group('Start or plant', planting.map(jobLine)),
        ...group('You chose this month to sow', chosen.map((s) => h('li', {}, seedLink(s), why(`Sow in ${s.months.map((m) => MONTHS[m - 1]).join(', ')}`)))),
        ...group('Other jobs', [...mine.map(ownLine), ...other.map(jobLine)]),
      ],
      based: [FROM_JOBS, ' Check the forecast before you plant outside.'],
      go: [['Open Today', () => Today.show()], ['See the whole year', showPlan]],
    };
  }

  async function plan() {
    const beds = ((await Store.getGarden())?.beds || []).filter((b) => b.kind === 'bed').length;
    const have = owned().length;
    return {
      title: 'Plan your garden',
      body: [
        h('p', {}, 'The Garden screen does this for you. It picks a bed for each seed you own, rotates plant families, keeps good neighbors together, and works out how many plants fit and how many seeds to start.'),
        h('p', {}, !beds ? 'First add a picture of your garden, or a blank grid, and mark your beds.' : !have ? 'First add some seeds, so there is something to plan with.'
          : `You have ${have} ${have === 1 ? 'variety' : 'varieties'} and ${beds} ${beds === 1 ? 'bed' : 'beds'} marked. Open the Garden screen and tap Suggest a plan. Nothing changes until you do.`),
      ],
      based: ['Your seeds and the beds on your garden map.'],
      go: [['Open the Garden screen', () => Garden.show()]],
    };
  }

  function productIn(r) {
    const { q } = r;
    const pint = /\bpints?\b/.test(q) && !/\bhalf pints?\b/.test(q);
    const named = r.plants.map((p) => p.name);
    if (/\bsalsa\b/.test(q)) return 'salsa';
    if (/\bpickl/.test(q)) return named.every((n) => n === 'Cucumber' || n === 'Dill') ? (pint ? 'picklesPint' : 'pickles') : '';
    if (/\bsauce\b/.test(q)) return named.every((n) => n === 'Tomato') ? (/\bthick\b/.test(q) ? 'thick' : 'sauce') : '';
    if (named[0] === 'Tomato') return /\bjuice\b/.test(q) ? 'juice' : /\bcrushed\b/.test(q) ? 'crushed' : /\bwhole\b/.test(q) ? 'whole' : '';
    return { Bean: pint ? 'beansPint' : 'beans', Beet: 'beets', Carrot: 'carrots', Okra: 'okra', Pepper: 'peppers' }[named[0]] || '';
  }

  function jars(r) {
    const key = productIn(r);
    const unit = PRODUCTS[key]?.[1];
    const asked = numberIn(r.q);
    // Jars in a size the kitchen doesn't count that food in are turned into the size it does.
    const size = /\bhalf pints?\b/.test(r.q) ? 1 : /\bpints?\b/.test(r.q) ? 2 : /\bquarts?\b/.test(r.q) ? 4 : 0;
    const count = asked && size && unit ? Math.ceil((asked * size) / (unit === 'quart' ? 4 : 2)) : asked;
    const product = h('select', {}, h('option', { value: '' }, 'Choose one'), Object.entries(PRODUCTS).map(([k, [name, jar]]) => h('option', { value: k }, `${name} (${jar}s)`)));
    product.value = key;
    const many = textBox(count || '', { type: 'number', min: '1', max: '9999', step: '1', inputmode: 'numeric' });
    const answer = h('p', { className: 'lines' });
    let turn = 0;
    async function work() {
      const mine = turn += 1;
      if (!product.value || !many.value || !many.validity.valid) { answer.textContent = 'Choose what you want to put up and a whole number of jars.'; return; }
      let found = null;
      try { found = await Kitchen.plantsFor?.(product.value, Number(many.value)); } catch (err) { console.error(err); }
      if (mine === turn) answer.textContent = found?.text || 'That couldn’t be worked out here. Open the Kitchen and tap Grow enough for.';
    }
    product.addEventListener('change', work);
    many.addEventListener('input', work);
    work();
    return {
      title: 'Plants for your jars',
      body: [field('What do you want to put up?', product), field('How many jars?', many), count !== asked && hint(`You asked for ${asked}. In ${unit}s that is ${count}.`), answer],
      based: ['The Kitchen’s numbers for pounds in a jar and pounds from a plant, or your own if you changed them there. It is an estimate, because weather and variety change a harvest a lot.'],
      go: [['Open the Kitchen', () => Kitchen.show()]],
    };
  }

  const familyOf = (s) => Planner.familyOf(s.type) || Object.keys(FAMILY).find((f) => FAMILY[f].includes(Plants.find(s)?.name)) || '';

  function after(r) {
    const now = today();
    const year = Guide.season();
    const first = about(r)[0];
    const plant = Plants.find(first);
    const name = label(r);
    const crop = Planner.familyOf(first.type) ? Planner.CROPS[first.type] : null;
    const family = familyOf(first);
    const garlic = plant?.name === 'Garlic';
    const planted = Guide.jobs(first, year).find((j) => j.k === 'out');
    const days = harvestDays(first);
    const free = garlic ? new Date(year, 6, 1) : planted && days ? addDays(planted.to, days + 14) : null;
    const title = `What can follow ${name}`;
    const based = [`Plant families and planting times in this app${garlic ? ', with garlic dug around July 1, from ' : ', and plant families from '}`,
      garlic ? link(GARLIC, 'University of Maryland Extension') : link(ROTATION, 'Penn State Extension'), '. Dates are counted from your average frosts.'];
    const go = [['Open the Garden screen', () => Garden.show()]];
    if (!family) return { title, body: [h('p', {}, `The app has no plant family for ${name}, so it can’t say what should follow.`)], based: ['The plant families in this app.'], go };

    const rule = h('p', {}, `Skip anything else in the same group (${family.toLowerCase()}) in that spot for about ${Planner.ROTATE} years. It helps keep pests and disease down.`);
    if (crop?.stays) {
      const next = owned().filter((s) => familyOf(s) && familyOf(s) !== family).sort(byName);
      return { title, body: [h('p', {}, `The app plans on ${name} staying in the bed until fall, so there is usually no time for another crop that year.`), rule,
        ...group('From your seeds, for the next year', next.map((s) => h('li', {}, seedLink(s), why(familyOf(s)))))], based, go };
    }
    const ready = free && free > now ? free : now;
    const fits = (s) => {
      if (!familyOf(s) || familyOf(s) === family) return null;
      const jobs = Guide.second(s, year);
      const out = jobs.at(-1);
      const from = out && (out.from > ready ? out.from : ready);
      return out && out.to >= addDays(from, 6) ? { s, from, to: out.to, pots: jobs.length > 1 ? jobs[0] : null } : null; // at least a week to do it in
    };
    const mine = owned().map(fits).filter(Boolean).sort((a, b) => a.to - b.to || byName(a.s, b.s));
    const types = Object.keys(Planner.CROPS).filter((type) => Planner.familyOf(type) && !mine.some((x) => x.s.type === type) && fits({ type, name: type }));
    return {
      title,
      body: [
        free && h('p', {}, `${first.guide || !first.days ? 'By the usual dates' : 'By your seed’s days to harvest'}, the spot opens up around ${shortDay(free)}, ${free.getFullYear()}.`),
        rule,
        ...group('From your seeds', mine.map((x) => h('li', {}, seedLink(x.s),
          why(`${x.pots ? 'Plant out' : 'Sow'} ${sayDays(x.from, x.to)}${x.pots ? `. Start it in pots ${dates(x.pots)}` : ''}`)))),
        !mine.length && h('p', {}, 'None of the seeds you have fit in the time left before frost.'),
        types.length > 0 && hint(`Others that fit, if you get the seed: ${types.map(lower).join(', ')}.`),
      ],
      based, go,
    };
  }

  const cautions = (herb) => h('ul', { className: 'pairs' }, herb.care.map(([words, from]) => h('li', {}, h('span', {}, words), from !== 'No source found' && why(`From ${from}`))));

  function tea() {
    const herbs = (Library.HERBS || []).filter((x) => /\btea\b/i.test(x.kitchen));
    const go = [['Open the herb library', () => Library.showHerbs()]];
    if (!herbs.length) return { title: 'Herbs for tea', body: [h('p', {}, 'Search for “tea” in the herb library, and read each herb’s cautions before you use it.')], based: ['The herb library.'], go };
    const mine = herbs.map((x) => ({ x, have: owned().filter((s) => Library.isHerb(x, s)) })).filter((m) => m.have.length);
    return {
      title: 'Herbs for tea',
      body: [
        h('p', { className: 'notice' }, 'This is not medical advice. Ask a doctor or pharmacist before using any herb as medicine, and if you take a blood thinner, ask before you drink herbal tea.'),
        !mine.length && h('p', {}, 'None of the seeds you have are listed as tea herbs.'),
        ...mine.flatMap(({ x, have }) => [
          h('h3', {}, x.name), h('ul', { className: 'pairs' }, have.map((s) => h('li', {}, seedLink(s), why(`Pick: ${x.part}`)))),
          h('p', {}, h('strong', {}, 'Cautions')), cautions(x)]),
        mine.length < herbs.length && hint(`${mine.length ? 'Other tea herbs' : 'Tea herbs'} in the library: ${herbs.filter((x) => !mine.some((m) => m.x === x)).map((x) => x.name).join(', ')}. Read their cautions there.`),
      ],
      based: ['Your seed list and the herb library, which names a source for its cautions.'], go,
    };
  }

  async function bees() {
    const reason = (s) => {
      const plant = Plants.find(s)?.name;
      if (VISITED.includes(plant)) return `Listed for pollinators by New Hampshire or Minnesota Extension${plant === 'Sunflower' ? '. Kinds without pollen don’t help' : plant === 'Zinnia' ? '. Only some kinds help' : categoryOf(s) === 'Herb' ? '. Let it bloom' : ''}`;
      if (plant === 'Milkweed') return 'Listed for pollinators by Minnesota Extension';
      const herb = (Library.HERBS || []).find((x) => /^Yes/.test(x.bees) && Library.isHerb(x, s));
      return herb ? `${herb.bees.replace(/^Yes, (.)/, (m, a) => a.toUpperCase())} Let it bloom.` : '';
    };
    const mine = owned().sort(byName).map((s) => [s, reason(s)]).filter(([, words]) => words);
    const grown = new Set(Grounds.clean(await Store.getDoc('grounds')).have);
    const natives = Object.values(Grounds.NATIVES || {}).filter((p) => !grown.has(p.key));
    const some = [...new Set([4, 7, 9].flatMap((m) => natives.filter((p) => p.months.includes(m)).slice(0, 2)))]; // spring, summer and fall
    return {
      title: 'Plants for pollinators',
      body: [
        ...group('From your seeds', mine.map(([s, words]) => h('li', {}, seedLink(s), why(words)))),
        !mine.length && h('p', {}, 'None of the seeds you have are on the lists this app uses.'),
        ...group('Native plants to add', some.map((p) => h('li', {}, h('strong', {}, p.name), why(`Blooms ${p.months.map((m) => MONTHS[m - 1]).join(', ')}. Helps: ${p.helps}`)))),
        hint('Try to have something in bloom from spring to fall.'),
      ],
      based: ['Your seed list, the herb library, ', link(BEES, 'University of New Hampshire Extension'), ' and ', link(JUGS, 'University of Minnesota Extension'), some.length > 0 && '. Native plants are from the list under Trees, water and greenhouse', '.'],
      go: [['Open Trees, water and greenhouse', () => Grounds.show()]],
    };
  }

  function away(r) {
    const [from, to] = tripDates(r.raw);
    const now = iso(today());
    const leave = textBox(from, { type: 'date', min: now });
    const back = textBox(to, { type: 'date', min: now });
    const area = h('div', {});
    let turn = 0;
    async function work() {
      const mine = turn += 1;
      if (!leave.value || !back.value || back.value < leave.value || leave.value < now) { area.replaceChildren(h('p', {}, back.value && leave.value ? 'Check the dates. The day back can’t be before the day you leave, and both have to be coming up.' : 'Fill in both dates to see the jobs.')); return; }
      const [L, B] = [leave.value, back.value].map(dayOf);
      if ((B - L) / 86400000 > 366) { area.replaceChildren(h('p', {}, 'That is more than a year. Choose closer dates.')); return; }
      try {
        const early = addDays(L, -LATELY) > today() ? addDays(L, -LATELY) : today();
        const jobs = jobsIn(early, B);
        const own = await ownJobs(now, back.value);
        if (mine !== turn) return;
        const todo = jobs.filter((j) => j.k !== 'pick');
        const before = [...own.filter((o) => o.date <= leave.value).map(ownLine), ...todo.filter((j) => j.from <= L).map(jobLine)];
        const during = [...own.filter((o) => o.date > leave.value).map(ownLine), ...todo.filter((j) => j.from > L).map(jobLine)];
        area.replaceChildren(...group('Before you leave', before), ...group('Comes up while you’re away', during),
          ...group('May be ready to pick, if you planted it', jobs.filter((j) => j.k === 'pick' && j.to >= L).map(jobLine)),
          ...(before.length + during.length ? [] : [h('p', {}, 'No planting jobs fall in those days.')]));
      } catch (err) { fail('Your jobs could not be opened. Try again.')(err); }
    }
    leave.addEventListener('change', work);
    back.addEventListener('change', work);
    work();
    return {
      title: 'While you’re away',
      body: [h('div', { className: 'row' }, field('Leaving', leave), field('Back home', back)), area],
      based: [FROM_JOBS, ' Watering and household jobs aren’t shown here. Vacation care under Family has those, with a sheet for your helper. Enter your dates there too.'],
      go: [Family.showTrip ? ['Open Vacation care', () => Family.showTrip()] : ['Open Family for vacation care', () => Family.show()]],
    };
  }

  async function more() {
    const now = today();
    const year = now.getFullYear() - (now.getMonth() >= 10 ? 0 : 1); // the last season that is finished
    const [kitchen, market, picked] = await Promise.all([Store.getDoc('kitchen').then(Kitchen.clean), Store.getDoc('market').then(Market.clean), Kitchen.poundsByType?.(year)]);
    const reasons = new Map();
    const add = (name, words) => reasons.set(name, [...(reasons.get(name) || []), words]);
    const typeOf = (x) => { const s = seeds.find((y) => y.id === x.seedId); const type = s?.type || x.type; return !type || ['Other', 'Herb', 'Flower'].includes(type) ? s?.name || x.name : type; };
    const pounds = (n) => `${Math.round(n * 10) / 10} ${n === 1 ? 'pound' : 'pounds'}`;
    for (const [type, goal] of Object.entries((picked && kitchen.goals[year]) || {})) if ((picked[type] || 0) < goal) add(type, `You picked ${pounds(picked[type] || 0)} in ${year}. Your goal was ${pounds(goal)}.`);
    for (const name of new Set(kitchen.pantry.map((p) => p.name))) {
      const items = kitchen.pantry.filter((p) => p.name === name);
      if (items.every((p) => p.amount === 0)) add(typeOf(items[0]), `${name} ran out in the pantry.`);
    }
    for (const p of market.products) if (p.sale && p.stock === 0 && market.sales.some((s) => s.productId === p.id && s.status !== 'ordered')) add(typeOf(p), `${p.name} is sold out.`);
    const low = seeds.filter((s) => !s.wish && (s.qty === 0 || isLow(s))).sort(byName);
    const rows = [...reasons].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
    return {
      title: 'What to grow more of',
      body: [
        ...group('Worth growing more', rows.map(([name, words]) => h('li', {}, h('strong', {}, name), words.map(why)))),
        !rows.length && h('p', {}, 'Nothing in your records points to one yet. It looks for goals you missed, pantry items that ran out and products that sold out, so log those in the Kitchen and under Selling.'),
        ...group('Get more seed before you plant', low.map((s) => h('li', {}, seedLink(s), h('span', { className: 'flags' }, flags(s)), why(s.qty === 0 ? 'None left' : `${amount(s)} left`)))),
      ],
      based: [picked ? `Your ${year} harvest goals, your pantry, what you sell and your seed counts.` : 'Your pantry, what you sell and your seed counts. Harvest goals are in the Kitchen.'],
      go: [['Open the Kitchen', () => Kitchen.show()], ['Shopping list on Today', () => Today.show()]],
    };
  }

  async function pick() {
    const now = today();
    const since = iso(addDays(now, -LATELY));
    const jobs = jobsIn(now, now).filter((j) => j.k === 'pick' && categoryOf(j.seed) !== 'Flower');
    const planted = (j) => Today.doneOn(j.seed.id, j.year, 'out');
    const { harvests } = Kitchen.clean(await Store.getDoc('kitchen'));
    const lately = new Map();
    for (const x of harvests.filter((y) => y.date >= since && y.date <= iso(now)).sort((a, b) => a.date.localeCompare(b.date))) lately.set(seeds.find((s) => s.id === x.seedId)?.name || x.name, x);
    const line = (j) => h('li', {}, seedLink(j.seed), why(`${planted(j) ? `Planted ${shortDay(planted(j))}. ` : ''}Usually starts ${dates(j)}${j.where ? `, in ${j.where}` : ''}`));
    const sure = jobs.filter(planted);
    const maybe = jobs.filter((j) => !planted(j));
    return {
      title: 'What you may be able to pick',
      body: [
        ...group('Picked lately, so look for more', [...lately].map(([name, x]) => h('li', {}, h('strong', {}, name), why(`Last picked ${longDay(x.date)}`)))),
        ...group('Marked as planted, and about ready', sure.map(line)),
        ...group('About ready, if you planted it on time', maybe.map(line)),
        !lately.size && !jobs.length && h('p', {}, 'Nothing is expected to be ready now, and no harvest was logged in the last two weeks.'),
      ],
      based: ['Your harvest log, what you checked off as planted, and the usual days to harvest. The app can’t see your garden, so go by how it looks.'],
      go: [['Log a harvest in the Kitchen', () => Kitchen.show()]],
    };
  }

  function have(r) {
    const found = r.named.length ? r.named : r.plants.length ? sameKind(r.plants[0]) : [];
    const based = ['Your seed list.'];
    if (!r.named.length && !r.plants.length) {
      const words = r.rest.split(' ').filter((w) => w && !STOP.has(w) && w !== 'there').join(' ');
      if (words) {
        return { title: 'Not in your seed list', body: [h('p', {}, `No seed in your list matches “${words}”. Check the spelling, or search the list on the first screen.`)], based, go: [['Open the seed list', closeSheet]] };
      }
      const all = owned();
      const count = all.reduce((sum, s) => sum + (Store.seedsLeft(s) || 0), 0);
      const blank = all.filter((s) => Store.seedsLeft(s) === null).length;
      return { title: 'Your seeds', body: [h('p', {}, `You have ${all.length} ${all.length === 1 ? 'variety' : 'varieties'}${count ? `, with about ${seedWords(count)}` : ''}.`),
        blank > 0 && hint(`${blank} ${blank === 1 ? 'variety has' : 'varieties have'} no seed count saved, so ${blank === 1 ? 'it isn’t' : 'they aren’t'} in that number.`)], based, go: [['Open the seed list', closeSheet]] };
    }
    const line = (s) => {
      if (s.wish) return h('li', {}, seedLink(s), why('On your wish list. You don’t have it yet.'));
      const inside = seedsText(s);
      return h('li', {}, seedLink(s), h('span', { className: 'flags' }, flags(s)),
        why(s.qty === 0 ? 'You have none left.' : `You have ${amount(s)}${inside ? `, ${inside.toLowerCase()}` : ''}.${!inside && s.unit === 'packets' ? ' The number of seeds isn’t saved.' : ''}`),
        why(s.place ? `Kept in: ${s.place}` : 'No storage place saved.'),
        why(s.year ? `Packed for ${s.year}. ${isOld(s) ? `It is old. Seed like this is usually good through ${lastGoodYear(s)}, so test a few first.` : `Usually good through ${lastGoodYear(s)}.`}` : 'No packet year saved, so the app can’t tell if it is old.'));
    };
    const name = r.named.length ? label(r) : lower(r.plants[0].name);
    return {
      title: `Your seeds: ${name}`,
      body: found.length ? list([...found].sort((a, b) => (b.qty > 0) - (a.qty > 0) || byName(a, b)).map(line)) : [h('p', {}, `No. Your seed list has no ${name}.`)],
      based: found.some((s) => s.year) ? ['Your seed list. How long seed stays good is a general guide for that type.'] : based,
      go: found.length === 1 ? [[`Open ${found[0].name}`, () => showSeed(found[0].id)]] : [['Open the seed list', closeSheet]],
    };
  }

  function nextTo(r) {
    const subjects = about(r);
    const first = subjects[0];
    const name = label(r);
    const other = r.plants.find((p) => p !== Plants.find(first));
    const { good, apart } = Guide.companions(first, seeds);
    const row = (x) => h('li', {}, h('strong', {}, x.partner), h('span', { className: 'proof' }, x.evidence), why(x.why), x.have.length > 0 && h('span', { className: 'have' }, `You have: ${x.have.join(', ')}`));
    let pair = null;
    if (other) {
      const m = Guide.match(first, standIn(other));
      pair = h('p', {}, m.score > 0 ? `Yes, ${name} and ${lower(other.name)} are good neighbors. ${m.why}. (${m.evidence})` : m.score < 0 ? `Better not to put ${lower(other.name)} there. ${m.why}. (${m.evidence})` : `The app has nothing for or against ${lower(other.name)} next to ${name}.`);
    }
    return {
      title: `What goes next to ${name}`,
      body: [pair, ...group('Good neighbors', good.map(row)), ...group('Keep apart', apart.map(row)), !good.length && !apart.length && h('p', {}, `The app has no companion notes for ${name}.`)],
      based: ['The companion list in this app. Studies means research backs it. Practical is a plain growing reason. Tradition is common advice with little testing.'],
      go: [first.guide ? ['Open the Garden screen', () => Garden.show()] : [`Open ${first.name}`, () => showSeed(first.id)]],
    };
  }

  function when(r) {
    const items = about(r);
    const year = Guide.season();
    const now = today();
    const rows = items.map((s) => {
      const first = Guide.jobs(s, year);
      const out = first.find((j) => j.k === 'out');
      const days = harvestDays(s);
      const jobs = [...first, ...(out && days ? [{ job: categoryOf(s) === 'Flower' ? 'Should bloom, about' : 'Start picking, about', ...pickDates(s, out.from, out.to) }] : []), ...Guide.second(s, year)];
      return h('li', {}, nameLine(s),
        s.when && why(`The packet says: ${s.when}`), s.months?.length > 0 && why(`You chose to sow in ${s.months.map((m) => MONTHS[m - 1]).join(', ')}`),
        jobs.map((j) => why(`${j.job}: ${dates(j)}${j.note ? `. ${j.note}` : ''}${j.from <= now && j.to >= now ? ' (now)' : j.to < now ? ' (past)' : ''}`)),
        !jobs.length && !s.when && !s.months?.length && why('No planting time is known. Follow the packet.'));
    });
    return {
      title: `When to ${/\b(pick|harvest|dig|ready|ripe)/.test(r.rest) ? 'plant and pick' : 'plant'} ${label(r)}`,
      body: [noneSaved(items), hint(`Dates for ${year}`), ...list(rows)],
      based: ['Your seed’s own page first, then growing guides counted from your average frost dates. If the packet says something different, go by the packet.'],
      go: [items[0].guide ? ['See the whole year', showPlan] : [`Open ${items[0].name}`, () => showSeed(items[0].id)]],
    };
  }

  function depth(r) {
    const items = about(r);
    const facts = { depth: 'Planting depth', space: 'Between plants', rows: 'Between rows' };
    const rows = items.map((s) => {
      const plant = Plants.find(s);
      const lines = Object.entries(facts).map(([key, name]) => (s[key] ? `${name}: ${s[key]} (your seed’s page)` : plant?.[key] ? `${name}: ${plant[key]} (growing guides)` : `${name}: not known`));
      return h('li', {}, nameLine(s), lines.map(why));
    });
    return {
      title: `Depth and spacing for ${label(r)}`,
      body: [noneSaved(items), ...list(rows)],
      based: ['What is saved on your seed’s page first, then growing guides. If the packet says something different, go by the packet.'],
      go: [items[0].guide ? ['Open the seed list', closeSheet] : [`Open ${items[0].name}`, () => showSeed(items[0].id)]],
    };
  }

  /* ---------- Matching ----------
     Tried from the top, so the more exact questions come first. */
  const subject = (r) => r.named.length + r.plants.length > 0;
  /* Things it has no answers for, even when a plant or a day is named too. */
  const OTHER = /\b(why|kill\w*|spray\w*|bugs?|pests?|aphids?|beetles?|worms?|slugs?|deer|rabbits?|disease\w*|sick|blight|mildew|wilt\w*|yellow(ing)?|spots|dying|died|dead|recipes?|cook|bake|fertiliz\w*|feed|prune|pruning|weeds?|water|watering|weather|rain|forecast|frost|price|cost|worth|sell|poison\w*|toxic|safe to eat|eat the|leaves|leaf|who|calories|kilos?)\b/;
  const ASKS = {
    away: (r) => /\b(away|vacation|holiday|out of town|trips?|travel\w*|not home)\b/.test(r.rest) || (/\b(gone|leave|leaving)\b/.test(r.rest) && (Boolean(tripDates(r.raw)[0]) || /\b(home|town|we|im)\b/.test(r.rest)) && !/\b(space|between|inches)\b/.test(r.rest)),
    winter: (r) => /\b(winter ?(sow\w*|sew\w*|seed\w*)|cold strat\w*|stratif\w*|milk jugs?|jugs?|in the snow|(sow|start|plant|put)\w* .*\b(in|this|over|for) (the )?winter)\b/.test(r.rest) && !subject(r),
    tea: (r) => /\b(teas?|tisanes?)\b/.test(r.rest) && !/\bcompost\b/.test(r.rest),
    bees: (r) => /\b(pollinat\w*|bees?|bumblebees?|honeybees?|butterfl\w*|hummingbirds?|monarchs?)\b(?! (balm|weed))/.test(r.rest),
    jars: (r) => /\b(jars?|quarts?|pints?|sauce|salsa|pickles?|canning|juice)\b/.test(r.q) && (/\b(how (many|much)|enough|plants needed)\b/.test(r.q) || (numberIn(r.q) > 0 && /\b(jars?|quarts?|pints?)\b/.test(r.q)))
      && !(/\b(do i have|have i got|left|in the pantry|did i)\b/.test(r.q) && !/\benough\b/.test(r.q)),
    more: (r) => /\b((grow|plant|raise|sow) (\w+ )?more|more of|(run|ran|running) (out|low|short)|short (on|of)|not enough)\b/.test(r.rest),
    after: (r) => subject(r) && !new RegExp(`\\bafter (?:the )?(?:${MONTH}|\\d|today|tomorrow|this|next)\\b`).test(r.rest) && /\b(after|follow\w*|replace\w*|once|(goes?|put|plant) (in|into) .*(spot|place|bed)|(are|is|when) .*(done|finished|come out|pulled))\b/.test(r.rest),
    nextTo: (r) => subject(r) && /\b(next to|beside|near|alongside|companions?|neighbou?rs?|together|buddies|friends?|get along|(go|goes|grow|grows|plant|planted|pair|pairs|good|bad|well) (\w+ )?(with|by))\b/.test(r.rest),
    depth: (r) => subject(r) && /\b(deep\w*|depth|apart|spac\w*|distance|inches|how (far|close)|between|bury)\b/.test(r.rest),
    have: (r) => /\b(do (i|we) (still )?(have|own)|(have|has) (i|we) got|got any|have any|any .*left|how (many|much) (\w+ )?(seeds?|packets?)|how many .*\b(have|left)|where(?! (should|can|could|to|do (i|we) (plant|put|sow)))|kept|stored|how old|too old|old|still good|expired?|out of date)\b/.test(r.rest) && !/\b(need|time|room|space|enough|seedlings?|transplant\w*)\b/.test(r.rest),
    when: (r) => subject(r) && !/\b(how many|where|cut(ting)? back|trim\w*|thin|thinning|divide|dividing)\b/.test(r.rest) && /\b(when|what (month|time|date|week)|how (early|late|soon)|too (early|late)|time (to|for)|start|sow\w*|(can|do|should) (i|we) plant|planting (time|dates?)|ready)\b/.test(r.rest),
    plan: (r) => !subject(r) && /\b((plan|design|lay ?out|map|arrange|organize|suggest)\w* .*\b(garden|beds?|plot|year|spring)|(garden|bed|planting) (plan|layout|design|map)|where (should|do|can) (i|we) (plant|put)|what goes (where|in (which|each))|which bed)\b/.test(r.rest),
    pick: (r) => !subject(r) && /\b(pick|picking|harvest\w*|ripe|gather|for (dinner|supper)|ready to eat|(is|s|whats|anything) ready)\b/.test(r.rest),
    start: (r) => !subject(r) && /\b(start\w*|sow\w*|plant|planting|jobs?|chores|to ?do|do (i|we) (need|have)|do (in|on|for|with|this|next|today|now))\b/.test(r.rest)
      && (/\b(weekend|week|month|today|tomorrow|now|next|soon)\b/.test(r.rest) || new RegExp(`\\b(in|during|for) ${MONTH}\\b`).test(r.rest)),
  };
  const ANSWERS = { away, winter, tea, bees, jars, more, after, nextTo, depth, have, when, plan, pick, start };

  function understand(text) {
    const r = read(text);
    if (!r.q) return null;
    const topic = Object.keys(ASKS).find((key) => ASKS[key](r));
    // "After frost" and watering while you're away are fine. Other off-topic words mean a different question.
    const free = ['away', 'more'].includes(topic);
    const off = OTHER.exec(r.rest.replace(/\b(after|before|last|first|the) (\w+ )?frost\b/g, ' '));
    if (topic === 'after' && /\bafter (the )?(\w+ )?frost\b/.test(r.rest)) return { topic: 'when', r };
    if (topic && !(off && !free)) return { topic, r };
    // Just a name, like "Cherokee Purple?"
    return !topic && subject(r) && !r.rest.split(' ').some((w) => w && !['my', 'seed', 'seeds', 'the', 'any'].includes(w)) ? { topic: 'have', r } : null;
  }

  /* ---------- Screen ---------- */
  /* Questions to tap. They use your own seeds where they can. */
  function examples() {
    const mine = owned().sort(byName);
    const crop = mine.find((s) => Planner.familyOf(s.type) && Guide.companions(s, []).good.length)?.type;
    const plants = lower(crop || 'Tomato');
    const seed = mine.find((s) => seedsIn(plain(s.name), plantsIn(plain(s.name))).length === 1)?.name || plants;
    return ['What should I start this weekend?', 'What should I start this month?', 'What can I winter sow now?', 'Plan my garden with seeds I own', 'How many tomatoes for 20 jars of sauce?',
      'What can I plant after garlic?', `What can go next to ${plants}?`, `When do I plant ${plants}?`, `How deep and how far apart for ${plants}?`, `Do I have ${seed}?`,
      'Which of my seeds make herbal tea?', 'What can I plant for pollinators?', 'What can I pick tonight?', 'What should I grow more of?', 'I’m away next week. What needs doing?'];
  }

  /* The examples that share the most words with a question that wasn't understood. */
  function closest(text) {
    const words = new Set(mend(text).split(' ').filter((w) => w.length > 3 && !['what', 'when', 'should', 'have', 'with', 'which', 'that', 'this'].includes(w)));
    return examples().map((x, i) => ({ x, i, n: plain(x).split(' ').filter((w) => words.has(w)).length })).sort((a, b) => b.n - a.n || a.i - b.i).slice(0, 4).map((e) => e.x);
  }

  let asked = ''; // keeps the question while you look at a seed and come back

  function show() {
    const box = textBox(asked, { type: 'search', maxLength: 200, placeholder: 'When do I plant peas?', enterkeyhint: 'go' });
    const answer = h('div', { role: 'status' });
    const chips = (items) => h('div', { className: 'chips wrap' }, items.map((x) => h('button', { type: 'button', className: 'chip', onclick: () => { box.value = x; reply(); } }, x)));
    let turn = 0;

    async function reply(stay = false) {
      const mine = turn += 1;
      asked = box.value.trim();
      if (!asked) { answer.replaceChildren(hint('Type a question, or tap one below.')); return; }
      const found = understand(asked);
      let parts;
      if (/\b(ate|eaten|swallow\w*|poison\w*|toxic)\b/i.test(asked) && !/\b(deer|rabbits?|groundhogs?|bugs?|birds?|slugs?|something|what) (has |have )?(ate|eaten)\b/i.test(asked)) {
        parts = [h('h3', { className: 'hello' }, 'Ask Poison Help'), h('p', {}, 'This app can’t say what is safe to eat. If a person ate or touched something that may be poisonous, call Poison Help now. Don’t wait for them to feel sick. If they collapse, have a seizure, or can’t be woken or breathe, call 911.'),
          h('a', { className: 'button wide', href: 'tel:+18002221222' }, 'Call 1-800-222-1222'), h('p', {}, 'For a pet, call your vet or ASPCA Poison Control at 888-426-4435.')];
      } else if (!found) {
        parts = [h('h3', { className: 'hello' }, 'I don’t know that one'), h('p', {}, 'That question wasn’t understood, so there is no answer to give. The closest ones it can answer are:'), chips(closest(asked))];
      } else {
        try {
          const a = await ANSWERS[found.topic](found.r);
          parts = [h('h3', { className: 'hello' }, a.title), ...a.body, h('p', { className: 'hint' }, h('strong', {}, 'Based on: '), ...a.based.filter(Boolean)), ...a.go.map(([name, open]) => button(name, open))];
        } catch (err) { if (mine === turn) fail('Your records could not be opened. Try again.')(err); return; }
      }
      if (mine !== turn) return; // a newer question was asked
      answer.replaceChildren(h('section', { className: 'field' }, parts.filter(Boolean)));
      if (!stay) { box.blur(); form.scrollIntoView({ block: 'start' }); sheet.scrollTop = Math.max(0, form.offsetTop - 80); }
    }

    const form = h('form', { onsubmit: (e) => { e.preventDefault(); reply(); } }, field('Your question', box), h('button', { className: 'wide' }, 'Find the answer'));
    openSheet('Ask a question', [
      h('p', {}, 'This answers from your own records. It can’t chat.'),
      form, answer, h('h3', {}, 'Questions you can tap'), chips(examples()),
    ]);
    if (asked) reply(true);
  }

  return { show };
})();
