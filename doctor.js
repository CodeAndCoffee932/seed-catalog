/* Garden doctor: answer a few questions, compare the likely problems, and keep a
   record of what was tried. It can't tell anything from a photo and never says it is sure.
   Saved as one record: { id: 'doctor', cases }. */
const Doctor = (() => {
  const ID = 'doctor';
  const UMD = 'https://extension.umd.edu/resource/';
  const PSU = 'https://extension.psu.edu/';
  const HOTLINE = `${PSU}programs/master-gardener/outreach/garden-hotline`;
  const CLINIC = 'https://plantpath.psu.edu/about/facilities/plant-disease-clinic';
  const CHECK_AFTER = 7; // days before an open case asks for another look
  const BIGGEST = 400000; // letters in a saved photo, about 300 KB

  const CROPS = {
    Tomato: 'Tomatoes', Pepper: 'Peppers', Eggplant: 'Eggplant', Potato: 'Potatoes', Cucumber: 'Cucumbers', Squash: 'Squash and zucchini',
    Pumpkin: 'Pumpkins', Melon: 'Melons', Watermelon: 'Watermelon', Bean: 'Beans', Pea: 'Peas', Broccoli: 'Broccoli', Cabbage: 'Cabbage and its relatives',
    Kale: 'Kale', Corn: 'Corn', Onion: 'Onions', Garlic: 'Garlic, leeks and chives', Carrot: 'Carrots', Beet: 'Beets', Radish: 'Radishes',
    Lettuce: 'Lettuce', Spinach: 'Spinach', Chard: 'Swiss chard', Okra: 'Okra', Basil: 'Basil', Herb: 'Other herbs', Strawberry: 'Strawberries',
    Sunflower: 'Sunflowers', Flower: 'Flowers', Seedling: 'Young seedlings, any plant', Any: 'Something else, or not sure',
  };
  /* Seeds kept as Herb or Other are told apart by name. */
  const NAMES = [[/\bbasil\b/i, 'Basil'], [/\bstrawberr/i, 'Strawberry'], [/\bsweet ?potato/i, 'Any'], [/\bpotato/i, 'Potato'], [/\b(?:garlic|leeks?|chives?)\b/i, 'Garlic'],
    [/\b(?:shallots?|scallions?)\b/i, 'Onion'], [/\bchard\b/i, 'Chard'], [/\b(?:cauliflower|brussels?|collards?|turnips?|kohlrabi|arugula|bok choy|pak choi)\b/i, 'Cabbage']];
  const cropOf = (seed) => {
    if (seed.type !== 'Herb' && seed.type !== 'Other') return CROPS[seed.type] ? seed.type : 'Any';
    return NAMES.find(([is]) => is.test(seed.name))?.[1] || (seed.type === 'Herb' ? 'Herb' : 'Any');
  };

  /* ---------- What you can see ---------- */
  const PARTS = { leaf: 'Leaves', stem: 'Stems', fruit: 'Flowers, fruit, pods or ears', root: 'Roots and bulbs', whole: 'Whole plant', young: 'Seedlings',
    bug: 'Insects', animal: 'Animal damage', weed: 'Weeds', sky: 'Weather lately' };
  /* key: [which parts show it, the words] */
  const SIGNS = {
    brown: ['leaf', 'Brown or dark spots'], rings: ['leaf', 'Spots with rings, like a target'], gray: ['leaf', 'Small gray or tan spots with dark edges'],
    block: ['leaf', 'Blocky spots with straight edges'], soggy: ['leaf', 'Dark spots that look wet'], yellow: ['leaf', 'Yellow leaves'],
    low: ['leaf', 'It started on the lowest leaves'], veins: ['leaf', 'Yellow, but the veins are still green'], mosaic: ['leaf', 'Blotchy light and dark green pattern'],
    powder: ['leaf', 'White powder on top'], fuzz: ['leaf', 'Fuzzy mold underneath'], bleach: ['leaf', 'White or bleached patches'], dots: ['leaf', 'Many tiny pale dots'],
    silver: ['leaf', 'Silvery streaks'], trail: ['leaf', 'Pale squiggles or blotches inside the leaf'], row: ['leaf', 'White dots in a straight row'],
    shot: ['leaf', 'Lots of tiny round holes'], holes: ['leaf', 'Large or ragged holes'], lace: ['leaf', 'Lacy, with only the veins left'],
    gone: ['leaf', 'Whole leaves are gone'], curl: ['leaf', 'Curled or rolled'], twist: ['leaf', 'New leaves are twisted or narrow'], edges: ['leaf', 'Brown, crispy edges or tips'],
    purple: ['leaf', 'Purple color'], sticky: ['leaf', 'Sticky or shiny'], web: ['leaf', 'Fine webbing'],
    crumbs: ['stem', 'A hole, or crumbs like sawdust'], sore: ['stem', 'Dark marks on the stem'], streak: ['stem', 'Brown inside when cut open'],
    strings: ['stem', 'Cut ends make sticky strings'], threads: ['stem', 'White threads at the soil line'], cut: ['stem young', 'Cut off at the ground'],
    stalk: ['stem', 'A tall flower stalk came up early'],
    end: ['fruit', 'Dark, sunken patch on the bottom end'], blister: ['fruit', 'Pale patch on the sunny side'], crack: ['fruit', 'Cracks or splits'],
    lumpy: ['fruit', 'Lumpy, small or misshapen'], sunk: ['fruit', 'Round, sunken spots'], rough: ['fruit', 'Small raised, rough spots'], shiny: ['fruit', 'Large dark, shiny areas'],
    cloud: ['fruit', 'White or yellow cloudy spots'], worm: ['fruit', 'Holes, or a caterpillar inside'], bite: ['fruit', 'Bites or chunks missing'],
    drop: ['fruit', 'Flowers or tiny fruit fall off'], mold: ['fruit', 'Gray fuzzy mold'], puffy: ['fruit', 'Puffy white or black growths'], gaps: ['fruit', 'Missing kernels'],
    black: ['fruit', 'Flowers with black centers'],
    club: ['root', 'Thick, swollen roots'], knots: ['root', 'Small knots that don’t rub off'], scabby: ['root', 'Rough, corky patches'], tunnel: ['root', 'Small holes or tunnels'],
    maggot: ['root young', 'Small white worms in the seed, root or bulb'], fork: ['root', 'Forked, bent or stubby'], white: ['root', 'White fuzz or tiny black dots on the bulb'],
    hot: ['whole', 'Droops in the heat, better by evening'], wilt: ['whole', 'Wilts and stays down'], fast: ['whole', 'Wilted quickly, over a few days'],
    side: ['whole', 'One side or one branch went first'], small: ['whole', 'Small and not growing'], many: ['whole', 'Different kinds of plants have it too'],
    flop: ['young', 'Fell over at the soil line'], none: ['young', 'Seeds never came up'], leggy: ['young', 'Tall, thin and floppy'], burnt: ['young', 'Leaves turned white or tan after going outside'],
    clump: ['bug', 'Clusters of tiny soft bugs'], jump: ['bug', 'Tiny dark beetles that jump'], stripe: ['bug', 'Yellow beetles with black stripes'],
    spots: ['bug', 'Yellow, orange or red beetles with black spots'], copper: ['bug', 'Shiny green and copper beetles'], green: ['bug', 'Green caterpillars'],
    horn: ['bug', 'Very large caterpillar with a horn'], curled: ['bug', 'Caterpillar in the soil that curls up'], shield: ['bug', 'Shield-shaped bugs'],
    bright: ['bug', 'Black bugs with bright red or yellow marks'], flat: ['bug', 'Flat gray or brown bugs'], flies: ['bug', 'Tiny white insects that fly up'],
    slime: ['bug', 'Slugs, or silver slime trails'], eggs: ['bug', 'Clusters of yellow, orange or bronze eggs'], hop: ['bug', 'Tiny pale green bugs that hop or fly off'],
    inside: ['bug', 'Small brown beetles in ripe berries'], lined: ['bug', 'Yellow-green bug with four black lines'], banded: ['bug', 'Striped caterpillar on parsley, dill or fennel'],
    hover: ['bug', 'Looks like a small bee and hovers'], gator: ['bug', 'Small crawler shaped like an alligator'], clear: ['bug', 'Thin green insect with see-through wings'],
    rice: ['bug', 'White cocoons like rice on a caterpillar'], mummy: ['bug', 'Puffy tan or black aphids that don’t move'], runner: ['bug', 'Dark beetle running on the soil'],
    eight: ['bug', 'Spiders'], pray: ['bug', 'Long insect with folded front legs'], bee: ['bug', 'Fuzzy bees on the flowers'], wasp: ['bug', 'Wasps hunting on the plants'],
    torn: ['animal', 'Torn, jagged ends, some high up'], clipped: ['animal', 'Neatly clipped, low down'], den: ['animal', 'A large hole with a mound of soil'],
    husk: ['animal', 'Husks pulled back, stalks knocked over'], paths: ['animal', 'Narrow paths or tunnels at ground level'], peck: ['animal', 'Pecked or missing ripe fruit'],
    wet: ['sky', 'Rainy, or leaves stay wet'], heat: ['sky', 'Hot'], dry: ['sky', 'Dry'], cool: ['sky', 'Cool'], frost: ['sky', 'Frost or near freezing'],
    grass: ['weed', 'Looks like grass'], three: ['weed', 'Three-sided stem'], mat: ['weed', 'Flat mat on the ground'], tall: ['weed', 'Tall and upright'], vine: ['weed', 'Climbing vine'],
    juicy: ['weed', 'Thick, juicy leaves'], pale: ['weed', 'White flowers'], gold: ['weed', 'Yellow flowers'], milk: ['weed', 'Milky sap when broken'], velvet: ['weed', 'Soft, velvety leaves'],
    dusty: ['weed', 'White dusty look on new leaves'], early: ['weed', 'Green in winter or early spring'], hairy: ['weed', 'Hairy, toothed leaves'],
    leaflets: ['weed', 'Leaves in groups of three'], umbrella: ['weed', 'Flowers shaped like umbrellas'],
  };

  /* ---------- The guide ----------
     Every entry was written in January 2027 from the page in `from`, which was opened
     and read. Most are University of Maryland Extension, just across the state line from
     south-central Pennsylvania; others are Penn State and Iowa State Extension.
     Also read, for tomatoes and the vegetable garden as a whole:
       https://extension.psu.edu/tomato-diseases-and-disorders-in-the-home-garden
       https://extension.psu.edu/diagnosing-common-problems-in-the-vegetable-garden
     months = when to watch. Where the page gives months, those are used. Where it gives
     weather or a growth stage, the months are worked out from that. Empty means the page gives neither.
     spray = the kind of active ingredient only. Never add amounts. */
  const span = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const KINDS = { pest: 'Insect or other pest', disease: 'Disease', care: 'Weather, water or soil', animal: 'Animal', helper: 'Helpful', weed: 'Weed' };
  const SQUASHES = 'Cucumber Squash Pumpkin Melon Watermelon';
  const CABBAGES = 'Broccoli Cabbage Kale Radish';
  const LEAFY = 'Lettuce Spinach Chard';
  const list = (text) => text.split(' ');

  const PROBLEMS = [
    /* Tomatoes, peppers, eggplant and potatoes */
    { id: 'early-blight', name: 'Early blight', kind: 'disease', crops: 'Tomato Eggplant', signs: 'brown rings yellow low sore wet', months: span(6, 9), when: 'Starts when rain splashes soil onto low leaves, then builds through summer.',
      see: 'Brown spots on the oldest, lowest leaves. They grow rings like a target, often with yellow around them. Stems and fruit can get dark marks.',
      tell: 'Septoria spots stay small and have gray centers. Late blight makes big wet-looking patches with white mold underneath.',
      steps: ['Pick off the spotted leaves and take them out of the garden.', 'Water at the base and keep the leaves dry.', 'Cover the soil with mulch so rain can’t splash it up.'], spray: 'fixed copper, early on',
      stop: ['Give plants room so air moves through.', 'Take off the lowest leaves once plants are growing well.', 'Clear away all tomato plants in fall, and plant in a different bed next year.'], from: `${UMD}early-blight-tomatoes` },
    { id: 'septoria', name: 'Septoria leaf spot', kind: 'disease', crops: 'Tomato', signs: 'gray brown yellow low wet', months: span(6, 9), when: 'Usually shows when the first fruit forms, in wet weather.',
      see: 'Many small round spots with gray centers and dark edges, starting low. You may see tiny black specks in them. Leaves turn yellow and die.',
      tell: 'Early blight spots are bigger and have rings. Septoria does not spot the fruit.',
      steps: ['Pick off the spotted leaves.', 'Water at the base and keep the leaves dry.', 'Mulch the soil.'], spray: 'fixed copper, early on',
      stop: ['Space plants well.', 'Take off the lowest leaves once fruit starts.', 'Remove every bit of the plants in fall.'], from: `${UMD}septoria-leaf-spot-tomatoes` },
    { id: 'late-blight', name: 'Late blight', kind: 'disease', crops: 'Tomato Potato', signs: 'soggy brown fuzz sore shiny fast wet cool', months: span(6, 9), when: 'Any time in the growing season when it is cool and wet. It does not come every year.',
      see: 'Dark, wet-looking patches on leaves and stems that grow fast. White fuzz may show under the leaves. Tomatoes get large shiny brown or olive areas. Plants can die quickly.',
      tell: 'Early blight and Septoria start as small spots on the lowest leaves and move slowly.',
      steps: ['Pull the whole plant. It can’t be cured, and it spreads to other gardens on the wind.', 'Seal plants in a plastic bag, leave it in the sun for a week, then put it in the trash. Don’t compost them.', 'Eat potatoes from sick plants right away. They won’t store.'],
      stop: ['Choose resistant kinds.', 'Plant certified seed potatoes, never ones from the store.', 'Dig up every leftover potato in fall.'],
      help: 'Ask as soon as you suspect it. It moves fast, and neighbors need to know.', from: `${UMD}late-blight-tomato-and-potato` },
    { id: 'tomato-bacteria', name: 'Bacterial spot or speck', kind: 'disease', crops: 'Tomato', signs: 'brown soggy yellow rough wet', months: span(6, 9), when: 'Warm, wet weather. Hot, dry weather slows it.',
      see: 'Very small dark spots on leaves, sometimes with yellow around them. Fruit gets tiny specks or raised, scabby spots.',
      tell: 'Early blight spots grow larger and have rings. Septoria does not mark the fruit.',
      steps: ['Take out badly spotted plants and leaves.', 'Stay out of the plants while they are wet.', 'Water at the base.'], spray: 'copper, when spots first show',
      stop: ['Buy clean seed and healthy plants.', 'Mulch, and don’t crowd plants.', 'Clear away the old plants in fall.'], from: `${UMD}bacterial-diseases-tomato` },
    { id: 'pepper-spot', name: 'Bacterial leaf spot on peppers', kind: 'disease', crops: 'Pepper', signs: 'brown gray soggy yellow rough low wet', months: span(6, 9), when: 'Warm, humid weather.',
      see: 'Small bumps under older leaves and wet-looking spots on top. Spots turn tan with dark edges, then leaves drop. Fruit may get small rough spots.',
      tell: 'Sunscald makes one large pale patch on the fruit. This makes many small rough spots.',
      steps: ['Take off badly spotted parts.', 'Water at the base.', 'Peppers with rough spots are still good to eat.'], spray: 'fixed copper',
      stop: ['Choose resistant kinds and clean seed.', 'Mulch deeply.', 'Move peppers to another bed next year.'], from: `${UMD}bacterial-leaf-spot-peppers` },
    { id: 'fusarium', name: 'Fusarium wilt', kind: 'disease', crops: 'Tomato', signs: 'yellow low side hot wilt streak', months: [7, 8, 9], when: 'First shows when fruit begins to ripen.',
      see: 'Low leaves turn yellow, sometimes on just one side. Then branches wilt, with some recovery at night.',
      tell: 'Cut a stem the long way. Brown just under the skin points to this. A dry plant has clean stems and perks up after water.',
      steps: ['Pull the plant and throw it away. There is no cure.', 'Clean pots and tools before using them again.'],
      stop: ['Buy tomatoes marked as resistant to Fusarium.', 'Grow tomatoes in another bed or in pots with fresh mix. It lives in soil for many years.'], from: `${UMD}fusarium-wilt-tomatoes-home-garden` },
    { id: 'southern-blight', name: 'Southern blight', kind: 'disease', crops: 'Tomato Pepper Herb', signs: 'wilt fast sore threads heat', months: [7, 8], when: 'Only in the hottest part of summer.',
      see: 'A stem or the whole plant collapses. At the soil line the stem is dark brown with white threads on it.',
      tell: 'Other wilts don’t leave white threads at the soil line.',
      steps: ['Pull the plant, and take the white threads and the mulch around it too.', 'Put it all in the trash, not the compost.'],
      stop: ['Add compost each year.', 'Test the soil. The guide suggests keeping the pH above 6.5.'], from: `${UMD}southern-blight-vegetables` },
    { id: 'phytophthora', name: 'Phytophthora blight', kind: 'disease', crops: `Pepper Tomato Eggplant ${SQUASHES}`, signs: 'wilt fast sore soggy wet heat', months: span(6, 9), when: 'Warm, wet weather, mostly where water stands.',
      see: 'Plants wilt and the lower stem turns dark. Leaves may have wet-looking spots, and roots rot.',
      tell: 'A dry plant perks up after water. Fusarium browns the inside of the stem but not the outside.',
      steps: ['Pull sick plants and throw them away.', 'Don’t add more water to soggy soil.'],
      stop: ['Plant in raised beds or on ridges.', 'Water at the base.', 'Use a different bed next year. It lasts a long time in soil.'], from: `${UMD}phytophthora-vegetables` },
    { id: 'end-rot', name: 'Blossom end rot', kind: 'care', crops: 'Tomato Pepper Eggplant Squash Pumpkin Watermelon', signs: 'end dry', months: [6, 7, 8], when: 'Most often on the first fruit, when water has been uneven.',
      see: 'A dark patch on the bottom of the fruit that grows, sinks and turns leathery.',
      tell: 'It is always on the end away from the stem. Anthracnose makes round spots anywhere. Cherry tomatoes rarely get it.',
      steps: ['Pick off the damaged fruit.', 'Water deeply at least once a week when it doesn’t rain.', 'Mulch to keep the soil evenly damp.'],
      stop: ['Don’t overdo nitrogen fertilizer.', 'Test the soil. Low calcium or very acid soil can cause it.'], help: 'If it goes on after steady watering, get a soil test.', from: `${UMD}blossom-end-rot-vegetables` },
    { id: 'catfacing', name: 'Catfacing', kind: 'care', crops: 'Tomato', signs: 'lumpy crack cool', months: [6, 7], when: 'On the first tomatoes, after a cool spring.',
      see: 'Large tomatoes that are lumpy, with deep folds, holes and scars on the bottom.',
      tell: 'Cracks that start at the stem end are from uneven water, not cold.',
      steps: ['Pick off the worst ones so the plant can feed better fruit.', 'Later fruit is usually fine.'],
      stop: ['Wait one to two weeks after the last frost to plant tomatoes outside.'], help: 'Not needed unless later fruit is misshapen too.', from: `${UMD}catfacing-tomatoes` },
    { id: 'cracking', name: 'Cracked or split fruit', kind: 'care', crops: 'Tomato Pepper Eggplant Cucumber Melon Cabbage', signs: 'crack wet', months: [7, 8, 9], when: 'After heavy rain or dew on ripening fruit.',
      see: 'Cracks that circle the stem or run down the side. Cabbage heads split open.',
      tell: 'Catfacing makes folds and scars on the bottom of the first tomatoes.',
      steps: ['Pick nearly ripe fruit before a big rain.', 'Use cracked fruit soon.'],
      stop: ['Water deeply and on a steady schedule.', 'Mulch.', 'Large beefsteak tomatoes crack the most, so try other kinds.'], help: 'Not needed. This is from the weather.', from: `${UMD}cracking-vegetables` },
    { id: 'sunscald', name: 'Sunscald', kind: 'care', crops: 'Tomato Pepper Squash Melon Watermelon', signs: 'blister heat', months: [6, 7, 8, 9], when: 'Hot, sunny weather, mostly after leaves have been lost.',
      see: 'A large pale, blistered patch on the side of the fruit that faces the sun.',
      tell: 'Blossom end rot is dark and on the bottom. Sunscald is pale and faces the sun.',
      steps: ['Pick off the damaged fruit.', 'Find out why the plant lost leaves and treat that.'],
      stop: ['Keep plants leafy. Don’t prune too much.', 'Deal with insects and leaf spots early.'], help: 'Ask if you can’t tell why the leaves are dropping.', from: `${UMD}sunscald-vegetables` },
    { id: 'no-fruit', name: 'Flowers fall off, no fruit', kind: 'care', crops: 'Tomato Pepper Eggplant Bean', signs: 'drop heat dry', months: [6, 7, 8], when: 'Spells of very hot days, warm nights or cold nights.',
      see: 'Healthy plants that bloom but drop their flowers or tiny fruit.',
      tell: 'If the plant is also spotted, chewed or wilted, look for another cause.',
      steps: ['Keep watering evenly and wait. Fruit starts again when the weather eases.', 'Pick ripe fruit often so the plant keeps going.'],
      stop: ['Go easy on nitrogen fertilizer.', 'Give peppers and tomatoes some late afternoon shade.'], help: 'Ask if there is still no fruit after the weather has been mild for a while.', from: `${UMD}poor-blossom-and-fruit-set-vegetables` },
    { id: 'leaf-roll', name: 'Tomato leaf roll', kind: 'care', crops: 'Tomato', signs: 'curl heat dry', months: [7, 8], when: 'Common in the middle of summer.',
      see: 'Lower leaves roll up along their length but stay green. The plant still grows and fruits.',
      tell: 'Weed killer damage twists the newest leaves. Roll from heat is on the lower leaves.',
      steps: ['Water deeply if the soil is dry.', 'Nothing else is needed. It does not hurt the crop.'],
      stop: ['Mulch to keep the soil damp.', 'Some kinds do it more than others.'], help: 'Ask if the newest leaves are twisted or have a blotchy pattern.', from: `${UMD}leaf-curling-vegetables` },
    { id: 'weed-killer', name: 'Weed killer damage', kind: 'care', crops: 'All', signs: 'twist curl yellow many', months: [5, 6], when: 'Mostly May and June, when lawns and fields are sprayed.',
      see: 'New leaves are twisted, curled, narrow or strappy. Often several kinds of plants show it, or only the side facing the spray.',
      tell: 'A virus usually adds a blotchy pattern. Aphids leave sticky leaves and can be seen underneath.',
      steps: ['Think back: was a lawn or field near you sprayed?', 'Replace badly twisted tomatoes if there is still time. They rarely recover.'],
      stop: ['Keep lawn weed killers well away from the garden.', 'Use mulch against weeds.', 'Ask about sprays before using hay, manure or grass clippings from someone else.'], from: `${UMD}herbicide-damage-vegetables` },
    { id: 'hornworm', name: 'Hornworms', kind: 'pest', crops: 'Tomato Pepper Eggplant Potato', signs: 'gone horn bite green', months: span(6, 9), when: 'The moths fly from May to early August, and the caterpillars follow.',
      see: 'Whole leaves gone from the top of the plant down, and large dark droppings. Look for a very big green caterpillar with a horn on its tail.',
      tell: 'Deer usually strip one side of a plant and leave no droppings on the leaves.',
      steps: ['Spray the plant with water. They move and are easier to spot.', 'Pick them off and drop them in soapy water.', 'Leave any that carry white cocoons like rice. Those hold helpful wasps, and the caterpillar has stopped eating.'],
      stop: ['Turn the soil lightly in fall or spring to uncover the resting stage.'], help: 'Rarely needed. Picking them off is usually enough.', from: `${UMD}tobacco-and-tomato-hornworm-vegetables` },
    { id: 'potato-beetle', name: 'Colorado potato beetle', kind: 'pest', crops: 'Potato Eggplant Tomato Pepper', signs: 'holes gone stripe eggs', months: span(5, 8), when: 'Adults come out in late April to early May. A second round comes in summer.',
      see: 'Chewed leaves, yellow and black striped round beetles, and plump reddish grubs with black dots. Orange eggs sit in clusters under leaves.',
      tell: 'Cucumber beetles are smaller and thinner. Ladybug eggs look much the same, so find the adults before you crush eggs.',
      steps: ['Crush the eggs and pick off beetles and grubs often, starting early.', 'Mulch thickly with straw.'], spray: 'spinosad or neem, on the young grubs',
      stop: ['Cover plants with row cover.', 'Plant potatoes in a different spot each year.'], from: `${UMD}colorado-potato-beetle-vegetables` },
    { id: 'earworm', name: 'Corn earworm or tomato fruitworm', kind: 'pest', crops: 'Corn Tomato Pepper', signs: 'worm green', months: [7, 8, 9], when: 'Moths blow in from the south from May on. Late crops get the most.',
      see: 'A caterpillar eating the tip of an ear of corn, or burrowed into a tomato. Its color varies, with dark stripes.',
      tell: 'Corn borers also leave pinholes and crumbs in the stalk.',
      steps: ['Cut off the damaged tip. The rest of the ear is fine.', 'Put a rubber band around ear tips after the silk turns brown.'], spray: 'Bt, while the caterpillars are small',
      stop: ['Plant corn early.', 'Choose corn with tight husks.', 'Turn the soil in spring and fall.'], from: `${UMD}corn-earworm-vegetables` },
    { id: 'stink-bug', name: 'Stink bugs', kind: 'pest', crops: 'Tomato Pepper Bean Okra Corn', signs: 'cloud rough lumpy shield', months: span(6, 9), when: 'Summer into fall.',
      see: 'White or yellow cloudy spots on tomatoes and peppers, or warty bumps on bean and okra pods. The bugs are shaped like a shield.',
      tell: 'Cloudy spots stay small and shallow. Sunscald is one large pale patch.',
      steps: ['Crush egg clusters under leaves.', 'Knock bugs into soapy water.', 'Cut out the cloudy spot. The fruit is still good.'], spray: 'insecticidal soap or neem. It only works on young ones',
      stop: ['Clean up old plants in fall.', 'If there are many, take away thick mulch where they hide.'], from: `${UMD}stink-bugs-vegetables` },
    { id: 'flea-beetle', name: 'Flea beetles', kind: 'pest', crops: `Eggplant ${CABBAGES} Corn Tomato Potato Pepper Beet Spinach`, signs: 'shot jump dry heat', months: [4, 5, 6], when: 'They come out in late April to early May. Hot, dry springs are worst.',
      see: 'Leaves full of tiny round holes, as if hit by fine shot. Tiny dark beetles jump away when you touch the plant.',
      tell: 'Caterpillars and slugs make bigger, uneven holes.',
      steps: ['Cover young plants with row cover and seal the edges.', 'Keep plants watered. Strong plants outgrow light damage.'], spray: 'kaolin clay, neem, pyrethrum or spinosad',
      stop: ['Clear away old plants in fall.', 'Set eggplant out about two weeks after the last frost, and keep it covered until it blooms.'], from: `${UMD}flea-beetles-vegetables` },

    /* Squash family */
    { id: 'powdery-mildew', name: 'Powdery mildew', kind: 'disease', crops: `${SQUASHES} Pea Bean Okra`, signs: 'powder low heat', months: [7, 8, 9], when: 'Warm weather, usually when plants are full grown.',
      see: 'White powder on top of the older leaves, which spreads over the plant.',
      tell: 'Downy mildew makes yellow, blocky spots on top and gray mold underneath.',
      steps: ['If the plant is growing well, you can leave it. It usually comes late and mostly spoils the looks.', 'Take away the plants once they are done.'], spray: 'horticultural oil',
      stop: ['Choose resistant kinds.', 'Space plants well.', 'Clear away old plants in fall.'], from: `${UMD}powdery-mildew-vegetables` },
    { id: 'downy-mildew', name: 'Downy mildew', kind: 'disease', crops: `${SQUASHES} Spinach`, signs: 'yellow block brown fuzz fast wet', months: [7, 8, 9], when: 'Warm, wet weather.',
      see: 'Dull yellow or tan spots with straight edges, first on leaves near the middle of the plant. In wet weather there is gray or purple mold underneath.',
      tell: 'Powdery mildew is white and on top of the leaf.',
      steps: ['Pick off sick leaves. Pull plants that are badly hit.', 'Stay out of the plants while they are wet.', 'Water at the base, in the morning.'],
      stop: ['Choose resistant kinds.', 'Leave space between plants.', 'Mulch the soil.'], from: `${UMD}downy-mildew-vegetables` },
    { id: 'vine-borer', name: 'Squash vine borer', kind: 'pest', crops: 'Squash Pumpkin', signs: 'crumbs wilt fast hot', months: [5, 6, 7], when: 'Moths lay eggs from mid May to mid June. Wilting follows in early summer.',
      see: 'A vine wilts suddenly. Near the base there is a hole with wet, greenish crumbs like sawdust, and the stem feels mushy.',
      tell: 'With bacterial wilt there is no hole and no crumbs.',
      steps: ['Slit the stem the long way where you see crumbs, and take out the fat white grub.', 'Heap damp soil over the cut so new roots can grow.', 'Bag dead vines and put them in the trash.'],
      stop: ['Wrap foil around the lower stems before mid May.', 'Use row cover until the plants bloom.', 'Plant again in mid June, or grow butternut, which resists it.'], from: `${UMD}squash-vine-borer-vegetables` },
    { id: 'squash-bug', name: 'Squash bugs', kind: 'pest', crops: SQUASHES, signs: 'dots yellow brown wilt flat eggs', months: span(6, 9), when: 'Active from about June.',
      see: 'Pale dots on leaves, which turn yellow, then brown and tattered. Flat gray-brown bugs hide near the stem. Shiny bronze eggs sit in clusters.',
      tell: 'Spider mites leave fine webbing. Stink bugs are wider and shaped like a shield.',
      steps: ['Tear off the bits of leaf with eggs and destroy them.', 'Lay a board by the plants overnight. In the morning, lift it and crush the bugs.', 'Drop young bugs in soapy water.'], spray: 'insecticidal soap, neem or horticultural oil, right on the young bugs',
      stop: ['Use row cover until the plants bloom.', 'Clear away all vines in fall.'], from: `${UMD}squash-bug-vegetables` },
    { id: 'cucumber-beetle', name: 'Cucumber beetles', kind: 'pest', crops: SQUASHES, signs: 'holes stripe spots', months: span(5, 8), when: 'Most active in spring, on young plants.',
      see: 'Small yellow beetles with black stripes or spots. They chew leaves, flowers and the skin of fruit.',
      tell: 'Ladybugs are rounder and don’t chew leaves. Squash bugs are larger and gray.',
      steps: ['Cover young plants with row cover. Take it off when they bloom, so bees can get in.', 'Act early. These beetles carry bacterial wilt.'], spray: 'neem or pyrethrum',
      stop: ['Wait until about June 15 to plant, after most beetles have moved on.', 'Clean up the garden in fall.'], from: `${UMD}cucumber-beetles-spotted-or-striped-vegetables` },
    { id: 'bacterial-wilt', name: 'Bacterial wilt', kind: 'disease', crops: 'Cucumber Melon Squash', signs: 'wilt hot fast strings stripe', months: [6, 7, 8], when: 'After cucumber beetles have fed on young plants.',
      see: 'One leaf wilts, then a stem, then the whole vine. It may perk up at night at first.',
      tell: 'Cut a wilted stem, touch the ends together and pull them apart slowly. Sticky strings point to this. A hole with crumbs points to the vine borer.',
      steps: ['Pull the plant. It can’t be saved.', 'Protect the other plants from cucumber beetles.'],
      stop: ['Keep beetles off with row cover from the day plants come up until they bloom.', 'The cucumber County Fair resists it.'], from: `${UMD}bacterial-wilt-vegetables` },
    { id: 'few-bees', name: 'Poor pollination', kind: 'care', crops: SQUASHES, signs: 'lumpy drop cool wet', months: [6, 7, 8], when: 'Cool, wet weather when bees stay home, or very hot spells.',
      see: 'Little fruits shrivel and fall off, or grow twisted or thin at one end.',
      tell: 'Male flowers fall off on their own. Only female flowers have a tiny fruit behind them.',
      steps: ['Wait for better weather. New flowers open every day.', 'Take off row covers while plants bloom.'],
      stop: ['Plant flowers nearby for bees.', 'Don’t use insecticide while plants are in bloom.'], help: 'Ask if healthy plants still make no fruit in good weather.', from: `${UMD}pollination-problems-vegetables` },

    /* Beans and peas */
    { id: 'bean-beetle', name: 'Mexican bean beetle', kind: 'pest', crops: 'Bean', signs: 'lace holes spots eggs', months: [6, 7, 8], when: 'From early summer.',
      see: 'Leaves turn lacy. Underneath are fuzzy yellow grubs, yellow egg clusters, or copper beetles with 16 black spots.',
      tell: 'It looks like a ladybug, but ladybugs don’t eat leaves. Japanese beetles are shiny green.',
      steps: ['Crush eggs, grubs and beetles by hand.', 'Bag badly eaten plants and seal them.'], spray: 'spinosad, neem or pyrethrum',
      stop: ['Cover the row right after planting. Beans can stay covered until picking.', 'Pull up bean plants once you are done picking.'], from: `${UMD}mexican-bean-beetle-vegetables` },
    { id: 'leafhopper', name: 'Potato leafhopper', kind: 'pest', crops: 'Bean Potato Eggplant Cucumber', signs: 'edges curl dots yellow hop small', months: span(5, 8), when: 'First seen in late April or May. Beans are hit first, potatoes later in summer.',
      see: 'Leaf tips and edges curl, turn yellow, then brown and crisp, as if burned. Tiny pale green bugs fly off when you tap the plant.',
      tell: 'Dry soil also browns the edges, but there are no tiny bugs.',
      steps: ['Tap the plant and watch for tiny green bugs that fly off.', 'Keep weeds down.'], spray: 'insecticidal soap, horticultural oil, neem or pyrethrum',
      stop: ['Put row cover on as soon as plants come up.', 'Keep ladybugs, lacewings and spiders around.'], from: `${UMD}leafhoppers-home-gardens` },
    { id: 'bean-blight', name: 'Bacterial blight of beans and peas', kind: 'disease', crops: 'Bean Pea', signs: 'brown soggy yellow wet', months: [5, 6, 7, 8], when: 'Rainy spells. Splashing water spreads it.',
      see: 'Clear brown spots on the leaves, which can join up and turn the leaf yellow.',
      tell: 'Leafhopper damage starts at the tips and edges. Anthracnose makes dark, sunken spots on pods.',
      steps: ['Pick off spotted leaves. Pull plants that are badly hit.', 'Don’t pick or weed while leaves are wet.', 'Water at the base.'],
      stop: ['Choose resistant kinds.', 'Leave space for air.', 'Clear away the plants in fall.'], from: `${UMD}bacterial-blights-vegetables` },
    { id: 'anthracnose', name: 'Anthracnose', kind: 'disease', crops: 'Bean Tomato Pepper Eggplant Cucumber Melon Watermelon Pumpkin Pea', signs: 'sunk wet', months: [7, 8, 9], when: 'Warm, wet weather, on ripe or nearly ripe fruit.',
      see: 'Round, sunken spots on fruit or pods. They turn dark and may have salmon-colored slime in wet weather.',
      tell: 'Blossom end rot is only on the bottom end. Anthracnose can be anywhere.',
      steps: ['Pick ripe fruit right away.', 'Throw out spotted fruit.'],
      stop: ['Mulch, and keep fruit off the soil.', 'Stake tomatoes.', 'Clear away all plants in fall.'], from: `${UMD}anthracnose-disease-vegetables` },
    { id: 'japanese-beetle', name: 'Japanese beetles', kind: 'pest', crops: 'Bean Okra Corn Basil Flower Sunflower', signs: 'lace copper', months: [6, 7, 8], when: 'Mid June through August.',
      see: 'Leaves eaten to lace between the veins. Shiny green and copper beetles feed in groups.',
      tell: 'Mexican bean beetles are copper with black spots and stay under the leaf.',
      steps: ['Tap them into soapy water.', 'Don’t hang beetle traps. They bring in more beetles.', 'Don’t spray herbs.'], spray: 'neem or pyrethrum. Not on herbs',
      stop: ['Use row cover on low crops.', 'Go easy on watering the lawn in summer. They lay eggs in damp grass.'], from: `${UMD}japanese-beetles-vegetables` },

    /* Cabbage family */
    { id: 'cabbageworm', name: 'Cabbageworms', kind: 'pest', crops: CABBAGES, signs: 'holes gone green', months: span(4, 10), when: 'Spring through fall. Watch for small white butterflies.',
      see: 'Holes that grow until only the middle rib is left, and dark green droppings. Velvety green caterpillars rest along the rib.',
      tell: 'Loopers have white stripes and arch their backs as they crawl. Flea beetle holes are tiny.',
      steps: ['Pick the caterpillars off.', 'Soak picked heads in salty water. Worms float up.'], spray: 'Bt, while they are small. Spinosad or neem also work',
      stop: ['Cover plants with row cover so butterflies can’t lay eggs.', 'Clear away old plants.'], from: `${UMD}imported-cabbageworm-vegetables` },
    { id: 'looper', name: 'Cabbage looper', kind: 'pest', crops: `${CABBAGES} Lettuce Spinach`, signs: 'holes green', months: span(5, 9), when: 'Builds up from May. Likes warm weather.',
      see: 'Ragged holes in the middle of leaves and wet brown droppings. The pale green caterpillar arches into a loop as it walks.',
      tell: 'Cabbageworms are velvety and don’t loop.',
      steps: ['Pick them off.', 'Check under the leaves early in the season.'], spray: 'Bt or neem',
      stop: ['Plant early.', 'Use row cover if they come every year.'], from: `${UMD}cabbage-looper-vegetables` },
    { id: 'harlequin', name: 'Harlequin bug', kind: 'pest', crops: CABBAGES, signs: 'dots bleach brown wilt bright', months: span(5, 9), when: 'Spring through fall, two or three rounds a year.',
      see: 'White blotches where bugs have fed, then brown, wilted leaves. The bugs are black with bright red or yellow.',
      tell: 'The eggs are easy to know: tiny white barrels with black bands.',
      steps: ['Crush eggs and bugs by hand.', 'Look under the leaves, where they hide.'], spray: 'insecticidal soap or neem, on the young bugs',
      stop: ['Use row cover.', 'Clean up the garden in fall, where they spend the winter.'], from: `${UMD}harlequin-bug-vegetables` },
    { id: 'clubroot', name: 'Clubroot', kind: 'disease', crops: CABBAGES, signs: 'club yellow small hot', months: [], when: 'The guide gives no season. It is worse in acid soil.',
      see: 'Plants are small and yellow and wilt. The roots are swollen into thick clubs.',
      tell: 'Pull one up. Nothing else gives cabbage family roots this club shape.',
      steps: ['Pull sick plants, roots and all, and throw them away.', 'Test the soil. Less acid soil holds this disease back. The test tells you how much lime to use.'],
      stop: ['Grow the cabbage family in different beds each year.', 'Keep weeds down.'], help: 'Ask before you add lime, so you use the right amount.', from: `${UMD}club-root-vegetables` },

    /* Corn */
    { id: 'corn-borer', name: 'European corn borer', kind: 'pest', crops: 'Corn Pepper', signs: 'crumbs worm wilt', months: [6, 7, 8], when: 'Eggs are laid in May and June, and again in July and August.',
      see: 'Pinholes with crumbs like sawdust in stalks or ears. Stalks may break. In peppers, a hole near the stem.',
      tell: 'Earworms mostly stay at the tip of the ear and don’t bore into stalks.',
      steps: ['Split a stalk below the hole and kill the borer.', 'Cut out the damaged part of the ear.'], spray: 'Bt, when the caterpillars first appear',
      stop: ['Cut stalks near the ground in fall and shred or remove them.'], from: `${UMD}european-corn-borer-vegetables` },
    { id: 'corn-smut', name: 'Corn smut', kind: 'disease', crops: 'Corn', signs: 'puffy dry', months: [7, 8, 9], when: 'Summer, more often in dry weather.',
      see: 'Puffy white growths on ears, tassels or stalks. They turn dark and break open into black dust.',
      tell: 'Nothing else on corn looks like it.',
      steps: ['Cut off the growths while they are still white.', 'Put them in the trash, not the compost.'],
      stop: ['Choose kinds that resist smut. Silver Queen gets it easily.'], help: 'Rarely needed.', from: `${UMD}corn-smut-corn` },
    { id: 'corn-gaps', name: 'Ears with missing kernels', kind: 'care', crops: 'Corn', signs: 'gaps dry heat', months: [7, 8], when: 'Dry spells while corn is making silk.',
      see: 'Gaps in the rows, or ears that are not filled out.',
      tell: 'If kernels are chewed or you see a caterpillar, it is an insect.',
      steps: ['Water deeply while tassels and silk are showing.'],
      stop: ['Plant corn in a block of short rows, not one long row. Wind carries the pollen.'], help: 'Not needed. Planting in a block usually fixes it.', from: `${UMD}pollination-problems-vegetables` },

    /* Onions and garlic */
    { id: 'allium-leafminer', name: 'Allium leafminer', kind: 'pest', crops: 'Onion Garlic', signs: 'row curl trail maggot', months: [3, 4, 5, 9, 10], when: 'Flies come out from mid March to early May, and again in September and October.',
      see: 'A straight row of small white dots on the leaves. Leaves may be wavy. Small worms or brown cases are inside the leaves or bulb.',
      tell: 'Thrips leave silvery streaks, not a neat row of dots.',
      steps: ['Check plants for dots every few days in spring.', 'Throw out badly damaged plants.'], spray: 'spinosad or neem, once dots appear',
      stop: ['Cover onions and garlic with row cover by late February, and again in September.', 'Plant garlic late, around November 1.', 'Clear away every onion and garlic scrap after harvest.'],
      help: 'Tell the extension office if you find it. Penn State keeps track of this pest.', from: `${UMD}leafminers-vegetables` },
    { id: 'onion-maggot', name: 'Onion maggot', kind: 'pest', crops: 'Onion Garlic', signs: 'yellow wilt maggot tunnel', months: [4, 5, 6], when: 'Flies lay eggs in spring. More rounds can follow.',
      see: 'Plants turn yellow, wilt and die. Cream-colored worms are in the bulb or base.',
      tell: 'White rot leaves white fuzz and tiny black dots, not worms.',
      steps: ['Pull and destroy sick plants, so the worms can’t move to the next one.'],
      stop: ['Use row cover in spring.', 'Plant onions in a different bed each year.', 'Don’t use fresh manure.', 'Clear the bed and turn the soil in fall.'], from: `${UMD}wireworms-and-maggots-vegetables` },
    { id: 'white-rot', name: 'White rot', kind: 'disease', crops: 'Onion Garlic', signs: 'yellow small white', months: [], when: 'The guide gives no season. It lives in soil for years.',
      see: 'Leaves turn yellow and die back early. The bulb has white or gray fuzz, with tiny black dots like poppy seeds.',
      tell: 'Garlic leaves also turn brown at harvest time, but then the bulb is clean.',
      steps: ['Dig out sick plants and put them in the trash. Never compost them.'],
      stop: ['Plant only certified garlic and sets, not garlic from the grocery store.', 'Keep onions and garlic out of that bed for 4 to 5 years.'],
      help: 'Worth checking with a sample, since it means years without onions in that bed.', from: `${UMD}white-rot-alliums-home-garden` },
    { id: 'thrips', name: 'Thrips', kind: 'pest', crops: 'Onion Garlic Bean Pepper Tomato', signs: 'silver dots edges', months: [], when: 'The guide gives no set season.',
      see: 'Silvery or pale streaks that may dry out and turn brown, with tiny dark specks. The insects are tiny and thin, like a grain of rice.',
      tell: 'Spider mites leave webbing. Allium leafminer makes a neat row of dots.',
      steps: ['Wash them off with a strong spray of water.', 'Trim off the worst leaves.'],
      stop: ['Keep weeds down.', 'Don’t use too much nitrogen fertilizer.', 'Turn the soil lightly after pulling badly hit plants.'], from: `${UMD}thrips-home-gardens` },

    /* Roots and greens */
    { id: 'leafminer', name: 'Spinach and beet leafminer', kind: 'pest', crops: 'Spinach Beet Chard', signs: 'trail', months: span(4, 9), when: 'Egg laying begins in April, and more rounds follow.',
      see: 'Pale blotches inside the leaf, as if the two sides had come apart. There may be a small worm in there.',
      tell: 'Leaf spots are on the surface. Hold the leaf to the light to see the tunnel.',
      steps: ['Pinch the blotch to crush the worm, or pick off the leaf.', 'Rub off the small white eggs under leaves.'],
      stop: ['Use row cover before April.', 'Pull lambsquarters, a weed it also lives on.'], from: `${UMD}leafminers-vegetables` },
    { id: 'wireworm', name: 'Wireworms', kind: 'pest', crops: 'Potato Beet Onion Carrot', signs: 'tunnel none dry', months: [8, 9], when: 'Seen most late in the season, in dry years, and where lawn was just dug up.',
      see: 'Small round holes in potatoes, as if poked with a nail. The worms are thin, shiny, hard and yellow to reddish brown.',
      tell: 'Cutworms leave wider, smooth hollows.',
      steps: ['Bury chunks of potato on sticks, 2 to 4 inches deep. Dig them up after a week and destroy them, with the worms inside.', 'Dig and eat potatoes young rather than storing them.'],
      stop: ['Turn the soil in spring before planting.', 'Don’t plant potatoes where there was lawn last year.'], from: `${UMD}wireworms-and-maggots-vegetables` },
    { id: 'scab', name: 'Common scab', kind: 'disease', crops: 'Potato Beet Carrot Radish', signs: 'scabby dry', months: [7, 8, 9], when: 'You find it when you dig.',
      see: 'Rough, corky patches on the skin of potatoes and other roots.',
      tell: 'It is only skin deep. Wireworm holes go inside.',
      steps: ['Peel it off. It does not change the taste.'],
      stop: ['Choose resistant kinds and certified seed potatoes.', 'Water steadily while potatoes are forming.', 'Move root crops each year, and don’t lime the potato bed.'], from: `${UMD}common-scab-vegetables` },
    { id: 'bent-roots', name: 'Forked or stubby roots', kind: 'care', crops: 'Carrot Beet Radish', signs: 'fork', months: [], when: 'Any time. You find it when you pull them.',
      see: 'Roots that are forked, bent or short, with healthy tops.',
      tell: 'Small knots or hairy roots point to root-knot nematodes.',
      steps: ['Nothing will straighten these. Fix the soil for the next sowing.'],
      stop: ['Thin seedlings early so roots don’t touch.', 'Loosen the soil and pick out stones before sowing.'], help: 'Ask if the roots also have knots.', from: `${UMD}deformed-root-crop-vegetables` },
    { id: 'bolting', name: 'Bolting (going to seed early)', kind: 'care', crops: `${LEAFY} Broccoli Cabbage Kale Radish Onion Carrot Herb Basil`, signs: 'stalk heat cool', months: [5, 6, 7], when: 'As days get long and hot. Onions do it after a cold start.',
      see: 'A tall flower stalk shoots up, and the crop is soon past its best.',
      tell: 'It is not a disease. The plant is making seed.',
      steps: ['Pick what you can right away.', 'Pinch flowers off basil to keep the leaves coming.'],
      stop: ['Grow lettuce, spinach and cilantro in spring and fall.', 'Grow broccoli for fall. The calendar has the dates.', 'Set out young plants, not large, old ones.'], help: 'Not needed.', from: `${UMD}flower-stalks-form-or-bolting-vegetables` },
    { id: 'root-knot', name: 'Root-knot nematodes', kind: 'pest', crops: `Tomato Pepper Bean Carrot Okra Lettuce ${SQUASHES}`, signs: 'knots fork small hot yellow heat', months: [7, 8], when: 'Shows most as wilting in hot weather.',
      see: 'Weak, small plants that wilt in the heat. The roots have knots. Carrots may be forked and hairy.',
      tell: 'Beans and peas have helpful bumps too, but those rub off easily. These don’t.',
      steps: ['Pull badly hit plants, roots and all.', 'There is no treatment to buy for a home garden.'],
      stop: ['Choose tomatoes with an N after the name.', 'Add compost.', 'Grow something else in that bed for a few years.'],
      help: 'Only a lab test of soil and roots can tell for sure.', from: `${UMD}root-knot-nematodes-vegetables` },

    /* Strawberries */
    { id: 'plant-bug', name: 'Tarnished plant bug', kind: 'pest', crops: 'Strawberry', signs: 'lumpy', months: [4, 5, 6], when: 'Around from April until hard frost. Berries are hurt while plants bloom.',
      see: 'Small, hard, misshapen berries with the seeds bunched at the tip.',
      tell: 'Poor pollination also makes small berries, but then the seeds are tiny and hollow.',
      steps: ['Pick off the misshapen berries.', 'Don’t mow or cut weeds near the bed while it is in bloom. That drives the bugs in.'],
      stop: ['Keep the bed weeded all year.'], from: `${PSU}tarnished-plant-bug-on-strawberries-in-home-gardens` },
    { id: 'gray-mold', name: 'Gray mold', kind: 'disease', crops: 'Strawberry', signs: 'mold wet cool', months: [5, 6], when: 'Cool, wet weather during bloom. The rot shows as berries ripen.',
      see: 'Berries turn soft and brown, often with gray fuzz. The fuzz may not show when fruit is wet.',
      tell: 'With angular leaf spot the caps turn brown, but the berry stays firm.',
      steps: ['Pick ripe berries often, and take out every rotten one.', 'Pull weeds so the bed dries faster.'],
      stop: ['Leave room between plants.', 'Keep straw under the fruit.'], from: `${PSU}rainy-conditions-and-botrytis-gray-mold-management` },
    { id: 'sap-beetle', name: 'Strawberry sap beetle', kind: 'pest', crops: 'Strawberry', signs: 'worm bite inside', months: [5, 6], when: 'As berries ripen, mostly May and June.',
      see: 'Small holes in ripe berries, often on the side touching the ground. Tiny brown beetles drop off and hide.',
      tell: 'Slugs leave slime trails. Birds leave pecks on top.',
      steps: ['Pick ripe berries often.', 'Take away overripe and damaged berries.'],
      stop: ['Never leave ripe fruit in the bed.'], help: 'Rarely needed. Clean picking is what works.', from: `${PSU}strawberry-sap-beetle` },
    { id: 'angular-spot', name: 'Angular leaf spot', kind: 'disease', crops: 'Strawberry', signs: 'block brown soggy wet cool', months: [4, 5, 6], when: 'Cool, wet springs.',
      see: 'Small, blocky spots on the leaves. Held up to the light, they glow like little window panes. Berry caps may turn brown.',
      tell: 'Other leaf spots don’t let light through.',
      steps: ['Stay out of the bed while leaves are wet.', 'Don’t water from above.', 'If you spray copper, stop after 4 or 5 sprays and skip days above the mid-70s. It can hurt the leaves.'], spray: 'copper, early in the season',
      stop: ['Mulch with straw.', 'Don’t move runners from a sick bed to a new one.'], from: `${PSU}strawberry-disease-angular-leaf-spot` },
    { id: 'bloom-frost', name: 'Frosted strawberry flowers', kind: 'care', crops: 'Strawberry', signs: 'black drop frost', months: [4, 5], when: 'Frosty nights while plants are blooming.',
      see: 'Flowers with black centers after a cold night. Expect fewer early berries.',
      tell: 'Healthy flowers have yellow centers.',
      steps: ['Leave the plants alone. Later flowers can still fruit.', 'Cover the bed in the afternoon before the next frosty night.'],
      stop: ['Keep row cover handy in April and May. It works best on still nights.'], help: 'Not needed.', from: `${PSU}frost-and-freeze-damage-on-berry-crops` },
    { id: 'birds', name: 'Birds eating fruit', kind: 'animal', crops: 'Strawberry', signs: 'peck bite', months: [5, 6], when: 'As fruit ripens.',
      see: 'Pecked or missing ripe berries.',
      tell: 'Slugs leave slime. Sap beetle holes are small and low on the berry.',
      steps: ['Cover the bed with netting or tulle of a kind that won’t trap birds or snakes.', 'Pick berries as soon as they are ripe.'],
      stop: ['Put netting up before fruit turns red.'], help: 'Not needed.', from: `${UMD}fruit-plant-care` },

    /* Herbs */
    { id: 'basil-mildew', name: 'Basil downy mildew', kind: 'disease', crops: 'Basil', signs: 'yellow fuzz wet heat', months: [7, 8, 9], when: 'Warm, wet, humid weather.',
      see: 'Leaves turn yellow, with gray fuzz underneath.',
      tell: 'Hungry basil also turns yellow, but it has no fuzz.',
      steps: ['Pick the good leaves and use them. They are safe to eat.', 'Pull sick plants, bag them and throw them out.', 'Sow more in a pot or another bed.'],
      stop: ['Grow kinds that resist it, like Prospera, Devotion, Obsession or Amazel.', 'Plant in full sun with room for air.'], from: `${UMD}downy-mildew-basil-home-garden` },
    { id: 'four-lined', name: 'Four-lined plant bug', kind: 'pest', crops: 'Herb Basil Flower', signs: 'dots brown lined', months: [5, 6], when: 'May and June only.',
      see: 'Round pale spots that turn dark brown or black. The bug is yellow-green with four black lines, and fast.',
      tell: 'It looks like a leaf disease, but it stops by July.',
      steps: ['Trim the plant lightly so it makes new leaves.', 'Don’t spray insecticide for this one.'],
      stop: ['Look for the bright red young ones in May.'], help: 'Ask if spots keep spreading after June.', from: `${UMD}herb-problems` },
    { id: 'parsley-worm', name: 'Black swallowtail caterpillar', kind: 'helper', crops: 'Herb', signs: 'gone banded', months: [], when: 'The guide gives no set season.',
      see: 'Striped caterpillars eating parsley, dill or fennel.',
      tell: 'Cabbageworms are plain green and stay on the cabbage family.',
      steps: ['Leave them if you can. They turn into black swallowtail butterflies.', 'Move them to one plant you can spare.'],
      stop: ['Plant extra parsley and dill, some for you and some for them.'], from: `${UMD}herb-problems` },

    /* Almost any plant */
    { id: 'aphids', name: 'Aphids', kind: 'pest', crops: 'All', signs: 'clump curl sticky twist', months: span(4, 10), when: 'Any time in the growing season.',
      see: 'Clusters of tiny soft bugs under leaves and on new growth. Leaves may curl and feel sticky, and ants may visit.',
      tell: 'Whiteflies fly up when you touch the plant. Aphids mostly stay put.',
      steps: ['Knock them off with a strong spray of water, under the leaves too.', 'Squash small clusters, and trim off curled leaves.', 'Look for ladybugs and lacewings. They often clear aphids for you.'], spray: 'insecticidal soap or horticultural oil',
      stop: ['Keep plants watered and not crowded.', 'Grow flowers for helpful insects.'], help: 'Rarely needed.', from: `${UMD}aphids-home-gardens` },
    { id: 'spider-mites', name: 'Spider mites', kind: 'pest', crops: `Tomato Bean ${SQUASHES} Eggplant Strawberry Herb Basil Flower`, signs: 'dots yellow web heat dry', months: [6, 7, 8, 9], when: 'Hot weather.',
      see: 'Tiny pale dots on leaves, which then look dusty, yellow or bronze. Fine webbing shows when there are many.',
      tell: 'Tap a leaf over white paper. Moving specks are mites. Thrips leave silvery streaks and no webbing.',
      steps: ['Spray the undersides of leaves with plain water, and repeat.', 'Pull out plants that are badly hit.'], spray: 'insecticidal soap or horticultural oil. Not in strong heat',
      stop: ['Keep plants watered.', 'Avoid strong insecticides. They kill the insects that eat mites.'], from: `${UMD}mites-home-gardens` },
    { id: 'whiteflies', name: 'Whiteflies', kind: 'pest', crops: 'Tomato Eggplant Cucumber Squash Bean Okra Kale Cabbage Broccoli Lettuce Potato', signs: 'flies sticky yellow dots', months: [6, 7, 8, 9], when: 'Summer. They often arrive on bought plants.',
      see: 'Tiny white insects fly up in a cloud when you touch the plant. Leaves are sticky, and may turn yellow or get black soot.',
      tell: 'Aphids don’t fly up in a cloud.',
      steps: ['Hang yellow sticky cards.', 'Wash sooty fruit. It is safe to eat.', 'Wait a little. Other insects often bring them down.'], spray: 'insecticidal soap, neem or horticultural oil, under the leaves',
      stop: ['Tap plants before you buy, and watch for white specks flying.', 'Keep weeds down.'], from: `${UMD}whiteflies-vegetables` },
    { id: 'slugs', name: 'Slugs', kind: 'pest', crops: 'All', signs: 'holes slime bite gone wet cool', months: [4, 5, 6, 9, 10], when: 'Cool, wet weather, at night.',
      see: 'Ragged holes in the middle of leaves, chewed seedlings or holes in low fruit. Look for silver trails.',
      tell: 'Caterpillars leave droppings, not slime.',
      steps: ['Lay damp newspaper or a board down at night, then lift it in the morning and remove the slugs.', 'Pick them off after dark with a flashlight.'], spray: 'iron phosphate bait, which is less harmful to pets',
      stop: ['Clear boards, stones and weeds they hide under.', 'Pull mulch back from small plants.', 'Water in the morning.'], help: 'Rarely needed.', from: `${UMD}slugs-and-snails-vegetables` },
    { id: 'cutworm', name: 'Cutworms', kind: 'pest', crops: 'All', signs: 'cut curled gone', months: [5, 6], when: 'Early in the season. They start feeding in early May.',
      see: 'Young plants cut off at the ground overnight, or gone. Dig nearby for a fat gray or brown caterpillar that curls up.',
      tell: 'Damped-off seedlings are thin and rotten at the soil line. Cut ones are bitten through.',
      steps: ['Dig around the cut plant, find the caterpillar and drop it in soapy water.', 'Push a 3-inch cardboard collar into the soil around each new plant.'], spray: 'Bt, while they are young',
      stop: ['Set out larger plants.', 'Turn the soil in spring or fall.', 'Use row cover.'], from: `${UMD}cutworm-vegetables` },
    { id: 'seed-maggot', name: 'Seedcorn maggot', kind: 'pest', crops: 'Corn Bean Pea Melon Cucumber Squash Seedling', signs: 'none maggot small wet cool', months: [4, 5], when: 'Spring, in cold, wet soil.',
      see: 'Seeds don’t come up. Dig one up and it is hollow or has a white worm in it.',
      tell: 'A rotten seed with no worm is more likely damping off.',
      steps: ['Plant again once the soil is warm. Later sowings do better.', 'Sprout seeds on a damp paper towel first.'],
      stop: ['Wait for warm soil, and don’t sow too deep.', 'Turn under cover crops at least 3 weeks before planting.', 'Keep fresh manure out of the bed.'], from: `${UMD}seedcorn-maggot-vegetables` },
    { id: 'virus', name: 'Plant virus', kind: 'disease', crops: `Tomato Pepper Bean Pea ${SQUASHES}`, signs: 'mosaic twist small lumpy', months: span(6, 9), when: 'Gets worse as the season goes on. Insects spread it.',
      see: 'A blotchy light and dark pattern, crinkled or narrow leaves, and a small plant. Fruit may be streaked or bumpy.',
      tell: 'Weed killer also twists leaves, but usually without the blotchy pattern, and often on several kinds of plants.',
      steps: ['Pull the plant and throw it away. There is no cure.', 'Wash your hands before touching other plants.'],
      stop: ['Keep weeds and aphids down.', 'Choose resistant kinds.'], help: 'Viruses are hard to tell apart. A sample is the only way to know.', from: `${UMD}viruses-vegetables` },
    { id: 'hungry', name: 'Not enough nitrogen', kind: 'care', crops: 'All', signs: 'yellow low small', months: [4, 5, 6], when: 'Most common early in the season.',
      see: 'The whole plant is pale green or yellow and grows slowly.',
      tell: 'A few old yellow leaves at the bottom of a healthy plant are normal. Spots or wilting mean something else.',
      steps: ['Feed with a liquid fertilizer such as fish emulsion. Follow the package.', 'Check that the soil is not soggy or bone dry.'],
      stop: ['Mix in compost before planting.', 'Test the soil every three years.'], help: 'Get a soil test if feeding doesn’t help.', from: `${UMD}nutrient-deficiency-vegetable-plants` },
    { id: 'purple', name: 'Purple seedlings (short of phosphorus)', kind: 'care', crops: 'All', signs: 'purple small cool', months: [4, 5], when: 'Early spring, in cold soil.',
      see: 'Leaves or their undersides turn purple on young plants, mostly tomatoes.',
      tell: 'Some red or purple is normal in the cabbage family.',
      steps: ['Wait for warmer soil. Roots can’t take up food when it is cold.', 'Use a starter fertilizer. Follow the package.'],
      stop: ['Don’t plant out too early.'], help: 'Get a soil test if it stays purple in warm weather.', from: `${UMD}nutrient-deficiency-vegetable-plants` },
    { id: 'iron', name: 'Not enough iron', kind: 'care', crops: 'All', signs: 'veins yellow', months: [], when: 'Any time, usually where soil pH is above 7.',
      see: 'Leaves turn yellow while the veins stay green.',
      tell: 'When nitrogen is short, the whole leaf turns pale, veins and all.',
      steps: ['Test the soil before you add anything.'],
      stop: ['Add lime only when a soil test asks for it.', 'Mix in compost.'], help: 'A soil test tells you the pH and what to do.', from: `${UMD}nutrient-deficiency-vegetable-plants` },
    { id: 'thirsty', name: 'Too dry', kind: 'care', crops: 'All', signs: 'hot edges yellow drop heat dry many', months: [6, 7, 8], when: 'Hot, dry spells.',
      see: 'Plants droop in the heat. If it goes on, edges turn brown and flowers drop.',
      tell: 'Push a finger into the soil. If it is damp and the plant is still wilted, look for another cause. Drooping only in the afternoon does no harm.',
      steps: ['Water deeply at the base.', 'Do it at least once a week in hot, dry weather.'],
      stop: ['Mulch.', 'Plant where your hose reaches.'], help: 'Ask if plants stay wilted in damp soil.', from: `${UMD}wilting-vegetable-plants` },
    { id: 'soggy', name: 'Too wet', kind: 'care', crops: 'All', signs: 'wilt yellow low brown small wet many', months: [], when: 'After long rain, or with too much watering.',
      see: 'Plants wilt and turn yellow even though the soil is wet. Herbs like rosemary and thyme suffer first.',
      tell: 'Dry plants perk up after water. Soggy ones get worse.',
      steps: ['Stop watering until the top of the soil dries.', 'Lead standing water away.'],
      stop: ['Use raised beds.', 'Mix compost into heavy soil.', 'Stay off wet soil so you don’t pack it down.'], from: `${UMD}wilting-vegetable-plants` },
    { id: 'frost', name: 'Frost damage', kind: 'care', crops: 'All', signs: 'bleach burnt many frost cool', months: [4, 5, 10], when: 'Late frost in April and May, and the first frost in October. Your own dates may differ.',
      see: 'After a cold night, leaves turn white. Tender plants may die.',
      tell: 'It comes overnight, and on several kinds of tender plants.',
      steps: ['Wait a few days. Healthy plants can outgrow light damage.', 'Cover plants before the next cold night.'],
      stop: ['Keep row cover or milk jugs with the bottoms cut off ready. Take covers off when it warms up.', 'Wait until after the last frost for tomatoes, peppers, squash, beans and basil.'],
      help: 'Not needed unless plants don’t grow again in warm weather.', from: `${UMD}vegetable-seedlings-or-transplant-leaves-yellowing-turning-white-or-are-spotted-or-scorched` },

    /* Seedlings */
    { id: 'damping-off', name: 'Damping off', kind: 'disease', crops: 'All', signs: 'flop none sore wet cool', months: [2, 3, 4, 5], when: 'Indoors while starting seeds, and outside in cool, wet spring soil.',
      see: 'Seedlings go thin and dark at the soil line and fall over. Some never come up.',
      tell: 'Leggy seedlings lean but the stem is healthy. Cutworms bite right through.',
      steps: ['Take out the fallen ones right away. They can’t be saved.', 'Let the top of the soil dry a little before you water.'],
      stop: ['Use fresh seed starting mix and clean pots.', 'Don’t crowd or overwater.', 'Keep the soil warm while seeds sprout.'], help: 'Ask if it keeps happening with clean pots and fresh mix.', from: `${PSU}damping-off` },
    { id: 'leggy', name: 'Leggy seedlings', kind: 'care', crops: 'All', signs: 'leggy', months: [2, 3, 4], when: 'While growing seedlings indoors.',
      see: 'Tall, thin, pale seedlings that lean or flop.',
      tell: 'If the stem is pinched and dark at the soil, it is damping off.',
      steps: ['Hang a shop light 4 to 6 inches above the plants, for 12 to 14 hours a day.', 'Keep them at 60 to 70°F once they are up.', 'Move crowded seedlings into their own pots.'],
      stop: ['A sunny window is often not bright enough.', 'Water only when the top of the soil is dry.', 'Feed lightly.'], help: 'Not needed.', from: 'https://yardandgarden.extension.iastate.edu/faq/flower-and-vegetable-plants-i-started-indoors-getting-tall-and-spindly-why' },
    { id: 'sunburn', name: 'Sunburned seedlings', kind: 'care', crops: 'All', signs: 'burnt bleach edges', months: [4, 5], when: 'Spring, when plants first go outside.',
      see: 'White or tan patches on the leaves a few days after moving outside.',
      tell: 'Frost damage comes after a cold night. Sunburn comes after a bright day.',
      steps: ['Move pots to shade, and give them sun a little longer each day.', 'Healthy plants outgrow it.'],
      stop: ['Get plants used to sun and wind bit by bit before you plant them.'], help: 'Not needed.', from: `${UMD}vegetable-seedlings-or-transplant-leaves-yellowing-turning-white-or-are-spotted-or-scorched` },

    /* Animals */
    { id: 'deer', name: 'Deer', kind: 'animal', crops: 'All', signs: 'torn gone', months: span(4, 10), when: 'Any time of year.',
      see: 'Leaves and stems torn with ragged ends, from the ground up to about 6 feet.',
      tell: 'Rabbits clip stems neatly and low. Hornworms leave droppings on the leaves.',
      steps: ['Start with a repellent or scare device at the first bite, before it becomes a habit.', 'Change what you use often. Deer get used to things.'],
      stop: ['A fence is the surest answer.'], help: 'Ask about fence types if they keep coming back.', from: `${UMD}deer-damage` },
    { id: 'rabbit', name: 'Rabbits', kind: 'animal', crops: 'Pea Bean Lettuce Beet Spinach Chard Carrot Flower', signs: 'clipped gone', months: span(4, 10), when: 'All season, worst on young plants.',
      see: 'Young plants eaten to the ground, with clean, slanted cuts. They love peas, beans, lettuce and beets.',
      tell: 'Deer tear and leave ragged ends. Groundhogs eat bigger plants and have a large hole nearby.',
      steps: ['Put up a 2-foot chicken wire fence. Pin or bury the bottom edge.', 'Cover new plants with row cover.'],
      stop: ['Clear brush and tall weeds where they hide.'], help: 'Not needed.', from: `${UMD}rabbits` },
    { id: 'groundhog', name: 'Groundhogs', kind: 'animal', crops: 'All', signs: 'den gone bite', months: span(4, 10), when: 'Spring to fall. They sleep through the winter.',
      see: 'Lots eaten at once in the daytime, and big bites in tomatoes. The den has a hole up to a foot wide with a mound of soil.',
      tell: 'Rabbits don’t dig large dens. Raccoons come at night.',
      steps: ['Put up a strong 4-foot fence, with 12 inches buried.', 'They climb, so an electric wire just outside the fence helps.'],
      stop: ['Look for dens near the garden. They rarely go more than 150 feet to eat.'], help: 'Rules on trapping differ by state. Ask before you try it.', from: `${UMD}groundhogs` },
    { id: 'raccoon', name: 'Raccoons', kind: 'animal', crops: 'Corn', signs: 'husk bite', months: [7, 8, 9], when: 'At night, as corn gets ripe.',
      see: 'Husks pulled back, half-eaten ears, and stalks broken over.',
      tell: 'Earworms stay inside the husk.',
      steps: ['Pick ripe ears right away.', 'Put up an electric fence before corn is ripe.'],
      stop: ['Keep pet food, trash and compost out of reach.'], help: 'Never touch a raccoon. They can carry rabies. Call animal control if one seems sick or is not afraid of you.', from: `${UMD}raccoons` },
    { id: 'vole', name: 'Voles', kind: 'animal', crops: 'Potato Carrot Beet Strawberry', signs: 'paths tunnel wilt', months: [], when: 'All year.',
      see: 'Narrow paths, one to two inches wide, through grass or mulch, with small holes. Roots are gnawed.',
      tell: 'Moles also tunnel, but they don’t eat plants.',
      steps: ['Set snap traps with a bit of apple in the paths, covered so pets and birds can’t reach them.'],
      stop: ['Pull mulch and weeds back from plants.', 'Mow around the garden.'], from: `${UMD}voles` },

    /* Insects that help */
    { id: 'ladybug', name: 'Ladybugs', kind: 'helper', crops: 'All', signs: 'spots gator eggs', see: 'Round red, orange or black beetles, with or without spots. The young look like tiny dark alligators with orange marks.',
      good: 'Both eat aphids, mites, whiteflies and insect eggs.', tell: 'The Mexican bean beetle looks alike, but is copper with 16 spots and sits on lacy bean leaves.', from: `${UMD}ladybugs-or-ladybird-beetles` },
    { id: 'lacewing', name: 'Lacewings', kind: 'helper', crops: 'All', signs: 'clear gator', see: 'Thin green or brown insects with clear, netted wings. Each egg sits on its own fine thread.',
      good: 'The young eat aphids, mites, small caterpillars and eggs.', tell: 'The young look like ladybug young, with long curved jaws.', from: `${UMD}lacewings` },
    { id: 'hoverfly', name: 'Hover flies', kind: 'helper', crops: 'All', signs: 'hover', see: 'Small flies with yellow and black stripes that hang in the air over flowers. They can’t sting.',
      good: 'The young eat aphids, and the adults pollinate flowers.', tell: 'Bees don’t hover in one spot the same way.', from: `${UMD}flower-fly` },
    { id: 'braconid', name: 'Tiny parasitic wasps', kind: 'helper', crops: 'All', signs: 'rice horn', see: 'Most are too small to notice. Look for white cocoons like rice on a hornworm’s back.',
      good: 'They lay eggs in caterpillars and other pests and stop them. They don’t sting people.', tell: 'The white grains are cocoons, not eggs. Leave that caterpillar where it is.', from: `${UMD}parasitoid-wasps` },
    { id: 'aphid-wasp', name: 'Aphid wasps', kind: 'helper', crops: 'All', signs: 'mummy clump', see: 'Aphids that are puffed up, papery, tan or black and don’t move.',
      good: 'A tiny wasp grew inside each one, and more wasps are on the way.', tell: 'Live aphids are soft and have moving legs. Wait before you spray if you see puffy ones.', from: `${UMD}aphid-parasitoids` },
    { id: 'ground-beetle', name: 'Ground, soldier and rove beetles', kind: 'helper', crops: 'All', signs: 'runner', see: 'Medium to large beetles that run over the soil, some of them at night.',
      good: 'They eat grubs, maggots, caterpillars, slugs and snails.', tell: 'Plant pests mostly sit on leaves. These run. They can nip if you pick them up.', from: `${UMD}predatory-beetles` },
    { id: 'tachinid', name: 'Tachinid flies', kind: 'helper', crops: 'All', signs: 'shield', see: 'Like a house fly, but bristly. You may see small white eggs stuck on a beetle, bug or caterpillar.',
      good: 'The young live inside squash bugs, stink bugs, Japanese beetles and caterpillars.', tell: 'If a pest has white eggs on its back, leave it be.', from: `${UMD}tachinid-fly` },
    { id: 'spider', name: 'Garden spiders', kind: 'helper', crops: 'All', signs: 'eight', see: 'Web builders, wolf spiders on the ground and crab spiders on flowers.',
      good: 'All of them eat insects, pests included.', tell: 'Spider mites are specks that cover leaves with fine webbing. Spiders are much larger and don’t hurt plants.', from: `${UMD}predatory-spiders` },
    { id: 'mantis', name: 'Praying mantis', kind: 'helper', crops: 'All', signs: 'pray', see: 'A long green or brown insect, 2 to 5 inches, with folded front legs. In winter, look for tan egg cases like foam on twigs.',
      good: 'It eats whatever it can catch. That means pests, and some helpers too.', tell: 'Leave it alone, and leave egg cases on the twigs.', from: `${UMD}praying-mantid-mantis` },
    { id: 'hunting-wasp', name: 'Hunting wasps', kind: 'helper', crops: 'All', signs: 'wasp', see: 'Wasps that search the leaves and carry off caterpillars.',
      good: 'They feed insects to their young.', tell: 'Many kinds live alone and hardly ever sting. Stay away from nests, and get help with a nest close to people.', from: `${UMD}predatory-wasps` },
    { id: 'bumble-bee', name: 'Bumble bees', kind: 'helper', crops: 'All', signs: 'bee', see: 'Large, fuzzy, black and yellow bees on flowers.',
      good: 'They carry the pollen that crops need, and very rarely sting.', tell: 'Carpenter bees look alike, with a bare, shiny back end.', from: `${UMD}bumble-bees` },

    /* Weeds */
    { id: 'crabgrass', name: 'Crabgrass', kind: 'weed', crops: 'All', signs: 'grass mat', months: span(4, 9), when: 'Sprouts from spring through late summer and dies at the first frost.',
      see: 'Flat grass that spreads out from the middle and roots where its stems touch the ground.', tell: 'Quackgrass has white runners under the soil. Crabgrass does not.',
      steps: ['Pull it while small, when the soil is damp.'], stop: ['Mulch bare soil.'], from: `${UMD}crabgrass` },
    { id: 'purslane', name: 'Purslane', kind: 'weed', crops: 'All', signs: 'mat juicy gold', months: span(5, 9), when: 'Sprouts from late May to early August.',
      see: 'A low mat with thick, juicy leaves shaped like paddles, and smooth reddish stems.', tell: 'Spurge has thin leaves and milky sap. Purslane does not.',
      steps: ['Pull it before it blooms, with the thick root.', 'Take it away. Broken bits can root, and pulled plants can still drop seed.'], stop: ['Mulch.'], from: `${UMD}common-purslane-identification-and-management` },
    { id: 'spurge', name: 'Prostrate spurge', kind: 'weed', crops: 'All', signs: 'mat milk', months: span(5, 9), when: 'Spring to fall.',
      see: 'A flat mat with small leaves and hairy, often pink stems.', tell: 'Break a stem. Milky sap means spurge.',
      steps: ['Pull it young, with the root, when the soil is damp.', 'Wear gloves. The sap can irritate skin. Keep it out of your eyes.'], stop: ['Cover bare ground.'], from: `${UMD}prostrate-spurge-identification-and-management` },
    { id: 'lambsquarters', name: 'Lambsquarters', kind: 'weed', crops: 'All', signs: 'tall dusty', months: span(4, 8), when: 'Comes up in spring and early summer.',
      see: 'An upright plant, 2 to 5 feet tall, with a white dusty look on the newest leaves. Stems may have red stripes.', tell: 'Pigweed has no white dust on its leaves.',
      steps: ['Hoe or pull it before it makes seed. One plant can drop tens of thousands.'], stop: ['Mulch.', 'Keep it away from spinach and beets, since it feeds their leafminers.'], from: `${UMD}lambsquarter` },
    { id: 'pigweed', name: 'Pigweed', kind: 'weed', crops: 'All', signs: 'tall', months: span(5, 10), when: 'Summer. Makes seed from late summer until frost.',
      see: 'An upright plant, 2 to 5 feet tall, with dull green or reddish leaves and stiff green flower spikes.', tell: 'Lambsquarters has white dust on the new leaves.',
      steps: ['Pull it before it flowers.'], stop: ['Mulch.'], from: `${UMD}pigweed` },
    { id: 'galinsoga', name: 'Galinsoga', kind: 'weed', crops: 'All', signs: 'tall pale hairy', months: span(4, 9), when: 'Sprouts from early spring to late summer.',
      see: 'A branching plant, 1 to 2 feet tall, with hairy, toothed leaves. The tiny flowers have a yellow middle and 4 or 5 white petals.', tell: 'Chickweed stays low and has smooth-edged leaves.',
      steps: ['Pull it before it blooms. It comes out easily.', 'Keep at it. The seeds sprout right away.'], stop: ['Mulch.'], from: `${UMD}galinsoga` },
    { id: 'bindweed', name: 'Bindweed', kind: 'weed', crops: 'All', signs: 'vine pale', months: span(4, 10), when: 'Comes back from its roots every year.',
      see: 'A twining vine with pointed leaves and white or pink trumpet flowers.', tell: 'Annual morning glory looks alike, but dies in winter and has no deep, fleshy roots. Leaves in threes may be poison ivy. Don’t touch it.',
      steps: ['Dig it out as soon as you see it, and get every piece. Bits of stem grow again.', 'Put it in the trash.'], stop: ['Cover the spot with cardboard or a tarp for months.'], from: `${UMD}hedge-bindweed` },
    { id: 'poison-ivy', name: 'Poison ivy', kind: 'weed', danger: true, crops: 'All', signs: 'vine leaflets', months: span(4, 10), when: 'Any time of year. Bare winter vines can still cause a rash.',
      see: 'A climbing vine, or a low plant, with leaves in groups of three.', tell: 'Bindweed has single, pointed leaves and trumpet flowers.',
      steps: ['Don’t touch it. Every part carries an oil that causes a rash.', 'Never burn it. The smoke is harmful.', 'Keep children and pets away.', 'Ask your Extension office how to clear it safely.'], stop: ['Learn its look, and check fence lines and tree trunks.'], help: 'Before you try to clear it. If someone has a bad rash or breathed the smoke, call a doctor.', from: `${UMD}poison-ivy` },
    { id: 'hogweed', name: 'Giant hogweed', kind: 'weed', danger: true, crops: 'All', signs: 'tall pale umbrella', months: span(5, 8), when: 'Spring and summer.',
      see: 'A very tall plant with white flowers in big, flat umbrella shapes.', tell: 'Galinsoga is small, with tiny daisy-like flowers. If you aren’t sure, treat it as dangerous.',
      steps: ['Do not touch it, cut it or mow it. Its sap and sunlight burn skin, and sap in the eyes can blind.', 'Take a photo from a distance.', 'Send the photo to your Extension office and wait for their advice.'], stop: ['Keep children and pets away.'], help: 'Right away. If sap got on skin or in eyes, get medical help.', from: `${UMD}giant-hogweed-maryland-identification-management` },
    { id: 'hemlock', name: 'Poison hemlock', kind: 'weed', danger: true, crops: 'All', signs: 'tall pale umbrella', months: span(4, 8), when: 'Spring and summer.',
      see: 'A tall plant with small white flowers in umbrella shapes.', tell: 'It can be mistaken for wild carrot or parsley. Never taste a plant to find out.',
      steps: ['Don’t touch it. All parts can kill if eaten, and the sap is toxic.', 'Never burn it or mow it.', 'Take a photo from a distance and ask your Extension office how to clear it.'], stop: ['Keep children, pets and farm animals away.'], help: 'Right away. If anyone ate some, call Poison Help at 1-800-222-1222, or 911 if they are very sick.', from: `${UMD}poison-hemlock-identification-and-management` },
    { id: 'nutsedge', name: 'Yellow nutsedge', kind: 'weed', crops: 'All', signs: 'grass three', months: [], when: 'Comes back every year where the soil stays wet.',
      see: 'It looks like shiny yellow-green grass and grows from small nuts in the soil.', tell: 'Roll the stem between your fingers. It has three sides. Grass does not.',
      steps: ['Dig it out while young, with the small nuts under it.'], stop: ['Help wet spots drain.'], from: `${UMD}yellow-nutsedge` },
    { id: 'chickweed', name: 'Chickweed', kind: 'weed', crops: 'All', signs: 'mat pale early', months: [3, 4, 5, 9, 10, 11], when: 'Sprouts in fall, lives through winter and blooms in spring.',
      see: 'A low, soft plant with small, paired leaves. The tiny white flowers look as if they have ten petals.', tell: 'Bittercress has leaves made of many small leaflets.',
      steps: ['Pull it in early spring before it drops seed.'], stop: ['Mulch or plant a cover crop in fall.'], from: `${UMD}chickweeds-identification-and-management` },
    { id: 'bittercress', name: 'Hairy bittercress', kind: 'weed', crops: 'All', signs: 'pale early', months: [3, 4, 5], when: 'Most noticed in spring.',
      see: 'A small, flat circle of leaves with rounded leaflets. It sends up thin stalks with tiny white flowers and narrow upright pods.', tell: 'Shepherd’s purse has heart-shaped pods.',
      steps: ['Pull it before the pods form.'], stop: ['Mulch in fall.'], from: `${UMD}hairy-bittercress-identification-and-management` },
    { id: 'velvetleaf', name: 'Velvetleaf', kind: 'weed', crops: 'All', signs: 'tall velvet gold', months: span(5, 9), when: 'Summer.',
      see: 'An upright plant, 2 to 5 feet tall, with large, soft, heart-shaped leaves and yellow flowers.', tell: 'Feel the leaves. They are soft all over, like velvet.',
      steps: ['Pull it by hand before seed pods form.'], stop: ['Mulch. Its seeds can sprout from deep in the soil.'], from: `${UMD}velvetleaf` },
  ].map((p) => ({ months: [], ...p, crops: list(p.crops), signs: list(p.signs) }));

  const BY_ID = new Map(PROBLEMS.map((p) => [p.id, p]));
  const HELP = {
    pest: 'If damage keeps growing after these steps, or you can’t find the insect.',
    disease: 'If it keeps spreading after you clean up, or whole plants are dying.',
    care: 'If new leaves and fruit don’t look better after a while.',
    animal: 'If you can’t tell which animal it is.',
    weed: 'If you aren’t sure what it is, or it keeps coming back.',
  };
  const isTrouble = (p) => p.kind !== 'helper' && p.kind !== 'weed';
  const fits = (p, crop) => crop === 'Any' || p.crops.includes('All') || p.crops.includes(crop);

  /* ---------- Matching ----------
     Counts how many of your answers each problem shares. Weather alone is never enough,
     and one answer alone never counts as a good fit. */
  const LEVELS = ['Fits well', 'Could be', 'Less likely'];
  function match(crop, chosen, month) {
    const level = (n) => (n > 1 && n / chosen.length >= 0.75 ? 0 : n / chosen.length >= 0.5 ? 1 : 2);
    return PROBLEMS.filter((p) => fits(p, crop)).map((p) => {
      const same = chosen.filter((s) => p.signs.includes(s));
      return { p, same, level: level(same.length), now: p.months.includes(month), share: same.length / p.signs.length };
    }).filter((x) => x.same.some((s) => SIGNS[s][0] !== 'sky'))
      .sort((a, b) => a.level - b.level || b.same.length - a.same.length || b.now - a.now || b.share - a.share || a.p.name.localeCompare(b.p.name));
  }

  /* Problems to watch for on one kind of plant in a month (1 to 12): [{ name, id }].
     Leaves out the ones that trouble every plant, such as aphids and deer. */
  function forType(type, month) {
    const crops = type === 'Herb' ? ['Herb', 'Basil'] : [type];
    return PROBLEMS.filter((p) => isTrouble(p) && p.months.includes(month) && crops.some((c) => p.crops.includes(c))).map(({ name, id }) => ({ name, id }));
  }

  /* ---------- Saved record ---------- */
  const WORKED = { '': 'Too soon to tell', better: 'Better', same: 'About the same', worse: 'Worse' };
  const text = (v, most = 2000) => (typeof v === 'string' ? v.slice(0, most) : '');
  const rowsOf = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object' && text(x.id)) : []);
  const day = (v) => {
    const d = /^\d{4}-\d\d-\d\d$/.test(text(v)) ? new Date(`${v}T00:00Z`) : null;
    return d && !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v) ? v : '';
  };
  const picture = (v) => (typeof v === 'string' && v.length <= BIGGEST && /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v) ? v : '');

  /* Takes a record from a backup and keeps only what is valid. */
  const clean = (doc) => ({
    id: ID,
    cases: rowsOf(doc?.cases).filter((c) => day(c.date)).map((c) => ({
      id: c.id, problem: BY_ID.has(c.problem) ? c.problem : '', seedId: text(c.seedId), plant: text(c.plant, 80) || 'Plant', bedId: text(c.bedId), bed: text(c.bed, 80),
      date: c.date, photo: picture(c.photo), notes: text(c.notes), checked: day(c.checked), closed: day(c.closed),
      tries: rowsOf(c.tries).filter((t) => day(t.date) && text(t.what).trim())
        .map((t) => ({ id: t.id, date: t.date, what: text(t.what, 200), worked: typeof t.worked === 'string' && Object.hasOwn(WORKED, t.worked) ? t.worked : '' })),
    })),
  });
  const load = async () => clean(await Store.getDoc(ID));

  /* Changes wait their turn, so quick taps are never lost. */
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
    if (at < 0) items.push(item); else items[at] = item;
  };
  /* The case as it is now, or an error if it was deleted in the meantime. */
  const caseIn = (doc, id) => {
    const found = doc.cases.find((c) => c.id === id);
    if (!found) throw new Error('That case is gone');
    return found;
  };

  /* ---------- Small helpers ---------- */
  const iso = (d) => d.toLocaleDateString('en-CA'); // 2027-01-31
  const today = () => iso(new Date());
  const monthName = (m) => new Date(2027, m - 1, 1).toLocaleDateString('en-US', { month: 'long' });
  const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const byName = (a, b) => a.name.localeCompare(b.name);
  const nameOf = (id) => BY_ID.get(id)?.name || 'Not sure yet';
  const lastLook = (c) => [c.date, c.checked, ...c.tries.map((t) => t.date)].sort().at(-1);
  const daysSince = (from, to) => Math.round((Date.parse(`${to}T00:00Z`) - Date.parse(`${from}T00:00Z`)) / 86400000);
  const needsLook = (c, now) => !c.closed && daysSince(lastLook(c), now) >= CHECK_AFTER;
  const button = (label, onclick, className = 'second wide') => h('button', { type: 'button', className, onclick }, label);
  const link = (url, label) => h('a', { href: url, target: '_blank', rel: 'noopener' }, label);
  const hint = (...words) => h('p', { className: 'hint' }, words);
  const bullets = (items) => h('ul', {}, items.map((x) => h('li', {}, x)));
  const row = (title, sub, onclick, flag = '') => h('li', {}, h('button', { type: 'button', className: 'card', onclick },
    h('span', { className: 'words' }, h('strong', {}, title), sub && h('span', { className: 'sub' }, sub)), flag && h('span', { className: 'flag low' }, flag)));
  const rows = (items) => items.length > 0 && h('ul', { className: 'cards' }, items);
  const pick = (options, value) => {
    const el = h('select', {}, options.map(([v, label]) => h('option', { value: v }, label)));
    el.value = value;
    return el;
  };
  const backTo = (screen) => ({ closeLabel: 'Back', leave: async () => { await screen(); return false; } });
  const source = (url) => (url.startsWith(UMD) ? 'University of Maryland Extension' : url.startsWith(PSU) ? 'Penn State Extension' : 'Iowa State University Extension');
  const askExtension = () => [h('h3', {}, 'Ask a person'),
    h('p', {}, 'Your county’s Penn State Master Gardeners can look at a photo or a sample. ', link(HOTLINE, 'Find your county’s garden hotline'), '.'),
    h('p', {}, 'The Penn State Plant Disease Clinic also takes photos and samples, free for people in Pennsylvania. ', link(CLINIC, 'How to send one'), '.')];
  const NO_PHOTOS = 'This app can’t tell from a photo. Answer a few questions and compare.';
  const TIMING = 'Usual timing for Pennsylvania, Zone 7a. It is an estimate, mostly from Maryland and Penn State guides, and a warm or cool year can shift it by weeks.';

  const screen = (make) => async (...args) => {
    try { await make(...args); } catch (err) { fail('The garden doctor could not be opened. Try again.')(err); }
  };

  /* A form that warns before losing changes. `save` and `remove` change the record. */
  function formSheet(title, parts, { back, save, remove = null, what, ready = async () => {} }) {
    let dirty = false;
    const done = h('button', { className: 'wide' }, 'Save');
    openSheet(title, h('form', { oninput: () => { dirty = true; }, onsubmit: async (e) => {
      e.preventDefault();
      if (done.disabled) return;
      done.disabled = true;
      try { await ready(); await change(save); await back(); toast('Saved.'); } catch (err) { done.disabled = false; fail('This was not saved. Try again.')(err); }
    } }, parts, done, remove && button(`Delete ${what}`, async () => {
      if (!(await ask(`Delete ${what}?`, 'It can’t be undone.', 'Delete'))) return;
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
    const { cases } = await load();
    const open = cases.filter((c) => !c.closed);
    answers = { plant: '', crop: 'Any', parts: new Set(), signs: new Set() };
    openSheet('Garden doctor', [
      h('p', { className: 'notice' }, NO_PHOTOS),
      rows([
        row('What is wrong with my plant?', 'Pick the plant and what you see', showQuestions),
        row('My cases', cases.length ? `${open.length} open, ${cases.length - open.length} closed` : 'Keep track of a problem and what you tried', showCases, open.some((c) => needsLook(c, today())) && 'Look again'),
        row('What to watch for', `Usual problems in ${monthName(new Date().getMonth() + 1)}`, () => showWatch()),
        row('Insects that help', 'Good ones to leave alone', () => showList('helper')),
        row('Common weeds', 'What they look like and how to clear them', () => showList('weed')),
        row('All problems', 'The whole guide, A to Z', () => showList('trouble')),
      ]),
      ...askExtension(),
    ]);
  });

  /* ---------- Questions ---------- */
  let answers; // set fresh each time the main screen opens

  /* The plant from the questions, to start a new case with. */
  function chosenPlant() {
    if (!answers?.plant) return {};
    return answers.plant.startsWith('seed:') ? { seedId: answers.plant.slice(5) } : { plant: answers.crop === 'Any' ? '' : CROPS[answers.crop] };
  }

  function showQuestions() {
    const mine = seeds.filter((s) => !s.wish).sort(byName);
    const plant = h('select', {},
      h('option', { value: '' }, 'Choose one'),
      mine.length > 0 && h('optgroup', { label: 'Your seeds' }, mine.map((s) => h('option', { value: `seed:${s.id}` }, s.name))),
      h('optgroup', { label: 'Any garden' }, Object.entries(CROPS).map(([key, label]) => h('option', { value: key }, label))));
    plant.value = answers.plant;
    const spots = h('div', { className: 'chips wrap', role: 'group', 'aria-label': 'Where you see it' });
    const checks = h('div', {});
    const go = button('See what matches', () => {
      if (!answers.plant) { toast('Choose the plant first.'); return; }
      if (![...answers.signs].some((s) => SIGNS[s][0] !== 'sky')) { toast('Check at least one thing you see.'); return; }
      showMatches();
    }, 'wide');

    /* Only asks about signs that this plant's problems can have. */
    const drawChecks = () => {
      const useful = new Set(PROBLEMS.filter((p) => fits(p, answers.crop)).flatMap((p) => p.signs));
      const asked = (part) => Object.entries(SIGNS).filter(([key, [where]]) => useful.has(key) && where.split(' ').includes(part));
      const parts = Object.keys(PARTS).filter((part) => asked(part).length);
      spots.replaceChildren(...parts.map((part) => h('button', { type: 'button', className: 'chip', 'aria-pressed': String(answers.parts.has(part)), onclick: () => {
        if (!answers.parts.delete(part)) answers.parts.add(part);
        drawChecks();
      } }, PARTS[part])));
      const shown = parts.filter((part) => answers.parts.has(part));
      // An answer counts only while you can see it on the screen.
      const visible = new Set(shown.flatMap((part) => asked(part).map(([key]) => key)));
      answers.signs = new Set([...answers.signs].filter((key) => visible.has(key)));
      checks.replaceChildren(...shown.map((part) => h('fieldset', {}, h('legend', {}, PARTS[part]), asked(part).map(([key, [, label]]) => {
        const box = h('input', { type: 'checkbox', value: key, checked: answers.signs.has(key) });
        box.addEventListener('change', () => {
          if (box.checked) answers.signs.add(key); else answers.signs.delete(key);
          for (const twin of checks.querySelectorAll(`input[value="${key}"]`)) twin.checked = box.checked;
        });
        return h('label', { className: 'check' }, box, h('span', {}, label));
      }))));
    };
    plant.addEventListener('change', () => {
      const seed = mine.find((s) => `seed:${s.id}` === plant.value);
      answers.plant = plant.value;
      answers.crop = seed ? cropOf(seed) : plant.value || 'Any';
      drawChecks();
    });
    drawChecks();
    openSheet('What is wrong?', [
      hint(NO_PHOTOS), field('Which plant?', plant),
      h('h3', {}, 'Where do you see it?'), hint('Tap all that fit, then check what you see.'), spots, checks, go,
    ], backTo(show));
  }

  function showMatches() {
    const chosen = [...answers.signs];
    const found = match(answers.crop, chosen, new Date().getMonth() + 1);
    const back = () => showMatches();
    const card = ({ p, same }) => row(p.name, `${same.length} of ${plural(chosen.length, 'answer')} ${same.length === 1 ? 'matches' : 'match'}: ${same.map((s) => SIGNS[s][1].toLowerCase()).join('; ')}`,
      () => open(p.id, back), p.kind === 'helper' && 'Helpful');
    const part = (level) => rows(found.filter((x) => x.level === level).map(card));
    openSheet('What matches', [
      chosen.some((s) => SIGNS[s][0] === 'weed') && beCareful(),
      h('p', { className: 'notice' }, 'These are places to start, not a sure answer. Open each one and compare it with your plant.'),
      chosen.length === 1 && hint('You checked one thing. Go back and add more for a better list.'),
      ...[0, 1].flatMap((level) => (found.some((x) => x.level === level) ? [h('h3', {}, LEVELS[level]), part(level)] : [])),
      found.some((x) => x.level === 2) && h('details', { open: found[0].level === 2 }, h('summary', {}, LEVELS[2]), part(2)),
      !found.length && h('p', { className: 'empty' }, 'Nothing in this guide matches. Go back and try other answers, or ask a person.'),
      button('Save this as a case', () => showCaseForm(null, chosenPlant(), back)),
      ...askExtension(),
    ], backTo(showQuestions));
  }

  /* ---------- One problem ---------- */
  /* Shows one entry. `back` is the screen to go back to; without it the button closes the sheet. */
  const open = screen(async (id, back = null) => {
    const p = BY_ID.get(id);
    if (!p) { toast('That page is not in the guide.'); return; }
    const { cases } = await load();
    const again = () => open(id, back);
    const before = cases.filter((c) => c.problem === id);
    const part = (title, body) => body && [h('h3', {}, title), Array.isArray(body) ? bullets(body) : h('p', {}, body)];
    openSheet(p.name, [
      p.danger && h('p', { className: 'notice' }, h('strong', {}, 'Dangerous. Don’t touch it.')),
      hint(KINDS[p.kind], p.crops.includes('All') ? '' : ` · ${p.crops.map((c) => CROPS[c]).join(', ')}`),
      part('What you see', p.see), part('How it helps', p.good), part('How to tell it apart', p.tell),
      p.when && part('When it is likely', p.when), p.when && hint(p.months.length ? `Watch in ${p.months.map(monthName).join(', ')}. ` : '', TIMING),
      part('What to do first', p.steps),
      p.spray && [h('h3', {}, 'If that is not enough'), h('p', {}, `Look for a product made for your plant with this kind of active ingredient: ${p.spray}.`), h('p', {}, h('strong', {}, 'Follow the label, it’s the law.'), ' Don’t spray plants in bloom. It can kill bees.')],
      part('How to prevent it', p.stop),
      tried(before, (c) => showCase(c.id, again)),
      HELP[p.kind] && part('When to get help', p.help || HELP[p.kind]),
      p.kind !== 'helper' && button('Save this as a case', () => showCaseForm(null, { problem: id, ...(back && chosenPlant()) }, again), 'wide'),
      h('p', {}, 'Pictures and more: ', link(p.from, source(p.from))),
      p.kind !== 'helper' && askExtension(),
    ].flat(2), back ? backTo(back) : {});
  });

  /* What was tried for the same problem before, and how it went. */
  function tried(cases, go) {
    const all = cases.flatMap((c) => c.tries.filter((t) => t.worked).map((t) => ({ ...t, c }))).sort((a, b) => b.date.localeCompare(a.date));
    const part = (title, some) => some.length > 0 && [h('h3', {}, title), h('ul', { className: 'pairs' }, some.map((t) => h('li', {},
      h('button', { type: 'button', className: 'plain link', onclick: () => go(t.c) }, t.what), h('span', { className: 'why' }, `${t.c.plant}, ${longDay(t.date)}`))))];
    return [part('What worked for you before', all.filter((t) => t.worked === 'better')), part('What did not help before', all.filter((t) => t.worked !== 'better'))].flat();
  }

  const beCareful = () => h('p', { className: 'notice' }, h('strong', {}, 'Don’t touch a plant you can’t name. '),
    'Poison ivy is often a vine with leaves in threes. Giant hogweed and poison hemlock are tall, with white flowers shaped like umbrellas. Hogweed sap can burn skin and blind eyes. Never burn these plants. Take a photo from a distance and ask your Extension office.');

  /* ---------- Lists ---------- */
  function showList(kind) {
    const titles = { helper: 'Insects that help', weed: 'Common weeds', trouble: 'All problems' };
    const shown = PROBLEMS.filter((p) => (kind === 'trouble' ? isTrouble(p) : p.kind === kind)).sort(byName);
    const again = () => showList(kind);
    openSheet(titles[kind], [
      kind === 'helper' && h('p', {}, 'These eat pests or pollinate your crops. Leave them be, and think twice before spraying anything.'),
      kind === 'weed' && beCareful(),
      kind === 'weed' && h('p', {}, 'Pull weeds while they are small, before they make seed, and when the soil is damp. Then cover bare soil with mulch. ', link(`${UMD}manage-weeds-without-chemicals-maryland`, 'More about weeding without sprays'), '.'),
      rows(shown.map((p) => row(p.name, kind === 'trouble' ? KINDS[p.kind] : p.see, () => open(p.id, again)))),
    ], backTo(show));
  }

  function showWatch(month = new Date().getMonth() + 1) {
    const crops = [...new Set(seeds.filter((s) => !s.wish).map(cropOf))].filter((c) => c !== 'Any');
    const now = PROBLEMS.filter((p) => isTrouble(p) && p.months.includes(month)).sort(byName);
    const onCrops = (p) => p.crops.filter((c) => (crops.length ? crops.includes(c) : CROPS[c]));
    const again = () => showWatch(month);
    const yours = now.filter((p) => onCrops(p).length);
    const any = now.filter((p) => p.crops.includes('All'));
    const choose = pick(Array.from({ length: 12 }, (_, i) => [i + 1, monthName(i + 1)]), month);
    choose.addEventListener('change', () => showWatch(Number(choose.value)));
    openSheet('What to watch for', [
      field('Month', choose), hint(TIMING),
      h('h3', {}, crops.length ? 'On your crops' : 'On garden crops'),
      !crops.length && hint('Add your seeds to see only the crops you grow.'),
      rows(yours.map((p) => row(p.name, onCrops(p).map((c) => CROPS[c]).join(', '), () => open(p.id, again)))) || h('p', {}, `Nothing special in ${monthName(month)}.`),
      any.length > 0 && h('h3', {}, 'On any plant'), rows(any.map((p) => row(p.name, p.when, () => open(p.id, again)))),
    ], backTo(show));
  }

  /* ---------- Cases ---------- */
  const thumb = (c) => c.photo && h('img', { className: 'thumb', src: c.photo, alt: '' });
  const showCases = screen(async () => {
    const { cases } = await load();
    const now = today();
    const newest = [...cases].reverse().sort((a, b) => b.date.localeCompare(a.date));
    const item = (c) => h('li', {}, h('button', { type: 'button', className: 'card', onclick: () => showCase(c.id) }, thumb(c),
      h('span', { className: 'words' }, h('strong', {}, nameOf(c.problem)), h('span', { className: 'sub' }, [c.plant, c.bed, longDay(c.date)].filter(Boolean).join(' · '))),
      needsLook(c, now) && h('span', { className: 'flag low' }, 'Look again')));
    const closed = newest.filter((c) => c.closed);
    openSheet('My cases', [
      button('Add a case', () => showCaseForm(null, {}, showCases), 'wide'),
      !cases.length && h('p', { className: 'empty' }, 'No cases yet. Save a problem here to remember what you tried and what worked.'),
      newest.length > closed.length && h('h3', {}, 'Open'), rows(newest.filter((c) => !c.closed).map(item)),
      closed.length > 0 && h('h3', {}, 'Closed'), rows(closed.map(item)),
    ], backTo(show));
  });

  const showCase = screen(async (id, back = showCases) => {
    const { cases } = await load();
    const c = cases.find((x) => x.id === id);
    if (!c) { await back(); return; }
    const again = () => showCase(id, back);
    const now = today();
    const tries = [...c.tries].reverse().sort((a, b) => b.date.localeCompare(a.date));
    const facts = [['Plant', c.plant], ['Bed', c.bed], ['First seen', longDay(c.date)], ['Last looked at', longDay(lastLook(c))], ['Closed', c.closed && longDay(c.closed)], ['Notes', c.notes]].filter(([, v]) => v);
    const details = () => h('dl', {}, facts.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]));
    const update = (edit, message) => async (e) => {
      const at = e.currentTarget;
      at.disabled = true;
      try { await change((doc) => edit(caseIn(doc, id))); await again(); toast(message); } catch (err) { at.disabled = false; fail('That was not saved. Try again.')(err); }
    };
    openSheet(nameOf(c.problem), [
      needsLook(c, now) && h('p', { className: 'notice' }, `It has been ${daysSince(lastLook(c), now)} days since you looked at this plant.`),
      c.photo && h('div', { className: 'photos' }, h('img', { src: c.photo, alt: `Photo of ${c.plant}` })),
      details(),
      !c.closed && button('I looked at it today', update((x) => { x.checked = now; }, 'Saved. You’ll be asked again in a week.'), 'wide'),
      c.problem && button(`Read about ${nameOf(c.problem)}`, () => open(c.problem, again)),
      h('h3', {}, 'What you tried'),
      tries.length ? h('ul', { className: 'pairs' }, tries.map((t) => h('li', {}, h('button', { type: 'button', className: 'plain link', onclick: () => showTryForm(c, t, again) }, t.what),
        h('span', { className: 'why' }, `${longDay(t.date)}. ${t.worked ? WORKED[t.worked] : 'Too soon to tell. Tap to say how it went'}.`))))
        : hint('Nothing yet. Write down each thing you try, so next year you’ll know what worked.'),
      button('Add something you tried', () => showTryForm(c, null, again)),
      ...(c.problem ? tried(cases.filter((x) => x.problem === c.problem && x.id !== id), (x) => showCase(x.id, again)) : []),
      c.closed ? button('Open this case again', update((x) => { x.closed = ''; x.checked = now; }, 'Opened again.')) : button('Close this case', update((x) => { x.closed = now; }, 'Case closed.')),
      button('Edit this case', () => showCaseForm(c, {}, again, back)),
      Library.printButton('Print this case', () => [h('section', {}, h('h1', {}, nameOf(c.problem)), details(),
        tries.length > 0 && h('h3', {}, 'What was tried'), tries.length > 0 && bullets(tries.map((t) => `${longDay(t.date)}: ${t.what}. ${WORKED[t.worked]}.`)),
        c.photo && h('img', { src: c.photo, alt: '' }))]),
      ...askExtension(),
    ], backTo(back));
  });

  const toDataUrl = (blob) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  /* A small copy that fits in the saved record. */
  async function smallPhoto(file) {
    for (const side of [640, 420]) {
      const url = picture(await toDataUrl(await Store.shrink(file, side)));
      if (url) return url;
    }
    return Store.thumbnail(file);
  }

  /* `start` fills in a new case. `gone` is where to go after deleting. */
  const showCaseForm = screen(async (old, start, back, gone = back) => {
    const garden = await Store.getGarden();
    const c = old || { problem: '', seedId: '', plant: '', bedId: '', bed: '', date: today(), photo: '', notes: '', ...start };
    const id = old?.id ?? crypto.randomUUID();
    const mine = seeds.filter((s) => !s.wish || s.id === c.seedId).sort(byName);
    const beds = (garden?.beds || []).filter((b) => b.kind === 'bed').map((b) => [b.id, b.name]);
    if (c.bedId && !beds.some(([key]) => key === c.bedId)) beds.push([c.bedId, c.bed || 'Bed']); // the bed was taken off the map
    const problem = pick([['', 'Not sure yet'], ...PROBLEMS.filter((p) => p.kind !== 'helper').sort(byName).map((p) => [p.id, p.name])], c.problem);
    const seed = pick([['', 'Another plant'], ...mine.map((s) => [s.id, s.name])], mine.some((s) => s.id === c.seedId) ? c.seedId : '');
    const plant = textBox(c.plant, { required: true, maxLength: 80, pattern: '.*\\S.*', placeholder: 'Tomatoes' });
    const plantField = field('Plant name', plant);
    const syncPlant = () => { plantField.hidden = plant.disabled = Boolean(seed.value); };
    seed.addEventListener('change', syncPlant);
    syncPlant();
    const bed = pick([['', 'None'], ...beds], c.bedId);
    const date = textBox(c.date, { type: 'date', required: true, max: today() });
    const notes = h('textarea', { rows: 4, maxLength: 2000, value: c.notes });

    let photo = c.photo;
    let job = Promise.resolve();
    const frame = h('div', { className: 'photos' });
    const drawPhoto = () => frame.replaceChildren(...(photo ? [h('figure', {}, h('img', { src: photo, alt: 'Photo of the problem' }),
      button('Remove photo', () => { photo = ''; form.touched(); drawPhoto(); }, 'second small'))] : []));
    const addPhoto = ([file]) => {
      form.touched();
      job = job.then(async () => {
        try { photo = await smallPhoto(file); drawPhoto(); } catch (err) { fail('That photo could not be read. Try another.')(err); }
      });
    };
    const form = formSheet(old ? 'Edit case' : 'New case', [
      field('What do you think it is?', problem), mine.length > 0 && field('Plant', seed), plantField,
      beds.length > 0 && field('Bed', bed), field('First seen', date),
      h('fieldset', {}, h('legend', {}, 'Photo'), frame, h('div', { className: 'row' },
        fileButton('Take photo', { accept: 'image/*', capture: 'environment' }, addPhoto), fileButton('Choose photo', { accept: 'image/*' }, addPhoto)),
      hint('For your own record. The app can’t tell anything from it.')),
      field('Notes', notes),
    ], {
      back: old ? back : () => showCase(id, back), what: 'this case', ready: () => job,
      save: (doc) => {
        const now = old ? caseIn(doc, id) : { tries: [], checked: '', closed: '' };
        const s = mine.find((x) => x.id === seed.value);
        put(doc.cases, { ...now, id, problem: problem.value, seedId: s?.id || '', plant: s?.name || plant.value.trim(),
          bedId: bed.value, bed: beds.find(([key]) => key === bed.value)?.[1] || '', date: date.value, photo, notes: notes.value.trim() });
      },
      remove: old && { edit: (doc) => { doc.cases = doc.cases.filter((x) => x.id !== id); }, back: gone },
    });
    drawPhoto();
  });

  function showTryForm(c, old, back) {
    const what = textBox(old?.what, { required: true, maxLength: 200, pattern: '.*\\S.*', placeholder: 'Picked off the spotted leaves' });
    const date = textBox(old?.date ?? today(), { type: 'date', required: true, max: today() });
    const worked = pick(Object.entries(WORKED), old?.worked ?? '');
    const id = old?.id ?? crypto.randomUUID();
    formSheet('What you tried', [field('What did you do?', what), field('Date', date), field('Did it work?', worked, 'You can come back and change this later.')], {
      back, what: 'this step',
      save: (doc) => {
        const now = caseIn(doc, c.id);
        put(now.tries, { id, date: date.value, what: what.value.trim(), worked: worked.value });
        now.checked = today();
      },
      remove: old && { edit: (doc) => { const now = caseIn(doc, c.id); now.tries = now.tries.filter((t) => t.id !== id); } },
    });
  }

  /* ---------- Reminders ---------- */
  async function due(now = new Date()) {
    try {
      const { cases } = await load();
      const on = iso(now);
      return cases.filter((c) => needsLook(c, on)).map((c) => ({ text: `Check on ${c.plant}${c.bed ? ` in ${c.bed}` : ''}${c.problem ? `: ${nameOf(c.problem)}` : ''}` }));
    } catch (err) { console.error(err); return []; }
  }

  return { show, clean, due, forType, open, problemName: (id) => BY_ID.get(id)?.name || '' };
})();
