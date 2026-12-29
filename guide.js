/* Garden facts: planting times and companion plants. These are general guides;
   the packet and your own garden come first. Change anything here to suit you. */
const Guide = (() => {
  /* ---------- Planting times ----------
     `out` = weeks from the average last spring frost to plant outside (minus = before).
     `inside` = weeks to grow indoors first. No `inside` = sow straight into the garden.
     `either` = can also be sown outside at planting-out time.
     Sources: Johnny's Selected Seeds seed-starting table; Purdue Extension HO-186. */
  const TIMES = {
    Bean: { out: [0, 3] }, Beet: { out: [-4, -2] }, Broccoli: { inside: [3, 4], out: [-2, -2] },
    Cabbage: { inside: [4, 6], out: [-4, -4] }, Carrot: { out: [-4, -2] }, Corn: { out: [0, 3] },
    Cucumber: { inside: [3, 4], out: [1, 2], either: true }, Eggplant: { inside: [6, 8], out: [2, 3] },
    Kale: { inside: [4, 6], out: [-4, -4] }, Lettuce: { inside: [4, 5], out: [-4, -3], either: true },
    Melon: { inside: [3, 4], out: [2, 2], either: true }, Okra: { out: [2, 4] },
    Onion: { inside: [8, 10], out: [-4, -4] }, Pea: { out: [-6, -4] }, Pepper: { inside: [8, 8], out: [2, 2] },
    Pumpkin: { inside: [3, 4], out: [2, 2], either: true }, Radish: { out: [-6, -4] }, Spinach: { out: [-6, -4] },
    Squash: { inside: [3, 4], out: [2, 2], either: true }, Sunflower: { out: [0, 2] },
    Tomato: { inside: [5, 6], out: [1, 2] }, Watermelon: { inside: [3, 4], out: [2, 2], either: true },
  };

  /* Zone 7a, south-central Pennsylvania. Sources range from mid to late April;
     this is the later, safer date (about a 30% chance of frost after it). */
  const ZONE = '7a';
  const DEFAULT_FROST = '04-27';
  const KEY = 'seed-catalog-frost';
  const frost = () => {
    const saved = localStorage.getItem(KEY);
    return /^\d\d-\d\d$/.test(saved || '') ? saved : DEFAULT_FROST;
  };
  const setFrost = (monthDay) => localStorage.setItem(KEY, monthDay);

  const day = (year, monthDay, add) => new Date(year, Number(monthDay.slice(0, 2)) - 1, Number(monthDay.slice(3)) + add);

  /* From August on, plan for next spring. */
  const season = (now = new Date()) => now.getFullYear() + (now.getMonth() >= 7 ? 1 : 0);

  /* The jobs for one type of seed, each with a first and last day. */
  function jobs(type, now = new Date()) {
    const t = TIMES[type];
    if (!t) return [];
    const year = season(now);
    const span = (from, to) => ({ from: day(year, frost(), from * 7), to: day(year, frost(), to * 7 + 6) });
    if (!t.inside) return [{ job: 'Sow outside', sow: true, ...span(t.out[0], t.out[1]) }];
    return [
      { job: 'Start indoors', sow: true, ...span(t.out[0] - t.inside[1], t.out[1] - t.inside[0]) },
      { job: t.either ? 'Plant outside, or sow there' : 'Plant outside', sow: Boolean(t.either), ...span(t.out[0], t.out[1]) },
    ];
  }

  /* ---------- Companions ----------
     [one, other, evidence, why]. Evidence is "Studies" (University of Minnesota
     Extension cites research), "Tradition" (common garden advice, little testing)
     or "Practical" (a plain growing or seed-saving reason). */
  const GOOD = [
    ['Tomato', 'Basil', 'Studies', 'Fewer thrips'],
    ['Tomato', 'Marigold', 'Studies', 'Fewer thrips'],
    ['Cabbage', 'Marigold', 'Studies', 'Fewer cabbage worms'],
    ['Cabbage', 'Onion', 'Studies', 'Fewer cabbage worms'],
    ['Cabbage', 'Nasturtium', 'Studies', 'Fewer cabbage worms'],
    ['Broccoli', 'Onion', 'Studies', 'Less cabbage worm damage'],
    ['Broccoli', 'Thyme', 'Studies', 'Less cabbage worm damage'],
    ['Broccoli', 'Nasturtium', 'Studies', 'Less cabbage worm damage'],
    ['Squash', 'Nasturtium', 'Studies', 'Fewer squash bugs'],
    ['Squash', 'Marigold', 'Studies', 'Less squash bug and cucumber beetle damage'],
    ['Squash', 'Alyssum', 'Studies', 'Draws insects that eat aphids'],
    ['Corn', 'Buckwheat', 'Studies', 'Draws insects that eat corn earworm'],
    ['Corn', 'Bean', 'Tradition', 'Three Sisters: corn holds up pole beans'],
    ['Corn', 'Squash', 'Tradition', 'Three Sisters: squash leaves shade out weeds'],
    ['Corn', 'Pumpkin', 'Tradition', 'Three Sisters: pumpkin leaves shade out weeds'],
    ['Bean', 'Squash', 'Tradition', 'Three Sisters planting'],
    ['Bean', 'Pumpkin', 'Tradition', 'Three Sisters planting'],
    ['Carrot', 'Radish', 'Practical', 'Radishes are picked before carrots need the room'],
    ['Lettuce', 'Radish', 'Practical', 'Radishes are picked before lettuce fills in'],
    ['Lettuce', 'Carrot', 'Practical', 'Shallow and deep roots share a bed'],
    ['Lettuce', 'Okra', 'Practical', 'Tall okra gives lettuce some summer shade'],
    ['Spinach', 'Pea', 'Practical', 'Both like cool weather, and peas climb'],
    ['Spinach', 'Radish', 'Practical', 'Both are quick, cool-weather crops'],
    ['Carrot', 'Onion', 'Tradition', 'Said to confuse carrot and onion flies'],
    ['Carrot', 'Pea', 'Tradition', 'Commonly grown side by side'],
    ['Beet', 'Onion', 'Tradition', 'Commonly grown side by side'],
    ['Beet', 'Lettuce', 'Tradition', 'Commonly grown side by side'],
    ['Kale', 'Beet', 'Tradition', 'Commonly grown side by side'],
    ['Kale', 'Onion', 'Tradition', 'Onion scent is said to hide kale from pests'],
    ['Cucumber', 'Bean', 'Tradition', 'Commonly grown side by side'],
    ['Cucumber', 'Radish', 'Tradition', 'Said to discourage cucumber beetles'],
    ['Pepper', 'Basil', 'Tradition', 'Both like the same warm conditions'],
    ['Pepper', 'Onion', 'Tradition', 'Commonly grown side by side'],
    ['Pepper', 'Okra', 'Tradition', 'Okra can shelter peppers from wind'],
    ['Eggplant', 'Bean', 'Tradition', 'Commonly grown side by side'],
    ['Eggplant', 'Spinach', 'Tradition', 'Spinach is picked before eggplant gets big'],
    ['Melon', 'Corn', 'Tradition', 'Commonly grown side by side'],
    ['Watermelon', 'Corn', 'Tradition', 'Commonly grown side by side'],
    ['Sunflower', 'Cucumber', 'Tradition', 'Draws bees that pollinate cucumbers'],
    ['Sunflower', 'Squash', 'Tradition', 'Draws bees that pollinate squash'],
  ];
  const APART = [
    ['Bean', 'Onion', 'Tradition', 'Onions are said to slow beans'],
    ['Bean', 'Garlic', 'Tradition', 'Garlic is said to slow beans'],
    ['Pea', 'Onion', 'Tradition', 'Onions are said to slow peas'],
    ['Pea', 'Garlic', 'Tradition', 'Garlic is said to slow peas'],
    ['Cabbage', 'Lettuce', 'Tradition', 'Cabbage is said to hurt lettuce growth and flavor'],
    ['Bean', 'Sunflower', 'Tradition', 'Sunflowers are said to slow beans'],
    ['Tomato', 'Corn', 'Practical', 'The same caterpillar eats both'],
    ['Tomato', 'Cabbage', 'Tradition', 'Often said to grow poorly together'],
    ['Tomato', 'Broccoli', 'Tradition', 'Often said to grow poorly together'],
    ['Tomato', 'Eggplant', 'Practical', 'They share pests and diseases'],
    ['Cucumber', 'Melon', 'Practical', 'They share cucumber beetles and diseases'],
    ['Cucumber', 'Watermelon', 'Practical', 'They share cucumber beetles and diseases'],
    ['Squash', 'Pumpkin', 'Practical', 'Many kinds cross, so saved seed may not grow true'],
    ['Broccoli', 'Cabbage', 'Practical', 'They share pests, and cross if you save seed'],
    ['Broccoli', 'Kale', 'Practical', 'They share pests, and cross if you save seed'],
    ['Cabbage', 'Kale', 'Practical', 'They share pests, and cross if you save seed'],
  ];

  const TYPES = new Set(Object.keys(TIMES));
  /* Is this seed the plant called `plant`? Herbs and flowers are known by name. */
  const isPlant = (seed, plant) => (TYPES.has(plant)
    ? seed.type === plant
    : !TYPES.has(seed.type) && new RegExp(`\\b${plant}`, 'i').test(seed.name));

  function lookUp(table, seed, all) {
    return table.flatMap(([a, b, evidence, why]) => {
      const partner = isPlant(seed, a) ? b : isPlant(seed, b) ? a : null;
      if (!partner) return [];
      const have = all.filter((s) => s.id !== seed.id && s.qty > 0 && isPlant(s, partner)).map((s) => s.name);
      return [{ partner, evidence, why, have }];
    }).sort((x, y) => (y.have.length > 0) - (x.have.length > 0)); // ones you own come first
  }
  const companions = (seed, all) => ({ good: lookUp(GOOD, seed, all), apart: lookUp(APART, seed, all) });

  return { ZONE, frost, setFrost, season, day, jobs, companions };
})();
