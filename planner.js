/* Decides which seeds go in which bed. No screens and no saving here: it takes
   seeds, beds and past years, and gives back a plan. The same input always gives
   the same plan. */
const Planner = (() => {
  /* spacing = inches between plants in a bed (Virginia Cooperative Extension
     426-335; watermelon, sunflower, flowers and herbs are general guidance).
     least = the fewest plants worth growing. tall = goes on the north side.
     shade = copes with part sun. days = typical days to harvest.
     stays = keeps the bed until fall, so nothing follows it. */
  const CROPS = {
    Bean: { family: 'Beans and peas', spacing: 6, least: 12, days: 55 },
    Beet: { family: 'Beets and spinach', spacing: 4, least: 12, shade: true, days: 55 },
    Broccoli: { family: 'Cabbage family', spacing: 18, least: 2, shade: true, days: 60 },
    Cabbage: { family: 'Cabbage family', spacing: 18, least: 2, shade: true, days: 70 },
    Carrot: { family: 'Carrots', spacing: 3, least: 24, shade: true, days: 70 },
    Corn: { family: 'Corn', spacing: 15, least: 12, tall: 3, days: 75 },
    Cucumber: { family: 'Squash family', spacing: 18, least: 2, tall: 1, stays: true, days: 55 },
    Eggplant: { family: 'Tomato family', spacing: 24, least: 2, tall: 1, stays: true, days: 75 },
    Kale: { family: 'Cabbage family', spacing: 18, least: 2, shade: true, stays: true, days: 55 },
    Lettuce: { family: 'Lettuce and sunflowers', spacing: 10, least: 6, shade: true, days: 50 },
    Melon: { family: 'Squash family', spacing: 24, least: 2, stays: true, days: 85 },
    Okra: { family: 'Okra', spacing: 18, least: 3, tall: 2, stays: true, days: 60 },
    Onion: { family: 'Onions', spacing: 4, least: 16, days: 100 },
    Pea: { family: 'Beans and peas', spacing: 4, least: 16, tall: 1, shade: true, days: 65 },
    Pepper: { family: 'Tomato family', spacing: 15, least: 2, stays: true, days: 75 },
    Pumpkin: { family: 'Squash family', spacing: 36, least: 1, stays: true, days: 100 },
    Radish: { family: 'Cabbage family', spacing: 3, least: 16, shade: true, days: 30 },
    Spinach: { family: 'Beets and spinach', spacing: 6, least: 9, shade: true, days: 45 },
    Squash: { family: 'Squash family', spacing: 24, least: 1, stays: true, days: 50 },
    Sunflower: { family: 'Lettuce and sunflowers', spacing: 18, least: 3, tall: 3, stays: true, days: 80 },
    Tomato: { family: 'Tomato family', spacing: 24, least: 2, tall: 2, stays: true, days: 75 },
    Watermelon: { family: 'Squash family', spacing: 36, least: 1, stays: true, days: 85 },
    Flower: { family: '', spacing: 10, least: 3, stays: true, days: 60 },
    Herb: { family: '', spacing: 12, least: 2, shade: true, stays: true, days: 60 },
  };
  const FAMILIES = [...new Set(Object.values(CROPS).map((c) => c.family).filter(Boolean))];
  const ROTATE = 3; // years to keep a family out of a bed (guides say three to four)

  const feet = (type) => (CROPS[type].spacing / 12) ** 2;
  const need = (type) => feet(type) * CROPS[type].least;
  const area = (bed) => bed.length * bed.width;
  const familyOf = (type) => CROPS[type]?.family || '';

  /* How many years ago this family last grew in this bed, or null. */
  function lastGrown(family, bed, year, plans) {
    if (!family) return null;
    for (let ago = 1; ago <= ROTATE; ago += 1) {
      const grown = plans[year - ago]?.[bed.id];
      if (grown?.some((e) => familyOf(e.type) === family)) return ago;
      if (!grown && bed.past?.year === year - ago && bed.past.family === family) return ago;
    }
    return null;
  }

  function score(seed, bed, placed, year, plans) {
    const crop = CROPS[seed.type];
    if (bed.sun === 'shade') return null;
    if (bed.sun === 'part' && !crop.shade) return null;
    let points = 0;
    if (bed.sun === 'part') points += 4; // save the sunny beds for crops that need them
    const ago = lastGrown(crop.family, bed, year, plans);
    if (ago) points -= [0, 60, 40, 20][ago];
    for (const other of placed) {
      const m = Guide.match(seed, other);
      points += m.score < 0 ? -30 : m.score * (m.evidence === 'Studies' ? 12 : 7);
      if (crop.family && familyOf(other.type) === crop.family) points += 2; // keeps families together for rotation
    }
    return points - placed.length * 5;
  }

  /* Room for this many plants, without suggesting more than a family could use. */
  const count = (type, space) => Math.max(1, Math.min(CROPS[type].least * 6, Math.floor(space / feet(type) + 1e-6)));

  /* Shares a bed's space among its crops and counts plants. */
  function share(bed, crops) {
    const total = crops.reduce((sum, c) => sum + need(c.type), 0);
    return crops.map((c) => {
      const part = (need(c.type) / total) * area(bed);
      return { ...c, part: need(c.type) / total, plants: count(c.type, part) };
    }).sort((a, b) => (CROPS[b.type].tall || 0) - (CROPS[a.type].tall || 0) || a.name.localeCompare(b.name));
  }

  const entry = (seed, round) => ({ seedId: seed.id, name: seed.name, type: seed.type, round });

  /* plans = { 2026: { bedId: [entries] } } for past years.
     Returns { beds: { bedId: [entries] }, left: [{ name, why }] }. */
  function suggest(seeds, beds, year, plans = {}) {
    const growing = beds.filter((b) => b.kind === 'bed' && area(b) > 0);
    const known = seeds.filter((s) => s.qty > 0 && CROPS[s.type]);
    const left = seeds.filter((s) => s.qty > 0 && !CROPS[s.type])
      .map((s) => ({ name: s.name, why: 'Choose its type under Edit seed so it can be placed.' }));
    const spring = Object.fromEntries(growing.map((b) => [b.id, []]));

    // Hardest to place first: vegetables before flowers and herbs, sun lovers, then big plants.
    const order = [...known].sort((a, b) => Boolean(familyOf(b.type)) - Boolean(familyOf(a.type))
      || Boolean(CROPS[a.type].shade) - Boolean(CROPS[b.type].shade)
      || need(b.type) - need(a.type) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));

    const place = (seed, strict) => {
      let best = null;
      let fits = false;
      let sunny = false;
      for (const bed of growing) {
        const points = score(seed, bed, spring[bed.id], year, plans);
        if (points === null) continue;
        sunny = true;
        const used = spring[bed.id].reduce((sum, s) => sum + need(s.type), 0);
        if (used + need(seed.type) > area(bed) + 1e-6) continue;
        fits = true;
        const ago = lastGrown(familyOf(seed.type), bed, year, plans);
        if (ago === 1 || (strict && ago) || spring[bed.id].some((s) => Guide.match(seed, s).score < 0)) continue;
        if ((!best || points > best.points)) best = { bed, points };
      }
      if (best) { spring[best.bed.id].push(seed); return null; }
      return { name: seed.name, why: !growing.length ? 'Add a growing bed first.' : !sunny ? 'It needs full sun, and no bed has that.'
          : !fits ? 'There isn’t enough open space left.' : 'The open beds clash with crop rotation or with plants it should be kept apart from.' };
    };
    // First try for the full rotation. With only a few beds that can't always work,
    // so what is left may return after two years, but never the very next year.
    const again = order.filter((seed) => place(seed, true));
    for (const seed of again) {
      const problem = place(seed, false);
      if (problem) left.push(problem);
    }

    const plan = {};
    for (const bed of growing) {
      const first = share(bed, spring[bed.id].map((s) => entry(s, 1)));
      plan[bed.id] = [...first, ...summer(bed, first, known, year, plans)];
    }
    return { beds: plan, left };
  }

  /* When a spring crop finishes, what can follow it in the same spot. */
  function summer(bed, first, seeds, year, plans = {}) {
    const result = [];
    for (const e of first) {
      const seed = seeds.find((s) => s.id === e.seedId);
      const planted = Guide.jobs(e.type, year).at(-1);
      if (!planted || CROPS[e.type].stays) continue;
      const free = new Date(planted.to);
      free.setDate(free.getDate() + (seed?.days || CROPS[e.type].days) + 14); // two weeks to finish picking and clear up
      const latest = new Date(free.getFullYear(), free.getMonth(), free.getDate() + 6); // leave at least a week to sow
      const space = e.part * area(bed);
      const stay = first.filter((x) => x !== e).concat(result);
      const best = seeds.filter((s) => familyOf(s.type) && familyOf(s.type) !== familyOf(e.type) && need(s.type) <= space + 1e-6
        && (bed.sun === 'full' || CROPS[s.type].shade) && !result.some((r) => r.seedId === s.id) && !lastGrown(familyOf(s.type), bed, year, plans))
        .map((s) => ({ s, job: Guide.second(s, year).at(-1), 
          // Reusing a family already in this bed leaves the other beds open to it next year.
          points: stay.reduce((sum, x) => sum + Guide.match(s, x).score * 5, 0) + (first.some((x) => familyOf(x.type) === familyOf(s.type)) ? 8 : 0),
          clash: stay.some((x) => Guide.match(s, x).score < 0) }))
        .filter((c) => c.job && c.job.to >= latest && !c.clash)
        .sort((a, b) => b.points - a.points || need(b.s.type) - need(a.s.type) || a.s.name.localeCompare(b.s.name))[0];
      if (best) {
        const from = free > best.job.from ? free : best.job.from;
        result.push({ ...entry(best.s, 2), after: e.name, part: e.part, plants: count(best.s.type, space),
          from: from.toISOString(), to: best.job.to.toISOString() });
      }
    }
    return result;
  }

  /* Plans this year and the years after it, each one knowing what came before. */
  function rotation(seeds, beds, year, plans, howMany = 3) {
    const known = { ...plans };
    const years = [];
    for (let y = year; y < year + howMany; y += 1) {
      if (!known[y]) known[y] = suggest(seeds, beds, y, known).beds;
      years.push({ year: y, beds: known[y] });
    }
    return years;
  }

  return { CROPS, FAMILIES, ROTATE, area, need, familyOf, lastGrown, share, summer, suggest, rotation };
})();
