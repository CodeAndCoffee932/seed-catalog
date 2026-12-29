# Seed Catalog

A free seed inventory app for iPhone. It runs from the Home Screen, with no App Store, account or subscription.

- **Scan** a packet's barcode. A new code opens a form to fill in once; after that, scanning it opens the seed.
- **Photos** of the packet or the seeds, taken in the app or chosen from the phone.
- **Counts** with + and −, plus flags for Low, Out and Old seed.
- **Germination rate** for each seed, from the packet or your own test.
- **Planting plan** with dates to start indoors, sow and plant out, counted from your average last frost.
- **Companion plants** for each vegetable, marked as research-backed, practical or tradition.
- **Search and filters**, including what to sow this month.
- **Works with no signal** after it has been opened once.

## Good to know

- A barcode holds only a number, so the app can't look up the variety name by itself.
- Seeds and photos are saved only on that phone. Use **Backup** often, and keep the file somewhere else.
- The "Old" flag uses typical seed life by type. Change the numbers in `SEED_LIFE` at the top of `app.js`.

## Try it on this Mac

    python3 -m http.server 8141 --bind 127.0.0.1 --directory seed-catalog

Then open http://localhost:8141.

## Put it on an iPhone

1. The app is live at https://codeandcoffee932.github.io/seed-catalog/ (GitHub Pages, free).
2. Open that address in Safari, tap **Share**, then **Add to Home Screen**.
3. Open it from the new icon *before* adding seeds. Safari and the Home Screen app don't share saved seeds.

Keep the same web address later on: the saved seeds belong to that address. Make a backup before moving it.

## Files

`app.js` screens · `guide.js` planting times and companions · `store.js` saving, photos and backups · `scanner.js` barcodes · `sw.js` offline use ·
`vendor/zxing` the barcode reader

## Credits

Barcode reading uses [zxing-wasm](https://github.com/Sec-ant/zxing-wasm) 3.1.9 (MIT License), built from
[ZXing-C++](https://github.com/zxing-cpp/zxing-cpp) (Apache License 2.0). Both files are unmodified. Keep the license files in `vendor/zxing` with them.

## Garden sources

- Planting times: [Johnny's Selected Seeds](https://www.johnnyseeds.com/growers-library/seed-planting-schedule-calculator.html)
  and [Purdue Extension HO-186](https://ag.purdue.edu/department/hla/extension/extension-publications-library/ext-pubs/ho-186-w.html).
- Pairings marked "Studies": [University of Minnesota Extension](https://extension.umn.edu/planting-and-growing-guides/companion-planting-home-gardens).
  Pairings marked "Tradition" and "Practical" are common garden advice.
- Default frost date: April 27, the later end of published estimates for the area. Change it in the app under Plan.

## Copyright

Copyright © 2026 Anthony Tocco. All rights reserved. See [LICENSE](LICENSE).
