/* Works out seed details from the words read off a packet. It only makes
   suggestions: anything it isn't sure of is left out for you to fill in. */
const Packet = (() => {
  /* Plant words on packets, and the type each one belongs to. */
  const PLANTS = {
    Bean: 'beans?|limas?|edamame|soybeans?', Beet: 'beets?|beetroot', Broccoli: 'broccoli', Cabbage: 'cabbages?',
    Carrot: 'carrots?', Corn: '(?:sweet ?)?corn|popcorn', Cucumber: 'cucumbers?', Eggplant: 'eggplants?|aubergines?', Kale: 'kale',
    Lettuce: 'lettuces?|romaine', Melon: 'melons?|cantaloupes?|honeydews?|muskmelons?', Okra: 'okra', Onion: 'onions?|scallions?',
    Pea: 'peas?', Pepper: 'peppers?|jalape[nñ]os?|habaneros?', Pumpkin: 'pumpkins?', Radish: 'radish(?:es)?|daikon', Spinach: 'spinach',
    Squash: 'squash|zucchinis?', Sunflower: 'sunflowers?', Tomato: 'tomato(?:es)?', Watermelon: 'watermelons?',
    Herb: 'basil|parsley|cilantro|coriander|dill|thyme|oregano|sage|rosemary|chives?|mint|peppermint|lavender|fennel|marjoram|chamomile|borage|catnip',
    Flower: 'marigolds?|zinnias?|nasturtiums?|cosmos|alyssum|sweet peas?|poppy|poppies|petunias?|snapdragons?|morning glory|morning glories|calendulas?|hollyhocks?|wildflowers?|coneflowers?|echinacea|larkspur|bachelor buttons?|asters?|coreopsis|dahlias?|delphiniums?|foxgloves?|pansy|pansies|violas?|impatiens|columbines?|black[- ]eyed susans?|cleome|celosia|strawflowers?|four o.?clocks?|milkweed|lupines?',
    Other: 'cauliflowers?|arugula|garlic|celery|parsnips?|turnips?|leeks?|chard|brussels sprouts?|collards?|kohlrabi|tomatillos?|gourds?|rutabagas?|bok choy|pak choi|mustard|endive|radicchio|asparagus|artichokes?|cress|buckwheat|clover|strawberr(?:y|ies)|ground cherr(?:y|ies)',
  };
  /* Many packets are also in Spanish. */
  const SPANISH = { Bean: 'frijol(?:es)?|ejotes?', Beet: 'remolachas?', Cabbage: 'repollo', Carrot: 'zanahorias?', Corn: 'ma[ií]z', Cucumber: 'pepinos?', Eggplant: 'berenjenas?',
    Lettuce: 'lechugas?', Melon: 'mel[oó]n', Onion: 'cebollas?', Pea: 'guisantes?|ch[ií]charos?', Pepper: 'pimientos?', Pumpkin: 'calabazas?', Radish: 'r[aá]banos?',
    Spinach: 'espinacas?', Squash: 'calabac[ií]n', Sunflower: 'girasol(?:es)?', Tomato: 'tomates?', Watermelon: 'sand[ií]as?', Herb: 'albahaca|perejil', Other: 'rocola|r[uú]cula|ajo' };
  const KEEP_PLANT = new Set(['Herb', 'Flower', 'Other']); // "Genovese Basil", not just "Genovese"
  const LATIN = { 'lycopersic': 'Tomato', 'phaseolus|glycine max': 'Bean', 'beta vulgaris': 'Beet', 'daucus': 'Carrot', 'zea mays': 'Corn',
    'cucumis sativus': 'Cucumber', 'solanum melongena': 'Eggplant', 'lactuca': 'Lettuce', 'cucumis melo': 'Melon', 'abelmoschus': 'Okra', 'allium cepa': 'Onion',
    'pisum': 'Pea', 'capsicum': 'Pepper', 'raphanus': 'Radish', 'spinacia': 'Spinach', 'cucurbita': 'Squash', 'helianthus': 'Sunflower', 'citrullus': 'Watermelon',
    'ocimum|petroselinum|coriandrum|anethum|thymus|origanum|salvia|lavandula': 'Herb', 'tagetes|zinnia|tropaeolum|lathyrus|papaver|calendula|cosmos bip': 'Flower' };
  const BRANDS = ['Burpee', 'Botanical Interests', 'Ferry-Morse', 'Baker Creek', 'Johnny’s Selected Seeds', 'Seed Savers Exchange', 'High Mowing', 'Livingston Seed',
    'Park Seed', 'Southern Exposure', 'Territorial Seed', 'MIgardener', 'True Leaf Market', 'Hudson Valley Seed', 'Renee’s Garden', 'American Seed', 'Jung Seed', 'Gurney’s',
    'Harris Seeds', 'Eden Brothers', 'Sow Right Seeds', 'Survival Garden Seeds', 'Fedco', 'Pinetree', 'Back to the Roots', 'Lake Valley', 'Cornucopia', 'Urban Farmer',
    'Seeds of Change', 'Sow True Seed', 'Thompson & Morgan', 'Mr. Fothergill’s', 'Everwilde', 'David’s Garden', 'Rohrer Seeds', 'Meyer Seed', 'Stokes', 'Mountain Valley Seed',
    'Kitazawa', 'Totally Tomatoes', 'Tomato Growers', 'Pepper Joe', 'Victory Seed', 'Heirloom Seeds', 'Peaceful Valley', 'Annie’s Heirloom', 'Bonnie', 'Gardeners Basics'];
  const BRAND_CLUES = { rareseeds: 'Baker Creek', johnnyseeds: 'Johnny’s Selected Seeds', seedsavers: 'Seed Savers Exchange', reneesgarden: 'Renee’s Garden' };

  /* Words that say something about any packet, so they are never the variety. */
  const COMMON = new Set(('a an and the of for in to with or by from your our is are very seed seeds packet organic certified usda heirloom hybrid non gmo nongmo open pollinated '
    + 'untreated natural vegetable vegetables flower flowers herb herbs garden gardens gardening annual perennial biennial warm cool season summer winter spring fall bush pole '
    + 'sweet hot mild slicing pickling cherry beefsteak paste salad green greens leaf head butterhead snap snow shell sugar easy grow grows new exclusive premium quality fresh '
    + 'net wt weight packed sell lot days day full sun part shade mg grams gram oz approx contents f1 variety mix mixed blend organics company co slow bolting heat tolerant aromatic many uses type tipo best great ensalada verde').split(' '));
  const JUNK = /\d+ ?(?:mg|g|grams?|oz|ounces?|seeds)\b|net\.? ?w|days?\b|packed|sell by|\blot\b|\bwww\b|\.(?:com|org|ca|net|us)\b|©|®.*©|germ|depth|spacing|thinning|when to|plant(?:ing)? |sow\b|harvest|frost|height|inch|instructions|usda|department|university|college|center|program|street|road|\bave\b|ph\.|%|\b(?:january|february|march|april|may|june|july|august|september|october|november|december)\b[- ]|\buses\b|\bcontents\b|since \d/i;

  const plain = (t) => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
  const wordy = (t) => t.replace(/[®™©•●·*|]/g, ' ').replace(/\s+/g, ' ').trim();
  const plantIn = (text, table = PLANTS) => {
    let hit = null;
    for (const [type, words] of Object.entries(table)) {
      const m = new RegExp(`(?:^|[^a-zñ])(${words})(?![a-zñ])`, 'i').exec(text);
      // The longest match wins, so "sweet peas" is a flower and "watermelon" is not a melon.
      if (m && (!hit || m[1].length > hit.word.length)) hit = { type, word: m[1] };
    }
    return hit;
  };

  /* Joins words that sit side by side. `gap` is how far apart they may be, in letter heights. */
  function rows(words, gap) {
    const left = words.map((w) => ({ ...w })).sort((a, b) => a.x - b.x);
    const out = [];
    while (left.length) {
      const row = [left.shift()];
      for (let i = 0; i < left.length;) {
        const last = row.at(-1); const w = left[i]; const t = last.t || 0;
        const dx = w.x - last.x; const dy = w.y - last.y;
        const along = dx * Math.cos(t) + dy * Math.sin(t); const across = Math.abs(dy * Math.cos(t) - dx * Math.sin(t));
        const tall = Math.max(w.h, last.h); const low = Math.min(w.h, last.h);
        if (across < low * 0.45 && tall < low * 1.6 && along > 0 && along - (w.w + last.w) / 2 < tall * gap) { row.push(w); left.splice(i, 1); i = 0; } else i += 1;
      }
      const h = row.reduce((s, w) => s + w.h, 0) / row.length;
      const start = row[0].x - row[0].w / 2; const end = row.at(-1).x + row.at(-1).w / 2;
      out.push({ text: wordy(row.map((w) => w.text).join(' ')), h, x: (start + end) / 2, y: row.reduce((s, w) => s + w.y, 0) / row.length, w: end - start });
    }
    return out.filter((r) => r.text).sort((a, b) => a.y - b.y);
  }

  const tidy = (t) => {
    const s = t.replace(/\(\s*\)?/g, ' ').replace(/^[^\p{L}\d]+|[^\p{L}\d)’'!]+$/gu, '').trim();
    return s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s-])\p{L}/gu, (c) => c.toUpperCase()) : s;
  };

  function findBrand(lines) {
    const all = plain(lines.map((r) => r.text).join(' '));
    const known = BRANDS.find((b) => b !== 'Heirloom Seeds' && all.includes(plain(b)));
    if (known) return known;
    const clue = Object.keys(BRAND_CLUES).find((c) => all.includes(c));
    if (clue) return BRAND_CLUES[clue];
    for (const r of lines) { // "Smith Family Seeds", "UH Seed Lab"
      const m = /^((?:[A-Z][\w’'&.-]* ){1,4}(?:Seeds?|SEEDS?)(?: (?:Co\.?|CO\.?|Company|COMPANY|Lab|LAB|Corporation|CORPORATION))?)$/.exec(r.text);
      if (!m || plantIn(m[1])) continue;
      if (m[1].split(' ').some((w) => !COMMON.has(plain(w)))) return tidy(m[1]).replace(/^Uh\b/, 'UH');
    }
    return '';
  }

  function findName(lines, plant, at, brand) {
    const size = [...lines].map((r) => r.h).sort((a, b) => a - b)[Math.floor(lines.length / 2)] || 0;
    const options = lines.map((r) => {
      if (JUNK.test(r.text) || r.text.split(' ').length > 5 || /[,:;]/.test(r.text)) return null;
      if (Object.keys(LATIN).some((l) => new RegExp(l, 'i').test(r.text))) return null;
      const flat = plain(r.text);
      if (brand && flat.length > 2 && (plain(brand).includes(flat) || flat.includes(plain(brand)))) return null;
      if (/\b(?:seeds?|company|corporation)\b/i.test(r.text)) return null;
      if (plantIn(r.text, SPANISH)) return null;
      let text = r.text;
      const own = plantIn(text);
      // "Cherry Belle Radish" is Cherry Belle, but a beet called "Early Blood Turnip" keeps its name.
      if (own && own.type === plant?.type) {
        text = wordy(text.replace(new RegExp(own.word, 'i'), ' ')).replace(/ (?:summer|winter|bush|pole|organic)$/i, '');
      }
      const words = text.split(' ').filter(Boolean);
      if (own && words.every((w) => COMMON.has(plain(w)))) return null; // "Bush Bean" is a type, not a variety
      if (words.every((w) => COMMON.has(plain(w)) || !/\p{L}/u.test(w)) || !/\p{L}{4}/u.test(text) || !/^[^\p{L}]*\p{Lu}/u.test(text)) return null;
      if (words.filter((w) => /^\p{Lu}|^\d/u.test(w)).length < words.length * 0.6) return null; // a sentence, not a name
      return { ...r, text };
    }).filter(Boolean).sort((a, b) => b.h - a.h);

    const clear = options.filter((o) => lines.length < 5 || o.h > size * 1.2);
    let name = '';
    // Otherwise the variety is usually the short line right under or over the plant's name.
    if (!clear.length && at && !KEEP_PLANT.has(plant.type)) {
      const next = options.filter((o) => Math.abs(o.y - at.y) < at.h * 2.2 && o.text.split(' ').length < 5 && o.y !== at.y)
        .sort((a, b) => Math.abs(a.y - at.y) - Math.abs(b.y - at.y))[0];
      if (next) clear.push(next);
    }
    if (clear.length) {
      const top = clear[0];
      // A long variety name often runs over two lines of the same size.
      const more = options.find((o) => o !== top && o.h > top.h * 0.72 && Math.abs(o.y - top.y) > top.h * 0.2 && Math.abs(o.y - top.y) < (o.h + top.h) * 0.95 && Math.abs(o.x - top.x) < Math.max(o.w, top.w) * 0.6);
      name = tidy((more ? [top, more].sort((a, b) => a.y - b.y) : [top]).map((r) => r.text).join(' '));
    }
    if (plant && at && (!name || KEEP_PLANT.has(plant.type)) && !plantIn(name)) name = `${name} ${tidy(plant.word.toLowerCase().replace(/(^|\s)\w/g, (c) => c.toUpperCase()))}`.trim();
    const others = [...new Set(options.map((o) => tidy(o.text)))].filter((t) => !name.includes(t)).slice(0, 4);
    return { name, others };
  }

  const inRange = (n, low, high) => (n >= low && n <= high ? n : null);

  function findDays(text) {
    // The longer end of a range is used, so there is time to spare before frost.
    const pick = (m) => m && inRange(Number(m[2] || m[1]), 18, 200);
    const range = '(\\d{2,3})(?:\\s*(?:-|–|—|to)\\s*(\\d{2,3}))?';
    const named = pick(new RegExp(`(?:days? to (?:maturity|harvest|mature|bloom|flower)|maturity|matures? in|harvest in)[^\\d\\n]{0,25}${range}(?! ?(?:in\\b|"|%))`, 'i').exec(text));
    if (named) return named;
    for (const m of text.matchAll(new RegExp(`${range}\\s*days?\\b([^\\n]{0,22})`, 'gi'))) {
      const before = text.slice(Math.max(0, m.index - 28), m.index).split('\n').at(-1);
      if (/germ|emerg|sprout|frost|every|soak/i.test(before + m[3])) continue;
      const days = pick(m);
      if (days) return days;
    }
    return null;
  }

  function findYear(text) {
    const now = new Date().getFullYear();
    const m = /(?:packed|packaged|pkd|pkg)\.?\s*(?:for|in)?\D{0,12}(20\d\d)/i.exec(text) || /\b(20\d\d)\s*(?:growing )?season/i.exec(text)
      || /(?:sell|use|best) by\D{0,8}(?:\d{1,2}\s*[/-]\s*)?(20\d\d)/i.exec(text) || /(?:sell|use|best) by\D{0,8}\d{1,2}\s*\/\s*(\d\d)\b/i.exec(text);
    if (!m) return null;
    return inRange(Number(m[1]) + (m[1].length === 2 ? 2000 : 0), 1990, now + 3);
  }

  function findGerm(text) {
    const m = /germ\w*\.?[^\d\n]{0,20}(\d{2,3})\s*%/i.exec(text) || /(\d{2,3})\s*%\s*germ/i.exec(text);
    return m ? inRange(Number(m[1]), 1, 100) : null;
  }

  /* Planting facts from the back of the packet. Each must sit next to its own label. */
  function findDetails(text) {
    const size = '((?:\\d+\\s*[- ]?\\s*)?(?:\\d\\s*/\\s*\\d|[¼½¾⅛])|\\d+(?:\\.\\d+)?)';
    const span = `${size}(?:\\s*(?:-|–|—|to)\\s*${size})?\\s*(inch(?:es)?|in\\b|"|”|″|''|feet|foot|ft\\b|'|’)`;
    const find = (...tries) => {
      for (const t of tries) {
        const m = new RegExp(t, 'i').exec(text);
        if (!m) continue;
        const foot = /^(?:f|'$|’)/i.test(m[3]);
        const one = !m[2] && (m[1] === '1' || /^(?:\d\/\d|[¼½¾⅛])$/.test(m[1]));
        return `${m[1].trim()}${m[2] ? ` to ${m[2].trim()}` : ''} ${foot ? (one ? 'foot' : 'feet') : one ? 'inch' : 'inches'}`;
      }
      return '';
    };
    const near = '[^\\d\\n¼½¾⅛]{0,22}';
    const has = (re) => re.test(text);
    const sprout = /(?:days? to (?:germinat\w*|emerge\w*|sprout\w*)|germinat\w*|emerge\w*|sprouts?)(?: in| time)?[^\d\n%]{0,12}(\d{1,2})(?:\s*(?:-|–|—|to)\s*(\d{1,2}))?(?!\d|\s*%|\s*°)/i.exec(text);
    const temp = /(\d{2})\s*°?\s*F?\s*(?:-|–|—|to)\s*(\d{2,3})\s*°\s*F?/i.exec(text);
    const lot = /\blot\b\s*(?:no\.?|number|#)?\s*[:#.]?\s*([A-Z0-9][A-Z0-9-]{2,14})\b/i.exec(text);
    // "Sow 3 seeds, 1 inch apart" is a direction, not how many are in the packet.
    const count = /seed count\s*:?\s*(?:approx\.?\s*)?(\d{1,2},\d{3}|\d{1,5})\b/i.exec(text)
      || [...text.matchAll(/(?:^|[^\d.,/])(\d{1,2},\d{3}|\d{1,5})\s*(?:\+\s*)?(?:seeds|semillas)\b(?!\s*(?:\/|per|every|each|cada|por|to (?:a|an|each|the|every)\b|a \d|\d|in\b|apart|deep))/gim)]
        .find((m) => {
          const before = text.slice(Math.max(0, m.index - 45), m.index + 1);
          const verb = '(?:sow|plant|place|drop|put|thin|group|hill|siembr|plante|coloque|ponga)\\w*\\b';
          return !new RegExp(`\\b${verb}[^.\\n]{0,25}$|\\b${verb}[^.\\d]{0,25}$`, 'i').test(before) && !/(?:-|–|—|\bto|\ba)\s*$/.test(before);
        });
    const price = /\$\s?(\d{1,2}\.\d{2})\b/.exec(text);
    const flat = text.replace(/\s*\n\s*/g, ' ').split(/(?<=[.;!])\s+/).filter((s) => s.length < 170);
    const when = flat.filter((s) => /\b(?:sow|start|plant|seed)\w*\b/i.test(s) && /\bfrost\b|\bweeks?\b|\bspring\b|\bsummer\b|\bin fall\b|\bautumn\b/i.test(s)).slice(0, 2).join(' ');
    const care = flat.find((s) => /well[- ]drain|moist|water (?:regular|deep|week)|(?:rich|fertile|sandy|loamy) soil/i.test(s)) || '';
    const resist = /resist(?:ant|ance|s)\b(?: to)?\s*:?\s*([^\n.;]{3,70})/i.exec(text);
    const indoors = /(?:start|sow|plant)\w*(?: seeds?)? (?:indoors|inside)\b|\bindoors:? \d/i.test(text);
    const outdoors = /direct(?:ly)?[- ](?:sow|seed)|(?:sow|plant)\w*(?: seeds?)? (?:outdoors|outside|directly)\b/i.test(text);
    const inside = /\bindeterminate\b/i.test(text); const bush = /(?:^|[^a-z])determinate\b/i.test(text);
    return {
      hardy: has(/half[- ]hardy|light frost/i) ? 'Yes, light frost' : has(/frost[- ](?:tender|sensitive)|tender annual|(?:killed|damaged) by frost/i) ? 'No'
        : has(/\bhardy (?:annual|perennial|biennial)|frost[- ](?:hardy|tolerant|resistant)|(?:tolerates?|withstands?) .{0,12}frost/i) ? 'Yes' : '',
      start: indoors && outdoors ? 'Either one' : indoors ? 'Start indoors' : outdoors ? 'Sow outside' : '',
      when, care, resist: resist ? resist[1].trim() : '',
      sprout: sprout && Number(sprout[1]) ? `${sprout[1]}${sprout[2] ? ` to ${sprout[2]}` : ''}` : '',
      temp: temp && Number(temp[1]) >= 35 && Number(temp[2]) <= 105 && Number(temp[1]) < Number(temp[2]) ? `${temp[1]} to ${temp[2]}°F` : '',
      depth: find(`depth${near}${span}`, `${span}\\s*deep`),
      space: find(`(?:plant|seed|thin\\w*)\\s*(?:spacing|to)${near}${span}`, `(?<!row )spacing${near}${span}`, `(?:space|thin)\\b${near}${span}`),
      rows: find(`rows?\\s*(?:spacing|apart)${near}${span}`, `rows?\\b${near}${span}`),
      height: find(`height${near}${span}`, `${span}\\s*tall`),
      sun: has(/full sun\b(?!.{0,6}(?:to|or|\/).{0,3}part)/i) ? 'Full sun' : has(/part(?:ial)?[- ](?:sun|shade)/i) ? 'Part sun' : has(/full shade/i) ? 'Shade' : '',
      kind: has(/heirloom/i) && !has(/hybrid|\bF1\b/i) ? 'Heirloom' : has(/(?<!non[- ])\bhybrid\b|\bF1\b/i) && !has(/heirloom/i) ? 'Hybrid' : has(/open[- ]pollinated/i) ? 'Open-pollinated' : '',
      habit: inside === bush ? '' : inside ? 'Indeterminate' : 'Determinate',
      treat: has(/stratif/i) ? 'Cold stratify (chill)' : has(/scarif/i) ? 'Scarify (nick or sand)' : has(/soak\w* (?:the )?seeds?|seeds? .{0,12}soak/i) ? 'Soak' : '',
      lot: lot && /\d/.test(lot[1]) ? lot[1] : '',
      count: count ? inRange(Number(count[1].replace(',', '')), 2, 50000) : null,
      price: price ? price[1] : '',
    };
  }

  /* words = [{ text, x, y, w, h, t }]. Gives back only what it found. */
  function understand(words) {
    const lines = rows(words, 1.1);
    const text = rows(words, 12).map((r) => r.text).join('\n');
    // The plant named in the biggest letters; small print often mentions others.
    const biggest = (table) => lines.map((r) => ({ hit: plantIn(r.text, table), row: r })).filter((p) => p.hit && p.row.text.length < 45)
      .sort((a, b) => b.row.h - a.row.h)[0];
    let named = biggest(PLANTS);
    if (!named) {
      named = biggest(SPANISH);
      if (named) named.hit = { type: named.hit.type, word: named.hit.type === 'Other' ? named.hit.word : named.hit.type };
    }
    const kinds = new Set(lines.flatMap((r) => (plantIn(r.text)?.type === 'Flower' ? [plantIn(r.text).word.toLowerCase()] : [])));
    const mix = !named && kinds.size > 2; // a wildflower mix lists many flowers in small print
    const plant = named?.hit || null;
    const latin = Object.keys(LATIN).find((l) => new RegExp(l, 'i').test(text));
    const type = mix ? 'Flower' : plant && plant.type !== 'Other' ? plant.type : !plant && latin ? LATIN[latin] : '';
    const brand = findBrand(lines);
    const { name, others } = findName(lines, plant, named?.row, brand);
    return { name, others, type, brand, days: findDays(text), germ: findGerm(text), year: findYear(text), more: findDetails(text) };
  }

  return { understand, findDetails };
})();
