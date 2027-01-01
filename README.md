# Gather & Grow

A free seed and garden app for iPhone. It runs from the Home Screen, with no App Store, account or subscription.

- **Scan** a packet's barcode. A new code opens a form to fill in once; after that, scanning it opens the seed.
- **Photos** of the packet or the seeds, taken in the app or chosen from the phone.
- **Counts** of packets with + and −, and of the actual seeds inside them, plus flags for Low, Out and Old seed.
- **Germination rate** for each seed, from the packet or your own test.
- **Garden map**: label the beds on a picture, and get a plan for each bed with crop rotation, how many plants fit, where each one goes and how many seeds to start. One tap takes those seeds off your count.
- **Today**: jobs to do now, missed and coming up, your own jobs, and a seed shopping list. Checking off a job moves the ones that depend on it.
- **Wish list** and a warning when you already have a variety.
- **Seed details** such as depth, spacing, height, sun, lot number and price, plus germination tests and how many seeds to start.
- **Kitchen**: harvest log, yearly goals, how much to grow for a number of jars, and a pantry.
- **Garden care**: soil and bed records, seed trays, tools and compost.
- **Library**: herbs, seed saving and printable planner pages.
- **Ask a question**: answers from your own records and the guides in the app. It isn't an AI chat.
- **Month by month**: what each bed looks like through the year, and a photo album.
- **Garden doctor**: answer a few questions about a sick plant, compare, and keep notes on what worked.
- **Preserving**: canning, freezing, drying and fermenting guides, tested times for your elevation, and a batch log.
- **Trees, water and more**: fruit trees and berries, watering amounts, greenhouse, new beds and native plants.
- **Selling**: products, batches, orders, costs and labels.
- **Family**: jobs for each person, a page for each child, safety, and a care sheet for when you're away.
- **Weather**: off until you turn it on. Frost warnings and rain from the National Weather Service.
- **Plant tags** to print and scan, and a **Year report**.
- **Planting guide** on every seed: category, frost hardiness, when and how deep to plant, spacing and more, from the packet or from growing guides.
- **Calendar** for starting seeds, planting out and second sowings, counted from your average frosts.
- **Packet reader**: a photo of the packet fills in the name, type, brand, days, germination, year and barcode it can read.
- **Example photos** of the grown plant and harvest for each vegetable.
- **Journal** for each seed: notes, photos, harvest and how it went.
- **Companion plants** for each vegetable, marked as research-backed, practical or tradition.
- **Search and filters**, including what to sow this month.
- **Works with no signal** after it has been opened once.

## Good to know

- A barcode holds only a number, so the app can't look up the variety name by itself.
- If you turn on Weather, your location is rounded and sent to the National Weather Service. It is never in a backup.
- Canning times come from the National Center for Home Food Preservation and the USDA guide. Always open the tested recipe too.
- Seeds and photos are saved only on that phone. Use **Backup** (under More) often, and keep the file somewhere else.
- The "Old" flag uses typical seed life by type. Change the numbers in `SEED_LIFE` at the top of `app.js`.

## Try it on this Mac

    python3 -m http.server 8141 --bind 127.0.0.1 --directory seed-catalog

Then open http://localhost:8141.

## Put it on an iPhone

1. The app is live at https://codeandcoffee932.github.io/seed-catalog/ (GitHub Pages, free).
2. Open that address in Safari, tap **Share**, then **Add to Home Screen**.
3. Open it from the new icon *before* adding seeds. Safari and the Home Screen app don't share saved seeds.

Keep the same web address later on: the saved seeds belong to that address. Make a backup before moving it.

## Changing the app

When any file changes, raise the number in `sw.js` (`seed-catalog-v15`) and `VERSION` in `app.js` together. Phones then offer the update.

If a phone is stuck on an old copy, open `fresh.html` at the app's address in Safari. It clears the old app files, never the seeds. Give the icon and `app.webmanifest` new file names when they change, because phones hold on to the old ones.

The app was first called Seed Catalog. The storage, backup and web address names still say `seed-catalog`: changing them would lose saved seeds.

## Files

`app.js` screens · `plants.js` facts for each plant · `guide.js` planting times and companions · `planner.js` bed planning · `garden.js` garden map · `today.js` jobs and shopping list · `kitchen.js` harvests and pantry · `care.js` soil, trays and tools · `ask.js` questions · `months.js` month view and album · `doctor.js` plant problems · `preserve.js` canning and batches · `grounds.js` trees, water and native plants · `market.js` selling · `family.js` family and safety · `weather.js` forecast · `tags.js` plant tags · `report.js` year report · `chores.js` extra jobs · `library.js` herbs, seed saving and printing · `store.js` saving, photos and backups · `scanner.js` barcodes · `sw.js` offline use ·
`vendor/zxing` the barcode reader

## Credits

Barcode reading uses [zxing-wasm](https://github.com/Sec-ant/zxing-wasm) 3.1.9 (MIT License), built from
[ZXing-C++](https://github.com/zxing-cpp/zxing-cpp) (Apache License 2.0). Both files are unmodified. Keep the license files in `vendor/zxing` with them.

The packet reader in `vendor/ocr` uses PaddleOCR's PP-OCRv5 mobile models (Apache 2.0) and ONNX Runtime Web (MIT).
It runs on the phone and is downloaded the first time it is used (about 26 MB).

Example plant photos are from Wikimedia Commons, made smaller. Each keeps its own license, listed with its
photographer in `examples.js` and under the photo in the app.

## Garden sources

- Planting times: [Johnny's Selected Seeds](https://www.johnnyseeds.com/growers-library/seed-planting-schedule-calculator.html)
  and [Purdue Extension HO-186](https://ag.purdue.edu/department/hla/extension/extension-publications-library/ext-pubs/ho-186-w.html).
- Pairings marked "Studies": [University of Minnesota Extension](https://extension.umn.edu/planting-and-growing-guides/companion-planting-home-gardens).
  Pairings marked "Tradition" and "Practical" are common garden advice.
- Second sowings: [University of Minnesota Extension](https://extension.umn.edu/planting-and-growing-guides/planting-vegetables-midsummer-fall-harvest) and Purdue HO-186.
- Plant spacing: [Virginia Cooperative Extension 426-335](https://www.pubs.ext.vt.edu/426/426-335/426-335.html).
- Rotation: [Iowa State](https://yardandgarden.extension.iastate.edu/how-to/crop-rotation-vegetable-garden) and
  [Washington State](https://extension.wsu.edu/snohomish/croprotation/) suggest three to four years.
- Default frost dates: April 27 and October 17, on the cautious side for the area. Change them in the app under Calendar.

## Copyright

Copyright © 2026 Anthony Tocco. All rights reserved. See [LICENSE](LICENSE).
