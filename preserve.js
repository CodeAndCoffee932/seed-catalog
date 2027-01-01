/* Preserving: safe ways to put food up, tested recipes by elevation, batches, loads and
   meal ideas. Everything is kept in one saved record with the id 'preserve'. */
const Preserve = (() => {
  const ID = 'preserve';
  const NCHFP = 'https://nchfp.uga.edu/how/';
  const INFO = `${NCHFP}can/general-information/`;
  const DOUBLE = 'https://nchfp.uga.edu/newsflash/can-i-double-the-recipe';
  const PUREE = 'https://nchfp.uga.edu/faqs/canning-vegetables/category/faq-canning';
  const FREEZE_DRY = 'https://extension.usu.edu/preserve-the-harvest/research/buying-a-home-freeze-dryer-what-to-know-before-you-go';
  const CELLAR = 'https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/harvesting-and-storing-home-garden-vegetables';
  const FRUIT_GUIDE = 'https://nchfp.uga.edu/papers/guide/GUIDE02_HomeCan_rev0715.pdf';
  const KEPT_IN = ['pints', 'quarts', 'half-pints', 'jars', 'bags', 'packages', 'pounds', 'ounces', 'pieces']; // same list as the pantry
  const JARS = ['pints', 'quarts', 'half-pints', 'jars'];
  const PUT_IN = ['pounds', 'ounces', 'pieces', 'heads', 'ears', 'bunches', 'quarts', 'cups'];
  const SEAL_DAYS = 30;  // stop asking about seals after this
  const LOOK_EVERY = 2;  // days between looks at a ferment; the sources say several times a week
  const FRESH_DAYS = 14; // how long a harvest counts as recently picked

  /* ---------- Ways to preserve ----------
     Sources, all opened and read:
       Canners, steps and venting: https://nchfp.uga.edu/how/can/general-information/recommended-canners/
       Acid and low-acid foods: https://nchfp.uga.edu/how/can/general-information/ensuring-safe-canned-foods/
       What never to do: https://nchfp.uga.edu/how/can/general-information/equipment-and-methods-not-recommended/
       Acid in tomatoes: https://nchfp.uga.edu/how/can/how-do-i-can-tomatoes/canning-tomatoes-introduction/
       Empty jars: https://nchfp.uga.edu/how/can/general-information/sterilization-of-empty-jars/
       Seals: https://nchfp.uga.edu/how/can/general-information/cooling-jars-and-testing-jar-seals/
       Storing jars: https://nchfp.uga.edu/how/can/general-information/storing-home-canned-foods/
       Freezing: the blanching, pointers, containers and storage time pages under https://nchfp.uga.edu/how/freeze/
       Drying and herbs: the packaging page and herb page under https://nchfp.uga.edu/how/dry/
       Fermenting: https://nchfp.uga.edu/how/ferment/ (general information, containers, sauerkraut, dill pickles)
       Freeze drying: Utah State University Extension (FREEZE_DRY above)
       Root cellar: University of Minnesota Extension (CELLAR above)
     keep = months of best quality used to suggest a date, the shorter end of each range. */
  const WAYS = {
    bath: {
      name: 'Water bath canning', how: 'Canned', canning: true, keep: 12, gear: 'Water bath canner', source: `${INFO}recommended-canners/`,
      suits: 'Foods with plenty of acid: most fruit, jam and jelly, pickles, sauerkraut, and tomatoes or salsa made with the added acid in a tested recipe.',
      steps: ['Choose a tested recipe and find the time for your elevation and jar size.', 'Warm the jars and half fill the canner with water. If the time is under 10 minutes, the empty jars must be sterilized first.',
        'Fill the jars as the recipe says, wipe the rims, and put on new lids.', 'Lower the jars in. The water must cover them by at least 1 inch, or 2 inches when the time is over 30 minutes.',
        'Start the timer only when the water is at a full boil, and keep it boiling with the lid on. If it stops boiling, start the whole time again.',
        'Turn off the heat, wait 5 minutes, then lift the jars out. Leave them alone for 12 to 24 hours, then check the seals.'],
      never: ['Never water bath plain vegetables, meat, beans or soup. They need a pressure canner, because boiling water doesn’t get hot enough to kill the germ that causes botulism.',
        'Never leave the acid out of tomatoes, even when you pressure can them.', 'Never can tomatoes from dead or frost-killed vines.',
        'Never can in an oven, microwave or dishwasher, and never fill jars with hot food and skip the boiling.',
        'Never keep garlic or fresh herbs in oil at room temperature. It can cause botulism. Keep it in the refrigerator for no more than 4 days, or freeze it.'],
      store: 'Keep sealed jars in a cool, dark, dry place, best at 50 to 70°F, with the bands off. Plan to use them within a year.',
    },
    pressure: {
      name: 'Pressure canning', how: 'Canned', canning: true, keep: 12, gear: 'Pressure canner', source: `${INFO}recommended-canners/`,
      suits: 'Low-acid foods: all plain vegetables, beans, soup, meat, poultry and fish. This is the only safe way to can them.',
      steps: ['Choose a tested recipe and find the time and pressure for your elevation and your kind of gauge.', 'Have a dial gauge checked for accuracy every year before you use it.',
        'Put in the rack, hot water and filled jars, and lock the lid. About 2 to 3 inches of water is usual.', 'Let steam pour out of the vent for a full 10 minutes before you close it. Trapped air makes the canner too cool.',
        'Start the timer when it reaches the right pressure. If the pressure drops below that, bring it back up and start the whole time again.',
        'Turn off the heat and let it cool by itself until the pressure is gone. Take off the weight, wait 10 minutes more, then open the lid away from you.', 'Leave the jars alone for 12 to 24 hours, then check the seals.'],
      never: ['Never use a small pressure saucepan, an Instant Pot or any other electric pressure cooker. Never use a time meant for another food.', 'Never add noodles, rice, flour, cream, milk or thickener to soup before canning it.', 'Never cool the canner with water or open it early. The food can end up unsafe.',
        'Never can mashed or pureed pumpkin or squash. Cubes are the only tested way.', 'Never can vegetables without the liquid the recipe calls for.'],
      store: 'Keep sealed jars in a cool, dark, dry place, best at 50 to 70°F, with the bands off. Plan to use them within a year.',
    },
    freeze: {
      name: 'Freezing', how: 'Frozen', keep: 8, gear: 'Freezer', source: `${NCHFP}freeze/`,
      suits: 'Most vegetables, berries, fruit, pureed pumpkin and squash, and chopped herbs for cooking. Lettuce, radishes and cucumbers go limp.',
      steps: ['Wash, trim and cut the food.', 'Scald nearly all vegetables in boiling water for the time on that vegetable’s page. This is called blanching.', 'Cool them fast in very cold water for about as long as you scalded them, then drain well.',
        'Pack in freezer bags or boxes, press out the air, leave room for the food to swell, and write the name and date on each.', 'Freeze at 0°F or colder. Add only 2 to 3 pounds for each cubic foot of freezer in one day.'],
      never: ['Never overload the freezer. Food that freezes slowly loses quality.', 'Never use ordinary glass jars. They break easily. Use ones made for freezing.', 'Never use a container bigger than half a gallon for fruit or vegetables.',
        'Never thaw food on the counter or in warm water. Thaw it in the refrigerator, in cold water, or in the microwave if you will cook it right away. Most frozen vegetables can be cooked without thawing.',
        'Never keep garlic or fresh herbs in oil at room temperature. It can cause botulism. Keep it in the refrigerator for no more than 4 days, or freeze it.'],
      store: 'Fruit and vegetables are at their best for 8 to 12 months at 0°F. After that they should still be safe, with less flavor and texture.',
    },
    dry: {
      name: 'Dehydrating', how: 'Dehydrated', keep: 4, gear: 'Dehydrator', source: `${NCHFP}dry/drying-general/packaging-and-storing-dried-foods/`,
      suits: 'Apples, berries, tomatoes, peppers, onions, carrots, corn and many other fruits and vegetables.',
      steps: ['Cut pieces the same size so they dry together, and lay them in one layer.', 'Follow the temperature and time in your dehydrator’s book for that food.',
        'Dry vegetables until they are brittle.', 'Cool everything fully before packing, because warm food sweats.',
        'For fruit, fill jars loosely and shake them every day for 7 to 10 days. If the glass fogs up, dry the fruit longer.'],
      never: ['Never pack food that is still warm or damp. It can mold.', 'Never keep moldy food. Throw it all out.'],
      store: 'Airtight, cool, dry and dark. Dried food keeps 4 months to 1 year. Most fruit keeps about a year at 60°F or 6 months at 80°F, and vegetables about half as long.',
    },
    fd: {
      name: 'Freeze drying', how: 'Freeze-dried', keep: 0, gear: 'Freeze dryer', source: FREEZE_DRY,
      suits: 'Fruit, vegetables, herbs, cooked meals, and many foods that don’t dry well other ways.',
      steps: ['Get the food ready the way you would for freezing. Scald most vegetables first.', 'Spread it on the trays, without going over the weight in your machine’s book. Food that is already frozen is safer to load.',
        'Run the machine. A load often takes 20 to 40 hours, and some foods take longer.', 'Check that every piece is dry right through. If not, run it longer.', 'Seal it at once, in an airtight pouch or jar with an oxygen absorber.'],
      never: ['Freeze drying does not kill germs. Food that must be cooked before eating, like raw meat or eggs, must still be cooked.', 'Never seal food that is still damp. With the air gone, damp food can grow the germ that causes botulism.'],
      store: 'Airtight, cool, dry and dark. There are no good figures yet for how long home freeze-dried food keeps, so no date is suggested here.',
    },
    ferment: {
      name: 'Fermenting', how: 'Fermented', keep: 4, gear: 'Crock or jar', source: `${NCHFP}ferment/`,
      suits: 'Cabbage for sauerkraut, and cucumbers for old-fashioned dill pickles.',
      steps: ['Use a tested recipe and weigh or measure everything.', 'Wash a food-safe crock or jar in hot soapy water and rinse it well.', 'Pack the vegetables with all the salt, and keep them 1 to 2 inches under the salty water with a plate and a weight.',
        'Keep it at 70 to 75°F. Sauerkraut takes about 3 to 4 weeks, or 5 to 6 weeks at 60 to 65°F. It may not ferment at all below 60°F.', 'Look at it several times a week and take off any scum. If a sealed bag of salt water holds your cabbage down, leave it shut until the bubbling stops.',
        'When it’s done, keep it in the refrigerator or can it with a tested recipe.'],
      never: ['Never cut back on the salt. It keeps the harmful germs down.', 'Never taste or keep pickles that turn soft, slimy or bad smelling. Throw them out.', 'Never let the food touch trash bags or plastic that isn’t made for food.'],
      store: 'Finished dill pickles keep about 4 to 6 months in the refrigerator if you take off the scum, and sauerkraut for several months.',
    },
    root: {
      name: 'Root cellar storage', how: 'Root cellar', keep: 0, gear: 'Root cellar', source: CELLAR,
      suits: 'Potatoes, carrots, beets, cabbage, parsnips, onions and winter squash.',
      steps: ['Pick out only sound vegetables with no cuts or soft spots.', 'Cure potatoes at 50 to 60°F for 14 days, and onions at room temperature for 2 to 4 weeks.', 'Take the tops off carrots, beets and radishes.',
        'Give each crop its own conditions. The list below shows them.', 'Let air move around the food, keep mice out, and look it over often.'],
      never: ['Never store anything bruised or rotting. It spreads to the rest.', 'Never let onions or parsnips freeze.'],
      store: 'Food keeps for less time when the place is warmer than it should be.',
      list: [['Carrots', 'cold and moist', 'about 8 months'], ['Potatoes', 'cold, moist and dark', 'about 6 months'], ['Beets', 'cold and moist', 'about 5 months'], ['Cabbage', 'cold and moist', 'about 5 months'],
        ['Parsnips', 'cold and moist', 'about 4 months'], ['Onions', 'cold and dry', 'about 4 months'], ['Winter squash', 'cool and dry', '2 to 6 months'], ['Pumpkins', 'cool and dry', 'about 2 months']],
      listNote: 'Cold is 32 to 40°F. Cool is 50 to 60°F.',
    },
    herb: {
      name: 'Drying herbs', how: 'Dried herb', keep: 4, gear: 'Hung to dry', source: `${NCHFP}dry/recipes/herbs/`,
      suits: 'Sage, thyme, rosemary and parsley hang dry easily. Basil, oregano, mint and lemon balm are juicier and mold if they dry slowly.',
      steps: ['Pick in the morning after the dew dries, just before the flowers open.', 'Rinse in cool water, shake dry, and throw out bruised leaves.', 'Hang small bunches indoors. Put tender herbs in a paper bag with holes in it.',
        'Or use a dehydrator at 95 to 115°F for 1 to 4 hours. Damp weather may need up to 125°F.', 'They’re ready when the leaves crumble.'],
      never: ['Never dry them in the sun. They lose color and flavor.', 'Never hang tender herbs in big bunches. They can mold.',
        'Never keep garlic or fresh herbs in oil at room temperature. It can cause botulism. Keep it in the refrigerator for no more than 4 days, or freeze it.'],
      store: 'Airtight, cool, dry and dark. Dried herbs are 3 to 4 times stronger than fresh.',
    },
  };

  /* ---------- Tested recipes ----------
     Only the name, link and processing table of each page. Every number was read from the linked
     page and checked against the tables in the USDA Complete Guide to Home Canning, 2015 revision:
       https://nchfp.uga.edu/papers/guide/GUIDE02_HomeCan_rev0715.pdf (and GUIDE03, GUIDE04, GUIDE06)
     Choice Salsa and the jams are not in those guides, so they rest on their own pages alone.
     Never fill a gap by working one out. Leave it blank and let the link answer.
       bath: [pack, jar, minutes for each elevation band]
       dial and weighted: [pack, jar, minutes, pounds of pressure for each elevation band] */
  const BATH = { 3: [1000, 6000, Infinity], 4: [1000, 3000, 6000, Infinity] };
  const DIAL = [2000, 4000, 6000, 8000];
  const WEIGHTED = [1000, Infinity];
  const LOW = [6, 7, 8, 9];       // dial gauge, acid foods
  const HIGH = [11, 12, 13, 14];  // dial gauge, low-acid foods
  const W5 = [5, 10];
  const W10 = [10, 15];
  const W15 = [15, null];         // null: the source says not recommended
  const ONE = 'pints or quarts';
  const SMALL = 'half-pints or pints';
  const plain = (...rows) => ({ dial: rows.map((r) => [...r, HIGH]), weighted: rows.map((r) => [...r, W10]) }); // plain vegetables
  const tomato = (pack, slow, mid, fast) => ({
    dial: [[pack, ONE, slow, LOW], [pack, ONE, mid, HIGH]],
    weighted: [[pack, ONE, slow, W5], [pack, ONE, mid, W10], ...(fast ? [[pack, ONE, fast, W15]] : [])],
  });
  const ACID = 'Add the bottled lemon juice or citric acid the page calls for, in both kinds of canner.';
  const SALSA = 'Use the exact amounts of vegetables and acid. Only the dry spices can change. Freeze or refrigerate any other salsa.';
  const STERILE = 'When the time is under 10 minutes, the empty jars must be sterilized first.';
  const CAN = `${NCHFP}can/`;
  const TOM = `${CAN}how-do-i-can-tomatoes/`;
  const VEG = `${CAN}canning-vegetables-and-vegetable-products/`;
  const FRUIT = `${CAN}canning-fruits-and-fruit-products/`;
  const PICKLE = `${NCHFP}pickle/`;
  const JAM = `${NCHFP}make-jam-jelly/`;
  const ICE = `${NCHFP}freeze/`;
  /* quart or pint = pounds in one jar from the same pages, used only to estimate loads. */
  const OTHER = 'other'; // a tested recipe from somewhere else, such as a USDA or Ball book
  const RECIPES = {
    crushed: { name: 'Crushed tomatoes', crop: 'Tomatoes', url: `${TOM}crushed-tomatoes-with-no-added-liquid/`, bath: [['Hot', 'pints', [35, 40, 45, 50]], ['Hot', 'quarts', [45, 50, 55, 60]]], ...tomato('Hot', 20, 15, 10), note: ACID, quart: 2.75 },
    sauce: { name: 'Tomato sauce', crop: 'Tomatoes', url: `${TOM}standard-tomato-sauce/`, bath: [['Hot', 'pints', [35, 40, 45, 50]], ['Hot', 'quarts', [40, 45, 50, 55]]], ...tomato('Hot', 20, 15, 10), note: ACID, quart: 5 },
    wholeWater: { name: 'Whole or halved tomatoes in water', crop: 'Tomatoes', url: `${TOM}whole-or-halved-tomatoes-packed-in-water/`, bath: [['Hot or raw', 'pints', [40, 45, 50, 55]], ['Hot or raw', 'quarts', [45, 50, 55, 60]]], ...tomato('Hot or raw', 15, 10),
      note: `${ACID} The page also lists a time for 15 pounds on a weighted gauge.`, quart: 3 },
    wholeRaw: { name: 'Whole or halved tomatoes, no liquid', crop: 'Tomatoes', url: `${TOM}whole-or-halved-tomatoes-packed-raw-without-added-liquid/`, bath: [['Raw', ONE, [85, 90, 95, 100]]], ...tomato('Raw', 40, 25, 15), note: ACID, quart: 3 },
    juice: { name: 'Tomato juice', crop: 'Tomatoes', url: `${TOM}tomato-juice/`, bath: [['Hot', 'pints', [35, 40, 45, 50]], ['Hot', 'quarts', [40, 45, 50, 55]]], ...tomato('Hot', 20, 15, 10), note: ACID, quart: 3.25 },
    spaghetti: { name: 'Spaghetti sauce without meat', crop: 'Tomatoes', url: `${TOM}spaghetti-sauce-without-meat/`, ...plain(['Hot', 'pints', 20], ['Hot', 'quarts', 25]), note: 'Pressure canner only. Don’t add extra onions, peppers or mushrooms.' },
    choice: { name: 'Choice salsa', crop: 'Salsa', url: `${CAN}canning-salsa/choice-salsa/`, bath: [['Hot', SMALL, [15, 20, 25]]], note: SALSA },
    chile: { name: 'Chile salsa', crop: 'Salsa', url: `${CAN}canning-salsa/chile-salsa-hot-tomato-pepper-sauce/`, bath: [['Hot', 'pints', [15, 20, 25]]], note: SALSA },
    paste: { name: 'Tomato salsa with paste tomatoes', crop: 'Salsa', url: `${CAN}canning-salsa/tomato-salsa-with-paste-tomatoes/`, bath: [['Hot', 'pints', [15, 20, 25]]], note: SALSA },
    tomatillo: { name: 'Tomatillo green salsa', crop: 'Salsa', url: `${CAN}canning-salsa/tomatillo-green-salsa/`, bath: [['Hot', 'pints', [15, 20, 25]]], note: SALSA },
    greenChile: { name: 'Tomato and green chile salsa', crop: 'Salsa', url: `${CAN}canning-salsa/tomato-and-green-chile-salsa/`, bath: [['Hot', 'pints', [15, 20, 25]]], note: SALSA },
    beans: { name: 'Green, wax and Italian beans', crop: 'Beans', url: `${VEG}beans-snap-and-italian-pieces-green-and-wax/`, ...plain(['Hot or raw', 'pints', 20], ['Hot or raw', 'quarts', 25]), quart: 2 },
    beets: { name: 'Beets', crop: 'Beets', url: `${VEG}beets-whole-cubed-or-sliced/`, ...plain(['Hot', 'pints', 30], ['Hot', 'quarts', 35]), quart: 3 },
    carrots: { name: 'Carrots', crop: 'Carrots', url: `${VEG}carrots-sliced-or-diced/`, ...plain(['Hot or raw', 'pints', 25], ['Hot or raw', 'quarts', 30]), quart: 2.5 },
    corn: { name: 'Corn, whole kernel', crop: 'Corn', url: `${VEG}corn-whole-kernel/`, ...plain(['Hot or raw', 'pints', 55], ['Hot or raw', 'quarts', 85]), quart: 4.5 },
    creamCorn: { name: 'Corn, cream style', crop: 'Corn', url: `${VEG}corn-cream-style/`, ...plain(['Hot', 'pints', 85]), note: 'Pints only. There is no tested time for quarts.', pint: 2.25 },
    okra: { name: 'Okra', crop: 'Okra', url: `${VEG}okra/`, ...plain(['Hot', 'pints', 25], ['Hot', 'quarts', 40]), quart: 1.5 },
    peas: { name: 'Shelled peas', crop: 'Peas', url: `${VEG}peas-green-or-english-shelled/`, ...plain(['Hot or raw', ONE, 40]), quart: 4.5 },
    peppers: { name: 'Peppers, hot or sweet', crop: 'Peppers', url: `${VEG}peppers/`, ...plain(['Hot', SMALL, 35]), note: 'Wear gloves with hot peppers.', pint: 1 },
    potatoes: { name: 'White potatoes', crop: 'Potatoes', url: `${VEG}potatoes-white-cubed-or-whole/`, ...plain(['Hot', 'pints', 35], ['Hot', 'quarts', 40]), quart: 2.5 },
    pumpkin: { name: 'Pumpkin and winter squash cubes', crop: 'Pumpkin and squash', url: `${VEG}pumpkins-and-winter-squash-cubed/`, ...plain(['Hot', 'pints', 55], ['Hot', 'quarts', 90]), quart: 2.25,
      note: 'Cubes only, never mashed or pureed. Puree varies so much in thickness that no one time could be proven safe for every batch. Freeze puree instead.', more: ['Why puree can’t be canned', PUREE] },
    apples: { name: 'Sliced apples', crop: 'Apples', url: `${FRUIT}apples-sliced/`, bath: [['Hot', ONE, [20, 25, 30, 35]]], dial: [['Hot', ONE, 8, LOW]], weighted: [['Hot', ONE, 8, W5]], quart: 2.75,
      note: 'The dial gauge numbers are from USDA guide page 2-31, because the elevation headings on the recipe page are wrong.', more: ['USDA fruit guide', FRUIT_GUIDE] },
    applesauce: { name: 'Applesauce', crop: 'Apples', url: `${FRUIT}applesauce/`, bath: [['Hot', 'pints', [15, 20, 20, 25]], ['Hot', 'quarts', [20, 25, 30, 35]]], dial: [['Hot', 'pints', 8, LOW], ['Hot', 'quarts', 10, LOW]], weighted: [['Hot', 'pints', 8, W5], ['Hot', 'quarts', 10, W5]], quart: 3 },
    appleButter: { name: 'Apple butter', crop: 'Apples', url: `${FRUIT}apple-butter/`, bath: [['Hot', SMALL, [5, 10, 15]], ['Hot', 'quarts', [10, 15, 20]]], note: STERILE },
    berries: { name: 'Whole berries', crop: 'Berries', url: `${FRUIT}berries-whole/`, bath: [['Hot', ONE, [15, 20, 20, 25]], ['Raw', 'pints', [15, 20, 20, 25]], ['Raw', 'quarts', [20, 25, 30, 35]]],
      dial: [['Hot', ONE, 8, LOW], ['Raw', 'pints', 8, LOW], ['Raw', 'quarts', 10, LOW]], weighted: [['Hot', ONE, 8, W5], ['Raw', 'pints', 8, W5], ['Raw', 'quarts', 10, W5]], quart: 1.75,
      note: 'The weighted gauge numbers are from USDA guide page 2-32, because the elevation headings on the recipe page are wrong.', more: ['USDA fruit guide', FRUIT_GUIDE] },
    peaches: { name: 'Peaches', crop: 'Peaches', url: `${FRUIT}peaches-halved-or-sliced/`, bath: [['Hot', 'pints', [20, 25, 30, 35]], ['Hot', 'quarts', [25, 30, 35, 40]], ['Raw', 'pints', [25, 30, 35, 40]], ['Raw', 'quarts', [30, 35, 40, 45]]],
      dial: [['Hot or raw', ONE, 10, LOW]], weighted: [['Hot or raw', ONE, 10, W5]], quart: 2.5 },
    quickDill: { name: 'Quick dill pickles', crop: 'Cucumbers', url: `${PICKLE}cucumber-pickles/quick-fresh-pack-dill-pickles/`, bath: [['Raw', 'pints', [10, 15, 20]], ['Raw', 'quarts', [15, 20, 25]]] },
    breadButter: { name: 'Bread and butter pickles', crop: 'Cucumbers', url: `${PICKLE}cucumber-pickles/bread-and-butter-pickles/`, bath: [['Hot', ONE, [10, 15, 20]]] },
    relish: { name: 'Pickle relish', crop: 'Cucumbers', url: `${PICKLE}relishes-salads/pickle-relish/`, bath: [['Hot', SMALL, [10, 15, 20]]] },
    dillyBeans: { name: 'Dilled beans', crop: 'Beans', url: `${PICKLE}vegetable-pickles/dilled-beans/`, bath: [['Raw', 'pints', [5, 10, 15]]], note: STERILE },
    pickledBeets: { name: 'Pickled beets', crop: 'Beets', url: `${PICKLE}vegetable-pickles/pickled-beets/`, bath: [['Hot', ONE, [30, 35, 40, 45]]] },
    pickledCarrots: { name: 'Pickled carrots', crop: 'Carrots', url: `${PICKLE}vegetable-pickles/pickled-carrots/`, bath: [['Hot', 'pints', [15, 20, 25]]] },
    pickledPeppers: { name: 'Pickled hot peppers', crop: 'Peppers', url: `${PICKLE}vegetable-pickles/pickled-hot-peppers/`, bath: [['Raw', SMALL, [10, 15, 20]]], note: 'Wear gloves with hot peppers.' },
    fermentDill: { name: 'Fermented dill pickles', crop: 'Cucumbers', url: `${NCHFP}ferment/recipes/dill-pickles/`, also: 'ferment', bath: [['Raw', 'pints', [10, 15, 20]], ['Raw', 'quarts', [15, 20, 25]]], note: 'These times are for canning the pickles after they finish fermenting.' },
    kraut: { name: 'Sauerkraut', crop: 'Cabbage', url: `${NCHFP}ferment/recipes/sauerkraut/`, also: 'ferment', bath: [['Hot', 'pints', [10, 15, 15, 20]], ['Hot', 'quarts', [15, 20, 20, 25]], ['Raw', 'pints', [20, 25, 30, 35]], ['Raw', 'quarts', [25, 30, 35, 40]]],
      note: 'These times are for canning the sauerkraut after it finishes fermenting.' },
    strawberryJam: { name: 'Strawberry jam with pectin', crop: 'Strawberries', url: `${JAM}jams/strawberry-jam-pectin/`, bath: [['Hot', SMALL, [5, 10, 15]]], note: STERILE },
    berryJam: { name: 'Berry jam without pectin', crop: 'Berries', url: `${JAM}jams/berry-jams-without-pectin/`, bath: [['Hot', SMALL, [5, 10, 15]]], note: STERILE },
    blackberryJam: { name: 'Blackberry jam with pectin', crop: 'Berries', url: `${JAM}jams/blackberry-jam-pectin/`, bath: [['Hot', SMALL, [5, 10, 15]]], note: STERILE },
    peachJam: { name: 'Peach jam with pectin', crop: 'Peaches', url: `${JAM}jams/peach-jam-pectin/`, bath: [['Hot', SMALL, [5, 10, 15]]], note: STERILE },
    appleJelly: { name: 'Apple jelly without pectin', crop: 'Apples', url: `${JAM}jellies/apple-jelly-without-pectin/`, bath: [['Hot', SMALL, [5, 10, 15]]], note: STERILE },
    iceStrawberries: { name: 'Freezing strawberries', crop: 'Strawberries', url: `${ICE}fruits/freezing-strawberries/`, also: 'freeze' },
    iceApples: { name: 'Freezing apples', crop: 'Apples', url: `${ICE}fruits/freezing-apples/`, also: 'freeze' },
    iceBeans: { name: 'Freezing green beans', crop: 'Beans', url: `${ICE}vegetable/freezing-beans-green-snap-or-wax/`, also: 'freeze' },
    iceBroccoli: { name: 'Freezing broccoli', crop: 'Broccoli', url: `${ICE}vegetable/freezing-broccoli/`, also: 'freeze' },
    iceCorn: { name: 'Freezing corn', crop: 'Corn', url: `${ICE}vegetable/freezing-corn/`, also: 'freeze' },
    iceCarrots: { name: 'Freezing carrots', crop: 'Carrots', url: `${ICE}vegetable/freezing-carrots/`, also: 'freeze' },
    icePeppers: { name: 'Freezing sweet peppers', crop: 'Peppers', url: `${ICE}vegetable/freezing-bell-or-sweet-peppers/`, also: 'freeze' },
    iceTomatoes: { name: 'Freezing tomatoes', crop: 'Tomatoes', url: `${ICE}vegetable/freezing-tomatoes/`, also: 'freeze' },
    icePumpkin: { name: 'Freezing pumpkin puree', crop: 'Pumpkin and squash', url: `${ICE}vegetable/freezing-pumpkin/`, also: 'freeze' },
    iceSquash: { name: 'Freezing summer squash', crop: 'Pumpkin and squash', url: `${ICE}vegetable/freezing-summer-squash/`, also: 'freeze' },
    iceGreens: { name: 'Freezing spinach and greens', crop: 'Greens', url: `${ICE}vegetable/freezing-greens-including-spinach/`, also: 'freeze' },
    iceHerbs: { name: 'Freezing fresh herbs', crop: 'Herbs', url: `${ICE}vegetable/freezing-fresh-herbs/`, also: 'freeze' },
    dryHerbs: { name: 'Drying herbs', crop: 'Herbs', url: `${NCHFP}dry/recipes/herbs/`, also: 'herb' },
  };
  const waysOf = (r) => [r.bath && 'bath', (r.dial || r.weighted) && 'pressure', r.also].filter(Boolean);
  const jarsOf = (r) => [r.bath, r.dial, r.weighted].flat().filter(Boolean).flatMap((row) => row[1].split(' or '));

  /* ---------- Meal ideas ----------
     Our own simple ideas. FOODS finds a food in the name or type of what you have. */
  const FOODS = {
    tomato: /tomato(?!\w*illo)|salsa|marinara|spaghetti/, pepper: /pepper(?!mint)|jalape|chile|chili/, bean: /bean/, corn: /\bcorn\b/, cucumber: /cucumber|pickle|relish/,
    beet: /beet/, carrot: /carrot/, potato: /potato/, onion: /onion|leek|shallot/, garlic: /garlic/, squash: /zucchini|summer squash|^squash/, pumpkin: /pumpkin|butternut|acorn|winter squash/,
    greens: /kale|spinach|chard|collard|\bgreens\b/, lettuce: /lettuce/, broccoli: /broccoli/, cabbage: /cabbage|kraut/, pea: /\bpeas?\b/, okra: /okra/, eggplant: /eggplant/, apple: /\bapples?\b|applesauce/,
    berry: /strawberr|blueberr|raspberr|blackberr|\bberr(y|ies)\b/, peach: /peach/, herb: /basil|parsley|oregano|thyme|sage|dill\b|cilantro|chive|rosemary|\bherbs?\b/, melon: /melon/,
  };
  const MEALS = [
    ['Tomato soup and toast', 'Simmer tomatoes with onion and a little cream, and serve with cheese toast.', 'tomato onion'],
    ['Pasta with garden sauce', 'Warm tomato sauce with garlic and herbs and toss with any pasta.', 'tomato garlic herb'],
    ['Chili', 'Cook beans, tomatoes and peppers with ground meat or without.', 'tomato bean pepper'],
    ['Skillet eggs in tomato sauce', 'Simmer the sauce, crack in eggs and cover until they’re fully set.', 'tomato pepper onion'],
    ['Taco night', 'Seasoned meat or beans with salsa, lettuce and corn.', 'tomato lettuce corn bean'],
    ['Stuffed peppers', 'Fill peppers with cooked rice, meat and tomato sauce and bake.', 'pepper tomato'],
    ['Sheet pan sausage and peppers', 'Roast sausage with peppers and onions until browned and cooked through.', 'pepper onion'],
    ['Vegetable fried rice', 'Fry cold rice with an egg and any small vegetables.', 'pea carrot corn broccoli'],
    ['Green beans and potatoes', 'Boil together until tender and finish with butter.', 'bean potato'],
    ['Three bean salad', 'Mix cooked green beans with cans of beans, onion, oil and vinegar. Eat it fresh.', 'bean onion'],
    ['Corn chowder', 'Simmer corn and potatoes in broth and milk.', 'corn potato onion'],
    ['Cornbread with kernels', 'Stir a cup of corn into the batter and serve with soup.', 'corn'],
    ['Corn and bean quesadillas', 'Melt cheese between tortillas with corn and beans.', 'corn bean pepper'],
    ['Burgers with pickles', 'Serve with pickles or relish and sliced tomato.', 'cucumber tomato lettuce'],
    ['Cucumber salad', 'Slice thin with onion, dill and a spoon of yogurt.', 'cucumber onion herb'],
    ['Roasted beets', 'Roast until soft, slip off the skins and add a little cheese.', 'beet'],
    ['Beet and apple slaw', 'Grate raw beets and apples with lemon and oil.', 'beet apple'],
    ['Honey carrots', 'Cook carrots until tender and finish with butter and honey.', 'carrot'],
    ['Carrot soup', 'Simmer carrots and onion in broth and blend smooth.', 'carrot onion'],
    ['Pot roast', 'Cook a roast low and slow with carrots, potatoes and onions.', 'carrot potato onion'],
    ['Loaded baked potatoes', 'Top with broccoli and cheese, or with chili.', 'potato broccoli'],
    ['Breakfast hash', 'Crisp potatoes with peppers and onions and top with an egg.', 'potato pepper onion'],
    ['Potato and kale soup', 'Simmer potatoes, sausage and greens in broth.', 'potato greens'],
    ['French onion soup', 'Brown onions slowly, add beef broth, and top with toast and cheese.', 'onion'],
    ['Zucchini boats', 'Fill halves with tomato sauce and cheese and bake.', 'squash tomato'],
    ['Zucchini fritters', 'Grate, squeeze dry, mix with egg and flour, and fry.', 'squash'],
    ['Zucchini bread', 'Stir grated zucchini into a quick bread.', 'squash'],
    ['Pumpkin soup', 'Cook and blend pumpkin with broth and a little cream.', 'pumpkin onion'],
    ['Pumpkin pancakes', 'Stir pumpkin puree and cinnamon into the batter.', 'pumpkin'],
    ['Roasted squash bowls', 'Roast cubes and serve over rice with greens.', 'pumpkin greens'],
    ['Creamed greens', 'Wilt spinach or kale with garlic and cream.', 'greens garlic'],
    ['Greens and egg bake', 'Bake greens, cheese and eggs in a dish until set.', 'greens onion'],
    ['Big dinner salad', 'Top lettuce with any fresh vegetables and some chicken.', 'lettuce cucumber tomato carrot'],
    ['Broccoli and chicken bake', 'Bake broccoli with cooked chicken, rice and cheese.', 'broccoli'],
    ['Cabbage and noodles', 'Fry cabbage in butter until golden and toss with egg noodles.', 'cabbage onion'],
    ['Sausage and sauerkraut', 'Brown sausage and warm it through with sauerkraut and apple.', 'cabbage apple'],
    ['Pasta with peas', 'Toss hot pasta with peas, butter and cheese.', 'pea'],
    ['Okra and tomatoes', 'Stew okra with tomatoes and onion and serve over rice.', 'okra tomato onion'],
    ['Eggplant bake', 'Layer browned eggplant with tomato sauce and cheese.', 'eggplant tomato'],
    ['Apple crisp', 'Bake apples under oats, butter and brown sugar.', 'apple'],
    ['Pork chops with applesauce', 'Cook the chops through and serve with warm applesauce.', 'apple'],
    ['Berry oatmeal bake', 'Bake oats, milk, egg and berries for breakfast.', 'berry'],
    ['Peach cobbler', 'Bake peaches under a simple batter.', 'peach'],
    ['Melon and mint', 'Cube cold melon and tear fresh mint over it.', 'melon'],
    ['Herb roasted chicken', 'Rub a chicken with butter and herbs and roast until fully cooked.', 'herb garlic'],
  ].map(([name, line, uses]) => ({ name, line, uses: uses.split(' ') }));

  /* ---------- Saved record ---------- */
  const list = (v) => (Array.isArray(v) ? v : []).filter((x) => x && typeof x === 'object');
  const text = (v) => (typeof v === 'string' ? v : '');
  const number = (v, most = 1e6) => (typeof v === 'number' && v >= 0 && v <= most ? v : 0);
  const count = (v) => (Number.isInteger(v) && v >= 0 && v <= 9999 ? v : null);
  const height = (v) => (typeof v === 'number' && v >= 0 && v <= 20000 ? v : null);
  const pick = (v, options) => (options.includes(v) ? v : options[0]);
  const day = (v) => {
    const d = /^\d{4}-\d\d-\d\d$/.test(text(v)) ? new Date(`${v}T00:00Z`) : null;
    return d && !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v) ? v : '';
  };
  const has = (options, v) => typeof v === 'string' && Object.hasOwn(options, v);
  /* Your equipment. 0 means not set. */
  const GEAR = ['bathPints', 'bathQuarts', 'presPints', 'presQuarts', 'dryTrays', 'dryPounds', 'fdTrays', 'fdPounds', 'freezer'];
  const GAUGES = { '': 'Not sure', dial: 'Dial gauge, with a needle', weighted: 'Weighted gauge, which rocks or jiggles' };

  function clean(doc) {
    const d = doc && typeof doc === 'object' ? doc : {};
    const gear = d.gear && typeof d.gear === 'object' ? d.gear : {};
    return {
      id: ID,
      feet: height(d.feet),
      gear: { ...Object.fromEntries(GEAR.map((k) => [k, number(gear[k], 9999)])), gauge: has(GAUGES, gear.gauge) ? gear.gauge : '' },
      batches: list(d.batches).filter((b) => text(b.id) && text(b.food) && day(b.date) && has(WAYS, b.method)).map((b) => ({
        id: b.id, method: b.method, food: b.food, seedId: text(b.seedId), date: b.date, number: text(b.number),
        amount: number(b.amount), unit: pick(b.unit, PUT_IN), out: number(b.out), outUnit: pick(b.outUnit, KEPT_IN),
        equipment: text(b.equipment), feet: height(b.feet), recipe: b.recipe === OTHER || has(RECIPES, b.recipe) ? b.recipe : '', useBy: day(b.useBy), place: text(b.place),
        sealed: count(b.sealed), unsealed: count(b.unsealed), looked: day(b.looked), finished: b.finished === true, pantry: b.pantry === true,
        notes: text(b.notes), problem: text(b.problem),
      })),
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
      return doc;
    });
    turn = job.catch(() => {});
    return job;
  }
  const changeBatch = (id, facts) => change((d) => { const b = d.batches.find((x) => x.id === id); if (b) Object.assign(b, facts); });

  /* The kitchen's record, only to read. */
  async function kitchen() {
    try { return Kitchen.clean(await Store.getDoc('kitchen')); } catch (err) { console.warn(err); return { harvests: [], pantry: [] }; }
  }

  /* ---------- Small helpers ---------- */
  const iso = (d) => d.toLocaleDateString('en-CA'); // 2027-08-14
  const today = (add = 0) => { const d = new Date(); return iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() + add)); };
  const daysFrom = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000);
  function monthsAfter(from, months) {
    const [y, m, d] = from.split('-').map(Number);
    return iso(new Date(y, m - 1 + months, Math.min(d, new Date(y, m + months, 0).getDate())));
  }
  const tidy = (n) => (Math.round(n * 100) / 100).toLocaleString('en-US');
  const many = (n, unit) => `${tidy(n)} ${n === 1 ? unit.replace(/(ch)?e?s$/, (end) => ({ ches: 'ch', es: 'e' }[end] ?? '')) : unit}`;
  const up = (n) => Math.ceil(n - 1e-9); // stops 12.000000001 becoming 13
  const title = (b) => `${b.food}${b.number ? `, batch ${b.number}` : ''}`;
  const button = (label, className, onclick, more = {}) => h('button', { type: 'button', className, onclick, ...more }, label);
  const fill = (el, options, value) => { el.replaceChildren(...options.map(([v, label]) => h('option', { value: v }, label))); el.value = value; return el; };
  const choose = (options, value) => fill(h('select', {}), options, value);
  const same = (words) => words.map((w) => [w, w]);
  const amountBox = (value, more = {}) => textBox(value || '', { type: 'number', min: '0', step: 'any', inputmode: 'decimal', ...more });
  const wholeBox = (value, more = {}) => textBox(value, { type: 'number', min: '0', step: '1', inputmode: 'numeric', ...more });
  const filled = (box) => (box.value === '' || !box.validity.valid ? null : Number(box.value));
  const notesBox = (value, placeholder) => h('textarea', { rows: 3, value, placeholder });
  const link = (label, url) => h('a', { href: url, target: '_blank', rel: 'noopener' }, label);
  const from = (label, url) => h('p', { className: 'hint' }, 'Source: ', link(label, url), '.');
  const bullets = (items) => h('ul', { className: 'pairs' }, items.map((x) => h('li', {}, h('span', {}, x))));
  const facts = (rows) => h('dl', {}, rows.filter(([, v]) => v).flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]));
  const row = (name, sub, onclick, flag = '') => h('li', {}, h('button', { type: 'button', className: 'card', onclick },
    h('span', { className: 'words' }, h('strong', {}, name), sub && h('span', { className: 'sub' }, sub)), flag && h('span', { className: 'flag low' }, flag)));
  const cards = (items) => h('ul', { className: 'cards' }, items);

  /* Opens a screen, or says so when the saved record can't be read. */
  const open = (screen) => async (...args) => {
    try { await screen(...args); } catch (err) { fail('Preserving could not be opened. Try again.')(err); }
  };
  const back = (previous, isDirty = () => false) => ({
    closeLabel: 'Back',
    leave: async () => {
      if (!isDirty() || await ask('Discard your changes?', 'What you entered here has not been saved.', 'Discard', 'Keep editing')) previous();
      return false;
    },
  });
  /* A form that warns before losing changes. `save` returns false to stay on the form. */
  function form(name, parts, save, previous) {
    let dirty = false;
    const done = h('button', { className: 'wide' }, 'Save');
    openSheet(name, h('form', { oninput: () => { dirty = true; }, onsubmit: async (e) => {
      e.preventDefault();
      if (done.disabled) return;
      done.disabled = true;
      try { if ((await save()) === false) done.disabled = false; } catch (err) { done.disabled = false; fail('This was not saved. Try again.')(err); }
    } }, parts, done), back(previous, () => dirty));
  }

  /* ---------- Elevation ---------- */
  /* Every height where any of the tables changes, so a range always gives one answer. */
  const BANDS = [1000, 2000, 3000, 4000, 6000, 8000, 8001];
  const bandName = (i) => (i === 0 ? 'Up to 1,000 feet' : i === 6 ? 'Above 8,000 feet' : `${tidy(BANDS[i - 1] + 1)} to ${tidy(BANDS[i])} feet`);
  const bandOf = (feet) => { const i = BANDS.findIndex((most) => feet <= most); return i < 0 ? 6 : i; };
  const feetText = (feet) => (feet > 8000 ? 'above 8,000 feet' : `${tidy(feet)} feet`);
  /* The number for one height. undefined means the source's table stops before that height. */
  const at = (values, tops, feet) => values[tops.findIndex((most) => feet <= most)];
  const spans = (values, tops) => values.map((v, i) => `${tops[i] === Infinity ? `above ${tidy(tops[i - 1])}` : i ? `${tidy(tops[i - 1] + 1)} to ${tidy(tops[i])}` : `up to ${tidy(tops[i])}`} ft: ${v ?? 'not recommended'}`).join(', ');
  const pressureText = (v) => (v === undefined ? 'The tested table stops at 8,000 feet' : v === null ? 'Not recommended at your elevation' : `${v} pounds`);

  /* A recipe's tested times: yours when your elevation is known, and the whole table under it. */
  function timesFor(r, feet, only = '') {
    const known = feet !== null;
    const pressure = (rows, tops) => rows.map(([pack, jar, minutes, values]) => h('li', {},
      h('strong', {}, `${pack} pack, ${jar}`), h('span', {}, `${minutes} minutes`),
      known && h('span', { className: 'have' }, pressureText(at(values, tops, feet))),
      h('span', { className: 'why' }, `Pounds of pressure, ${spans(values, tops)}.`)));
    const parts = [
      only !== 'pressure' && r.bath && ['Water bath canner', r.bath.map(([pack, jar, values]) => h('li', {},
        h('strong', {}, `${pack} pack, ${jar}`), known && h('span', { className: 'have' }, `${at(values, BATH[values.length], feet)} minutes`),
        h('span', { className: 'why' }, `Minutes, ${spans(values, BATH[values.length])}.`)))],
      only !== 'bath' && r.dial && ['Pressure canner, dial gauge', pressure(r.dial, DIAL)],
      only !== 'bath' && r.weighted && ['Pressure canner, weighted gauge', pressure(r.weighted, WEIGHTED)],
    ].filter(Boolean);
    if (!parts.length) return [];
    return [
      h('p', { className: 'notice' }, known ? `The green lines are for ${feetText(feet)}.` : 'Set your elevation to see which number is yours.'),
      ...parts.flatMap(([name, rows]) => [h('h3', {}, name), h('ul', { className: 'pairs' }, rows)]),
      h('p', { className: 'hint' }, 'Hot pack means the food goes in the jars hot. Raw pack means it goes in uncooked.'),
    ];
  }

  const showElevation = open(async (previous) => {
    const doc = await load();
    const feet = wholeBox(doc.feet ?? '', { max: '20000', required: true, placeholder: '500' });
    const band = choose([['', 'Choose'], ...BANDS.map((most, i) => [String(most), bandName(i)])], doc.feet === null ? '' : String(BANDS[bandOf(doc.feet)]));
    const rule = h('div', { role: 'status' });
    const draw = () => {
      const n = filled(feet);
      const lines = (rows, tops) => h('ul', { className: 'pairs' }, rows.map(([name, values]) => h('li', {}, h('strong', {}, name),
        n !== null && h('span', { className: 'have' }, pressureText(at(values, tops, n))), h('span', { className: 'why' }, `Pounds, ${spans(values, tops)}.`))));
      rule.replaceChildren(
        h('h3', {}, 'Water bath canner'),
        h('p', {}, n !== null && n <= 1000 ? 'Use the time for 0 to 1,000 feet in each recipe.' : 'Above 1,000 feet, jars need more minutes, because water boils at a cooler temperature. How many more depends on the recipe, so read each one.'),
        h('h3', {}, 'Pressure canner, dial gauge'), h('p', {}, 'The minutes stay the same and the pressure goes up.'),
        lines([['Plain vegetables', HIGH], ['Most fruit, and the longer time for tomatoes', LOW]], DIAL),
        h('h3', {}, 'Pressure canner, weighted gauge'), h('p', {}, 'Above 1,000 feet, use 10 pounds instead of 5, or 15 pounds instead of 10. The minutes stay the same.'),
        lines([['Recipes that start at 10 pounds', W10], ['Recipes that start at 5 pounds', W5]], WEIGHTED));
    };
    feet.addEventListener('input', () => { const n = filled(feet); band.value = n === null ? '' : String(BANDS[bandOf(n)]); draw(); });
    band.addEventListener('change', () => { feet.value = band.value; draw(); });
    draw();
    form('Your elevation', [
      h('p', {}, 'How high you live above the sea changes canning times. Too little time or pressure can make food dangerous.'),
      field('Elevation in feet', feet, 'In feet, not meters. Use 0 if you live below sea level.'), field('Or choose a range', band),
      h('p', { className: 'hint' }, 'Don’t know it? ', link('Ways to find your elevation', `${INFO}find-your-elevation/`), '.'), rule,
      h('p', { className: 'notice' }, 'This is the general rule. Always use the time and pressure in the tested recipe for your food and jar size.'),
      from('Canners and elevation, National Center for Home Food Preservation', `${INFO}recommended-canners/`),
    ], async () => { await change((d) => { d.feet = Number(feet.value); }); previous(); toast('Elevation saved.'); }, previous);
  });

  /* ---------- Main screen ---------- */
  /* What needs a look: jars not checked the day after canning, and ferments on the go. */
  const waiting = (doc, now) => doc.batches.flatMap((b) => {
    const age = daysFrom(b.date, now);
    if (WAYS[b.method].canning && b.sealed === null && age >= 1 && age <= SEAL_DAYS) return [{ b, text: `Check the seals on ${title(b)}` }];
    if (b.method === 'ferment' && !b.finished && daysFrom(b.looked || b.date, now) >= LOOK_EVERY) return [{ b, text: `Look at the fermenting ${title(b)}` }];
    return [];
  });

  async function due(date) {
    try { return waiting(await load(), iso(date)).map((x) => ({ text: `${x.text}.` })); } catch (err) { console.warn(err); return []; }
  }

  const show = open(async () => {
    const doc = await load();
    const now = waiting(doc, today());
    openSheet('Preserving', [
      now.length > 0 && h('h3', {}, 'To do now'),
      now.length > 0 && cards(now.map((x) => row(x.text, longDay(x.b.date), () => showBatch(x.b.id, show)))),
      button('Log a batch', 'wide', () => showForm(null, show)),
      h('h3', {}, 'Make it safely'),
      cards([
        row('Tested recipes', 'Canning times by jar size and elevation', () => showRecipes(show)),
        row('Ways to preserve', 'Steps, what each suits, and what never to do', () => showWays(show)),
        row('Your elevation', doc.feet === null ? 'Set this before you can anything' : feetText(doc.feet), () => showElevation(show), doc.feet === null && 'Not set'),
      ]),
      h('h3', {}, 'Your kitchen'),
      cards([
        row('Batches', doc.batches.length ? many(doc.batches.length, 'batches') : 'A record of everything you put up', () => showBatches(show)),
        row('Loads and equipment', 'How many loads a harvest will take', () => showLoads(show)),
        row('How long food keeps', 'Best quality for each way', () => showKeeps(show)),
        row('Meal ideas', 'From your pantry and what you just picked', () => showMeals(show)),
      ]),
      h('p', { className: 'notice' }, 'Canning mistakes can make people very sick. Follow a tested recipe exactly, every time.'),
    ]);
  });

  /* ---------- Ways ---------- */
  function showWays(previous) {
    openSheet('Ways to preserve', cards(Object.entries(WAYS).map(([key, w]) => row(w.name, w.suits, () => showWay(key, () => showWays(previous))))), back(previous));
  }

  function showWay(key, previous) {
    const w = WAYS[key];
    openSheet(w.name, [
      h('h3', {}, 'What it suits'), h('p', {}, w.suits),
      h('h3', {}, 'Steps'), h('ol', {}, w.steps.map((x) => h('li', {}, h('p', {}, x)))),
      h('h3', {}, 'Never'), bullets(w.never),
      h('h3', {}, 'Storing it'), h('p', {}, w.store),
      w.list && h('ul', { className: 'pairs' }, w.list.map(([food, where, keeps]) => h('li', {}, h('strong', {}, food), h('span', {}, keeps), h('span', { className: 'why' }, where)))),
      w.listNote && h('p', { className: 'hint' }, `${w.listNote} How long food keeps is an estimate.`),
      w.canning && h('h3', {}, 'One batch at a time'), w.canning && scaling(),
      from(w.source === CELLAR ? 'University of Minnesota Extension' : w.source === FREEZE_DRY ? 'Utah State University Extension' : 'National Center for Home Food Preservation', w.source),
      Object.values(RECIPES).some((r) => waysOf(r).includes(key)) && button('See tested recipes', 'second wide', () => showRecipes(() => showWay(key, previous), { way: key })),
    ], back(previous));
  }

  const scaling = () => h('p', {}, 'This app won’t double or shrink a canning recipe. A bigger batch can cook unevenly, and the jars can sit too long and go into the canner too cool, so the food may not get hot enough. Jam may not set. Make the recipe again instead. ',
    link('Why not to double a recipe', DOUBLE), '.');

  /* ---------- Recipes ---------- */
  function showRecipes(previous, start = {}) {
    const all = Object.entries(RECIPES);
    const crop = choose([['', 'Every food'], ...same([...new Set(all.map(([, r]) => r.crop))].sort())], start.crop || '');
    const way = choose([['', 'Every way'], ...Object.entries(WAYS).filter(([key]) => all.some(([, r]) => waysOf(r).includes(key))).map(([key, w]) => [key, w.name])], start.way || '');
    const jar = choose([['', 'Any size'], ['half-pints', 'Half-pints'], ['pints', 'Pints'], ['quarts', 'Quarts']], start.jar || '');
    const found = h('div', { role: 'status' });
    const again = () => showRecipes(previous, { crop: crop.value, way: way.value, jar: jar.value });
    const draw = () => {
      const rows = all.filter(([, r]) => (!crop.value || r.crop === crop.value) && (!way.value || waysOf(r).includes(way.value)) && (!jar.value || jarsOf(r).includes(jar.value)));
      found.replaceChildren(rows.length ? cards(rows.map(([key, r]) => row(r.name, waysOf(r).map((k) => WAYS[k].name).join(', '), () => showRecipe(key, again))))
        : h('p', { className: 'empty' }, 'No tested recipe here matches. Don’t swap in another food’s time.'));
    };
    [crop, way, jar].forEach((el) => el.addEventListener('change', draw));
    draw();
    openSheet('Tested recipes', [
      h('p', {}, 'Each one opens a tested recipe from the National Center for Home Food Preservation. Use the page for the amounts and directions.'),
      field('Food', crop), h('div', { className: 'row' }, field('Way', way), field('Jar size', jar)), found,
      h('p', { className: 'hint' }, 'Looking for something else? ', link('See every tested recipe', NCHFP), '.'),
    ], back(previous));
  }

  const showRecipe = open(async (key, previous) => {
    const r = RECIPES[key];
    const { feet } = await load();
    const again = () => showRecipe(key, previous);
    const canned = jarsOf(r).length > 0;
    openSheet(r.name, [
      h('p', {}, waysOf(r).map((k) => WAYS[k].name).join(', ')),
      h('p', {}, link('Open the tested recipe', r.url)),
      canned && h('p', { className: 'hint' }, 'You need the internet to open it. Follow every step there. These times only work with its directions.'),
      r.note && h('p', { className: 'notice' }, r.note, r.more && ' ', r.more && link(...r.more)),
      ...timesFor(r, feet),
      canned && button(feet === null ? 'Set your elevation' : 'Change your elevation', 'second wide', () => showElevation(again)),
      button('Log a batch of this', 'wide', () => showForm({ recipe: key, method: waysOf(r)[0], food: r.name.replace(/^(Freezing|Drying) (.)/, (m, verb, first) => first.toUpperCase()) }, again)),
      canned && h('h3', {}, 'One batch at a time'), canned && scaling(),
    ], back(previous));
  });

  /* ---------- Equipment and loads ---------- */
  const showGear = open(async (previous) => {
    const { gear } = await load();
    const box = Object.fromEntries(GEAR.map((k) => [k, k.endsWith('Pounds') || k === 'freezer' ? amountBox(gear[k]) : wholeBox(gear[k] || '')]));
    const gauge = choose(Object.entries(GAUGES), gear.gauge);
    const pair = (a, x, b, y) => h('div', { className: 'row' }, field(a, box[x]), field(b, box[y]));
    form('My equipment', [
      h('p', {}, 'Fill in what you own and leave the rest blank. The book that came with each one has these numbers.'),
      h('h3', {}, 'Water bath canner'), pair('Pints in a load', 'bathPints', 'Quarts in a load', 'bathQuarts'),
      h('h3', {}, 'Pressure canner'), pair('Pints in a load', 'presPints', 'Quarts in a load', 'presQuarts'), field('Kind of gauge', gauge),
      h('p', { className: 'hint' }, 'Most canners hold 7 quarts, or 8 to 9 pints.'),
      h('h3', {}, 'Dehydrator'), pair('Trays', 'dryTrays', 'Pounds on each tray', 'dryPounds'),
      h('h3', {}, 'Freeze dryer'), pair('Trays', 'fdTrays', 'Pounds on each tray', 'fdPounds'),
      h('p', { className: 'hint' }, 'For example, 6 trays with 2 pounds on each is 12 pounds a load. Use the limit in your machine’s book.'),
      h('h3', {}, 'Freezer'), field('Size in cubic feet', box.freezer),
    ], async () => {
      await change((d) => { d.gear = { gauge: gauge.value, ...Object.fromEntries(GEAR.map((k) => [k, Number(box[k].value)])) }; });
      previous(); toast('Equipment saved.');
    }, previous);
  });

  const inPounds = (x, n) => (x.unit === 'pounds' ? n : x.unit === 'ounces' ? n / 16 : 0);
  const nameOf = (x) => seeds.find((s) => s.id === x.seedId)?.name || x.name;
  const typeOf = (x) => seeds.find((s) => s.id === x.seedId)?.type || x.type || '';

  const showLoads = open(async (previous) => {
    const [{ gear }, k] = await Promise.all([load(), kitchen()]);
    const again = () => showLoads(previous);
    const picked = k.harvests.filter((x) => inPounds(x, x.preserved) > 0 && x.date >= today(-60)).sort((a, b) => b.date.localeCompare(a.date));
    const harvest = choose([['', 'Type the pounds myself'], ...picked.map((x) => [x.id, `${nameOf(x)}, ${longDay(x.date)}`])], '');
    const pounds = amountBox('', { placeholder: '40' });
    const use = choose([['bath', 'Water bath canner'], ['pres', 'Pressure canner'], ['dry', 'Dehydrator'], ['fd', 'Freeze dryer'], ['freezer', 'Freezer']], 'bath');
    const food = choose([], '');
    const size = choose(same(['pints', 'quarts']), 'pints');
    const each = amountBox('', { placeholder: '1.5' });
    const jars = h('div', {}, field('What goes in the jars?', food), h('div', { className: 'row' }, field('Jar size', size), field('Pounds in each jar', each)),
      h('p', { className: 'hint' }, 'The pounds come from the recipe’s page, and a pint is counted as half a quart. Change them if yours differ.'));
    const answer = h('div', { role: 'status' });

    const fillFoods = () => {
      const rows = Object.entries(RECIPES).filter(([, r]) => (r.quart || r.pint) && waysOf(r).includes(use.value === 'bath' ? 'bath' : 'pressure'));
      fill(food, [['', 'Something else'], ...rows.map(([key, r]) => [key, r.name])], rows.some(([key]) => key === food.value) ? food.value : '');
    };
    const fillEach = () => {
      const r = RECIPES[food.value];
      each.value = (r && (size.value === 'quarts' ? r.quart : r.pint ?? r.quart / 2)) || '';
    };
    const hint = (words) => answer.replaceChildren(h('p', { className: 'hint' }, words));
    const say = (big, line) => answer.replaceChildren(h('h3', {}, big), h('p', {}, line), h('p', { className: 'hint' }, 'An estimate. Trimming, peeling and the size of the pieces all change it.'));
    const draw = () => {
      const canner = use.value === 'bath' || use.value === 'pres';
      const lb = filled(pounds);
      const room = canner ? gear[`${use.value}${size.value === 'pints' ? 'Pints' : 'Quarts'}`] : use.value === 'freezer' ? gear.freezer * 2 : gear[`${use.value}Trays`] * gear[`${use.value}Pounds`];
      jars.hidden = !canner;
      if (!lb) hint('Enter the pounds to see how many loads.');
      else if (!room) hint('Add the size of this under My equipment to see the loads.');
      else if (canner && size.value === 'quarts' && food.value && !RECIPES[food.value].quart) hint('The tested recipe has no time for quarts. Use pints.');
      else if (canner && !filled(each)) hint('Enter the pounds in each jar.');
      else if (canner) {
        const total = up(lb / filled(each));
        say(`About ${many(up(total / room), 'loads')}`, `${many(total, size.value)}, with ${room} in a load.`);
      } else if (use.value === 'freezer') { // the source says 2 to 3 pounds a day for each cubic foot; the lower one is used
        say(`About ${many(up(lb / room), 'days')} of freezing`, `Add up to ${many(room, 'pounds')} a day, so it freezes fast. That is 2 pounds for each cubic foot.`);
      } else say(`About ${many(up(lb / room), 'loads')}`, `${many(room, 'pounds')} in a load.`);
    };
    harvest.addEventListener('change', () => {
      const x = picked.find((y) => y.id === harvest.value);
      if (x) pounds.value = String(Math.round(inPounds(x, x.preserved) * 100) / 100);
      draw();
    });
    pounds.addEventListener('input', () => { harvest.value = ''; draw(); });
    use.addEventListener('change', () => { fillFoods(); fillEach(); draw(); });
    [food, size].forEach((el) => el.addEventListener('change', () => { fillEach(); draw(); }));
    each.addEventListener('input', draw);
    fillFoods();
    draw();
    openSheet('Loads and equipment', [
      button('My equipment', 'second wide', () => showGear(again)),
      h('h3', {}, 'How many loads?'),
      picked.length > 0 && field('Harvest you marked preserved', harvest),
      field('Pounds to put up', pounds), field('Using', use), jars, answer,
      from('How much to freeze at once', `${ICE}freeze-general-information/freezing-pointers/`),
    ], back(previous));
  });

  /* ---------- How long food keeps ---------- */
  const showKeeps = (previous) => openSheet('How long food keeps', [
    h('p', {}, 'These are for best quality. Look over every jar and package before you use it, and when in doubt, throw it out.'),
    h('ul', { className: 'pairs' }, Object.values(WAYS).map((w) => h('li', {}, h('strong', {}, w.name), h('span', { className: 'why' }, w.store), h('span', { className: 'why' }, link('Source', w.source))))),
    h('h3', {}, 'A jar that looks wrong'),
    h('p', {}, 'Don’t taste food from a jar that is unsealed, leaking, bulging, spurting, moldy or odd smelling. Botulism can be in food that looks and smells fine. Even a taste can kill.'),
    from('Handling spoiled canned food safely', `${INFO}identifying-and-handling-spoiled-canned-food/`),
    boiling(),
  ], back(previous));

  /* As the source states it: https://nchfp.uga.edu/how/can/general-information/for-safetys-sake/ */
  const boiling = () => h('p', { className: 'notice' },
    'Home-canned vegetables, meat and tomatoes: if they were not canned by USDA directions, boil them in a pan before you taste them, even with no sign of spoiling. Boil 10 minutes below 1,000 feet, and add 1 minute for each extra 1,000 feet. This does not make badly canned food safe. The CDC says to throw out any home-canned food that might hold botulism poison. ',
    link('Read the full advice', `${INFO}for-safetys-sake/`));

  /* ---------- Meal ideas ---------- */
  const foodsIn = (words) => Object.keys(FOODS).filter((key) => FOODS[key].test(words.toLowerCase()));

  /* Ideas that use something you have. The soonest use-by date comes first, then things
     just picked, then everything else. */
  function matchMeals(k) {
    const have = [
      ...k.pantry.filter((x) => x.amount > 0).map((x) => ({ name: x.name, by: x.useBy, foods: foodsIn(`${x.name} ${typeOf(x)}`) })),
      ...k.harvests.filter((x) => x.date >= today(-FRESH_DAYS) && x.amount > x.eaten + x.preserved + x.shared + x.sold).map((x) => ({ name: nameOf(x), by: '', picked: true, foods: foodsIn(`${nameOf(x)} ${typeOf(x)}`) })),
    ];
    const rank = (x) => x.by || (x.picked ? '9998' : '9999');
    return MEALS.map((m) => {
      const uses = have.filter((x) => x.foods.some((f) => m.uses.includes(f))).sort((a, b) => rank(a).localeCompare(rank(b)));
      return { ...m, uses, kinds: m.uses.filter((f) => uses.some((x) => x.foods.includes(f))).length };
    }).filter((m) => m.uses.length).sort((a, b) => rank(a.uses[0]).localeCompare(rank(b.uses[0])) || b.kinds - a.kinds);
  }

  const showMeals = open(async (previous) => {
    const mine = matchMeals(await kitchen());
    const why = (x) => `${x.name}${x.by ? `, use by ${longDay(x.by)}` : x.picked ? ', just picked' : ''}`;
    openSheet('Meal ideas', [
      mine.length ? h('p', {}, 'The food to use soonest comes first.') : h('p', { className: 'empty' }, 'Nothing in your pantry or recent harvests matches yet. Here is every idea.'),
      mine.length > 0 && h('ul', { className: 'pairs' }, mine.map((m) => h('li', {}, h('strong', {}, m.name), m.uses[0].by && m.uses[0].by < today() && h('span', { className: 'flag old' }, 'Past date'),
        h('span', { className: 'why' }, m.line), h('span', { className: 'have' }, `You have ${m.uses.slice(0, 3).map(why).join('; ')}.`)))),
      h('details', { open: !mine.length }, h('summary', {}, 'Every idea'), h('ul', { className: 'pairs' }, MEALS.map((m) => h('li', {}, h('strong', {}, m.name), h('span', { className: 'why' }, m.line))))),
      h('p', { className: 'hint' }, 'These are for eating now. They are not canning recipes.'),
      boiling(),
    ], back(previous));
  });

  /* ---------- Batches ---------- */
  const showBatches = open(async (previous, year = new Date().getFullYear()) => {
    const doc = await load();
    const again = () => showBatches(previous, year);
    const years = choose([...new Set([new Date().getFullYear(), year, ...doc.batches.map((b) => Number(b.date.slice(0, 4)))])].sort((a, b) => b - a).map((y) => [y, String(y)]), String(year));
    years.addEventListener('change', () => showBatches(previous, Number(years.value)));
    const mine = doc.batches.filter((b) => b.date.startsWith(`${year}-`)).sort((a, b) => b.date.localeCompare(a.date));
    const todo = new Set(waiting(doc, today()).map((x) => x.b.id));
    openSheet('Batches', [
      button('Log a batch', 'wide', () => showForm(null, again)), field('Year', years),
      mine.length ? cards(mine.map((b) => row(title(b), [WAYS[b.method].name, longDay(b.date), b.out && many(b.out, b.outUnit)].filter(Boolean).join(' · '), () => showBatch(b.id, again), todo.has(b.id) && 'Check')))
        : h('p', { className: 'empty' }, `No batches in ${year} yet.`),
      Library.printButton('Print the batch log', () => [logPage(year, mine)]),
    ], back(previous));
  });

  /* ---------- Is this batch a tested one? ----------
     The use-by date, pantry, labels and times all ask `warning`, so they can't disagree. */
  const MEAT = /\b(?:meats?|meatballs?|beef|pork|chicken|turkey|venison|deer|sausages?|ham|bacon|fish|tuna|salmon|shrimp|clams?|broth|stock)\b/i;
  const DISH = /\b(?:soups?|stews?|stewed|chowder|casserole|pie|filling|chil[il]i?(?!es?\b)(?!.*(?:salsa|pepper)))\b/i;
  const MASHED = /\b(?:puree|pureed|mash|mashed)\b/i;
  const SOUR = /pickle|\bdill|relish|salsa|\bjam\b|jelly|kraut|chutney|vinegar/i;
  const LOW_ACID = new Set('bean corn beet carrot pumpkin squash potato pea okra pepper greens spinach asparagus broccoli mushroom zucchini onion garlic cabbage cauliflower turnip celery eggplant chard kale parsnip leek rutabaga lentil artichoke'.split(' '));
  const SAME = { jalapeno: 'pepper', jalapeño: 'pepper', habanero: 'pepper', chile: 'pepper', pasta: 'spaghetti', butternut: 'squash', acorn: 'squash', kraut: 'sauerkraut', cuke: 'cucumber', dilled: 'dill', dilly: 'dill', pickled: 'pickle',
    blackberry: 'berry', raspberry: 'berry', blueberry: 'berry', boysenberry: 'berry', gooseberry: 'berry', yam: 'potato' };
  const PLAIN = new Set('pickle dill salsa sauce whole half halve halved slice sliced cube cubed dice diced can canned home homemade hot mild medium chunky spicy raw sweet style fresh quick with without and no in of or the my our family garden water liquid pectin jam jelly butter relish white green red yellow winter pack kernel jar added fermented cream creamed shelled crushed meat pint quart batch'.split(' '));
  const wordsOf = (t) => (t.toLowerCase().match(/\p{L}+/gu) || []).map((w) => (w === 'greens' ? w : w.replace(/ies$/, 'y').replace(/(o|ch|sh)es$/, '$1').replace(/([^s])s$/, '$1'))).map((w) => (Object.hasOwn(SAME, w) ? SAME[w] : w));

  /* True when the food is something the chosen recipe was not tested for. */
  function wrongFood(words, r) {
    const food = words.replace(/\b(?:without|no) meat\b|\bmeatless\b/gi, ' ');
    const about = `${r.name} ${r.crop}`;
    const mine = wordsOf(food);
    const theirs = new Set(wordsOf(about));
    if (/jam/i.test(r.name) && theirs.has('berry')) theirs.add('strawberry');
    // Onion, garlic and peppers are part of pickle and salsa recipes. Anywhere else an extra vegetable changes the time.
    const mixed = /pickle|dill|relish|salsa|kraut/i.test(r.name) ? ['onion', 'garlic', 'pepper'] : [];
    const own = mine.filter((w) => !PLAIN.has(w) && (!mixed.includes(w) || theirs.has(w)));
    if (!(own.length ? own : mine).some((w) => theirs.has(w))) return true;
    if (MEAT.test(food) || DISH.test(food) || MASHED.test(food)) return true;
    if (mine.some((w) => LOW_ACID.has(w) && !theirs.has(w) && !mixed.includes(w))) return true;
    // Foods that share a name but need very different times.
    if (theirs.has('bean') && /\b(?:dry|dried|kidney|pinto|black|navy|lima|baked|butter ?beans?|northern|cannellini|fava|soy|refried|garbanzo|shell)/i.test(food)) return true;
    if (theirs.has('pea') && /\b(?:black|snow|snap|split|chick|field|dry|dried)/i.test(food)) return true;
    if (theirs.has('corn') && /cream/i.test(food) !== /cream/i.test(r.name)) return /cream/i.test(food);
    if (theirs.has('potato') && /\b(?:sweet|yams?)\b/i.test(food)) return true;
    return theirs.has('squash') && /\b(?:summer|yellow|crookneck|pattypan|spaghetti)\b/i.test(food);
  }

  /* What is wrong with a batch, or nothing. Any warning on canned food means the jars don't belong on a shelf. */
  function warning(method, food, recipe) {
    if (/\bin (?:olive )?oil\b|\bpesto\b/i.test(food) && ['bath', 'pressure', 'ferment', 'herb', 'dry'].includes(method)) {
      return 'Garlic and fresh herbs kept in oil at room temperature can cause botulism. Keep this in the refrigerator for no more than 4 days, or freeze it.';
    }
    if (!WAYS[method].canning || !food.trim()) return '';
    const words = wordsOf(food);
    if (/pumpkin|squash|butternut|acorn|sweet potato|\byams?\b/i.test(food) && /\b(?:puree|pureed|butter|mash|mashed)\b/i.test(food)) return 'There is no safe tested way to can mashed or pureed pumpkin, squash or sweet potato. Freeze it instead.';
    if (method === 'bath' && (!has(RECIPES, recipe) || !RECIPES[recipe].bath) && (MEAT.test(food) || (!SOUR.test(food) && (DISH.test(food) || words.some((w) => LOW_ACID.has(w)))))) {
      return 'Plain vegetables, meat and soup are not safe from a water bath canner. They can cause botulism. They need a pressure canner and a tested recipe.';
    }
    if (recipe === OTHER) return '';
    if (!recipe) return 'No tested recipe is chosen. Don’t keep these jars on a shelf. Food canned without one can cause botulism. If you followed a tested recipe that isn’t in this app, choose “Another tested recipe”.';
    return wrongFood(food, RECIPES[recipe]) ? 'This food doesn’t match the recipe you chose, and its times are not safe for a different food. If it is the same food, use its plain name, like “tomatoes”.' : '';
  }
  const unsafe = (b) => Boolean(WAYS[b.method].canning && warning(b.method, b.food, b.recipe));

  const showForm = open(async (old, previous) => {
    const doc = await load();
    const saved = Boolean(old?.id);
    const thisYear = today().slice(0, 5);
    const method = choose(Object.entries(WAYS).map(([key, w]) => [key, w.name]), old?.method || 'bath');
    const food = textBox(old?.food, { required: true, maxLength: 80, placeholder: 'Crushed tomatoes' });
    const seed = choose([['', 'None'], ...[...seeds].sort((a, b) => a.name.localeCompare(b.name)).map((s) => [s.id, s.name])], seeds.some((s) => s.id === old?.seedId) ? old.seedId : '');
    const date = textBox(old?.date || today(), { type: 'date', required: true, max: today() });
    const batch = textBox(saved ? old.number : doc.batches.filter((b) => b.date.startsWith(thisYear)).length + 1, { maxLength: 20 });
    const amount = amountBox(old?.amount);
    const unit = choose(same(PUT_IN), old?.unit || PUT_IN[0]);
    const out = amountBox(old?.out);
    const outUnit = choose(same(KEPT_IN), old?.outUnit || KEPT_IN[0]);
    const equipment = textBox(saved ? old.equipment : WAYS[method.value].gear, { maxLength: 80 });
    const feet = wholeBox((saved ? old.feet : doc.feet) ?? '', { max: '20000' });
    const recipe = choose([], '');
    const useBy = textBox(old?.useBy, { type: 'date' });
    const place = textBox(old?.place, { placeholder: 'Basement shelf 2' });
    const notes = notesBox(old?.notes ?? '', 'What you would do again');
    const problem = notesBox(old?.problem ?? '', 'Liquid came out of two jars');
    const high = field('Elevation used, in feet', feet);
    const safe = h('div', { role: 'status' });
    let ownDate = saved; // a date or equipment you typed is never replaced
    let ownGear = saved;

    const fillRecipes = (want) => {
      const rows = Object.entries(RECIPES).filter(([, r]) => waysOf(r).includes(method.value));
      fill(recipe, [['', rows.length ? 'None chosen' : 'None listed for this way'], ...rows.map(([key, r]) => [key, r.name]),
        ...(WAYS[method.value].canning ? [[OTHER, 'Another tested recipe (USDA, Ball or extension)']] : [])], rows.some(([key]) => key === want) || (want === OTHER && WAYS[method.value].canning) ? want : '');
    };
    // No date for jars that aren't safe to keep. Frozen meat is at its best for less time than vegetables.
    const fillDate = () => {
      const keep = method.value === 'freeze' && MEAT.test(food.value) ? 3 : WAYS[method.value].keep;
      if (warning(method.value, food.value, recipe.value)) useBy.value = '';
      else if (!ownDate) useBy.value = keep && date.value ? monthsAfter(date.value, keep) : '';
    };
    const drawSafe = () => {
      const r = RECIPES[recipe.value];
      const canning = WAYS[method.value].canning;
      const alarm = warning(method.value, food.value, recipe.value);
      high.hidden = !canning;
      place.placeholder = { freeze: 'Freezer', ferment: 'Refrigerator' }[method.value] || 'Basement shelf 2';
      fillDate();
      safe.replaceChildren(...[
        alarm && h('p', { className: 'notice' }, alarm),
        r && h('p', {}, link('Open the tested recipe', r.url)),
        r && canning && !alarm && h('details', {}, h('summary', {}, 'Tested times'), timesFor(r, filled(feet), method.value)),
      ].filter(Boolean));
    };
    method.addEventListener('change', () => { fillRecipes(recipe.value); fillDate(); if (!ownGear) equipment.value = WAYS[method.value].gear; drawSafe(); });
    recipe.addEventListener('change', drawSafe);
    [feet, food].forEach((el) => el.addEventListener('input', drawSafe));
    date.addEventListener('change', fillDate);
    useBy.addEventListener('input', () => { ownDate = true; });
    equipment.addEventListener('input', () => { ownGear = true; });
    fillRecipes(old?.recipe);
    fillDate();
    drawSafe();

    form(saved ? 'Edit batch' : 'Log a batch', [
      field('How', method), field('Food', food), field('Tested recipe used', recipe), high, safe,
      h('div', { className: 'row' }, field('Date', date), field('Batch number', batch)),
      h('div', { className: 'row' }, field('Amount in', amount), field('Measured in', unit)),
      h('div', { className: 'row' }, field('Amount out', out), field('Counted in', outUnit)),
      field('Equipment', equipment), field('Use by', useBy, 'A suggested date for best quality. Change it if you like.'),
      field('Where it’s kept', place), field('Seed it came from', seed), field('Notes', notes), field('Problem', problem),
    ], async () => {
      if (!food.value.trim()) { toast('Say what food it is first.'); return false; }
      if (useBy.value && useBy.value < date.value) { toast('The use-by date is before the day you made it.'); return false; }
      const entry = { method: method.value, food: food.value.trim(), seedId: seed.value, date: date.value, number: batch.value.trim(), amount: Number(amount.value), unit: unit.value,
        out: Number(out.value), outUnit: outUnit.value, equipment: equipment.value.trim(), feet: WAYS[method.value].canning ? filled(feet) : null,
        recipe: recipe.value, useBy: warning(method.value, food.value, recipe.value) ? '' : useBy.value, place: place.value.trim(), notes: notes.value.trim(), problem: problem.value.trim() };
      if (saved) { await changeBatch(old.id, entry); await previous(); } else {
        const id = crypto.randomUUID();
        await change((d) => { d.batches.push({ id, ...entry }); });
        await showBatch(id, previous);
      }
      toast('Batch saved.');
      return true;
    }, previous);
  });

  const showBatch = open(async (id, previous) => {
    const b = (await load()).batches.find((x) => x.id === id);
    if (!b) { previous(); return; }
    const w = WAYS[b.method];
    const r = RECIPES[b.recipe];
    const again = () => showBatch(id, previous);
    const alarm = warning(b.method, b.food, b.recipe);
    const keep = async (entry, words) => { try { await changeBatch(id, entry); await again(); toast(words); } catch (err) { fail('That was not saved. Try again.')(err); } };
    openSheet(title(b), [
      alarm && h('p', { className: 'notice' }, alarm),
      w.canning && h('h3', {}, 'Seals'),
      w.canning && h('p', {}, b.sealed === null ? 'Not checked yet. Wait 12 to 24 hours after canning, then check every lid.' : `${b.sealed} sealed, ${b.unsealed ?? 0} not sealed.`),
      w.canning && button(b.sealed === null ? 'Check the seals' : 'Change the seal count', b.sealed === null ? 'wide' : 'second wide', () => showSeals(b, again)),
      b.method === 'ferment' && h('h3', {}, 'Fermenting'),
      b.method === 'ferment' && h('p', {}, b.finished ? 'Finished.' : `${b.looked ? `Last looked at ${longDay(b.looked)}.` : 'Not looked at yet.'} Look several times a week and take off any scum. If a sealed bag of salt water holds cabbage down, leave it shut until the bubbling stops. Throw it out if it turns slimy or smells bad.`),
      b.method === 'ferment' && !b.finished && button('I looked at it today', 'wide', () => keep({ looked: today() }, 'Noted.')),
      b.method === 'ferment' && button(b.finished ? 'It’s still fermenting' : 'It’s finished', 'second wide', () => keep({ finished: !b.finished }, 'Saved.')),
      h('h3', {}, 'Pantry'), pantryPart(b, again),
      h('h3', {}, 'Details'),
      facts([['How', w.name], ['Date', longDay(b.date)], ['Amount in', b.amount && many(b.amount, b.unit)], ['Amount out', b.out && many(b.out, b.outUnit)], ['Use by', !alarm && b.useBy && longDay(b.useBy)], ['Kept in', b.place],
        ['Equipment', b.equipment], ['Elevation used', b.feet !== null && feetText(b.feet)], ['Recipe', r ? link(r.name, r.url) : b.recipe === OTHER && 'Another tested recipe'], ['Notes', b.notes], ['Problem', b.problem]]),
      b.problem && w.canning && h('p', { className: 'notice' }, 'If you aren’t sure a jar is safe, don’t taste it. ', link('How to handle spoiled jars', `${INFO}identifying-and-handling-spoiled-canned-food/`)),
      button('Edit batch', 'second wide', () => showForm(b, again)),
      !alarm && button('Jar labels', 'second wide', () => showLabels(b, again)),
      button('Delete batch', 'plain red wide', async () => {
        if (!(await ask(`Delete ${title(b)}?`, 'This removes the batch record. Anything in the pantry stays there. It can’t be undone.', 'Delete batch'))) return;
        try { await change((d) => { d.batches = d.batches.filter((x) => x.id !== id); }); previous(); toast('Batch deleted.'); } catch (err) { fail('The batch was not deleted. Try again.')(err); }
      }),
    ], back(previous));
  });

  /* The kitchen keeps its own record, so it is asked to add the item. Only sealed jars go on the shelf. */
  function pantryPart(b, again) {
    const jars = WAYS[b.method].canning;
    if (unsafe(b)) return h('p', { className: 'notice' }, `${b.pantry ? 'Take these jars out of the pantry. ' : ''}Don’t put these jars on the shelf, and don’t taste them. They were not canned a tested way. `, link('How to handle unsafe jars', `${INFO}identifying-and-handling-spoiled-canned-food/`));
    if (warning(b.method, b.food, b.recipe)) return h('p', {}, 'This needs the refrigerator or freezer, so it isn’t added to the pantry.');
    if (b.pantry) return h('p', {}, 'Added to the pantry.');
    if (jars && b.sealed === null) return h('p', {}, 'Check the seals first. Only sealed jars go in the pantry.');
    if (b.method === 'ferment' && !b.finished) return h('p', {}, 'Mark it finished first, then you can add it.');
    const amount = jars ? b.sealed : b.out;
    if (!amount) return h('p', {}, jars ? 'No sealed jars to add.' : 'Edit the batch and fill in the amount out, then you can add it.');
    const unit = jars && !JARS.includes(b.outUnit) ? 'jars' : b.outUnit;
    const add = button(`Add ${many(amount, unit)} to the pantry`, 'wide', async () => {
      if (typeof Kitchen === 'undefined' || !Kitchen.addItem) { toast('This version can’t add it for you. Open Kitchen, then Pantry, and add it there.'); return; }
      add.disabled = true;
      try {
        await Kitchen.addItem({ name: b.food, how: WAYS[b.method].how, amount, unit, date: b.date, useBy: b.useBy, place: b.place, batch: b.number, seedId: b.seedId });
        await changeBatch(b.id, { pantry: true });
        await again();
        toast('Added to the pantry.');
      } catch (err) { add.disabled = false; fail('It may not have been added. Look in the pantry before you try again.')(err); }
    });
    return add;
  }

  function showSeals(b, previous) {
    const counted = JARS.includes(b.outUnit) && Number.isInteger(b.out) && b.out > 0;
    const sealed = wholeBox(b.sealed ?? '', { required: true, max: '9999' });
    const unsealed = wholeBox(b.unsealed ?? '', { max: '9999' });
    if (counted) sealed.addEventListener('input', () => { if (sealed.value !== '') unsealed.value = String(Math.max(0, b.out - Number(sealed.value))); });
    form('Check the seals', [
      h('p', {}, 'Wait until the jars have cooled for 12 to 24 hours. Take off the bands, then check each lid.'),
      bullets(['Press the middle. A sealed lid doesn’t spring back.', 'Look across the top. A sealed lid dips down in the middle.', 'Tap it with a teaspoon. A sealed lid rings, unless food is touching it.']),
      h('div', { className: 'row' }, field('Sealed', sealed), field('Not sealed', unsealed)),
      counted && h('p', { className: 'hint' }, `This batch made ${many(b.out, b.outUnit)}.`),
      h('p', { className: 'notice' }, 'Found a jar that didn’t seal within 24 hours? Put it in the refrigerator and eat it within a week, or freeze it. Found one later than that? Don’t taste it. Wear gloves, don’t pour it out, and read how to throw it away safely. If you freeze it, leave 1 inch of space at the top first.'),
      h('p', {}, link('How to throw away a bad jar', `${INFO}identifying-and-handling-spoiled-canned-food/`)),
      from('Testing seals and storing jars', `${INFO}storing-home-canned-foods/`),
    ], async () => {
      if (counted && Number(sealed.value) + Number(unsealed.value) > b.out) { toast(`That is more than the ${many(b.out, b.outUnit)} in this batch.`); return false; }
      await changeBatch(b.id, { sealed: Number(sealed.value), unsealed: Number(unsealed.value) });
      await previous();
      toast('Seals saved.');
      return true;
    }, previous);
  }

  /* ---------- Printing ---------- */
  const table = (heads, rows) => h('table', { className: 'log' }, heads && h('thead', {}, h('tr', {}, heads.map((x) => h('th', {}, x)))),
    h('tbody', {}, rows.map((r) => h('tr', {}, r.map((x) => h('td', {}, x))))));

  function logPage(year, batches) {
    const rows = [...batches].reverse().map((b) => [title(b), longDay(b.date), WAYS[b.method].name, b.amount ? many(b.amount, b.unit) : '', b.out ? many(b.out, b.outUnit) : '',
      b.sealed === null ? '' : `${b.sealed} yes, ${b.unsealed ?? 0} no`, [b.notes, b.problem].filter(Boolean).join(' ')]);
    while (rows.length < 18) rows.push(Array(7).fill('')); // room to write by hand
    return h('section', {}, h('h1', {}, 'Batch log'), h('p', { className: 'year' }, String(year)), table(['Food', 'Date', 'How', 'In', 'Out', 'Sealed', 'Notes'], rows));
  }

  function labelPage(b, copies) {
    const label = () => [h('strong', {}, b.food), `Made ${longDay(b.date)}`, b.number && `Batch ${b.number}`, b.useBy && `Use by ${longDay(b.useBy)}`].filter(Boolean).map((x) => h('div', {}, x));
    const rows = Array.from({ length: Math.ceil(copies / 3) }, (_, i) => [0, 1, 2].map((n) => (i * 3 + n < copies ? label() : '')));
    return h('section', {}, h('h1', {}, 'Jar labels'), table(null, rows));
  }

  function showLabels(b, previous) {
    const limit = (n) => Math.min(99, Math.max(1, Math.round(n) || 1));
    const copies = wholeBox(limit(b.sealed || (JARS.includes(b.outUnit) && b.out) || 12), { min: '1', max: '99' });
    openSheet('Jar labels', [
      h('p', {}, 'Prints three across with lines to cut along. Stick them on with tape.'),
      facts([['Name', b.food], ['Made', longDay(b.date)], ['Batch', b.number || 'None'], ['Use by', b.useBy ? longDay(b.useBy) : 'None']]),
      field('How many labels', copies),
      Library.printButton('Print labels', () => [labelPage(b, limit(Number(copies.value)))]),
    ], back(previous));
  }

  /* Every batch made in one year, oldest first, for the year report. */
  const batches = async (year) => (await load()).batches.filter((b) => b.date.startsWith(`${year}-`)).sort((a, b) => a.date.localeCompare(b.date));

  return { show, clean, due, batches, warning, recipes: () => Object.entries(RECIPES).map(([key, r]) => ({ key, name: r.name, ways: waysOf(r) })) };
})();
