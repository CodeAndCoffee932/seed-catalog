/* Extra calendar jobs for each seed, beyond starting, planting and picking.
   Nothing is saved here; Today keeps the check marks by seed, year and `k`.

   What to do comes from these pages (read January 2027):
     Chilling seed: extension.illinois.edu/blogs/good-growing/2022-01-27-seed-stratification-what-seeds-require-cold-treatment
       (damp, 33 to 40°F, one to three months, check it stays damp)
       yardandgarden.extension.iastate.edu/how-to/how-grow-perennials-seed (butterfly weed, 3 to 4 weeks)
     Sowing in jugs: beaufort.ces.ncsu.edu/2024/12/winter-seed-sowing-in-milk-jugs-a-gardeners-guide-to-early-starts-and-resilient-plants/
       extension.umn.edu/about/our-stories/news/yard-and-garden-news/jug-it-and-grow-winter-sowing-for-pollinator-gardens (January for seeds that need cold)
       extension.psu.edu/starting-seeds-in-winter (December to March)
     Bigger pots: hgic.clemson.edu/factsheet/starting-seeds-indoors/ (at one or two sets of true leaves)
     Stakes: extension.msstate.edu/lawn-and-garden/vegetable-gardens/tomatoes and
       fieldreport.caes.uga.edu/news/start-trellising-soon-after-plants-start-growing/ (pepper, eggplant)
     Feeding: extension.msstate.edu/lawn-and-garden/vegetable-gardens/fertilizing and
       aces.edu/blog/topics/vegetables-lawn-garden/garden-fertilizer/
       extension.umn.edu/vegetables/growing-garlic (when shoots come up, and not late; also its mulch)
     Pruning tomatoes: hort.extension.wisc.edu/articles/tomato-pruning/ (indeterminate only)
     Topping peppers: extension.illinois.edu/blogs/flowers-fruits-and-frass/2021-05-17-pruning-tomatoes-and-peppers-healthier-plants-and
     Pinching: ucanr.edu/blog/napa-master-gardener-column/article/pinch-or-not-pinch-question
     Hilling: extension.umn.edu/vegetables/growing-potatoes and extension.umn.edu/vegetables/growing-leeks-home-gardens
     Sowing again: extension.missouri.edu/news/get-into-a-two-week-planting-schedule (every two weeks)
       extension.missouri.edu/news/harvest-all-season-long-with-succession-sowing (when spring sowing ends)
       homegarden.cahnr.uconn.edu/factsheets/succession-planting (spinach, arugula)
       hort.extension.wisc.edu/articles/dill-anethum-graveolens/ (every 10 to 14 days while it is cool)
     Saving seed: extension.psu.edu/seed-saving-basics and extension.umn.edu/planting-and-growing-guides/saving-vegetable-seeds
     Sowing in fall: richmond.ces.ncsu.edu/2025/11/hardy-annuals-arent-hard/
     Winter cover: content.ces.ncsu.edu/winterizing-the-herb-garden, extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/mulch-perennials-and-bulbs-after-the-soil-freezes
       extension.psu.edu/strawberry-plants-and-winter-ready-or-not (in Pennsylvania, early December)

   Most pages give a sign to look for (a foot tall, first small fruit), not a date.
   Where that is so the job names the sign, and the dates are our estimate of when to look. */
