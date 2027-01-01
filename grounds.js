/* Trees and berries, watering, the greenhouse, new beds and native plants.
   Saved as one record: { id: 'grounds', trees, zones, rain, soil, meter, hot, places, plans, have }. */
const Grounds = (() => {
  const ID = 'grounds';
  const PSU = 'https://extension.psu.edu/';

  /* ---------- Fruit facts ----------
     years = usual years from planting to the first real fruit, [fewest, most].
       Apple and pear (third to fifth year): Penn State, home-orchards-why-is-there-no-fruit-on-my-tree
       Peach and sweet cherry: University of Connecticut, https://homegarden.cahnr.uconn.edu/?p=361
       Plum and tart cherry: Iowa State, https://yardandgarden.extension.iastate.edu/faq/how-soon-will-newly-planted-fruit-tree-begin-bear-fruit
       Berries and grapes: NC State table 14-1, https://content.ces.ncsu.edu/14-small-fruits
       Fig (second or third year): University of Maryland, https://extension.umd.edu/resource/growing-figs-maryland
     partner = does it need a different variety nearby? Tree fruit: the same Penn State page.
       Berries, grapes and plum kinds: https://yardandgarden.extension.iastate.edu/how-to/pollination-requirements-tree-and-small-fruits
       Fig: the Maryland page.
     prune = [first day, last day, in words], from Penn State:
       Apple and pear, late winter before the leaves: apple-production (February and March here are an estimate)
       Peach, late March to early May: peach-production
       Plum and cherry, never January to March, because of canker: pruning-and-training-home-fruit-trees-to-an-open-center
         That page goes by bloom, so the April dates here are an estimate for this area.
       Blueberry, March: pruning-blueberries-in-home-fruit-plantings
       Raspberry and blackberry, March: pruning-brambles-in-home-fruit-plantings
       Grape, December to March: backyard-grape-growing
       Strawberry, renewed right after the June harvest: growing-strawberries (dates here are an estimate)
       Fig, March or April: the Maryland page. */
  const APPLE_PRUNE = ['02-01', '03-31', 'February or March, before the leaves open. The months are an estimate.'];
  const STONE = 'Just before bloom until 2 weeks after the petals fall. April is an estimate, so go by the bloom. Not January to March, because winter cuts let in a disease called canker.';
  const FRUIT = {
    apple: { label: 'Apple', years: [3, 5], partner: 'yes', prune: APPLE_PRUNE, page: 'apple-production',
      tip: 'Thin the young fruit within 2 to 4 weeks after bloom, to one in each cluster. Dwarf trees fruit sooner than full-size ones.' },
    pear: { label: 'Pear', years: [3, 5], partner: 'yes', prune: APPLE_PRUNE, page: 'home-orchards-why-is-there-no-fruit-on-my-tree',
      tip: 'Thin the young fruit within 2 to 4 weeks after bloom, to one in each cluster.' },
    peach: { label: 'Peach', years: [3, 4], partner: 'no', prune: ['03-20', '05-07', 'Late March to early May, every year'], page: 'peach-production',
      tip: 'Thin the young fruit to one every 8 to 12 inches along the branch.' },
    plum: { label: 'Plum', years: [3, 5], partner: 'maybe', prune: ['04-01', '05-07', STONE], page: 'pruning-and-training-home-fruit-trees-to-an-open-center' },
    cherry: { label: 'Cherry, tart', years: [3, 5], partner: 'no', prune: ['04-01', '05-07', STONE], page: 'pruning-and-training-home-fruit-trees-to-an-open-center' },
    sweet: { label: 'Cherry, sweet', years: [5, 7], partner: 'yes', prune: ['07-01', '07-15', 'After picking, or in early July'], page: 'pruning-and-training-home-fruit-trees-to-an-open-center',
      tip: 'A few newer varieties can fruit alone, so check the label. Bing, Lambert and Napoleon do not help each other.' },
    blueberry: { label: 'Blueberry', years: [3, 3], partner: 'better', prune: ['03-01', '03-31', 'March'], page: 'pruning-blueberries-in-home-fruit-plantings',
      tip: 'Take off all the flower buds in the first year so the bush can grow.' },
    raspberry: { label: 'Raspberry', years: [2, 2], partner: 'no', prune: ['03-01', '03-31', 'March. Also cut out canes that have finished fruiting, right after picking.'], page: 'pruning-brambles-in-home-fruit-plantings',
      tip: 'Kinds that fruit in fall can be mowed to 1 or 2 inches while they are resting, for one fall crop.' },
    blackberry: { label: 'Blackberry', years: [2, 2], partner: 'no', prune: ['03-01', '03-31', 'March. Also cut out canes that have finished fruiting, right after picking.'], page: 'pruning-brambles-in-home-fruit-plantings' },
    grape: { label: 'Grape', years: [3, 3], partner: 'no', prune: ['12-01', '03-31', 'December to March'], page: 'backyard-grape-growing',
      tip: 'Most of last year’s growth comes off. Penn State says about 90 percent on a grown vine.' },
    strawberry: { label: 'Strawberry', years: [1, 2], partner: 'no', prune: ['06-20', '07-20', 'June kinds: mow the leaves and thin the plants right after the last picking. The dates are an estimate.'], page: 'growing-strawberries',
      job: 'Mow and thin June strawberries after the last picking', tip: 'Take the flower buds off June kinds in the first year. Kinds that fruit all summer are not mowed.' },
    fig: { label: 'Fig', years: [2, 3], partner: 'no', prune: ['03-01', '04-30', 'March or April'], link: 'https://extension.umd.edu/resource/growing-figs-maryland', tip: 'Figs need protecting from winter cold here. Wear gloves, because the sap can irritate skin.' },
    other: { label: 'Other' },
  };
  const PARTNER = {
    yes: 'Needs a different variety nearby', no: 'Fruits with just one variety',
    maybe: 'Depends on the kind. European plums can usually fruit alone. Japanese and American plums need another variety.',
    better: 'Fruits alone, but gives more and bigger berries with a second variety',
  };
  const TREE_LOG = { pruned: 'Pruned', fed: 'Fed', sprayed: 'Sprayed', thinned: 'Thinned', picked: 'Picked', pest: 'Pest or disease', note: 'Note' };

  /* ---------- Water facts ----------
     1 to 1.5 inches a week, less for small plants and more for big ones, is Penn State:
       determining-how-long-to-run-drip-irrigation-systems-for-vegetables
     The middle number is halfway between. 2 inches when it is over 90°F is University of Illinois:
       https://extension.illinois.edu/blogs/flowers-fruits-and-frass/2020-07-03-how-much-water-does-your-garden-need
     0.623 gallons covers 1 square foot 1 inch deep: Iowa State,
       https://yardandgarden.extension.iastate.edu/faq/how-long-does-it-take-provide-right-amount-water-when-i-irrigate */
  const DRIP_PAGE = `${PSU}determining-how-long-to-run-drip-irrigation-systems-for-vegetables`;
  const HOT_PAGE = 'https://extension.illinois.edu/blogs/flowers-fruits-and-frass/2020-07-03-how-much-water-does-your-garden-need';
  const LEAK_PAGE = 'https://www.epa.gov/watersense/home-maintenance';
  const GALLONS = 0.623;
  const HOT = 2;
  const STAGES = {
    small: { label: 'Small plants (1 inch a week)', inches: 1 },
    middle: { label: 'Growing fast (1¼ inches)', inches: 1.25 },
    big: { label: 'Big, flowering or fruiting (1½ inches)', inches: 1.5 },
    none: { label: 'Nothing growing now', inches: 0 },
  };
  const WAYS = { drip: 'Drip', sprinkler: 'Sprinkler', hand: 'By hand' };
  const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const TOO_MUCH = 1.5; // times the water needed
  const A_WHILE = 10;   // days with no water logged
  const FEEL = { dry: 'Dry', right: 'Just right', wet: 'Wet', number: 'Meter number' };

  /* ---------- Greenhouse limits ----------
     Open a cold frame above 85°F: Iowa State, https://yardandgarden.extension.iastate.edu/how-to/all-about-cold-frames
     Keep covered tomatoes and peppers from long spells above 90°F: NC State, https://content.ces.ncsu.edu/appendix-e-season-extenders-and-greenhouses
     Frost hurts warm-weather crops below 32°F: Purdue, https://ag.purdue.edu/department/btny/ppdl/potw-dept-folder/2022/protect-plants.html
     Tomatoes drop blossoms on nights below 55°F: Penn State, tomatoes-from-seedlings-to-fruit
     Gray mold needs 85 percent humidity or more: University of Massachusetts,
       https://www.umass.edu/agriculture-food-environment/greenhouse-floriculture/fact-sheets/botrytis-blight-of-greenhouse-crops */
  const PLACES = {
    house: { label: 'Greenhouse', hot: 90, page: 'https://content.ces.ncsu.edu/appendix-e-season-extenders-and-greenhouses' },
    tunnel: { label: 'Tunnel', hot: 90, page: 'https://content.ces.ncsu.edu/appendix-e-season-extenders-and-greenhouses' },
    frame: { label: 'Cold frame', hot: 85, page: 'https://yardandgarden.extension.iastate.edu/how-to/all-about-cold-frames' },
  };
  const CROPS = { warm: 'Warm-weather plants, like tomatoes and peppers', cool: 'Cool-weather plants, like lettuce and kale', none: 'Empty right now' };
  const VENTS = { '': 'Not noted', shut: 'Shut', part: 'Part open', open: 'Open' };
  const DAMP = 85;

  /* ---------- Boards ----------
     [thickness by name, width by name, real width], in inches: https://www.advantagelumber.com/sizes.htm */
  const BOARDS = { '2x6': [2, 6, 5.5], '2x8': [2, 8, 7.25], '2x10': [2, 10, 9.25], '2x12': [2, 12, 11.25] };
  const PER = { yard: 'cubic yard', bag: 'bag' };
  const SOIL_PART = 70; // percent soil, the rest compost: Penn State, soil-health-in-raised-beds

  /* ---------- Native plants ----------
     [name, botanical name, bloom months, height, sun, soil, who it helps, cautions]. From:
       Penn State, native perennials (height, bloom, sun and soil): incorporate-pennsylvania-native-perennial-plants-into-the-garden
       Penn State, shrubs: native-shrubs-for-pollinators and keystone-shrubs-of-pennsylvania
       Penn State, native plants by bloom time (who visits): https://csats.psu.edu/assets/uploads/programs/Pollinator-plants-arranged-by-bloom-time-pdf.pdf
       Penn State, York County: programs/master-gardener/counties/york/native-plants/fact-sheets/attract-beneficial-insects-to-your-garden-using-these-amazing-native-pollinator-plants
       Penn State: common-milkweed, and support-native-wildlife-by-planting-keystone-perennials
       Xerces Society, Mid-Atlantic lists: https://xerces.org/sites/default/files/publications/22-024_01_NPPBI—Mid-Atlantic_web.pdf
         and https://canr.udel.edu/wp-content/uploads/sites/16/2019/11/20152254/Pollinator-Plants_Mid-Atlantic-Region.pdf
     Lists differ by a month or so. The first one that has the plant is used, except golden
     ragwort, where the spring bloom in the Xerces list is used. */
  const NATIVES = Object.fromEntries([
    ['Pussy willow', 'Salix discolor', [2, 3, 4], '10 to 20 feet', 'sun', 'wet moist', 'Queen bumble bees and other early bees, and mourning cloak and viceroy caterpillars', 'Grows fast and has spreading roots, so keep it away from beds and prune it every few years.'],
    ['Eastern redbud', 'Cercis canadensis', [3, 4], 'Up to about 30 feet', 'sun part', 'moist dry', 'Long-tongued bees, and Henry’s elfin butterfly caterpillars', 'This is a small tree, so give it room.'],
    ['Golden ragwort', 'Packera aurea', [3, 4], '1 foot', 'sun part shade', 'wet moist', 'Spring bees, including some that need this kind of pollen', 'Poisonous if eaten. Can irritate skin.'],
    ['Spicebush', 'Lindera benzoin', [3, 4, 5], '6 to 12 feet', 'part sun', 'moist', 'Small early bees and flies, and spicebush swallowtail caterpillars', 'You need a male and a female plant to get berries. Water it well in full sun.'],
    ['Wild columbine', 'Aquilegia canadensis', [4, 5, 6], '1 to 2 feet', 'part sun', 'moist dry', 'Hummingbirds', 'Drops its own seed and comes up nearby.'],
    ['Wild bleeding heart', 'Dicentra eximia', [4, 5, 6, 7, 8, 9], '1 to 2 feet', 'part', 'moist dry', 'Native bees', 'Poisonous if a lot is eaten. Can irritate skin.'],
    ['Blue-eyed grass', 'Sisyrinchium angustifolium', [5, 6, 7], '1 to 1½ feet', 'sun part', 'wet moist', 'Butterflies and native bees', ''],
    ['White beardtongue', 'Penstemon digitalis', [6, 7], '2 to 5 feet', 'sun part', 'moist dry', 'Native bees, honey bees, butterflies and moths', ''],
    ['Butterfly weed', 'Asclepias tuberosa', [6, 7], '1 to 2 feet', 'sun', 'dry', 'Monarch caterpillars, butterflies and many bees', 'Poisonous to people, cats, dogs and horses if eaten. The sap can irritate skin and eyes. Needs soil that drains well.'],
    ['New Jersey tea', 'Ceanothus americanus', [6, 7], 'Up to about 4 feet', 'sun part', 'dry', 'Many kinds of bees, flies, wasps and butterflies', 'Grows slowly, and deer like to eat it.'],
    ['Common milkweed', 'Asclepias syriaca', [6, 7, 8], '3 to 5 feet', 'sun part', 'moist dry', 'Monarch caterpillars, butterflies and bees', 'Every part is poisonous to people, cats, dogs and horses. Keep the sap off skin and out of eyes. It spreads by its roots.'],
    ['Yellow wild indigo', 'Baptisia tinctoria', [6, 7, 8], 'Up to about 3 feet', 'sun part', 'dry', 'Many kinds of pollinators, and Io moth caterpillars', ''],
    ['Buttonbush', 'Cephalanthus occidentalis', [6, 7, 8], '6 to 12 feet', 'sun part shade', 'wet', 'Native bees, honey bees, butterflies and moths', 'The bark is poisonous. Plant it where the ground stays wet.'],
    ['Swamp milkweed', 'Asclepias incarnata', [6, 7, 8, 9], '3 to 5 feet', 'sun part', 'wet moist', 'Monarch caterpillars, butterflies and bees', 'Poisonous to people, cats, dogs and horses if eaten. The sap can irritate skin and eyes.'],
    ['Wild bergamot', 'Monarda fistulosa', [7, 8], '2 to 5 feet', 'sun part', 'moist dry', 'Bumble bees, hummingbirds, butterflies and hawk moths', 'May spread into a patch.'],
    ['Scarlet beebalm', 'Monarda didyma', [7, 8], '2 to 3 feet', 'sun part', 'wet moist', 'Hummingbirds, butterflies and native bees', 'May spread into a patch.'],
    ['White turtlehead', 'Chelone glabra', [7, 8], '1 to 4 feet', 'part', 'wet moist', 'Native bees, and Baltimore checkerspot caterpillars', ''],
    ['Summersweet', 'Clethra alnifolia', [7, 8], '6 to 12 feet', 'sun part', 'moist', 'Bees, butterflies and hummingbirds', 'Likes acidic soil that does not dry out.'],
    ['Culver’s root', 'Veronicastrum virginicum', [7, 8, 9], '2 to 6 feet', 'sun part', 'moist', 'Native bees, butterflies and flies', ''],
    ['Joe Pye weed', 'Eutrochium fistulosum', [7, 8, 9], '2 to 7 feet, sometimes taller', 'sun part', 'wet moist', 'Butterflies and bees', 'Gets very big, so plant it at the back.'],
    ['Marsh blazing star', 'Liatris spicata', [7, 8, 9], '3 to 4 feet', 'sun', 'wet moist', 'Monarchs, swallowtails and other butterflies', ''],
    ['Great blue lobelia', 'Lobelia siphilitica', [7, 8, 9, 10], '2 to 3 feet', 'part sun', 'wet moist', 'Bumble bees and hummingbirds', 'Poisonous if eaten.'],
    ['Orange coneflower', 'Rudbeckia fulgida', [7, 8, 9, 10], '1 to 3 feet', 'sun', 'moist dry', 'Native bees, butterflies, flies and beetles', ''],
    ['Slender mountain mint', 'Pycnanthemum tenuifolium', [8, 9], '2 to 3 feet', 'sun part', 'moist dry', 'Honey bees, butterflies, moths and helpful wasps', ''],
    ['Sneezeweed', 'Helenium autumnale', [8, 9], '2 to 5 feet', 'sun part', 'wet moist', 'Leafcutter bees, bumble bees and honey bees', 'Poisonous if a lot is eaten. Can irritate skin.'],
    ['New York ironweed', 'Vernonia noveboracensis', [8, 9], '5 to 8 feet', 'sun', 'wet moist', 'Butterflies, and some bees that need this kind of pollen', 'Very tall, so plant it at the back.'],
    ['Showy goldenrod', 'Solidago speciosa', [8, 9], '1 to 5 feet', 'sun part', 'moist dry', 'Native bees, butterflies, beetles and wasps', 'Often blamed for hay fever, but its pollen is heavy and does not blow about like ragweed’s.'],
    ['White wood aster', 'Eurybia divaricata', [8, 9, 10], '1 to 2 feet', 'part shade', 'moist dry', 'Bees, butterflies and flies late in the year', ''],
    ['New England aster', 'Symphyotrichum novae-angliae', [8, 9, 10], 'Up to 6 feet', 'sun part', 'wet moist dry', 'Monarchs on their way south, queen bumble bees and honey bees', ''],
    ['Aromatic aster', 'Symphyotrichum oblongifolium', [9, 10, 11], '1 to 2 feet', 'sun', 'dry', 'Butterflies and bees at the very end of the year', ''],
    ['Witch hazel', 'Hamamelis virginiana', [11, 12, 1, 2], '15 to 30 feet', 'sun part', 'moist', 'Moths that fly in the cold, small bees and flies', 'This is a large shrub, so give it room. It likes acidic soil.'],
  ].map(([name, botanical, months, height, sun, soil, helps, care]) => [botanical, { key: botanical, name, botanical, months, height, sun: sun.split(' '), soil: soil.split(' '), helps, care }]));
  const SUN = { sun: 'Full sun', part: 'Part sun', shade: 'Shade' };
  const SOIL = { wet: 'wet', moist: 'moist', dry: 'dry' };
  const BEE_MONTHS = [3, 4, 5, 6, 7, 8, 9, 10, 11]; // months checked for gaps
  const NATIVE_PAGE = `${PSU}incorporate-pennsylvania-native-perennial-plants-into-the-garden`;

  /* ---------- Checking and saving ---------- */
  const text = (v) => (typeof v === 'string' ? v : '');
  const list = (v) => {
    const seen = new Set();
    return (Array.isArray(v) ? v : []).filter((x) => x && typeof x === 'object' && text(x.id) && !seen.has(x.id) && seen.add(x.id));
  };
  const between = (v, low, high) => (typeof v === 'number' && v >= low && v <= high ? v : null);
  const day = (v) => {
    const d = /^\d{4}-\d\d-\d\d$/.test(text(v)) ? new Date(`${v}T00:00Z`) : null;
    return d && !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v) ? v : '';
  };
  const oneOf = (v, options, other) => (typeof v === 'string' && Object.hasOwn(options, v) ? v : other);
  const dated = (v, make) => list(v).filter((x) => day(x.date)).map((x) => ({ id: x.id, date: x.date, ...make(x) }));
  const COSTS = ['boardPrice', 'soilPrice', 'compostPrice', 'irrigation'];

  const cleanPlan = (p) => ({
    id: p.id, name: text(p.name) || 'New bed', length: between(p.length, 0.1, 100), width: between(p.width, 0.1, 100), depth: between(p.depth, 0.1, 48),
    count: Number.isInteger(p.count) ? between(p.count, 1, 50) : null, board: oneOf(p.board, BOARDS, ''), boardLength: between(p.boardLength, 2, 24) ?? 8,
    soilPart: between(p.soilPart, 0, 100) ?? SOIL_PART, bag: between(p.bag, 0.1, 100) ?? 1.5, soilPer: oneOf(p.soilPer, PER, 'yard'), compostPer: oneOf(p.compostPer, PER, 'yard'),
    ...Object.fromEntries(COSTS.map((key) => [key, between(p[key], 0, 1e6)])),
  });

  /* Takes a record from a backup and keeps only what is valid. */
  const clean = (doc) => ({
    id: ID,
    trees: list(doc?.trees).map((t) => ({ id: t.id, kind: oneOf(t.kind, FRUIT, 'other'), variety: text(t.variety), rootstock: text(t.rootstock), planted: day(t.planted), place: text(t.place), notes: text(t.notes),
      log: dated(t.log, (e) => ({ kind: oneOf(e.kind, TREE_LOG, 'note'), pounds: between(e.pounds, 0, 1e5), what: text(e.what) })) })),
    zones: list(doc?.zones).map((z) => ({ id: z.id, name: text(z.name) || 'Zone', beds: [...new Set((Array.isArray(z.beds) ? z.beds : []).filter(text))], extra: between(z.extra, 0, 1e6),
      how: oneOf(z.how, WAYS, 'drip'), rate: between(z.rate, 0.01, 1000), stage: oneOf(z.stage, STAGES, 'small'),
      days: [...new Set((Array.isArray(z.days) ? z.days : []).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort(), minutes: between(z.minutes, 0, 1440),
      log: dated(z.log, (e) => ({ minutes: between(e.minutes, 0, 1440), gallons: between(e.gallons, 0, 1e6) })) })),
    rain: dated(doc?.rain, (r) => ({ inches: between(r.inches, 0, 30) ?? 0 })),
    soil: dated(doc?.soil, (s) => ({ spot: text(s.spot), name: text(s.name) || 'Garden', feel: oneOf(s.feel, FEEL, 'right'), number: between(s.number, 0, 1000) })),
    meter: dated(doc?.meter, (m) => ({ first: between(m.first, 0, 1e12), second: between(m.second, 0, 1e12), hours: between(m.hours, 0, 168) })).filter((m) => m.first !== null && m.second !== null && m.second >= m.first),
    hot: day(doc?.hot), // the day you said it was a hot week
    places: list(doc?.places).map((p) => ({ id: p.id, name: text(p.name) || 'Greenhouse', kind: oneOf(p.kind, PLACES, 'house'), crops: oneOf(p.crops, CROPS, 'warm'), inside: text(p.inside),
      log: dated(p.log, (e) => ({ time: /^([01]\d|2[0-3]):[0-5]\d$/.test(text(e.time)) ? e.time : '', temp: between(e.temp, -60, 180), outside: between(e.outside, -60, 180),
        humidity: between(e.humidity, 0, 100), vents: oneOf(e.vents, VENTS, ''), notes: text(e.notes) })) })),
    plans: list(doc?.plans).map(cleanPlan).filter((p) => p.length && p.width && p.depth && p.count),
    have: [...new Set((Array.isArray(doc?.have) ? doc.have : []).filter((key) => typeof key === 'string' && Object.hasOwn(NATIVES, key)))],
  });

  const load = async () => clean(await Store.getDoc(ID));

  /* Changes wait their turn, so quick taps are all counted. */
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
  const put = (items, item) => {
    const at = items.findIndex((x) => x.id === item.id);
    if (at < 0) items.push(item); else items[at] = item;
  };
  const drop = (items, id) => items.filter((x) => x.id !== id);

  /* ---------- Small helpers ---------- */
  const iso = (d) => d.toLocaleDateString('en-CA'); // 2027-01-31
  const addDays = (from, days) => { const d = new Date(`${from}T12:00`); d.setDate(d.getDate() + days); return iso(d); };
  const daysSince = (from, now) => Math.round((new Date(`${now}T12:00`) - new Date(`${from}T12:00`)) / 86400000);
  const within = (items, days, now) => items.filter((x) => x.date > addDays(now, -days) && x.date <= now);
  const newest = (log) => [...log].reverse().sort((a, b) => b.date.localeCompare(a.date) || (b.time || '').localeCompare(a.time || ''));
  const sum = (items) => items.reduce((a, b) => a + b, 0);
  const tidy = (n) => (Math.round(n * 100) / 100).toLocaleString('en-US');
  const about = (n) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10).toLocaleString('en-US');
  const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
  const inches = (n) => `${tidy(n)} ${n === 1 ? 'inch' : 'inches'}`;
  const money = (n) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const num = (el) => (el.value === '' ? null : Number(el.value));
  const joined = (words) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`);
  const button = (label, onclick, className = 'second wide', more = {}) => h('button', { type: 'button', className, onclick, ...more }, label);
  const link = (href, words) => h('a', { href, target: '_blank', rel: 'noopener' }, words);
  const hint = (...words) => h('p', { className: 'hint' }, ...words);
  const facts = (rows) => h('dl', {}, rows.filter(([, v]) => v !== '' && v !== null && v !== undefined).flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, String(v))]));
  const backTo = (screen) => ({ closeLabel: 'Back', leave: async () => { await screen(); return false; } });
  const pick = (options, value) => {
    const el = h('select', {}, Object.entries(options).map(([v, label]) => h('option', { value: v }, label.label ?? label)));
    el.value = value;
    return el;
  };
  const dateBox = (value) => textBox(value ?? iso(new Date()), { type: 'date', required: true, max: iso(new Date()) });
  const numberBox = (value, more = {}) => textBox(value, { type: 'number', min: '0', step: 'any', inputmode: 'decimal', ...more });
  /* Temperatures can be below zero, so this keeps the keyboard that has a minus sign. */
  const tempBox = (value, more = {}) => textBox(value, { type: 'number', min: '-60', max: '180', step: 'any', ...more });
  const nameBox = (value, placeholder) => textBox(value, { required: true, maxLength: 60, pattern: '.*\\S.*', placeholder });
  const row = (title, sub, onclick, flag = '') => h('li', {}, h('button', { type: 'button', className: 'card', onclick },
    h('span', { className: 'words' }, h('strong', {}, title), sub && h('span', { className: 'sub' }, sub)), flag && h('span', { className: 'flag low' }, flag)));
  const rows = (items) => items.length > 0 && h('ul', { className: 'cards' }, items);
  const entry = (title, label, onEdit, ...lines) => h('article', { className: 'entry' },
    h('div', { className: 'entry-top' }, h('strong', {}, title), button('Edit', onEdit, 'plain small', { 'aria-label': label })),
    lines.flat().filter(Boolean).map((line) => h('p', { className: 'lines' }, line)));
  const table = (heads, lines) => h('table', {}, h('thead', {}, h('tr', {}, heads.map((x) => h('th', {}, x)))),
    h('tbody', {}, lines.map((r) => h('tr', {}, r.map((x) => h('td', {}, String(x ?? '')))))));

  /* Screens read saved data first, so a problem there is shown instead of a blank page. */
  const screen = (make) => async (...args) => {
    try { await make(...args); } catch (err) { fail('These records could not be opened. Try again.')(err); }
  };

  /* A form that warns before losing changes. `check` gives a message when something is wrong. */
  function formSheet(title, parts, { back, save, check = () => '', remove = null, what }) {
    let dirty = false;
    const done = h('button', { className: 'wide' }, 'Save');
    openSheet(title, h('form', { oninput: () => { dirty = true; }, onsubmit: async (e) => {
      e.preventDefault();
      if (done.disabled) return;
      const wrong = check();
      if (wrong) { toast(wrong); return; }
      done.disabled = true;
      try { await change(save); await back(); toast('Saved.'); } catch (err) { done.disabled = false; fail('This was not saved. Try again.')(err); }
    } }, parts, done, remove && button(`Delete ${what}`, async () => {
      if (!(await ask(`Delete ${what}?`, remove.detail || 'It can’t be undone.', 'Delete'))) return;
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

  /* ---------- Main screen ---------- */
  const show = screen(async () => {
    const doc = await load();
    const now = iso(new Date());
    openSheet('Trees, water and greenhouse', rows([
      row('Fruit trees and berries', doc.trees.length ? many(doc.trees.length, 'planting') : 'Pruning times, care and pounds picked', showTrees, treeJobs(doc, now).length && 'Job to do'),
      row('Watering', doc.zones.length ? many(doc.zones.length, 'zone') : 'How much each part of the garden needs', showWater),
      row('Greenhouse and cold frames', doc.places.length ? many(doc.places.length, 'place') : 'Temperatures, humidity and vents', showPlaces),
      row('Plan a new bed', doc.plans.length ? many(doc.plans.length, 'plan') : 'Soil, boards and what it costs', showPlans),
      row('Native plants', doc.have.length ? `You have ${doc.have.length}` : 'Flowers and shrubs that feed bees and butterflies', () => showNatives()),
    ]));
  });

  /* ---------- Fruit trees and berries ---------- */
  const treeName = (t) => t.variety || FRUIT[t.kind].label;
  const picked = (t) => {
    const years = {};
    for (const e of t.log) if (e.kind === 'picked' && e.pounds) years[e.date.slice(0, 4)] = (years[e.date.slice(0, 4)] || 0) + e.pounds;
    return years;
  };
  /* The pruning season that `now` falls in, as [first day, last day], or null. Grapes run past New Year. */
  function pruneSeason(kind, now) {
    const [from, to] = FRUIT[kind].prune || [];
    if (!from) return null;
    const year = Number(now.slice(0, 4));
    const start = from > to && now.slice(5) <= to ? year - 1 : year;
    const season = [`${start}-${from}`, `${from > to ? start + 1 : start}-${to}`];
    return now >= season[0] && now <= season[1] ? season : null;
  }
  /* One job for each kind of fruit that still has something to prune. */
  function treeJobs(doc, now) {
    return Object.entries(FRUIT).flatMap(([kind, f]) => {
      const season = pruneSeason(kind, now);
      const left = season ? doc.trees.filter((t) => t.kind === kind && !t.log.some((e) => e.kind === 'pruned' && e.date >= season[0])) : [];
      if (!left.length) return [];
      const names = [...new Set(left.map((t) => t.variety).filter(Boolean))].join(', ');
      return [{ text: `${f.job || `Prune: ${f.label.toLowerCase()}`}${names ? ` (${names})` : ''}. Best done by ${shortDay(new Date(`${season[1]}T12:00`))}.` }];
    });
  }
  function firstFruit(t) {
    const years = FRUIT[t.kind].years;
    if (!years) return '';
    const usual = years[0] === years[1] ? `About ${many(years[0], 'year')} after planting` : `About ${years[0]} to ${years[1]} years after planting`;
    if (!t.planted) return usual;
    const at = years.map((n) => Number(t.planted.slice(0, 4)) + n);
    return `${usual}, so ${at[0] === at[1] ? at[0] : `${at[0]} to ${at[1]}`}`;
  }
  function partnerNote(t, trees) {
    const { partner, label } = FRUIT[t.kind];
    if (!['yes', 'better', 'maybe'].includes(partner)) return '';
    const mine = sameName(t.variety);
    const others = [...new Set(trees.filter((x) => x.kind === t.kind && x.id !== t.id && sameName(x.variety) && sameName(x.variety) !== mine).map((x) => x.variety))];
    return others.length ? `You also have ${joined(others)}. They help each other only if they bloom at the same time.`
      : `No other ${label.toLowerCase()} variety is saved here. A neighbor’s tree may do the job.`;
  }

  const showTrees = screen(async () => {
    const doc = await load();
    const now = iso(new Date());
    const year = now.slice(0, 4);
    const jobs = treeJobs(doc, now);
    openSheet('Fruit trees and berries', [
      button('Add a tree or berry', () => showTreeForm(null, showTrees), 'wide'),
      jobs.length > 0 && h('h3', {}, 'In season now'),
      jobs.length > 0 && h('ul', { className: 'pairs' }, jobs.map((j) => h('li', {}, j.text))),
      !doc.trees.length && h('p', { className: 'empty' }, 'Nothing here yet. Add each tree, or one entry for a whole row of berries.'),
      doc.trees.length > 0 && h('h3', {}, 'Your plants'),
      rows([...doc.trees].sort((a, b) => FRUIT[a.kind].label.localeCompare(FRUIT[b.kind].label) || a.variety.localeCompare(b.variety)).map((t) => row(treeName(t),
        [t.variety && FRUIT[t.kind].label, t.place, picked(t)[year] && `${tidy(picked(t)[year])} pounds in ${year}`].filter(Boolean).join(' · '), () => showTree(t.id)))),
      doc.trees.length > 0 && Library.printButton('Print this list', () => [h('section', {}, h('h1', {}, 'Fruit trees and berries'),
        table(['Kind', 'Variety', 'Rootstock', 'Planted', 'Where', 'Prune'], doc.trees.map((t) => [FRUIT[t.kind].label, t.variety, t.rootstock, t.planted && longDay(t.planted), t.place, FRUIT[t.kind].prune?.[2]])))]),
    ], backTo(show));
  });

  const showTree = screen(async (id) => {
    const doc = await load();
    const t = doc.trees.find((x) => x.id === id);
    if (!t) { await showTrees(); return; }
    const again = () => showTree(id);
    const f = FRUIT[t.kind];
    const years = Object.entries(picked(t)).sort(([a], [b]) => b - a);
    const note = partnerNote(t, doc.trees);
    openSheet(treeName(t), [
      facts([['Kind', f.label], ['Rootstock', t.rootstock], ['Planted', t.planted && longDay(t.planted)], ['Where', t.place], ['Notes', t.notes]]),
      button('Add to the log', () => showTreeEntry(t, null, again), 'wide'),
      button('Edit this plant', () => showTreeForm(t, again)),
      f.prune && h('h3', {}, 'Care'),
      f.prune && facts([['Prune', f.prune[2]], ['First fruit', firstFruit(t)], ['Pollination', PARTNER[f.partner]]]),
      note && hint(note), f.tip && h('p', {}, f.tip),
      f.prune && hint('Usual times for Zone 7a, south-central Pennsylvania. Weather moves them a little. ', link(f.link || PSU + f.page, f.link ? 'University of Maryland advice' : 'Penn State advice')),
      years.length > 0 && h('h3', {}, 'Pounds picked'),
      years.length > 0 && facts(years.map(([y, n]) => [y, `${tidy(n)} pounds`])),
      years.length > 0 && hint('These pounds stay with this plant. Log them in the Kitchen too if you want them in your harvest totals.'),
      h('h3', {}, 'Log'),
      !t.log.length && hint('Nothing logged yet.'),
      ...newest(t.log).map((e) => entry(longDay(e.date), `Edit ${TREE_LOG[e.kind].toLowerCase()} from ${longDay(e.date)}`, () => showTreeEntry(t, e, again),
        [TREE_LOG[e.kind], e.pounds && `${tidy(e.pounds)} pounds`].filter(Boolean).join(': '), e.what)),
    ], backTo(showTrees));
  });

  function showTreeForm(old, back) {
    const kind = pick(FRUIT, old?.kind ?? 'apple');
    const variety = textBox(old?.variety, { maxLength: 60, placeholder: 'Honeycrisp' });
    const rootstock = textBox(old?.rootstock, { maxLength: 60, placeholder: 'M9' });
    const planted = textBox(old?.planted, { type: 'date', max: iso(new Date()) });
    const place = textBox(old?.place, { maxLength: 60, placeholder: 'Along the fence' });
    const notes = h('textarea', { rows: 3, value: old?.notes ?? '' });
    const id = old?.id ?? crypto.randomUUID();
    formSheet(old ? 'Edit this plant' : 'Add a tree or berry', [field('Kind', kind), field('Variety', variety),
      field('Rootstock', rootstock, 'On the tag of most fruit trees. Leave it blank if you don’t know.'), field('Planted', planted), field('Where it is', place), field('Notes', notes)], {
      back, what: 'this plant',
      save: (doc) => put(doc.trees, { id, kind: kind.value, variety: variety.value.trim(), rootstock: rootstock.value.trim(), planted: planted.value, place: place.value.trim(), notes: notes.value.trim(), log: doc.trees.find((t) => t.id === id)?.log || [] }),
      remove: old && { detail: 'Its log and pounds go too. It can’t be undone.', edit: (doc) => { doc.trees = drop(doc.trees, id); }, back: showTrees },
    });
  }

  function showTreeEntry(tree, old, back) {
    const kind = pick(TREE_LOG, old?.kind ?? 'pruned');
    const date = dateBox(old?.date);
    const pounds = numberBox(old?.pounds, { required: true, min: '0.01' });
    const what = h('textarea', { rows: 3, value: old?.what ?? '' });
    const poundsField = field('Pounds', pounds);
    const whatField = field('Details', what);
    const spray = hint('Follow the label on the bottle, and don’t spray while the flowers are open. Bees are at work then.');
    const sync = () => {
      poundsField.hidden = pounds.disabled = kind.value !== 'picked';
      spray.hidden = kind.value !== 'sprayed';
      what.required = ['note', 'pest'].includes(kind.value);
      whatField.firstChild.textContent = { fed: 'What did you feed it?', sprayed: 'What did you spray?', pest: 'What did you see?' }[kind.value] || 'Details';
    };
    kind.addEventListener('change', sync);
    sync();
    const id = old?.id ?? crypto.randomUUID();
    const edit = (change2) => (doc) => { const t = doc.trees.find((x) => x.id === tree.id); if (t) change2(t); };
    formSheet(`${treeName(tree)} log`, [field('What is this?', kind), field('Date', date), poundsField, whatField, spray], {
      back, what: 'this entry',
      check: () => (what.required && !what.value.trim() ? 'Say what you saw first.' : ''),
      save: edit((t) => put(t.log, { id, date: date.value, kind: kind.value, pounds: kind.value === 'picked' ? num(pounds) : null, what: what.value.trim() })),
      remove: old && { edit: edit((t) => { t.log = drop(t.log, id); }) },
    });
  }

  /* ---------- Watering ---------- */
  const bedsOf = async () => ((await Store.getGarden())?.beds || []).filter((b) => b.kind === 'bed');

  /* Inches of rain over the last `days` days. Your own rain log wins; then the Weather section. */
  async function rainOver(doc, days, now) {
    const mine = within(doc.rain, days, now);
    if (mine.length) return { inches: sum(mine.map((r) => r.inches)), from: 'your rain log' };
    try {
      const n = typeof Weather === 'undefined' ? null : await Weather.rain?.(days);
      if (Number.isFinite(n) && n >= 0) return { inches: n, from: 'Weather' };
    } catch (err) { console.warn('No rain from Weather', err); }
    return { inches: 0, from: '' };
  }
  const isHot = (doc, now) => Boolean(doc.hot) && doc.hot <= now && daysSince(doc.hot, now) < 7;

  /* A zone's water for the last 7 days, in gallons and minutes. */
  function water(zone, beds, rain, hot, now) {
    const area = sum(beds.filter((b) => zone.beds.includes(b.id)).map((b) => b.length * b.width)) + (zone.extra || 0);
    const usual = STAGES[zone.stage].inches;
    const want = usual && hot ? HOT : usual;
    const need = area * want * GALLONS;
    const fell = area * rain * GALLONS;
    const week = within(zone.log, 7, now);
    const given = sum(week.map((e) => e.gallons ?? 0));
    const left = Math.max(0, need - fell - given);
    const last = zone.log.filter((e) => e.date <= now).map((e) => e.date).sort().at(-1) || '';
    return { area, want, need, fell, given, left, minutes: zone.rate ? left / zone.rate : null, last,
      unknown: week.filter((e) => e.gallons === null).length,
      over: need > 0 && given > 0 && given + fell > need * TOO_MUCH,
      dry: left > need / 2 && Boolean(last) && daysSince(last, now) >= A_WHILE };
  }
  const gallonsIn = (zones, year) => sum(zones.flatMap((z) => z.log).filter((e) => e.date.startsWith(year)).map((e) => e.gallons ?? 0));
  const isWet = (doc, zone, now) => {
    const last = newest(within(doc.soil, 2, now).filter((s) => s.spot === zone.id || zone.beds.includes(s.spot)))[0];
    return last?.feel === 'wet';
  };
  const waterLine = (w) => `${about(w.left)} gallons${w.minutes === null ? '' : `, about ${many(Math.ceil(w.minutes), 'minute')}`}`;
  const flagsFor = (w, now) => [
    w.over && 'This zone has had much more water than it needs. Ease off, and check for a leak or a timer that runs too long.',
    w.dry && `No water logged for ${daysSince(w.last, now)} days, and there has not been enough rain.`,
  ].filter(Boolean);

  const showWater = screen(async () => {
    const [doc, beds] = await Promise.all([load(), bedsOf()]);
    const now = iso(new Date());
    const rain = await rainOver(doc, 7, now);
    const hot = h('input', { type: 'checkbox', checked: isHot(doc, now) });
    hot.addEventListener('change', async () => {
      try { await change((d) => { d.hot = hot.checked ? now : ''; }); await showWater(); } catch (err) { hot.checked = !hot.checked; fail('That was not saved. Try again.')(err); }
    });
    openSheet('Watering', [
      h('p', { className: 'notice' }, 'This app works out how much water to give. It can’t turn water on or off.'),
      h('div', { className: 'facts' },
        h('div', {}, h('strong', {}, rain.from ? tidy(rain.inches) : '?'), h('span', {}, rain.from ? `${rain.inches === 1 ? 'inch' : 'inches'} of rain in 7 days, from ${rain.from}` : 'rain in 7 days. None logged, so it is counted as zero.')),
        h('div', {}, h('strong', {}, about(gallonsIn(doc.zones, now.slice(0, 4)))), h('span', {}, `gallons logged in ${now.slice(0, 4)}`))),
      h('label', { className: 'check' }, hot, 'It is a hot week, over 90°F'),
      !doc.zones.length && h('p', { className: 'empty' }, 'No zones yet. A zone is any part of the garden you water together.'),
      h('ul', { className: 'pairs' }, doc.zones.map((z) => {
        const w = water(z, beds, rain.inches, hot.checked, now);
        return h('li', {}, button(z.name, () => showZone(z.id), 'plain link'),
          h('span', { className: 'why' }, !w.area ? 'Add its beds or size to see how much it needs.' : !w.want ? 'Nothing growing, so no water needed.' : w.left < 0.05 ? 'It has had enough this week.' : `Still to give this week: ${waterLine(w)}.`),
          flagsFor(w, now).map((t) => h('p', { className: 'notice' }, t)),
          button('Log water', () => showWatering(z, null, showWater), 'second small', { 'aria-label': `Log water for ${z.name}` }));
      })),
      button('Add a zone', () => showZoneForm(null, showWater, beds), 'wide'),
      button('Rain', showRain), button('Soil moisture', showSoil), button('Check for a leak', showMeter),
      h('h3', {}, 'Where the numbers come from'),
      hint('Vegetables need about 1 to 1½ inches a week, less when small and more when big (', link(DRIP_PAGE, 'Penn State'), '). Over 90°F, give 2 inches (', link(HOT_PAGE, 'University of Illinois'),
        '). One inch on one square foot is 0.623 gallons. These are estimates, so check the soil with your finger too.'),
    ], backTo(show));
  });

  const showZone = screen(async (id) => {
    const [doc, beds] = await Promise.all([load(), bedsOf()]);
    const z = doc.zones.find((x) => x.id === id);
    if (!z) { await showWater(); return; }
    const now = iso(new Date());
    const again = () => showZone(id);
    const rain = await rainOver(doc, 7, now);
    const w = water(z, beds, rain.inches, isHot(doc, now), now);
    const planned = z.rate && z.minutes && z.days.length ? z.rate * z.minutes * z.days.length : null;
    const soil = newest(doc.soil.filter((s) => s.spot === z.id || z.beds.includes(s.spot)))[0];
    openSheet(z.name, [
      button('Log water', () => showWatering(z, null, again), 'wide'),
      button('Edit this zone', () => showZoneForm(z, again, beds)),
      h('h3', {}, 'This week'),
      w.area > 0 ? facts([['Needs', `${about(w.need)} gallons (${inches(w.want)})`], ['From rain', `${about(w.fell)} gallons`], ['You gave', `${about(w.given)} gallons`], ['Still to give', w.left < 0.05 ? 'None' : waterLine(w)]])
        : hint('Add its beds or size to see how much it needs.'),
      w.unknown > 0 && hint(`${many(w.unknown, 'watering')} this week has no gallons, so it is not counted. Add gallons per minute to the zone, then log in minutes.`),
      flagsFor(w, now).map((t) => h('p', { className: 'notice' }, t)),
      w.area > 0 && w.minutes === null && hint('Add gallons per minute to this zone to see minutes too.'),
      h('h3', {}, 'About this zone'),
      facts([['Beds', beds.filter((b) => z.beds.includes(b.id)).map((b) => b.name).join(', ')], ['Size', w.area && `${tidy(w.area)} square feet`], ['Watered by', WAYS[z.how]], ['Plants', STAGES[z.stage].label],
        ['Gallons per minute', z.rate && tidy(z.rate)], ['Schedule', z.days.length ? `${z.days.map((d) => WEEK[d]).join(', ')}${z.minutes ? `, ${many(z.minutes, 'minute')} each` : ''}` : ''],
        ['Schedule gives', planned && `${about(planned)} gallons a week`], ['Soil', soil && `${soil.feel === 'number' ? `Meter ${soil.number ?? ''}` : FEEL[soil.feel]}, ${longDay(soil.date)}`]]),
      h('h3', {}, 'Water log'),
      hint(`${about(gallonsIn([z], now.slice(0, 4)))} gallons logged in ${now.slice(0, 4)}.`),
      ...newest(z.log).slice(0, 60).map((e) => entry(longDay(e.date), `Edit water from ${longDay(e.date)}`, () => showWatering(z, e, again),
        [e.minutes !== null && many(tidy(e.minutes), 'minute'), e.gallons !== null && `${about(e.gallons)} gallons`].filter(Boolean).join(', '))),
      z.log.length > 60 && hint('Only the newest 60 are shown. They all count in the total.'),
    ], backTo(showWater));
  });

  function showZoneForm(old, back, beds) {
    const name = nameBox(old?.name, 'Herb beds');
    const chosen = new Set(old?.beds || []);
    const days = new Set(old?.days || []);
    const ticks = beds.map((b) => h('label', { className: 'check' },
      h('input', { type: 'checkbox', checked: chosen.has(b.id), onchange: (e) => { if (e.target.checked) chosen.add(b.id); else chosen.delete(b.id); } }), `${b.name} (${tidy(b.length * b.width)} square feet)`));
    const extra = numberBox(old?.extra || '', { max: '1000000' });
    const how = pick(WAYS, old?.how ?? 'drip');
    const stage = pick(STAGES, old?.stage ?? 'small');
    const rate = numberBox(old?.rate, { min: '0.01', max: '1000' });
    const minutes = numberBox(old?.minutes, { max: '1440' });
    const id = old?.id ?? crypto.randomUUID();
    const chips = h('div', { className: 'chips wrap', role: 'group', 'aria-label': 'Watering days' }, WEEK.map((label, d) => button(label.slice(0, 3), (e) => {
      if (days.has(d)) days.delete(d); else days.add(d);
      e.currentTarget.setAttribute('aria-pressed', String(days.has(d)));
      form.touched();
    }, 'chip', { 'aria-label': label, 'aria-pressed': String(days.has(d)) })));
    const form = formSheet(old ? 'Edit zone' : 'Add a zone', [field('Name', name),
      beds.length > 0 && h('fieldset', {}, h('legend', {}, 'Beds in this zone'), ticks),
      field(beds.length ? 'Other ground (square feet)' : 'Size (square feet)', extra, 'Length times width, in feet. Use this for ground that is not a bed on your garden map.'),
      field('What is growing', stage), field('Watered by', how),
      field('Gallons per minute', rate, 'If you know it. To find out, time a 5-gallon bucket: 5 divided by the minutes it takes to fill.'),
      h('fieldset', {}, h('legend', {}, 'Watering days'), chips), field('Minutes each time', minutes)], {
      back, what: 'this zone',
      save: (doc) => put(doc.zones, { id, name: name.value.trim(), beds: [...chosen].filter((x) => beds.some((b) => b.id === x)), extra: num(extra), how: how.value, rate: num(rate), stage: stage.value, days: [...days].sort(), minutes: num(minutes), log: doc.zones.find((z) => z.id === id)?.log || [] }),
      remove: old && { detail: 'Its water log goes too. It can’t be undone.', edit: (doc) => { doc.zones = drop(doc.zones, id); }, back: showWater },
    });
  }

  function showWatering(zone, old, back) {
    const date = dateBox(old?.date);
    const minutes = numberBox(old ? old.minutes : zone.minutes, { max: '1440' });
    // Gallons the app worked out are left blank, so changing the minutes changes them too.
    const worked = old?.minutes && zone.rate && old.gallons !== null && Math.abs(old.minutes * zone.rate - old.gallons) < 0.01;
    const gallons = numberBox(worked ? '' : old?.gallons, { max: '1000000' });
    const id = old?.id ?? crypto.randomUUID();
    const edit = (change2) => (doc) => { const z = doc.zones.find((x) => x.id === zone.id); if (z) change2(z); };
    formSheet(`Water for ${zone.name}`, [field('Date', date), field('Minutes', minutes),
      field('Gallons', gallons, zone.rate ? `Leave this blank and the app works it out at ${tidy(zone.rate)} gallons a minute.` : 'If you know it. Without gallons per minute, minutes alone can’t be counted.')], {
      back, what: 'this watering',
      check: () => (num(minutes) || num(gallons) ? '' : 'Enter the minutes or the gallons first.'),
      save: edit((z) => put(z.log, { id, date: date.value, minutes: num(minutes), gallons: num(gallons) ?? (zone.rate ? num(minutes) * zone.rate : null) })),
      remove: old && { edit: edit((z) => { z.log = drop(z.log, id); }) },
    });
  }

  const showRain = screen(async () => {
    const doc = await load();
    const year = iso(new Date()).slice(0, 4);
    openSheet('Rain', [
      hint('Log what your rain gauge says. If you log any rain in a week, that is used instead of the Weather section, so log every rain that week.'),
      button('Log rain', () => showRainForm(null), 'wide'),
      doc.rain.length > 0 && h('p', {}, `${inches(sum(doc.rain.filter((r) => r.date.startsWith(year)).map((r) => r.inches)))} logged in ${year}.`),
      ...newest(doc.rain).slice(0, 60).map((r) => entry(longDay(r.date), `Edit rain from ${longDay(r.date)}`, () => showRainForm(r), inches(r.inches))),
    ], backTo(showWater));
  });
  function showRainForm(old) {
    const date = dateBox(old?.date);
    const amount = numberBox(old?.inches, { required: true, max: '30' });
    const id = old?.id ?? crypto.randomUUID();
    formSheet(old ? 'Edit rain' : 'Log rain', [field('Date', date), field('Inches', amount)], {
      back: showRain, what: 'this rain', save: (doc) => put(doc.rain, { id, date: date.value, inches: num(amount) }),
      remove: old && { edit: (doc) => { doc.rain = drop(doc.rain, id); } },
    });
  }

  const showSoil = screen(async () => {
    const [doc, beds] = await Promise.all([load(), bedsOf()]);
    openSheet('Soil moisture', [
      hint('Push a finger 2 inches down. If it is dry there, water. If you have a meter, type its number. A zone you mark as wet gets no watering reminder for 2 days.'),
      button('Add a reading', () => showSoilForm(null, doc, beds), 'wide'),
      ...newest(doc.soil).slice(0, 60).map((s) => entry(s.name, `Edit ${s.name}, ${longDay(s.date)}`, () => showSoilForm(s, doc, beds),
        `${s.feel === 'number' ? `Meter ${s.number ?? ''}` : FEEL[s.feel]}. ${longDay(s.date)}`)),
    ], backTo(showWater));
  });
  function showSoilForm(old, doc, beds) {
    const spots = [...doc.zones, ...beds];
    const spot = pick({ ...Object.fromEntries(spots.map((x) => [x.id, x.name])), '': 'Somewhere else' }, spots.some((x) => x.id === (old ? old.spot : spots[0]?.id)) ? (old ? old.spot : spots[0].id) : '');
    const name = nameBox(old?.name, 'Pots on the porch');
    const feel = pick(FEEL, old?.feel ?? 'right');
    const number = numberBox(old?.number, { required: true, max: '1000' });
    const date = dateBox(old?.date);
    const nameField = field('Where?', name);
    const numberField = field('Number on the meter', number, 'Meters differ, so go by the chart that came with yours.');
    const sync = () => {
      nameField.hidden = name.disabled = Boolean(spot.value);
      numberField.hidden = number.disabled = feel.value !== 'number';
    };
    [spot, feel].forEach((el) => el.addEventListener('change', sync));
    sync();
    const id = old?.id ?? crypto.randomUUID();
    formSheet(old ? 'Edit reading' : 'Add a reading', [field('Zone or bed', spot), nameField, field('How is the soil?', feel), numberField, field('Date', date)], {
      back: showSoil, what: 'this reading',
      save: (d) => put(d.soil, { id, date: date.value, spot: spot.value, name: spots.find((x) => x.id === spot.value)?.name ?? name.value.trim(), feel: feel.value, number: feel.value === 'number' ? num(number) : null }),
      remove: old && { edit: (d) => { d.soil = drop(d.soil, id); } },
    });
  }

  const meterWords = (m) => (m.second > m.first ? `The meter moved by ${tidy(m.second - m.first)}. There is probably a leak if all the water was off.` : 'The meter did not move. No sign of a leak.');
  const showMeter = screen(async () => {
    const doc = await load();
    openSheet('Check for a leak', [
      h('p', {}, 'Turn off all the water, inside and out. Read the water meter, wait 2 hours, and read it again. If the number changed, water is going somewhere.'),
      hint(link(LEAK_PAGE, 'How to do this, from the EPA'), '. A well may not have a meter.'),
      button('Enter two readings', () => showMeterForm(null), 'wide'),
      ...newest(doc.meter).map((m) => entry(longDay(m.date), `Edit meter check from ${longDay(m.date)}`, () => showMeterForm(m), `${tidy(m.first)}, then ${tidy(m.second)}${m.hours ? ` after ${many(m.hours, 'hour')}` : ''}`, meterWords(m))),
    ], backTo(showWater));
  });
  function showMeterForm(old) {
    const date = dateBox(old?.date);
    const first = numberBox(old?.first, { required: true, max: '1000000000000' });
    const second = numberBox(old?.second, { required: true, max: '1000000000000' });
    const hours = numberBox(old ? old.hours : 2, { max: '168' });
    const id = old?.id ?? crypto.randomUUID();
    formSheet('Two meter readings', [field('Date', date), field('First reading', first), field('Second reading', second), field('Hours between', hours)], {
      back: showMeter, what: 'this check', check: () => (num(second) < num(first) ? 'The second reading is smaller than the first. Check both numbers.' : ''),
      save: (doc) => put(doc.meter, { id, date: date.value, first: num(first), second: num(second), hours: num(hours) }),
      remove: old && { edit: (doc) => { doc.meter = drop(doc.meter, id); } },
    });
  }

  /* ---------- Greenhouse and cold frames ---------- */
  /* What to do about one reading. */
  function warnings(place, e) {
    const { hot, label } = PLACES[place.kind];
    const t = e.temp;
    return [
      t !== null && t > hot && `Over ${hot}°F is too hot for a ${label.toLowerCase()} with plants in it.${e.vents === 'open' ? ' The vents are already open, so add shade.' : ' Open the vents.'}`,
      place.crops === 'warm' && t !== null && t < 32 && 'Below 32°F, frost can kill warm-weather plants. Cover or warm them.',
      place.crops === 'warm' && t !== null && t >= 32 && t < 55 && 'Nights below 55°F make tomatoes drop their blossoms.',
      e.humidity !== null && e.humidity >= DAMP && `At ${DAMP}% humidity or more, gray mold can start. Let in air, and water in the morning.`,
    ].filter((x) => x && place.crops !== 'none');
  }
  function highLow(place, now) {
    const temps = within(place.log, 30, now).map((e) => e.temp).filter((t) => t !== null);
    return temps.length ? { high: Math.max(...temps), low: Math.min(...temps) } : null;
  }

  const showPlaces = screen(async () => {
    const doc = await load();
    const now = iso(new Date());
    openSheet('Greenhouse and cold frames', [
      button('Add a place', () => showPlaceForm(null, showPlaces), 'wide'),
      !doc.places.length && h('p', { className: 'empty' }, 'Nothing here yet. Add a greenhouse, tunnel or cold frame to log its temperatures.'),
      h('div', {}, rows(doc.places.map((p) => {
        const last = newest(p.log)[0];
        return row(p.name, [PLACES[p.kind].label, last && last.temp !== null && `${last.temp}°F on ${longDay(last.date)}`].filter(Boolean).join(' · '), () => showPlace(p.id), last && daysSince(last.date, now) < 2 && warnings(p, last).length > 0 && 'Check it');
      })) || ''),
    ], backTo(show));
  });

  const showPlace = screen(async (id) => {
    const doc = await load();
    const p = doc.places.find((x) => x.id === id);
    if (!p) { await showPlaces(); return; }
    const again = () => showPlace(id);
    const log = newest(p.log);
    const range = highLow(p, iso(new Date()));
    openSheet(p.name, [
      button('Log a reading', () => showReading(p, null, again), 'wide'),
      button('Edit this place', () => showPlaceForm(p, again)),
      range && h('div', { className: 'facts' }, h('div', {}, h('strong', {}, `${range.high}°F`), h('span', {}, 'highest in 30 days')), h('div', {}, h('strong', {}, `${range.low}°F`), h('span', {}, 'lowest in 30 days'))),
      log[0] && warnings(p, log[0]).length > 0 && h('h3', {}, 'From the last reading'),
      log[0] && warnings(p, log[0]).map((t) => h('p', { className: 'notice' }, t)),
      facts([['Kind', PLACES[p.kind].label], ['Plants', CROPS[p.crops]], ['What’s in it', p.inside]]),
      hint('The heat limit comes from ', link(PLACES[p.kind].page, p.kind === 'frame' ? 'Iowa State' : 'NC State'), '. Highs and lows are only from the readings you log.'),
      h('h3', {}, 'Readings'),
      !log.length && hint('None yet.'),
      ...log.slice(0, 60).map((e) => entry(longDay(e.date), `Edit reading from ${longDay(e.date)}`, () => showReading(p, e, again),
        [e.time && new Date(`2000-01-01T${e.time}`).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }), e.temp !== null && `Inside ${e.temp}°F`, e.outside !== null && `Outside ${e.outside}°F`, e.humidity !== null && `Humidity ${e.humidity}%`, e.vents && `Vents ${VENTS[e.vents].toLowerCase()}`].filter(Boolean).join(', '), e.notes)),
    ], backTo(showPlaces));
  });

  function showPlaceForm(old, back) {
    const name = nameBox(old?.name, 'Back greenhouse');
    const kind = pick(PLACES, old?.kind ?? 'house');
    const crops = pick(CROPS, old?.crops ?? 'warm');
    const inside = h('textarea', { rows: 3, value: old?.inside ?? '', placeholder: 'Tomato and pepper seedlings' });
    const id = old?.id ?? crypto.randomUUID();
    formSheet(old ? 'Edit this place' : 'Add a place', [field('Name', name), field('What is it?', kind), field('Kind of plants', crops, 'This sets which warnings you see.'), field('What’s in it', inside)], {
      back, what: 'this place',
      save: (doc) => put(doc.places, { id, name: name.value.trim(), kind: kind.value, crops: crops.value, inside: inside.value.trim(), log: doc.places.find((p) => p.id === id)?.log || [] }),
      remove: old && { detail: 'Its readings go too. It can’t be undone.', edit: (doc) => { doc.places = drop(doc.places, id); }, back: showPlaces },
    });
  }

  function showReading(place, old, back) {
    const date = dateBox(old?.date);
    const time = textBox(old ? old.time : new Date().toTimeString().slice(0, 5), { type: 'time' });
    const temp = tempBox(old?.temp, { required: true });
    const outside = tempBox(old?.outside);
    const humidity = numberBox(old?.humidity, { max: '100' });
    const vents = pick(VENTS, old?.vents ?? '');
    const notes = h('textarea', { rows: 2, value: old?.notes ?? '' });
    const advice = h('div', { role: 'status' });
    const work = () => advice.replaceChildren(...warnings(place, { temp: num(temp), humidity: num(humidity), vents: vents.value }).map((t) => h('p', { className: 'notice' }, t)));
    [temp, humidity, vents].forEach((el) => el.addEventListener('input', work));
    work();
    const id = old?.id ?? crypto.randomUUID();
    const edit = (change2) => (doc) => { const p = doc.places.find((x) => x.id === place.id); if (p) change2(p); };
    formSheet(`${place.name} reading`, [h('div', { className: 'row' }, field('Date', date), field('Time', time)),
      h('div', { className: 'row' }, field('Inside (°F)', temp), field('Outside (°F)', outside)),
      h('div', { className: 'row' }, field('Humidity (%)', humidity), field('Vents', vents)), advice, field('Notes', notes)], {
      back, what: 'this reading',
      save: edit((p) => put(p.log, { id, date: date.value, time: time.value, temp: num(temp), outside: num(outside), humidity: num(humidity), vents: vents.value, notes: notes.value.trim() })),
      remove: old && { edit: edit((p) => { p.log = drop(p.log, id); }) },
    });
  }

  /* ---------- New bed planner ---------- */
  const roundUp = (n) => Math.ceil(n - 1e-9);
  /* Boards to buy for `pieces` sides of each length. Long sides use whole boards end to end;
     what is left over is cut so the offcuts get used. */
  function boardCount(sides, pieces, boardLength) {
    let whole = 0;
    const ends = [];
    for (const side of sides) {
      const full = Math.floor(side / boardLength + 1e-9);
      const rest = side - full * boardLength;
      whole += full * pieces;
      if (rest > 0.01) ends.push(...Array(pieces).fill(rest));
    }
    const spare = [];
    for (const piece of ends.sort((a, b) => b - a)) {
      const at = spare.findIndex((left) => left >= piece - 1e-9);
      if (at < 0) spare.push(boardLength - piece); else spare[at] -= piece;
    }
    return whole + spare.length;
  }

  function bedMath(p) {
    const feet = (p.length * p.width * p.depth * p.count) / 12;
    const soil = (feet * p.soilPart) / 100;
    const compost = feet - soil;
    const bags = (n) => roundUp(n / p.bag);
    const size = BOARDS[p.board];
    const high = size ? roundUp(p.depth / size[2]) : 0; // boards stacked on each side
    const boards = size ? boardCount([p.length, p.width], 2 * high * p.count, p.boardLength) : 0;
    const price = (amount, per, each) => (each === null ? null : (per === 'bag' ? bags(amount) : amount / 27) * each);
    const costs = { Boards: !boards ? 0 : p.boardPrice === null ? null : boards * p.boardPrice, Soil: soil ? price(soil, p.soilPer, p.soilPrice) : 0,
      Compost: compost ? price(compost, p.compostPer, p.compostPrice) : 0, 'Watering parts': p.irrigation };
    return { feet, yards: feet / 27, soil, compost, soilBags: bags(soil), compostBags: bags(compost), high, boards, boardFeet: size ? (size[0] * size[1] * p.boardLength * boards) / 12 : 0,
      ground: p.length * p.width * p.count, costs, total: sum(Object.values(costs).map((n) => n ?? 0)), missing: Object.keys(costs).filter((k) => costs[k] === null) };
  }
  const bedSize = (p) => `${p.count > 1 ? `${p.count} beds, ` : ''}${tidy(p.length)} by ${tidy(p.width)} feet, ${tidy(p.depth)} inches deep`;
  const totalWords = (m) => (m.missing.length === 4 ? 'No prices yet' : `${money(m.total)}${m.missing.length ? ` so far (no price for ${joined(m.missing.map((x) => x.toLowerCase()))})` : ''}`);
  const amounts = (p, m) => [['Soil and compost', `${tidy(m.feet)} cubic feet, or ${tidy(m.yards)} cubic yards`],
    m.soil && ['Soil', `${tidy(m.soil / 27)} cubic yards, or ${many(m.soilBags, 'bag')}`], m.compost && ['Compost', `${tidy(m.compost / 27)} cubic yards, or ${many(m.compostBags, 'bag')}`],
    m.boards && ['Boards', `${m.boards} of ${p.board}, ${tidy(p.boardLength)} feet long`], m.boards && ['Board feet', tidy(m.boardFeet)], m.high > 1 && ['Stacked', `${m.high} boards high`]].filter(Boolean);

  const showPlans = screen(async () => {
    const { plans } = await load();
    const done = plans.map((p) => ({ p, m: bedMath(p) })).sort((a, b) => a.m.missing.length - b.m.missing.length || a.m.total - b.m.total);
    const priced = done.filter((x) => !x.m.missing.length);
    openSheet('Plan a new bed', [
      button('Start a plan', () => showPlanForm(null), 'wide'),
      !plans.length && h('p', { className: 'empty' }, 'No plans yet. Try a few sizes and see what each one costs.'),
      plans.length > 1 && h('h3', {}, 'Compare'),
      h('ul', { className: 'pairs' }, done.map(({ p, m }) => h('li', {},
        button(p.name, () => showPlanForm(p), 'plain link'), priced.length > 1 && priced[0].p === p && h('span', { className: 'flag low' }, 'Lowest cost'),
        h('span', { className: 'have' }, totalWords(m)), h('span', { className: 'why' }, `${bedSize(p)}.`),
        m.total > 0 && h('span', { className: 'why' }, `${money(m.total / m.ground)} for each square foot. ${tidy(m.yards)} cubic yards of soil and compost${m.boards ? `, ${many(m.boards, 'board')}` : ''}.`)))),
      plans.length > 0 && Library.printButton('Print these plans', () => [h('section', {}, h('h1', {}, 'New bed plans'),
        table(['Plan', 'Size', 'Soil', 'Compost', 'Boards', 'Cost'], done.map(({ p, m }) => [p.name, bedSize(p), `${tidy(m.soil / 27)} cubic yards`, `${tidy(m.compost / 27)} cubic yards`, m.boards ? `${m.boards} of ${p.board}, ${tidy(p.boardLength)} feet` : 'None', totalWords(m)])))]),
    ], backTo(show));
  });

  function showPlanForm(old) {
    const name = nameBox(old?.name, 'Two long beds');
    const size = { length: numberBox(old?.length, { required: true, min: '0.1', max: '100' }), width: numberBox(old?.width, { required: true, min: '0.1', max: '100' }),
      depth: numberBox(old?.depth, { required: true, min: '0.1', max: '48' }), count: numberBox(old?.count ?? 1, { required: true, min: '1', max: '50', step: '1', inputmode: 'numeric' }) };
    const board = pick({ ...Object.fromEntries(Object.entries(BOARDS).map(([key, b]) => [key, `${key} (really ${b[2]} inches tall)`])), '': 'No boards' }, old ? old.board : '2x6');
    const boardLength = numberBox(old?.boardLength ?? 8, { required: true, min: '2', max: '24' });
    const soilPart = numberBox(old?.soilPart ?? SOIL_PART, { required: true, max: '100' });
    const bag = numberBox(old?.bag ?? 1.5, { required: true, min: '0.1', max: '100' });
    const soilPer = pick(PER, old?.soilPer ?? 'yard');
    const compostPer = pick(PER, old?.compostPer ?? 'yard');
    const price = Object.fromEntries(COSTS.map((key) => [key, numberBox(old?.[key], { max: '1000000' })]));
    const id = old?.id ?? crypto.randomUUID();
    const boxes = [...Object.values(size), boardLength, soilPart, bag, ...Object.values(price)];
    const read = () => ({ id, name: name.value.trim(), ...Object.fromEntries(Object.entries(size).map(([key, el]) => [key, num(el)])), board: board.value, boardLength: num(boardLength), soilPart: num(soilPart), bag: num(bag),
      soilPer: soilPer.value, compostPer: compostPer.value, ...Object.fromEntries(COSTS.map((key) => [key, num(price[key])])) });
    const answer = h('div', { role: 'status' });
    const boardPart = h('div', { className: 'row' }, field('Board length (feet)', boardLength), field('Price for each ($)', price.boardPrice));
    const work = () => {
      boardPart.hidden = boardLength.disabled = price.boardPrice.disabled = !board.value;
      if (!boxes.every((el) => el.validity.valid)) { answer.replaceChildren(hint('Fill in the size above to see what you need.')); return; }
      const p = read();
      const m = bedMath(p);
      answer.replaceChildren(facts(amounts(p, m)), facts(Object.entries(m.costs).filter(([, n]) => n).map(([key, n]) => [key, money(n)])), h('p', { className: 'total' }, h('b', {}, `Total: ${totalWords(m)}`)));
    };
    formSheet(old ? 'Edit plan' : 'Start a plan', [field('Name', name),
      h('div', { className: 'row' }, field('Length (feet)', size.length), field('Width (feet)', size.width)),
      h('div', { className: 'row' }, field('Depth (inches)', size.depth), field('How many beds', size.count)),
      h('h3', {}, 'Boards'), field('Board size', board), boardPart,
      h('h3', {}, 'Soil and compost'), field('Soil (percent)', soilPart, 'The rest is compost.'), hint('Penn State suggests 70 percent soil and 30 percent compost. ', link(`${PSU}soil-health-in-raised-beds`, 'Read more')),
      field('Bag size (cubic feet)', bag, 'Printed on the bag.'),
      h('div', { className: 'row' }, field('Soil price ($)', price.soilPrice), field('Soil sold by', soilPer)),
      h('div', { className: 'row' }, field('Compost price ($)', price.compostPrice), field('Compost sold by', compostPer)),
      field('Watering parts, all together ($)', price.irrigation, 'Drip line, fittings or a hose. Type 0 if you need none.'),
      h('h3', {}, 'What you need'), answer,
      hint('Estimates only. Soil settles, so you may need a little more. Delivery, tax and screws are not included, and some yards sell only whole or half yards.')], {
      back: showPlans, what: 'this plan', save: (doc) => put(doc.plans, read()),
      remove: old && { edit: (doc) => { doc.plans = drop(doc.plans, id); } },
    });
    [...boxes, board, soilPer, compostPer].forEach((el) => el.addEventListener('input', work));
    work();
  }

  /* ---------- Native plants ---------- */
  const monthSpan = (months) => `${MONTHS[months[0] - 1]} to ${MONTHS[months.at(-1) - 1]}`;
  const gaps = (have) => BEE_MONTHS.filter((m) => !have.some((key) => NATIVES[key].months.includes(m)));
  /* Plants you don't have that bloom in an empty month, the ones that fill most gaps first. */
  const fillers = (have, month, empty, sun) => Object.values(NATIVES).filter((p) => !have.includes(p.key) && p.months.includes(month) && (!sun || p.sun.includes(sun)))
    .sort((a, b) => b.months.filter((m) => empty.includes(m)).length - a.months.filter((m) => empty.includes(m)).length || a.name.localeCompare(b.name)).slice(0, 3);

  const showNatives = screen(async (sun = '', month = '') => {
    let { have } = await load();
    const again = () => showNatives(sunBox.value, monthBox.value);
    const sunBox = pick({ '': 'Any light', ...SUN }, sun);
    const monthBox = pick({ '': 'Any month', ...Object.fromEntries(MONTHS.map((m, i) => [i + 1, m])) }, month);
    const found = h('ul', { className: 'pairs' });
    const gapPart = h('div', { role: 'status' });
    const plantLink = (p) => button(p.name, () => showNative(p.key, again), 'plain link');

    const drawGaps = () => {
      const empty = gaps(have);
      gapPart.replaceChildren(h('h3', {}, 'Something in bloom all season'), ...(!have.length ? [hint('Check “I have this” on the plants you grow, and this shows the months with nothing in bloom.')]
        : !empty.length ? [h('p', {}, 'You have something in bloom every month from March to November.')]
          : [h('p', {}, `Nothing in bloom: ${joined(empty.map((m) => MONTHS[m - 1]))}.`),
            h('ul', { className: 'pairs' }, empty.map((m) => {
              const some = fillers(have, m, empty, sunBox.value);
              return h('li', {}, h('strong', {}, `${MONTHS[m - 1]}:`), some.length ? some.map(plantLink) : h('span', {}, 'nothing on this list for that light'));
            }))]));
    };
    const drawList = () => {
      const shown = Object.values(NATIVES).filter((p) => (!sunBox.value || p.sun.includes(sunBox.value)) && (!monthBox.value || p.months.includes(Number(monthBox.value))));
      found.replaceChildren(...shown.map((p) => h('li', { className: 'job' },
        haveBox(p, have, (next) => { have = next; drawGaps(); }),
        h('div', {}, plantLink(p), h('span', { className: 'why' }, `Blooms ${monthSpan(p.months)}. ${p.height}. ${p.sun.map((s) => SUN[s]).join(', ')}.`)))));
      if (!shown.length) found.append(h('li', { className: 'empty' }, 'Nothing on this list fits both. Try another month or light.'));
      drawGaps();
    };
    sunBox.addEventListener('change', drawList);
    monthBox.addEventListener('change', drawList);
    drawList();
    openSheet('Native plants', [
      hint('Plants native to Pennsylvania that feed bees, butterflies and other pollinators. Check the box if you have it.'),
      h('div', { className: 'row' }, field('Light', sunBox), field('In bloom', monthBox)),
      gapPart, h('h3', {}, 'The plants'), found,
      hint('From ', link(NATIVE_PAGE, 'Penn State'), ' and the ', link('https://xerces.org/pollinator-conservation/pollinator-friendly-plant-lists', 'Xerces Society'), '. Bloom times shift with the weather. Buy from a nursery, and never dig plants from the wild.'),
      Library.printButton('Print the plants I have', () => [h('section', {}, h('h1', {}, 'My native plants'), have.length
        ? table(['Plant', 'Botanical name', 'Blooms', 'Height', 'Helps'], have.map((key) => NATIVES[key]).map((p) => [p.name, p.botanical, monthSpan(p.months), p.height, p.helps])) : h('p', {}, 'None checked yet.'))]),
    ], backTo(show));
  });

  function haveBox(p, have, onChange) {
    const box = h('input', { type: 'checkbox', checked: have.includes(p.key), 'aria-label': `I have ${p.name}` });
    box.addEventListener('change', async () => {
      const on = box.checked;
      try { onChange((await change((d) => { d.have = on ? [...new Set([...d.have, p.key])] : d.have.filter((key) => key !== p.key); })).have); } catch (err) { box.checked = !on; fail('That was not saved. Try again.')(err); }
    });
    return box;
  }

  const showNative = screen(async (key, back) => {
    const { have } = await load();
    const p = NATIVES[key];
    openSheet(p.name, [
      h('label', { className: 'check' }, haveBox(p, have, () => {}), 'I have this'),
      facts([['Botanical name', p.botanical], ['Blooms', p.months.map((m) => MONTHS[m - 1]).join(', ')], ['Height', p.height], ['Light', p.sun.map((s) => SUN[s]).join(', ')], ['Soil', joined(p.soil.map((s) => SOIL[s]))], ['Helps', p.helps], ['Good to know', p.care]]),
    ], backTo(back));
  });

  /* ---------- Reminders for the Today screen ---------- */
  async function due(today) {
    try {
      const doc = await load();
      const now = iso(today);
      const year = today.getFullYear();
      const growing = today >= Guide.day(year, Guide.frost(), 0) && today <= Guide.day(year, Guide.fallFrost(), 0);
      const zones = [];
      if (growing && doc.zones.length) {
        const [beds, rain] = await Promise.all([bedsOf(), rainOver(doc, 7, now)]);
        for (const z of doc.zones) {
          const w = water(z, beds, rain.inches, isHot(doc, now), now);
          const time = z.days.length ? z.days.includes(today.getDay()) : !w.last || daysSince(w.last, now) >= 7;
          if (time && w.last !== now && w.left > w.need / 10 && !isWet(doc, z, now)) zones.push({ text: `Water ${z.name}. Still needed this week: ${waterLine(w)}.` });
        }
      }
      const late = doc.places.filter((p) => p.log.length && p.crops !== 'none' && daysSince(newest(p.log)[0].date, now) >= 7);
      return [...zones, ...treeJobs(doc, now), ...late.map((p) => ({ text: `Log a reading for ${p.name}. The last one was ${longDay(newest(p.log)[0].date)}.` }))];
    } catch (err) { console.warn('No reminders from Grounds', err); return []; }
  }

  return { NATIVES, show: () => show(), clean, due, water, bedMath, boardCount, warnings };
})();
