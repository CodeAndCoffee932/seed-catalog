/* The library: an herb guide, how to save seed from each vegetable, and pages to
   print from your own garden. Nothing here is saved, so there is no backup record.

   Every fact below was read on these pages (January 2027). Change a page's facts
   here only after checking the source again.
   Herbs, growing and harvest:
     NC State Extension Plant Toolbox, one page per herb: plants.ces.ncsu.edu/plants/
     NC State Extension, Harvesting and Preserving Herbs: content.ces.ncsu.edu/harvesting-and-preserving-herbs-for-the-home-gardener
     National Center for Home Food Preservation, drying herbs: nchfp.uga.edu/how/dry/herbs
     Univ. of Minnesota Extension, growing herbs, basil, chives, dill, parsley: extension.umn.edu/vegetables/growing-herbs
     Univ. of Wisconsin Extension (calendula, catnip, chamomile, chives, cilantro, dill, fennel, lemon balm): hort.extension.wisc.edu/articles/
     Univ. of Illinois Extension (basil, borage, catnip, fennel, lavender, lemon balm): extension.illinois.edu/herbs/
     Univ. of Tennessee, holy basil: utianews.tennessee.edu/holy-basil-brings-scent-and-sanctity-to-the-herb-or-pollinator-garden/
   Cautions and research:
     NCCIH (NIH), one page each: nccih.nih.gov/health/ chamomile, echinacea, lavender, peppermint-oil, sage
     LactMed (NIH), read through the PubMed service: pubmed.ncbi.nlm.nih.gov/ 30000886 basil, 30000852 fennel, 30000917 calendula,
       30000849 borage, 30000901 lemon balm, 30000875 sage, 30000904 oregano, 30000937 dill, 30000851 coriander, 30000940 parsley
     LiverTox (NIH), the same way: 38381912 lemon balm, 37184199 oregano
     MedlinePlus (NIH), vitamin K and warfarin: medlineplus.gov/ency/article/002407.htm and medlineplus.gov/ency/patientinstructions/000292.htm
     ASPCA plant list, one page per herb: aspca.org/pet-care/aspca-poison-control/toxic-and-non-toxic-plants/
     Poison Control phone number: poison.org
   Saving seed:
     Seed Savers Exchange, one page per crop: seedsavers.org/grow-tomato/ and so on
     Seed Savers Exchange chart, printed by Univ. of Illinois Extension and by SARE:
       extension.illinois.edu/sites/default/files/how_to_save_seeds_062021.pdf and projects.sare.org/media/pdf/C/S/N/CSN-Seed-Saving-Guide.pdf
     Organic Seed Alliance guide (broccoli, kale, herbs): seedalliance.org/publications/seed-saving-guide/
     Univ. of Minnesota Extension: extension.umn.edu/planting-and-growing-guides/saving-vegetable-seeds
     Penn State Extension (flowers, sunflowers, hybrids): extension.psu.edu/seed-saving-basics */