const Chores = (() => {
  const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const set = (words) => new Set(words.split(', '));

  const JUGS = set('Coneflower (echinacea), Black-eyed Susan, Milkweed, Lupine, Sage, Thyme, Oregano, Kale, Swiss chard');
  const POT_UP = set('Tomato, Pepper, Eggplant');
  const FRUIT = set('Tomato, Pepper, Eggplant'); // staked, and fed once small fruit shows
  const CABBAGES = set('Broccoli, Cabbage, Cauliflower, Brussels sprouts');
  const VINES = set('Cucumber, Melon, Watermelon, Pumpkin');
  const PINCH = set('Basil, Zinnia, Cosmos, Snapdragon, Petunia, Impatiens, Marigold, Sweet pea');
  const FALL_SOWN = set('Larkspur, Poppy, Bachelor button');
  const SEED_FLOWERS = set('Zinnia, Marigold, Cosmos, Calendula, Nasturtium, Sunflower, Sweet pea, Poppy, Larkspur, Bachelor button');
  const LIGHT_COVER = set('Chives, Mint, Lemon balm, Thyme, Sage');
  const COVER = set('Lavender, Milkweed, Columbine, Delphinium, Foxglove, Hollyhock, Black-eyed Susan');

  /* Sown again every two weeks. The number is the last week to do it, counted from
     the last spring frost; warm crops stop when the second round begins instead. */
  const AGAIN = { Lettuce: 4, Radish: 2, Carrot: 2, Beet: 2, Spinach: 2, Turnip: 2, Kohlrabi: 2, Arugula: 2, Dill: 4, Bean: 8, Corn: 8, Cucumber: 8 };

  const isHybrid = (s) => s.kind === 'Hybrid' || /\bF1\b|\bhybrid\b/i.test(s.name);
  const mostDays = (text) => Math.max(0, ...(String(text || '').match(/\d+/g) || []).slice(0, 2).map(Number));

  /* More jobs for one seed. `jobs` are the ones it already has, with real dates
     where a job was checked off. Each k here must stay the same from version to
     version, because check marks are saved under it. */
  function extra(seed, year, jobs) {
    const plant = Plants.find(seed);
    const find = (k) => jobs.find((j) => j.k === k);
    const inside = find('inside'); const out = find('out'); const pick = find('pick');
    const name = plant?.name || '';
    const treat = seed.treat || plant?.treat || '';
    const now = new Date(); const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const markOf = (k) => Today.markOf({ seed, year, k });
    const doneOn = (k) => Today.doneOn(seed.id, year, k);
    const began = doneOn('inside'); const planted = doneOn('out');
    const list = [];
    const job = (k, text, from, to, where = '') => { if (to >= from) list.push({ k, job: text, from, to, where }); };

    /* ---------- Before planting ---------- */
    const sow = inside || out;
    const before = (k, ...rest) => { if (markOf(k) || (!began && !planted)) job(k, ...rest); };
    const chill = /stratif|chill/i.test(treat) && sow;
    // Whichever way the cold was given, the other way is no longer needed.
    if (chill && (markOf('chill') || !doneOn('jug'))) {
      before('chill', 'Chill damp seeds in the fridge, at least 4 weeks', add(sow.from, -42), add(sow.to, -28));
    }
    const chilled = chill && doneOn('chill');
    if (chilled) before('chilled', 'Check the seeds in the fridge, and sow any that sprout', add(chilled, 14), add(chilled, 28));
    if (JUGS.has(name) && sow && seed.start !== 'Sow outside' && (markOf('jug') || !chilled)) {
      before('jug', `${chill ? 'Or sow' : 'Or sow early'} in covered jugs outdoors`, new Date(year, 0, 1), chill ? new Date(year, 0, 31) : new Date(year, 2, 0));
    }
    if (inside && POT_UP.has(name)) {
      const wait = mostDays(seed.sprout || plant.sprout) + 10; // about when true leaves show
      const last = add(out.from, -11); // hardening off starts the next day
      const from = add(began || inside.from, wait); const to = add(began || inside.to, wait + 7);
      if (markOf('potup') || (!planted && (began || from > today))) job('potup', 'Move to bigger pots, once they have true leaves', from, to < last ? to : last);
    }

    /* ---------- After planting ----------
       A plant that isn't in the ground yet only gets these while they are still ahead. */
    const waiting = !planted && out && markOf('out') !== 'skip' && out.to >= today;
    const after = (k, text, from, to, where = out.where) => {
      if (markOf(k) || planted || (waiting && from > today)) job(k, text, from, to, where);
    };
    if (out) {
      const first = planted || out.from; const last = planted || out.to;
      const weeks = (k, text, a, b) => after(k, text, add(first, a * 7), add(last, b * 7));

      if (Object.hasOwn(AGAIN, name) && !(name === 'Bean' && /\b(?:pole|runner|lima)\b/i.test(seed.name))) {
        const round2 = jobs.filter((j) => /^(?:inside|out)2$/.test(j.k)).sort((a, b) => a.from - b.from)[0];
        const stop = Guide.day(year, Guide.frost(), AGAIN[name] * 7 + 6);
        const fits = (d) => add(d, 6) <= stop && !(round2 && add(d, 6) >= round2.from);
        const one = add(first, 14); const two = add(doneOn('more1') || one, 14);
        const more = (k, text, from) => { if (fits(from) && (markOf(k) || seed.qty > 0)) after(k, text, from, add(from, 6)); };
        more('more1', fits(two) ? 'Sow a little more' : 'Sow a little more, last time for spring', one);
        more('more2', 'Sow a little more, last time for spring', two);
      }

      if (FRUIT.has(name)) weeks('stake', 'Put in stakes and tie plants loosely', 0, 2);
      if (name === 'Tomato' && seed.habit === 'Indeterminate' && pick) {
        after('pinch', 'Pinch off side shoots every 10 to 14 days, once it flowers', add(first, 30), add(pick.from, -10));
      }
      if (name === 'Pepper') weeks('pinch', 'Cut back the top at 12 inches tall, if you want bushier plants', 3, 5);
      if (PINCH.has(name)) weeks('pinch', name === 'Basil' ? 'Start pinching the tips, and keep on all summer' : 'Pinch the tips for bushier plants', 3, 5);
      if (name === 'Potato') weeks('hill', 'Pull soil up around the stems, once a foot tall', 6, 8);
      if (name === 'Leek') weeks('hill', 'Pull soil up around the stems, and again as they grow', 6, 10);

      if (FRUIT.has(name) && pick) after('feed', 'Feed, once the first small fruits show', add(pick.from, -28), add(pick.from, -7));
      if (CABBAGES.has(name)) weeks('feed', 'Feed, 3 weeks after planting', 3, 4);
      if (name === 'Corn') weeks('feed', 'Feed at 8 inches tall, and again at knee high', 3, 6);
      if (VINES.has(name)) weeks('feed', 'Feed, once the vines start to run', 3, 5);
      if (name === 'Squash') weeks('feed', 'Feed, at 8 to 10 inches tall', 3, 5);
      if (name === 'Garlic') after('feed', 'Feed, once it is growing again in spring', new Date(year + 1, 2, 15), new Date(year + 1, 3, 20));

      /* ---------- Saving seed ---------- */
      if (pick && /^(?:Heirloom|Open-pollinated)$/.test(seed.kind || '') && !isHybrid(seed)) {
        const frost = Guide.day(year, Guide.fallFrost(), 0);
        const ripe = (text, a, b) => { const to = add(pick.to, b); after('seed', text, add(pick.from, a), to < frost ? to : frost); };
        if (name === 'Tomato') ripe('Save seed from a fully ripe one', 0, 14);
        if (name === 'Pepper') ripe('Save seed from one that is fully ripe and wrinkling', 14, 28);
        if (name === 'Bean' || name === 'Pea') ripe('Save seed from dry, brown pods', 30, 30);
        if (SEED_FLOWERS.has(name)) ripe('Save seed from dry flower heads', 14, 21);
      }
    }

    /* ---------- Fall and winter ---------- */
    const fall = (n) => Guide.day(year, Guide.fallFrost(), n);
    if (FALL_SOWN.has(name) && (markOf('fall') || (seed.qty > 0 && !planted))) {
      job('fall', 'Or sow in fall, for flowers next year', fall(-28), fall(0)); // pages say only "fall"; these weeks are our estimate
    }
    if (out) {
      const kept = [1, 2, 3].some((n) => Today.doneOn(seed.id, year - n, 'out')); // planted in an earlier year and still growing
      const cover = (text, from, to) => { if (kept && !planted) job('cover', text, from, to); else after('cover', text, from, to); };
      const winter = (text) => cover(text, new Date(year, 11, 1), new Date(year, 11, 20)); // about when the soil here turns cold
      if (name === 'Garlic') after('cover', 'Cover with 3 to 4 inches of straw or leaves', planted || out.from, add(planted || out.to, 14));
      if (LIGHT_COVER.has(name)) winter('Cover lightly for winter');
      if (COVER.has(name)) winter('Cover for winter, once the soil starts to freeze');
      if (name === 'Rosemary') cover('Bring indoors, or cut back and cover deeply', fall(0), fall(21));
    }
    return list;
  }

  return { extra };
})();