const Library = (() => {
  /* ---------- Herbs ----------
     is = names that count as this herb, not = look-alike names that don't.
     old = traditional use, research = only where NCCIH has a page on it.
     care = [caution, who says so]. */
  const SAFE_PETS = ['The ASPCA lists it as not toxic to dogs or cats. Eating a lot of any plant can still upset a pet’s stomach.', 'ASPCA'];
  const TENDER = 'Dries slowly and can mold, so dry it fast. Hang small bunches inside a paper bag with holes punched in it, or use a dehydrator at 95 to 115°F.';
  const STURDY = 'One of the easiest. Tie small, loose bunches and hang them in a warm, dry, airy place out of the sun.';
  const HERBS = [
    { id: 'basil', name: 'Basil', is: /\bbasil\b/i, not: /holy|tulsi/i, latin: 'Ocimum basilicum', life: 'Annual here. Frost kills it.',
      grow: 'Full sun and moist soil that drains well. Plant after the last frost, in warm soil. Pinch the tips to keep it bushy.',
      part: 'Leaves. The flowers are edible too.', when: 'Any time, a few leaves or stem tips at once. Cut just above a pair of leaves, and pinch off flower buds.',
      dry: TENDER, kitchen: 'Tomato dishes, soups, stews, meat and fish.', bees: 'Insects pollinate the flowers if you let some bloom.',
      care: [['Food amounts appear to be safe while nursing. Many sources advise against larger, medicine-sized amounts.', 'NIH LactMed'], SAFE_PETS] },
    { id: 'borage', name: 'Borage', is: /\bborage\b|\bstarflower\b/i, latin: 'Borago officinalis', life: 'Annual. It reseeds itself.',
      grow: 'Full sun is best, but light shade is fine. Grows in most soils, even poor ones. Wind can break it, so stake it.',
      part: 'Flowers and young leaves.', when: 'Pick flowers and tender leaves as you need them. Wear gloves, since the stiff hairs can bother skin.',
      dry: 'Rarely dried. The leaves lose their flavor.', kitchen: 'Flowers as a garnish. The leaves taste like cucumber. See the cautions first.', bees: 'Yes, bees love it.',
      old: 'Used to bring on sweating and to loosen coughs.',
      care: [['The leaves and flowers contain substances that can harm the liver and lungs and may cause cancer. NC State Extension says to use them only sparingly.', 'NIH LactMed and NC State Extension'],
        ['Avoid the leaves and other plant parts while nursing.', 'NIH LactMed'], ['Toxic to dogs, cats and horses.', 'ASPCA']] },
    { id: 'calendula', name: 'Calendula (pot marigold)', is: /\bcalendula\b|\bpot marigold\b/i, latin: 'Calendula officinalis', life: 'Annual',
      grow: 'Full sun, with some shade in hot summers, and average soil that drains well. Start indoors 6 to 8 weeks before the last frost, or sow just before it.',
      part: 'Flowers and petals.', when: 'When the flowers are fully open and the dew has dried.',
      dry: 'Dry whole flower heads or petals in an airy place out of the sun. Store in a tight container.', kitchen: 'Petals add color to soups, rice, custard, salads and cookies.', bees: 'Yes, butterflies and other pollinators.',
      old: 'Put on sore skin.',
      care: [['Allergic reactions are rare. They can happen in people who react to daisies, marigolds or chrysanthemums.', 'NIH LactMed'],
        ['Nothing is known about taking it by mouth while nursing.', 'NIH LactMed'], SAFE_PETS] },
    { id: 'catnip', name: 'Catnip', is: /\bcatnip\b/i, latin: 'Nepeta cataria', life: 'Perennial. It can spread and get weedy.',
      grow: 'Full sun or part shade, in soil that drains well. Handles dry spells. A pot keeps it from spreading.',
      part: 'Leaves and flowering tops.', when: 'In full bloom, when the scent is strongest.',
      dry: 'Cut stems and hang them in a cool, airy place. Strip the leaves and store them in a sealed container.', kitchen: 'Herbal tea. The minty leaves also go in soups, stews and sauces.', bees: 'Yes, bees of many kinds and butterflies.',
      care: [['Cats enjoy it, but it can cause vomiting and diarrhea. It calms some cats and excites others.', 'ASPCA'],
        ['We found no NIH safety page on catnip for people, so ask before using it as more than a food or tea.', 'No source found']] },
    { id: 'chamomile', name: 'Chamomile (German)', is: /\bchamomile\b|\bcamomile\b/i, not: /dyer/i, latin: 'Matricaria chamomilla', life: 'Annual. It reseeds itself.',
      grow: 'Full sun and light, sandy soil that is not too rich. Start in single pots 6 to 8 weeks before the last frost, since it does not like being moved.',
      part: 'Flowers.', when: 'When the flowers are at or near full bloom, in the morning after the dew dries.',
      dry: 'Snip just the flower heads and spread them in one layer in an airy place out of the sun.', kitchen: 'Tea and garnishes.', bees: 'Yes, mostly bees and flies.',
      old: 'A medicine plant in ancient Egypt, Greece and Rome, and long thought to be calming.',
      research: 'NCCIH says there is not enough good evidence to judge it for most uses. Early studies hint that a supplement may help with anxiety. The one sleep study in a 2019 review found no benefit.',
      care: [['Can cause allergic reactions, some severe. They are more likely if you are allergic to ragweed, daisies, marigolds or chrysanthemums.', 'NCCIH'],
        ['Reactions with the blood thinner warfarin have been reported. It may also make birth control pills work less well and add to the effect of sedatives.', 'NCCIH'],
        ['Little is known about its safety in pregnancy or while nursing. It may act like estrogen, so it could worsen conditions such as breast or uterine cancer.', 'NCCIH'],
        ['The ASPCA lists chamomile as toxic to dogs, cats and horses.', 'ASPCA']] },
    { id: 'chives', name: 'Chives', is: /\bchives?\b/i, not: /garlic chive|chinese chive/i, latin: 'Allium schoenoprasum', life: 'Perennial',
      grow: 'Full sun or part shade, in average soil that drains well. Divide clumps in spring or fall.',
      part: 'Leaves and flowers.', when: 'Once the leaves are about 6 inches tall. Snip them near the base. Cut off flower stalks after bloom.',
      dry: 'Loses a lot of flavor when dried. Use it fresh, or chop and freeze it.', kitchen: 'Eggs, soups, salads, butter, cheese and dips.', bees: 'Yes, bumblebees and other bees.',
      care: [['Toxic to dogs, cats and horses. It can destroy red blood cells. Call a vet if a pet eats some.', 'ASPCA']] },
    { id: 'cilantro', name: 'Cilantro (coriander)', is: /\bcilantro\b|\bcoriander\b/i, not: /vietnamese/i, latin: 'Coriandrum sativum', life: 'Annual. It bolts in heat.',
      grow: 'Cool weather, full sun to light shade, and moist soil that drains well. Sow every 2 to 3 weeks in spring, and again for fall.',
      part: 'Leaves and stems. The dried seed is the spice coriander.', when: 'Leaves about 45 days after sowing. Seeds when they turn light brown and the plant has dried.',
      dry: 'Leaves lose most of their flavor, so freeze them. For seed, hang the plants upside down in a paper bag.', kitchen: 'Leaves in salsa and as a topping. Ground seed as a spice.', bees: 'Yes, butterflies and helpful insects.',
      care: [['Allergic reactions, skin rash and sun sensitivity have been reported.', 'NIH LactMed'], SAFE_PETS] },
    { id: 'dill', name: 'Dill', is: /\bdill\b/i, latin: 'Anethum graveolens', life: 'Annual. It reseeds itself.',
      grow: 'Full sun and soil that drains well. Sow outside a week or two before the last hard frost, about 1/4 inch deep. It does not like being moved.',
      part: 'Leaves and seeds.', when: 'Leaves any time until the flowers open. Cut seed heads just before the seeds turn brown.',
      dry: 'Hang it upside down in a warm, airy place out of the sun. The color lasts, but much of the flavor goes. Finish seed heads in a paper bag for a week.', kitchen: 'Pickles, fish, butter, soups and salads.', bees: 'Yes, bees, butterflies and hover flies. Swallowtail caterpillars eat the leaves.',
      old: 'Believed to help digestion.',
      care: [['Skin rashes happen now and then, mostly from handling fresh dill.', 'NIH LactMed'], SAFE_PETS] },
    { id: 'echinacea', name: 'Echinacea (purple coneflower)', is: /\bechinacea\b|\bpurple coneflower\b/i, latin: 'Echinacea purpurea', life: 'Perennial',
      grow: 'Full sun to part shade. Likes moist loam that drains well, but adapts to most soil and handles drought once settled.',
      part: 'Leaves, stems and flowers, mostly for tea.', when: 'Flowers just before they open all the way. Herb roots in general are dug in fall, after the tops fade.',
      dry: 'Hang small bunches in a warm, dry, airy place out of the sun.', kitchen: 'Tea.', bees: 'Yes, bees and butterflies. Leave some seed heads for goldfinches.',
      old: 'Native Americans used it for chest infections, tooth pain and snakebite.',
      research: 'NCCIH says taking echinacea may slightly lower your chance of catching a cold. It is not clear that it shortens one.',
      care: [['Can cause allergic reactions, some severe. Echinacea is a close relative of ragweed and daisies.', 'NCCIH'],
        ['May affect medicines that quiet the immune system. Talk with a child’s doctor before giving it to a child.', 'NCCIH'],
        ['Talk with your doctor first if you are pregnant. Little is known about using it while nursing.', 'NCCIH']] },
    { id: 'fennel', name: 'Fennel', is: /\bfennel\b/i, latin: 'Foeniculum vulgare', life: 'Perennial, often grown as an annual. It reseeds freely.',
      grow: 'Full sun and rich, moist soil that drains well. Sow it right in the garden in spring. Sow bulb fennel from mid-June to July.',
      part: 'Leaves and seeds, and the bulb on Florence types.', when: 'Leaves as needed. Seed heads as they turn brown. Bulbs at tennis ball size.',
      dry: 'Dry seed heads in a paper bag in a cool, airy place. The leaves don’t keep their flavor well.', kitchen: 'Leaves with fish, eggs and salads. Seeds in sausage and baking. Bulb raw or cooked.', bees: 'Yes, bees, butterflies and helpful insects. Swallowtail caterpillars eat it.',
      old: 'Used by nursing mothers to bring in more milk.',
      care: [['Can cause allergic reactions and sun sensitivity. Skip it if you are allergic to carrots, celery or their relatives.', 'NIH LactMed'],
        ['Two nursing babies became ill after their mothers drank too much of a tea made with fennel, anise and other herbs.', 'NIH LactMed'],
        ['Not toxic to dogs, cats or horses in small food amounts. Keep the strong oil away from pets.', 'ASPCA']] },
    { id: 'holy-basil', name: 'Holy basil (tulsi)', is: /\bholy basil\b|\btulsi\b/i, latin: 'Ocimum tenuiflorum', life: 'Annual here. Frost kills it.',
      grow: 'Full sun and moist soil that drains well. Does poorly in soggy ground. It reseeds, so give it its own spot or a pot.',
      part: 'Leaves.', when: 'Cut it several times through the summer. Herbs grown for leaves are best cut before they flower.',
      dry: TENDER, kitchen: 'Tea, and cooked dishes where you want a spicy, clove-like basil.', bees: 'Yes, honeybees and wild bees.',
      old: 'Used for centuries in India in medicine and worship.',
      care: [['We found no NIH safety page on holy basil. Ask a doctor first, above all if you are pregnant, nursing or taking medicine.', 'No source found']] },
    { id: 'lavender', name: 'Lavender (English)', is: /\blavender\b/i, latin: 'Lavandula angustifolia', life: 'Perennial',
      grow: 'Full sun and very well-drained soil, on the dry side. Wet feet kill it, so use a raised bed in clay. Don’t cut it back in fall.',
      part: 'Flowers.', when: 'Cut stems just as the flowers start to open.',
      dry: 'Hang small bunches in a cool, dark, dry, airy place.', kitchen: 'A little in drinks, or with pork, fish or chicken. Mostly used for scent.', bees: 'Yes, butterflies and other pollinators.',
      old: 'Used to scent baths and washing.',
      research: 'NCCIH says studies suggest that a lavender oil product taken by mouth might help with anxiety, but the studies were small and had limits. It is unclear whether smelling the oil helps.',
      care: [['May add to the effect of sedatives, which matters before surgery.', 'NCCIH'], ['Lavender products can cause a skin allergy.', 'NCCIH'],
        ['Little is known about its safety in pregnancy or while nursing.', 'NCCIH'], ['Toxic to dogs, cats and horses.', 'ASPCA']] },
    { id: 'lemon-balm', name: 'Lemon balm', is: /\blemon balm\b|\bmelissa\b/i, latin: 'Melissa officinalis', life: 'Perennial. It spreads hard by seed.',
      grow: 'Full sun to part shade, in soil that drains well. Cut off flower stalks before they set seed, or grow it in a pot.',
      part: 'Leaves.', when: 'Any time in the season, best before it flowers. New leaves taste better than old ones.',
      dry: 'Dries slowly and can mold, so dry it fast on screens in a dark, airy room or in a dehydrator. It loses much of its scent. Freezing works too.', kitchen: 'Tea, soups and salads.', bees: 'Yes, the flowers are rich in nectar.',
      old: 'Used for nerves and trouble sleeping.',
      care: [['Nausea, stomach pain, dizziness and wheezing are reported now and then when it is used as a medicine.', 'NIH LactMed'],
        ['No studies show whether it is safe on its own while nursing.', 'NIH LactMed'], SAFE_PETS] },
    { id: 'marjoram', name: 'Sweet marjoram', is: /\bmarjoram\b/i, not: /wild marjoram/i, latin: 'Origanum majorana', life: 'Grown as an annual here. It seldom lives through winter north of Zone 9.',
      grow: 'Full sun and sandy soil that drains well. Handles heat and drought. Start indoors 6 to 8 weeks before the last frost.',
      part: 'Leaves.', when: 'Before the flowers open, when the flavor is best.',
      dry: 'Hang small, loose bunches in a warm, airy place out of the sun, or use a dehydrator at 95 to 115°F.', kitchen: 'Soups, stuffing, stews, roasts and vegetables.', bees: 'Yes, late nectar for bees.',
      care: [['Toxic to dogs and cats. It can cause vomiting and diarrhea.', 'ASPCA']] },
    { id: 'mint', name: 'Mint (spearmint, peppermint)', is: /\b(pepper|spear)?mint\b/i, not: /mountain mint|mint marigold/i, latin: 'Mentha spicata, Mentha x piperita', life: 'Perennial. It spreads fast.',
      grow: 'Full sun or part shade and rich, moist soil. Grow it in a pot or behind a barrier, because the roots run.',
      part: 'Leaves and flowers.', when: 'Just before the flowers open, in the morning after the dew dries.',
      dry: TENDER, kitchen: 'Tea, cold drinks, fruit salad, peas, lamb, jelly and syrup.', bees: 'Yes, bees and butterflies.',
      old: 'Used for stomach troubles since ancient Greece, Rome and Egypt.',
      research: 'NCCIH says a small amount of research suggests that coated peppermint oil capsules may ease irritable bowel symptoms. Too little is known about the leaf to say.',
      care: [['Never put peppermint oil on the face of a baby or small child. The menthol can affect their breathing.', 'NCCIH'],
        ['The oil can cause heartburn, nausea and skin rash. Peppermint tea appears to be safe, but no one knows about large amounts over a long time.', 'NCCIH'],
        ['Food amounts are likely safe in pregnancy and while nursing. Little is known about larger amounts.', 'NCCIH'], ['Toxic to dogs, cats and horses if they eat a lot.', 'ASPCA']] },
    { id: 'oregano', name: 'Oregano', is: /\boregano\b/i, not: /mexican|cuban/i, latin: 'Origanum vulgare', life: 'Perennial',
      grow: 'Full sun and average soil that drains well. Handles heat and drought. Cut it back often before it flowers.',
      part: 'Leaves.', when: 'Just before it flowers, when the flavor is best.',
      dry: TENDER, kitchen: 'Tomato sauce, meat, poultry and vegetables.', bees: 'Yes, a great many.',
      old: 'The oil was used for coughs and infections.',
      care: [['Stomach upset and skin reactions are reported, but rarely.', 'NIH LactMed'], ['Keep to food amounts while nursing. Larger amounts have not been studied.', 'NIH LactMed'],
        ['Toxic to dogs, cats and horses. It can cause mild vomiting and diarrhea.', 'ASPCA']] },
    { id: 'parsley', name: 'Parsley', is: /\bparsley\b/i, latin: 'Petroselinum crispum', life: 'Biennial, usually grown as an annual.',
      grow: 'Full sun or light shade and rich, moist soil that drains well. Slow to sprout. Set plants 8 to 12 inches apart.',
      part: 'Leaves.', when: 'Any time. Cut outside stalks near the ground. Second-year leaves are more bitter.',
      dry: `${STURDY} It loses much of its flavor, so freezing is worth a try.`, kitchen: 'Garnish, soups, salads and sauces.', bees: 'Yes, in its second year when it blooms. Swallowtail caterpillars eat the leaves.',
      old: 'Chewed to freshen breath, and used as a tea for digestion.',
      care: [['High in vitamin K, which can change how the blood thinner warfarin works. Ask your doctor, and keep the amount you eat steady.', 'MedlinePlus (NIH)'],
        ['Don’t use the strong oil. It can be toxic.', 'NIH LactMed'], ['Can bother people who are allergic to carrots, celery or fennel.', 'NIH LactMed'],
        ['Toxic to dogs, cats and horses in large amounts. It makes their skin sunburn easily.', 'ASPCA']] },
    { id: 'rosemary', name: 'Rosemary', is: /\brosemary\b/i, latin: 'Salvia rosmarinus', life: 'Perennial only in Zone 8 and warmer, so it may not live through winter here.',
      grow: 'Full sun and dry to medium soil that drains well. Too much water is what usually kills it. A pot can come indoors for winter, though it is hard to keep there.',
      part: 'Leaves.', when: 'Just before it flowers for the most flavor, or snip a little any time.',
      dry: STURDY, kitchen: 'Meat, bread, butter, vegetables, stew and stuffing.', bees: 'Yes, bees, butterflies and hummingbirds.',
      care: [['We found no NIH safety page on rosemary, so ask before using more than food amounts.', 'No source found'], SAFE_PETS] },
    { id: 'sage', name: 'Sage', is: /\bsage\b/i, not: /russian|clary|pineapple|white|jerusalem|mexican|texas|scarlet/i, latin: 'Salvia officinalis', life: 'Perennial, but short-lived.',
      grow: 'Full sun and dry to medium soil that drains well. Prune in spring, but not into old wood.',
      part: 'Leaves.', when: 'Spring and summer, best before it flowers. Pick lightly the first year.',
      dry: STURDY, kitchen: 'Stuffing, poultry, meat, eggs and vegetables.', bees: 'Yes, bees and butterflies.',
      old: 'Used for stomach, breathing and skin troubles.',
      research: 'NCCIH says a few small studies suggest that sage might ease hot flashes. There is too little research to be sure.',
      care: [['It may not be safe to use in pregnancy. It contains thujone, which can be harmful.', 'NCCIH'], ['Food amounts are likely safe. High doses, or using it for a long time, may not be.', 'NCCIH'],
        ['Little is known about using it while nursing.', 'NCCIH'], SAFE_PETS] },
    { id: 'thyme', name: 'Thyme', is: /\bthyme\b/i, latin: 'Thymus vulgaris', life: 'Perennial',
      grow: 'Full sun and dry, sandy or rocky soil that drains well. Hard to start from seed. Cuttings or divisions work better.',
      part: 'Leaves.', when: 'Just before it flowers. Take the top 5 or 6 inches, and leave 5 inches so it can regrow.',
      dry: STURDY, kitchen: 'Soups, stews, sauces, meat and fish.', bees: 'Yes, bees and butterflies.',
      care: [['We found no NIH safety page on thyme, so ask before using more than food amounts.', 'No source found'], SAFE_PETS] },
  ];
  const NOT_MEDICAL = 'This is not medical advice. Ask a doctor or pharmacist before using any herb as medicine.';

  const isVegetable = (seed) => Boolean(Planner.familyOf(seed.type)); // so Dill Pickle cucumber isn't dill
  const isHerb = (herb, seed) => !isVegetable(seed) && herb.is.test(seed.name) && !herb.not?.test(seed.name);
  const owned = (herb) => seeds.filter((s) => s.qty > 0 && !s.wish && isHerb(herb, s)).map((s) => s.name);

  /* ---------- Small helpers ---------- */
  const backTo = (screen) => ({ closeLabel: 'Back', leave: async () => { screen(); return false; } });
  const facts = (rows) => h('dl', {}, rows.filter(([, value]) => value).flatMap(([label, value]) => [h('dt', {}, label), h('dd', {}, value)]));
  const button = (label, onclick, className = 'second wide') => h('button', { type: 'button', className, onclick }, label);
  const cautions = (herb) => h('ul', { className: 'pairs' }, herb.care.map(([text, from]) => h('li', {},
    h('span', {}, text), from !== 'No source found' && h('span', { className: 'why' }, `From ${from}`))));

  /* ---------- Main screen ---------- */
  function show() {
    openSheet('Garden library', [
      button('Herb library', () => showHerbs(), 'wide'),
      h('p', { className: 'hint' }, `Growing, picking, drying and cautions for ${HERBS.length} common herbs.`),
      button('Saving seed', () => showSaving(), 'wide'),
      h('p', { className: 'hint' }, 'How to save your own seed from each kind of vegetable, and which ones cross.'),
      button('Print a garden planner', () => showPrint(), 'wide'),
      h('p', { className: 'hint' }, 'Your seed list, jobs by month, bed plan and blank logs, on paper.'),
    ]);
  }

  /* ---------- Herb screens ---------- */
  let looking = ''; // keeps the search while you read an herb and come back

  function showHerbs() {
    const box = textBox(looking, { type: 'search', placeholder: 'Search name, use or caution', 'aria-label': 'Search herbs' });
    const list = h('ul', { className: 'pairs' });
    const drawList = () => {
      looking = box.value;
      const words = looking.toLowerCase().split(/\s+/).filter(Boolean);
      const shown = HERBS.filter((x) => {
        const hay = [x.name, x.latin, x.life, x.grow, x.part, x.when, x.dry, x.kitchen, x.bees, x.old, x.research, ...x.care.map((c) => c[0])].join(' ').toLowerCase();
        return words.every((w) => hay.includes(w));
      });
      list.replaceChildren(...shown.map((x) => {
        const mine = owned(x);
        return h('li', {}, button(x.name, () => showHerb(x), 'plain link'),
          h('span', { className: 'why' }, x.life),
          mine.length > 0 && h('span', { className: 'have' }, `You have: ${mine.join(', ')}`));
      }));
      if (!shown.length) list.append(h('li', {}, 'No herbs match. Try a shorter word.'));
    };
    box.addEventListener('input', drawList);
    drawList();
    openSheet('Herb library', [
      h('p', { className: 'notice' }, NOT_MEDICAL),
      h('div', { className: 'field' }, box), list,
      h('p', { className: 'hint' }, 'If you take the blood thinner warfarin, ask before drinking herbal teas. MedlinePlus (NIH) lists them among the things that can change how it works.'),
      h('p', { className: 'hint' }, 'If someone may have been poisoned, call Poison Control at 1-800-222-1222. For a pet, call your vet or ASPCA Poison Control at 888-426-4435.'),
    ], backTo(show));
  }

  function showHerb(herb, back = showHerbs) {
    const mine = owned(herb);
    openSheet(herb.name, [
      mine.length > 0 && h('p', { className: 'have' }, `You have: ${mine.join(', ')}`),
      facts([['Botanical name', herb.latin], ['Life', herb.life], ['Growing', herb.grow], ['Part to pick', herb.part], ['When to pick', herb.when],
        ['Drying', herb.dry], ['In the kitchen', herb.kitchen], ['Pollinators', herb.bees], ['Traditional use', herb.old], ['What research says', herb.research]]),
      h('p', { className: 'hint' }, 'Dried herbs are ready when they crumble. Keep them in a tight container in a cool, dark, dry place.'),
      h('h3', {}, 'Cautions'), cautions(herb),
      h('p', { className: 'notice' }, NOT_MEDICAL),
    ], backTo(back));
  }

  /* What a seed's own page shows when it is one of these herbs. */
  function herbFor(seed) {
    return HERBS.filter((x) => isHerb(x, seed)).flatMap((x) => [
      h('h3', {}, `Herb guide: ${x.name}`),
      facts([['When to pick', x.when], ['Drying', x.dry]]),
      h('p', { className: 'hint' }, NOT_MEDICAL),
      button('Uses and cautions', () => showHerb(x, () => showSeed(seed.id))),
    ]);
  }

  /* ---------- Saving seed ----------
     how = how it is pollinated, cross = what it mixes with, far = space between
     varieties, life = when it makes seed, ready = signs of ripe seed. */
  const SQUASH_CLEAN = 'Scoop out the seeds and rinse off the pulp. Spread them thin on a screen, paper plate or coffee filter, with air moving over them, for about a week.';
  const CABBAGE = {
    how: 'Insects', far: '800 feet to 1/2 mile', ready: 'The pods turn dry and brown. Don’t wait too long, because ripe pods split and birds eat the seed.',
    clean: 'Cut whole branches onto a sheet and let them finish drying. Rub the pods to free the seed, then blow off the bits.',
  };
  const YEAR_TWO = 'Biennial. It makes seed in its second year, after a cold winter.';
  const SAVING = {
    Bean: { how: 'Mostly itself', cross: 'Seldom, but insects can mix varieties. Lima and runner beans need more room than snap beans.', far: '10 to 20 feet', life: 'Annual',
      ready: 'The pods are dry, brown and brittle, and a fingernail can’t dent the seed.', clean: 'Shell the dry pods by hand and pick out the bits. If you had to pick early, finish drying the pods indoors first.' },
    Beet: { how: 'Wind', cross: 'Easily, with other beets, Swiss chard and sugar beets.', far: '800 feet to 1 mile', life: YEAR_TWO,
      ready: 'About two thirds of the seeds on the stalk have turned tan or brown.', clean: 'Cut the stalks and dry them 7 to 14 days. Strip the seeds off with a gloved hand, then sift and blow off the bits.' },
    Broccoli: { ...CABBAGE, cross: 'Easily, with cabbage, kale, collards, cauliflower and Brussels sprouts.', life: 'Often makes seed in one year, when heads are left to flower. Some charts list it as biennial.' },
    Cabbage: { ...CABBAGE, cross: 'Easily, with broccoli, kale, collards, cauliflower and Brussels sprouts.', life: YEAR_TWO },
    Carrot: { how: 'Insects', cross: 'Easily, with other carrots and with Queen Anne’s lace, which is wild carrot.', far: '800 feet to 1/2 mile', life: YEAR_TWO,
      ready: 'The flower head and its stem have turned brown and crisp. Green seed is not ready.', clean: 'Cut the heads into a bin. Rub them between your hands or on a screen, then drop the seed in front of a fan to blow off the bits.' },
    Corn: { how: 'Wind', cross: 'Very easily. Sweet corn, popcorn and field corn all mix.', far: '800 feet to 1/2 mile, or 1 to 2 miles near corn fields', life: 'Annual',
      ready: 'The husks are brown and dry, and the kernels are hard to dent with a fingernail.', clean: 'Pull back the husks and dry the ears in an airy place for about four weeks. Shell them gently, because sweet corn seed breaks easily.' },
    Cucumber: { how: 'Insects', cross: 'Easily with other cucumbers, but not with melons or squash.', far: '800 feet to 1/2 mile', life: 'Annual',
      ready: 'The cucumber is big, yellow or orange, and soft. Wait several weeks after the color changes.', clean: 'Scoop seeds and pulp into a jar and let it sit 1 to 3 days at 70 to 80°F. Add water, pour off what floats, rinse the seeds that sank and dry them in a thin layer.' },
    Eggplant: { how: 'Mostly itself', cross: 'Sometimes, when insects visit.', far: '300 to 1,600 feet', life: 'Annual',
      ready: 'The fruit is dull, yellow or brownish, soft, and comes off easily. That is well past eating.', clean: 'Mash the flesh in water. Good seed sinks. Pour off the rest, rinse the seed, and dry it right away in a thin, airy layer.' },
    Kale: { ...CABBAGE, cross: 'Easily, with cabbage, broccoli, collards, cauliflower and Brussels sprouts. Red Russian and Siberian kale are a different species and don’t cross with those.', life: YEAR_TWO },
    Lettuce: { how: 'Mostly itself', cross: 'Seldom.', far: '10 to 20 feet', life: 'Annual. It bolts, flowers and then sets seed.',
      ready: 'Gray fluff shows on the flower heads, like a dandelion.', clean: 'Pull the fluffy tufts, or shake the plant into a bag every week or two. Rub the seed loose and sift out the fluff.' },
    Melon: { how: 'Insects', cross: 'Easily with other melons of its kind, but not with cucumbers.', far: '800 feet to 1/2 mile', life: 'Annual',
      ready: 'The melon is ripe. Leaving it about 20 more days gives the most good seed, but it won’t be good to eat.', clean: 'Scoop out the seeds, rinse off the pulp, and dry them in a thin layer. They are dry when one snaps cleanly in half.' },
    Okra: { how: 'Itself and insects', cross: 'Sometimes, with other okra.', far: '500 to 1,600 feet', life: 'Annual',
      ready: 'The pods are brown, dry and brittle.', clean: 'Break the pods open by hand, or snip off the stem end and pour out the seed. Sift out the bits.' },
    Onion: { how: 'Insects', cross: 'Easily, with other onions.', far: '800 feet to 1/2 mile', life: YEAR_TWO,
      ready: 'About one in five of the little seed cases on the head has split open, and the head is drying.', clean: 'Cut the heads and dry them fully. Shake or rub the seed out in a paper bag, then blow off the bits.' },
    Pea: { how: 'Mostly itself', cross: 'Seldom.', far: '10 to 20 feet', life: 'Annual',
      ready: 'The pods are brown and shrunk tight, and the seeds are hard.', clean: 'If frost is coming, pull the plants and hang them in a cool, dry place until the pods are brown. Shell them and air-dry the seeds for about six weeks.' },
    Pepper: { how: 'Itself and insects', cross: 'Yes. Hot and sweet peppers can mix.', far: '300 to 1,600 feet', life: 'Annual here',
      ready: 'The pepper has turned its final color, often red, and is starting to soften or wrinkle.', clean: 'Cut it open, scrape out the seeds, and rinse them if pulp sticks. Dry for several days, until a seed leaves no damp spot on paper. Wear gloves with hot peppers.' },
    Pumpkin: { how: 'Insects', cross: 'Easily within its own species. Many pumpkins cross with summer squash, such as zucchini. Check the botanical name on the packet.', far: '800 feet to 1/2 mile, or pollinate by hand', life: 'Annual',
      ready: 'The color has changed and the stem is dry. Then keep the pumpkin at least 20 more days before you open it.', clean: SQUASH_CLEAN },
    Radish: { how: 'Insects', cross: 'Easily, with other radishes and wild radish.', far: '800 feet to 1/2 mile', life: 'Annual for most kinds. Winter types are biennial.',
      ready: 'The pods are brown and brittle. They don’t split open by themselves.', clean: 'Cut the stalks when about two thirds are ripe and dry them 1 to 5 days. The pods are tough, so crush them in a tub, then sift and blow off the bits.' },
    Spinach: { how: 'Wind', cross: 'Easily, with other spinach.', far: '800 feet to 1 mile', life: 'Annual',
      ready: 'At least two thirds of the seeds have turned from green to tan.', clean: 'Cut the stalks and dry them about 10 days in an airy place. Strip the seed with a gloved hand, rub the clusters apart and sift.' },
    Squash: { how: 'Insects', cross: 'Easily within its own species. Zucchini and other summer squash can cross with many pumpkins. Check the botanical name on the packet.', far: '800 feet to 1/2 mile, or pollinate by hand', life: 'Annual',
      ready: 'Summer squash is far past eating size, with a rind too hard to dent. Winter squash has changed color and has a dry stem. Keep either one at least 20 more days before you open it.', clean: SQUASH_CLEAN },
    Sunflower: { how: 'Insects', cross: 'Easily, with other sunflowers.', far: '800 feet to 1/2 mile', life: 'Annual',
      ready: 'The petals have died back and the head has dried on the stalk for a few days. A paper bag over it keeps birds off.', clean: 'Cut the head and finish drying it in a bag in a warm, dry place. Rub out the seeds.' },
    Tomato: { how: 'Mostly itself', cross: 'Seldom, but insects can mix varieties.', far: '10 to 50 feet', life: 'Annual',
      ready: 'The tomato is fully ripe and ready to eat.', clean: 'Squeeze seeds and gel into a jar with some water. Let it sit 2 to 3 days, stirring now and then. Pour off what floats, rinse the seeds that sank, and dry them 5 to 7 days in a thin layer.' },
    Watermelon: { how: 'Insects', cross: 'Easily, with other watermelons.', far: 'At least 800 feet, or pollinate by hand', life: 'Annual',
      ready: 'The melon is ripe and the seeds are plump and firm.', clean: 'Rinse the seeds well in a strainer and dry them in a thin layer.' },
    Flower: { how: 'Depends on the flower', cross: 'Only with the same species.', far: '', life: 'Depends on the flower',
      ready: 'Start checking two to three weeks after bloom. The seed heads or pods should be dry. Some pods pop open, so watch them.', clean: 'Cut dry heads on a clear day after the dew is gone. Rub or shake out the seed and sift it. Zinnias, marigolds, cosmos, calendula and nasturtiums are good ones to start with.' },
    Herb: { how: 'Mostly insects', cross: 'Basil, cilantro, dill and parsley cross with others of their own kind.', far: 'At least 1,600 feet for basil, cilantro, dill and parsley', life: 'Basil, cilantro and dill are annual. Parsley makes seed in its second year.',
      ready: 'The seed heads turn from green to brown. Cut them before the seed starts to drop.', clean: 'Hang small bunches in a paper bag with holes punched in the sides, in a dark, airy place. The dry seed falls into the bag.' },
  };
  const LABEL = { Flower: 'Flowers', Herb: 'Herbs' };
  const HYBRID = 'Hybrid (F1) seed does not grow true. The plants can be a mix of good and bad traits from its parents. Save seed from heirloom or open-pollinated kinds.';
  const isHybrid = (s) => s.kind === 'Hybrid' || /\bF1\b|\bhybrid\b/i.test(s.name);
  const savingFacts = (x) => facts([['Pollinated by', x.how], ['Crosses?', x.cross], ['Keep varieties apart', x.far], ['Makes seed', x.life], ['Seed is ready when', x.ready], ['Clean and dry', x.clean]]);

  function showSaving(type, back = null) {
    const x = Object.hasOwn(SAVING, type ?? '') ? SAVING[type] : null;
    if (x) {
      const mine = seeds.filter((s) => s.type === type && s.qty > 0 && !s.wish);
      const hybrid = mine.filter(isHybrid);
      openSheet(`Saving seed: ${LABEL[type] ?? type}`, [
        savingFacts(x),
        h('p', { className: 'notice' }, HYBRID),
        hybrid.length > 0 && h('p', { className: 'have' }, `Your hybrids: ${hybrid.map((s) => s.name).join(', ')}. Buy fresh seed for ${hybrid.length === 1 ? 'this one' : 'these'}.`),
        mine.length > 1 && type !== 'Flower' && type !== 'Herb' && h('p', {}, `You have ${mine.length} kinds: ${mine.map((s) => s.name).join(', ')}. To save seed, let only one kind of each species flower at a time, or keep them apart.`),
        h('p', { className: 'hint' }, 'Save from your healthiest plants, never from sick ones. Label seed with its name and date, and keep it sealed, cool, dark and dry.'),
      ], backTo(back ?? (() => showSaving())));
      return;
    }
    openSheet('Saving seed', [
      h('p', {}, 'Good ones to start with: beans, peas, tomatoes and lettuce. They mostly pollinate themselves.'),
      h('p', { className: 'notice' }, HYBRID),
      h('ul', { className: 'pairs' }, Object.entries(SAVING).map(([key, s]) => h('li', {},
        button(LABEL[key] ?? key, () => showSaving(key), 'plain link'),
        h('span', { className: 'why' }, s.far ? `Keep varieties apart: ${s.far.toLowerCase()}` : 'General tips')))),
    ], backTo(show));
  }

  /* What a seed's own page shows about saving seed from it. */
  function savingFor(seed) {
    if (!Object.hasOwn(SAVING, seed.type)) return [];
    const x = SAVING[seed.type];
    return [
      h('h3', {}, 'Saving seed'),
      isHybrid(seed) ? h('p', { className: 'notice' }, 'This is a hybrid, so its seed won’t grow true. Plan to buy it again.') : facts([['Keep varieties apart', x.far], ['Seed is ready when', x.ready]]),
      button('How to save seed', () => showSaving(seed.type, () => showSeed(seed.id))),
    ];
  }

  /* ---------- Print ---------- */
  const PAGES = { seeds: 'Seed list', jobs: 'Jobs by month', beds: 'Bed plan', harvest: 'Blank harvest log', trays: 'Blank seed tray log' };
  const STYLES = { color: 'Color', farmhouse: 'Black and white farmhouse' };
  const chosen = new Set(['seeds', 'jobs', 'beds']);
  let look = 'color';

  const table = (heads, rows, className = '') => h('table', { className },
    h('thead', {}, h('tr', {}, heads.map((x) => h('th', {}, x)))),
    h('tbody', {}, rows.map((r) => h('tr', {}, r.map((x) => h('td', {}, x ?? ''))))));
  const blank = (heads, count) => table(heads, Array.from({ length: count }, () => heads.map(() => '')), 'log');
  const tick = () => h('span', { className: 'tick' });
  const days = (from, to) => `${shortDay(new Date(from))} to ${shortDay(new Date(to))}`;

  function seedPage() {
    const byName = (list) => [...list].sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name));
    const have = byName(seeds.filter((s) => !s.wish));
    const want = byName(seeds.filter((s) => s.wish));
    return [
      have.length ? table(['Type', 'Name', 'Brand', 'Year', 'Amount', 'Stored in'], have.map((s) => [s.type, s.name, s.brand, s.year, amount(s), s.place])) : h('p', {}, 'No seeds saved yet.'),
      want.length > 0 && h('h3', {}, 'Wish list'),
      want.length > 0 && table(['Type', 'Name', 'Brand'], want.map((s) => [s.type, s.name, s.brand])),
    ];
  }

  function jobPage(year) {
    const months = new Map();
    for (const j of yearJobs(year)) {
      const key = `${j.from.getFullYear()}-${j.from.getMonth()}`;
      months.set(key, [...(months.get(key) || []), j]);
    }
    if (!months.size) return [h('p', {}, 'No jobs yet. Add seeds, and their planting dates will fill this page.')];
    return [...months.values()].map((list) => h('div', { className: 'month' },
      h('h3', {}, list[0].from.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })),
      table(['Done', 'When', 'Seed', 'Job', 'Where'], list.map((j) => [tick(), days(j.from, j.to), j.seed.name, j.job, j.where]), 'jobs')));
  }

  function bedPage(year, garden) {
    const beds = (garden?.beds || []).filter((b) => b.kind === 'bed');
    const plan = garden?.plans?.[year] || {};
    if (!beds.length) return [h('p', {}, 'No beds yet. Add them under Garden first.')];
    const sun = { full: 'full sun', part: 'part sun', shade: 'mostly shade' };
    return beds.map((b) => h('div', { className: 'month' },
      h('h3', {}, b.name), h('p', {}, `${b.length} by ${b.width} feet, ${sun[b.sun] ?? 'full sun'}`),
      plan[b.id]?.length ? table(['Plant', 'How many', 'Apart', 'When'], plan[b.id].map((e) => [
        seeds.find((s) => s.id === e.seedId)?.name || e.name, `about ${e.plants}`, Planner.CROPS[e.type] && `${Planner.CROPS[e.type].spacing} inches`,
        e.round === 2 && e.from ? `After ${e.after}, ${days(e.from, e.to)}` : 'First planting']))
        : blank(['Plant', 'How many', 'Apart', 'When'], 4)));
  }

  async function makePrintout(year) {
    const garden = chosen.has('beds') ? await Store.getGarden() : null;
    const make = {
      seeds: seedPage, jobs: () => jobPage(year), beds: () => bedPage(year, garden),
      harvest: () => [blank(['Date', 'Crop and variety', 'Bed', 'Amount', 'Notes'], 24)],
      trays: () => [blank(['Started', 'Seed', 'Tray and row', 'Sown', 'First sprout', 'Came up', 'Planted out'], 24)],
    };
    return h('div', { className: `printout ${look}` }, Object.keys(PAGES).filter((key) => chosen.has(key)).map((key) => h('section', {},
      h('h1', {}, PAGES[key].replace('Blank s', 'S').replace('Blank h', 'H')), h('p', { className: 'year' }, `Garden planner ${year}`), make[key]())));
  }

  const clearPrintout = () => document.querySelectorAll('.printout').forEach((el) => el.remove());

  /* Puts the pages in the document, prints, and tidies up. Resolves to false when
     nothing seemed to open, which is what some iPhone Home Screen apps do. */
  const printNow = async (year) => print(await makePrintout(year));
  /* `pages` is a .printout element holding one section for each sheet of paper. */
  async function print(pages) {
    clearPrintout();
    document.body.append(pages);
    let opened = false;
    const before = () => { opened = true; };
    // iPhone can report "after" while the preview is still being drawn, so the pages stay a little longer there.
    const after = () => { opened = true; setTimeout(() => pages.remove(), isIPhone ? 60000 : 0); };
    addEventListener('beforeprint', before, { once: true });
    addEventListener('afterprint', after, { once: true });
    const started = Date.now();
    try { window.print(); } catch (err) { console.error(err); }
    if (Date.now() - started > 500) opened = true; // it waited for a print window
    await new Promise((r) => setTimeout(r, 1500));
    removeEventListener('beforeprint', before);
    if (!opened) { removeEventListener('afterprint', after); pages.remove(); }
    return opened;
  }

  const printHelp = () => [h('p', { className: 'notice' }, 'The print screen did not open. Home Screen apps on iPhone sometimes can’t print.'),
    h('p', {}, 'Open this app’s page in Safari and print from there. Safari keeps its own copy of your records, so bring in a backup there first.')];

  /* A print button for other screens. `make` gives the sections to print. */
  function printButton(label, make, style = () => look) {
    const help = h('div', { role: 'status' });
    const go = button(label, async () => {
      go.disabled = true;
      help.replaceChildren();
      try { if (!(await print(h('div', { className: `printout ${style()}` }, await make())))) help.replaceChildren(...printHelp()); } catch (err) { clearPrintout(); fail('The pages could not be made. Try again.')(err); }
      go.disabled = false;
    });
    return h('div', {}, go, help);
  }

  function showPrint() {
    const season = Guide.season();
    const year = h('select', {}, [season, season + 1].map((y) => h('option', { value: y }, String(y))));
    const chips = (options, isOn, tap) => h('div', { className: 'chips wrap' }, Object.entries(options).map(([key, label]) => h('button', {
      type: 'button', className: 'chip', 'aria-pressed': String(isOn(key)),
      onclick: (e) => {
        tap(key);
        [...e.currentTarget.parentElement.children].forEach((el, i) => el.setAttribute('aria-pressed', String(isOn(Object.keys(options)[i]))));
      },
    }, label)));
    const help = h('div', { role: 'status' });
    const noPrint = () => help.replaceChildren(...printHelp(),
      h('p', {}, 'Or tap More, Backup, then Make a spreadsheet, and print the seed list from Numbers or Excel.'));
    const go = button('Print', async () => {
      if (!chosen.size) { toast('Choose at least one page first.'); return; }
      go.disabled = true;
      help.replaceChildren();
      try { if (!(await printNow(Number(year.value)))) noPrint(); } catch (err) { clearPrintout(); fail('The pages could not be made. Try again.')(err); }
      go.disabled = false;
    }, 'wide');
    openSheet('Print a planner', [
      h('h3', {}, 'Pages'), chips(PAGES, (key) => chosen.has(key), (key) => { if (!chosen.delete(key)) chosen.add(key); }),
      h('h3', {}, 'Style'), chips(STYLES, (key) => look === key, (key) => { look = key; }),
      field('Year', year), go, help,
      h('p', { className: 'hint' }, isIPhone && isInstalled
        ? 'If nothing opens, this iPhone can’t print from a Home Screen app. Help will show up here.'
        : 'To keep a copy instead of printing, choose Save as PDF in the print window.'),
    ], backTo(show));
  }

  return { HERBS, isHerb, show, showHerbs, showSaving, showPrint, printButton, savingFor, herbFor };
})();
