/* Weather for the garden. Off until you turn it on; then a rounded location goes to
   the US National Weather Service and nowhere else. Kept as one saved record with the
   id 'weather'. The service is free and needs no account or key:
     https://www.weather.gov/documentation/services-web-api
   It asks programs to name themselves, but a browser sends its own name and doesn't allow another. */
const Weather = (() => {
  const ID = 'weather';
  const API = 'https://api.weather.gov';
  const WAIT = 10000;            // give up on the service after this long
  const REST = 30 * 60000;       // leave this long between checks, unless tapped
  const FRESH = 24 * 3600000;    // older forecasts give no advice
  const KEEP = 800;              // days of highs, lows and rain

  /* ---------- Garden facts ----------
     33 to 36°F is when frost advisories are given, 28°F is about where covers stop
     helping and where cool-weather plants start to be hurt: Iowa State Extension.
     Waiting to plant out, and what frost does to tender crops: NC State Extension. */
  const IOWA_FROST = ['Iowa State Extension', 'https://yardandgarden.extension.iastate.edu/how-to/how-protect-plants-frost-and-freeze'];
  const NC_FROST = ['NC State Extension', 'https://buncombe.ces.ncsu.edu/news/frost-and-freeze-protection-for-vegetables/'];
  const WATER = ['Iowa State Extension', 'https://yardandgarden.extension.iastate.edu/how-to/watering-home-vegetable-garden'];
  const HEAT = ['University of Maryland Extension', 'https://extension.umd.edu/resource/poor-blossom-and-fruit-set-vegetables'];
  const LEAVES = ['University of Kentucky Extension', 'https://plantpathology.mgcafe.uky.edu/files/PPFS-VG-38.pdf'];
  const DEGREES = ['Penn State Extension', 'https://extension.psu.edu/understanding-growing-degree-days'];
  const SOIL = ['Oregon State Extension', 'https://extension.oregonstate.edu/catalog/soil-temperature-conditions-vegetable-seed-germination'];
  const WATCH = 36;
  const FROST = 32;
  const HARD = 28;
  const INCH = 1;                // inches of water most vegetable gardens need in a week
  /* A day this hot makes these crops drop flowers or set less fruit. */
  const TOO_HOT = { Bean: 85, Tomato: 95, Pepper: 95 };
  /* Soil temperature for seeds: [lowest, best], °F. Crops the page doesn't list are left out. */
  const SPROUT = {
    Bean: [60, 80], Beet: [40, 85], Cabbage: [40, 85], Carrot: [40, 80], Corn: [50, 95], Cucumber: [60, 95], Eggplant: [60, 85],
    Lettuce: [35, 75], Melon: [60, 90], Onion: [35, 75], Pea: [40, 75], Pepper: [60, 85], Pumpkin: [60, 95], Radish: [40, 85],
    Spinach: [35, 70], Squash: [60, 95], Tomato: [50, 85], Watermelon: [60, 95],
  };

  /* ---------- Dates ---------- */
  const iso = (d) => d.toLocaleDateString('en-CA'); // 2027-01-31
  const noon = (day) => new Date(`${day}T12:00`);
  const addDays = (day, n) => { const d = noon(day); d.setDate(d.getDate() + n); return iso(d); };
  const today = () => iso(new Date());
  const span = (from, to) => Math.round((noon(to) - noon(from)) / 86400000) + 1;
  const weekday = (day) => noon(day).toLocaleDateString('en-US', { weekday: 'long' });
  const dayName = (day) => (day === today() ? 'Today' : day === addDays(today(), 1) ? 'Tomorrow' : noon(day).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }));
  const clock = (time) => new Date(time).toLocaleString('en-US', { weekday: 'long', hour: 'numeric', minute: '2-digit' });
  const plural = (n, one, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
  function age(time) {
    const minutes = Math.max(0, Math.round((Date.now() - time) / 60000));
    if (minutes < 2) return 'just now';
    if (minutes < 60) return `from ${minutes} minutes ago`;
    return minutes < 2880 ? `from ${plural(Math.round(minutes / 60), 'hour')} ago` : `from ${Math.round(minutes / 1440)} days ago`;
  }
  const isRecent = (time) => Math.abs(Date.now() - time) < FRESH;

  /* ---------- Saved record ---------- */
  const text = (v, most = 200) => (typeof v === 'string' ? v.slice(0, most) : '');
  const between = (v, low, high) => (typeof v === 'number' && v >= low && v <= high ? v : null);
  const time = (v) => between(v, 1, 8.64e15);
  const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
  const plain = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const isDay = (v) => {
    const d = typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) ? new Date(`${v}T00:00Z`) : null;
    return Boolean(d) && !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
  };
  const round2 = (v) => Math.round(v * 100) / 100;
  const degrees = (v) => between(v, -80, 140);
  const inches = (v) => between(v, 0, 60);
  /* Location rounded to about half a mile, before it is saved or sent. */
  const place = (v, most) => (between(v, -most, most) === null ? null : round2(v));

  const cleanForecast = (f) => (time(f?.at) ? {
    at: f.at, now: degrees(f.now), wind: between(f.wind, 0, 250), humid: between(f.humid, 0, 100),
    days: list(f.days).filter((d) => isDay(d.date)).slice(0, 10).map((d) => ({ date: d.date, high: degrees(d.high), low: degrees(d.low), chance: between(d.chance, 0, 100),
      rain: inches(d.rain), wind: between(d.wind, 0, 250), humid: between(d.humid, 0, 100), words: text(d.words, 80) })),
  } : null);

  /* Takes anything and keeps only what is valid. No location means off. */
  function clean(doc) {
    const d = plain(doc);
    const lat = place(d.lat, 90);
    const lon = place(d.lon, 180);
    const on = d.on === true && lat !== null && lon !== null;
    const grid = on && /^[A-Z]{3}$/.test(text(d.grid?.office)) && Number.isInteger(d.grid.x) && Number.isInteger(d.grid.y) && time(d.grid.at)
      ? { office: d.grid.office, x: d.grid.x, y: d.grid.y, at: d.grid.at, stations: (Array.isArray(d.grid.stations) ? d.grid.stations : []).filter((s) => /^[A-Za-z0-9]{3,12}$/.test(text(s))).slice(0, 2) } : null;
    const last = addDays(today(), 10);
    return {
      id: ID, on, lat: on ? lat : null, lon: on ? lon : null, grid,
      forecast: on ? cleanForecast(d.forecast) : null,
      alerts: on ? list(d.alerts).filter((a) => text(a.event)).slice(0, 10).map((a) => ({ event: text(a.event), headline: text(a.headline, 400), ends: time(a.ends), more: text(a.more, 4000), todo: text(a.todo, 4000) })) : [],
      alertsAt: on ? time(d.alertsAt) : null,
      tried: on ? time(d.tried) : null,
      pastOn: on && isDay(d.pastOn) ? d.pastOn : '',
      days: Object.fromEntries(Object.entries(plain(d.days)).filter(([day, x]) => isDay(day) && day <= last && x && typeof x === 'object')
        .map(([day, x]) => [day, { high: degrees(x.high), low: degrees(x.low), rain: inches(x.rain), measured: x.measured === true, rainMeasured: x.rainMeasured === true }])
        .filter(([, x]) => x.high !== null || x.low !== null || x.rain !== null).sort(([a], [b]) => a.localeCompare(b)).slice(-KEEP)),
      gauge: Object.fromEntries(Object.entries(plain(d.gauge)).filter(([day, v]) => isDay(day) && inches(v) !== null)),
      soil: list(d.soil).filter((x) => text(x.id) && isDay(x.date) && between(x.temp, 0, 130) !== null).map((x) => ({ id: x.id, date: x.date, temp: x.temp, where: text(x.where, 60) })),
      frosts: Object.fromEntries(Object.entries(plain(d.frosts)).filter(([year]) => /^\d{4}$/.test(year))
        .map(([year, f]) => [year, { last: isDay(f?.last) ? f.last : '', first: isDay(f?.first) ? f.first : '' }]).filter(([, f]) => f.last || f.first)),
    };
  }
  /* The record for a backup: no location, forecast or alerts. Daily totals and what you typed stay. */
  const forBackup = (doc) => clean({ ...plain(doc), on: false });

  /* Brings a backup in without turning weather off here or losing newer days. */
  function forRestore(saved, here) {
    const now = clean(here);
    const old = clean(saved);
    const both = (key) => ({ ...now[key], ...old[key] });
    const ids = new Set(old.soil.map((x) => x.id));
    return clean({ ...now, days: both('days'), gauge: both('gauge'), frosts: both('frosts'), soil: [...old.soil, ...now.soil.filter((x) => !ids.has(x.id))] });
  }

  const load = async () => clean(await Store.getDoc(ID));
  /* Changes wait their turn, so a forecast arriving never undoes something you typed. */
  let turn = Promise.resolve();
  function change(edit) {
    const job = turn.then(async () => {
      const doc = await load();
      edit(doc);
      const next = clean(doc);
      await Store.saveDoc(next);
      return next;
    });
    turn = job.catch(() => {});
    return job;
  }

  /* ---------- Reading the service's answers ----------
     Times come as "2027-01-01T12:00:00+00:00/PT6H": a start, and how long it lasts. */
  const UNIT = { 'wmoUnit:degC': (v) => v * 1.8 + 32, 'wmoUnit:degF': (v) => v, 'wmoUnit:mm': (v) => v / 25.4, 'wmoUnit:km_h-1': (v) => v / 1.609344, 'wmoUnit:percent': (v) => v };
  function series(part) {
    const turnInto = UNIT[part?.uom];
    if (!turnInto) return [];
    return list(part.values).slice(0, 1000).flatMap((x) => {
      const [start, length] = text(x.validTime).split('/');
      const m = /^P(?:(\d{1,2})D)?(?:T(?:(\d{1,2})H)?(?:(\d{1,2})M)?)?$/.exec(length || '');
      const from = Date.parse(start);
      if (!m || Number.isNaN(from) || typeof x.value !== 'number') return [];
      return [{ from, hours: Math.max(1, Number(m[1] || 0) * 24 + Number(m[2] || 0)), value: turnInto(x.value) }];
    });
  }
  /* One value for each hour, sorted by the day it falls on. Rain is shared out over its hours. */
  function hourly(items, shared = false) {
    const days = {};
    for (const s of items) {
      for (let i = 0; i < s.hours; i += 1) (days[iso(new Date(s.from + i * 3600000))] ??= []).push(shared ? s.value / s.hours : s.value);
    }
    return days;
  }
  /* A high belongs to the day it starts on, a low to the morning it ends on. */
  const highs = (items) => Object.fromEntries(items.map((s) => [iso(new Date(s.from)), s.value]));
  const lows = (items) => Object.fromEntries(items.map((s) => [iso(new Date(s.from + s.hours * 3600000 - 1)), s.value]));
  const sum = (values) => values.reduce((a, b) => a + b, 0);
  const whole = (v) => (Number.isFinite(v) ? Math.round(v) : null);

  function readForecast(grid, words) {
    const g = plain(grid?.properties);
    const high = highs(series(g.maxTemperature));
    const low = lows(series(g.minTemperature));
    const rain = hourly(series(g.quantitativePrecipitation), true);
    const [chance, humid, wind] = [g.probabilityOfPrecipitation, g.relativeHumidity, g.windSpeed].map((part) => hourly(series(part)));
    const now = (part) => whole(series(part).find((s) => s.from <= Date.now() && Date.now() < s.from + s.hours * 3600000)?.value);
    const says = {};
    for (const p of list(words?.properties?.periods)) {
      const day = iso(new Date(p.startTime));
      if (p.isDaytime === true || !says[day]) says[day] = text(p.shortForecast, 80);
    }
    const days = [...new Set([...Object.keys(high), ...Object.keys(low)])].filter((day) => day >= today()).sort().map((date) => ({
      date, high: whole(high[date]), low: whole(low[date]), chance: whole(Math.max(...(chance[date] || [NaN]))),
      rain: rain[date] ? round2(sum(rain[date])) : null, allDay: (rain[date] || []).length >= 18,
      wind: whole(Math.max(...(wind[date] || [NaN]))), humid: humid[date] ? whole(sum(humid[date]) / humid[date].length) : null, words: says[date] || '',
    }));
    if (!days.length) throw new Error('The forecast was empty');
    return { at: Date.now(), now: now(g.temperature), wind: now(g.windSpeed), humid: now(g.relativeHumidity), days };
  }

  const readAlerts = (data) => list(data.features).map((f) => plain(f.properties)).filter((a) => a.status === undefined || a.status === 'Actual').map((a) => ({
    event: a.event, headline: a.headline, ends: Date.parse(a.ends || a.expires) || null, more: a.description, todo: a.instruction,
  }));

  /* One day at a weather station. Needs readings from most of the day, or the high and
     low could be wrong. Rain adds up within each hour, so the largest in the hour counts. */
  function readDay(data, day) {
    const temps = {}; const rain = {};
    for (const f of list(data?.features)) {
      const p = plain(f.properties);
      const at = new Date(p.timestamp);
      if (Number.isNaN(at.getTime()) || iso(at) !== day) continue;
      const good = (x, unit) => (typeof x?.value === 'number' && x.unitCode === unit && !['X', 'Q'].includes(x.qualityControl) ? UNIT[unit](x.value) : null);
      const temp = good(p.temperature, 'wmoUnit:degC');
      const wet = good(p.precipitationLastHour, 'wmoUnit:mm');
      const hour = at.getHours();
      if (degrees(temp) !== null) (temps[hour] ??= []).push(temp);
      if (wet !== null && wet >= 0) rain[hour] = Math.max(rain[hour] || 0, wet);
    }
    if (Object.keys(temps).length < 18) return null;
    const all = Object.values(temps).flat();
    return { high: whole(Math.max(...all)), low: whole(Math.min(...all)), rain: Object.keys(rain).length ? round2(sum(Object.values(rain))) : null };
  }

  /* ---------- Asking the service ---------- */
  async function get(path, signal) {
    // Nothing is left in the browser's own store, so forgetting your location really forgets it.
    const res = await fetch(API + path, { signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!res.ok) throw Object.assign(new Error(`The weather service answered ${res.status}`), { status: res.status });
    return res.json();
  }

  async function findGrid(doc, signal) {
    if (doc.grid && Date.now() - doc.grid.at < 14 * 86400000) return doc.grid; // the service says to look again now and then
    const p = plain((await get(`/points/${doc.lat},${doc.lon}`, signal)).properties);
    const grid = { office: p.gridId, x: p.gridX, y: p.gridY, at: Date.now(), stations: [] };
    if (!/^[A-Z]{3}$/.test(text(grid.office)) || !Number.isInteger(grid.x) || !Number.isInteger(grid.y)) throw new Error('The weather service sent something unexpected');
    try {
      grid.stations = list((await get(`/gridpoints/${grid.office}/${grid.x},${grid.y}/stations`, signal)).features).slice(0, 2).map((f) => f.properties?.stationIdentifier);
    } catch (err) { console.warn(err); } // the forecast works without them
    return grid;
  }

  /* What really happened on recent days. The service keeps about a week. */
  async function readPast(doc, grid, signal) {
    const found = {};
    if (!grid.stations.length || doc.pastOn === today()) return null;
    const missing = [1, 2, 3, 4, 5, 6].map((n) => addDays(today(), -n)).filter((day) => !doc.days[day]?.measured);
    const stamp = (day) => new Date(`${day}T00:00`).toISOString().replace('.000', '');
    await Promise.all(missing.map(async (day) => {
      for (const id of grid.stations) {
        const reading = readDay(await get(`/stations/${id}/observations?start=${stamp(day)}&end=${stamp(addDays(day, 1))}&limit=500`, signal), day);
        if (reading) { found[day] = reading; break; }
      }
    }));
    return found;
  }

  function trouble(err, doc) {
    if (navigator.onLine === false) return 'This phone is offline.';
    if (err?.status === 404 && !doc.grid) return 'The National Weather Service has no forecast for that spot. It covers only the United States, where longitude starts with a minus sign.';
    return 'The weather service did not answer. Try again in a little while.';
  }

  /* Gets a new forecast. Does nothing when weather is off, or was checked less than
     30 minutes ago and `force` isn't set. Returns what went wrong, or ''. */
  let running = null;
  let stop = null;
  function refresh(force = false) {
    running ??= (async () => {
      let doc = await load();
      const since = Date.now() - doc.tried;
      if (!doc.on || (!force && doc.tried && since >= 0 && since < REST)) return '';
      const { lat, lon } = doc;
      // Turning weather off, or moving, while this runs means the answer must be thrown away.
      const keep = (edit) => change((d) => { if (d.on && d.lat === lat && d.lon === lon) edit(d); });
      const stopper = new AbortController();
      stop = () => stopper.abort();
      const timer = setTimeout(stop, WAIT);
      try {
        doc = await keep((d) => { d.tried = Date.now(); });
        if (!doc.on || stopper.signal.aborted) return '';
        const grid = await findGrid(doc, stopper.signal);
        const at = `/gridpoints/${grid.office}/${grid.x},${grid.y}`;
        const [main, words, alerts, past] = await Promise.allSettled([get(at, stopper.signal), get(`${at}/forecast`, stopper.signal),
          get(`/alerts/active?point=${lat},${lon}`, stopper.signal), readPast(doc, grid, stopper.signal)]);
        let forecast = null; let problem = main.reason;
        if (!problem) { try { forecast = readForecast(main.value, words.value); } catch (err) { problem = err; } }
        await keep((d) => {
          d.grid = main.reason?.status === 404 ? null : grid; // look the place up again next time
          if (alerts.value && Array.isArray(alerts.value.features)) { d.alerts = readAlerts(alerts.value); d.alertsAt = Date.now(); }
          if (forecast) saveForecast(d, forecast);
          for (const [day, x] of Object.entries(past.value || {})) {
            d.days[day] = { high: x.high, low: x.low, rain: x.rain ?? d.days[day]?.rain ?? null, measured: true, rainMeasured: x.rain !== null };
          }
          if (past.value) d.pastOn = today();
        });
        if (problem) throw problem;
        return '';
      } catch (err) {
        console.warn(err);
        return trouble(err, doc);
      } finally { clearTimeout(timer); stop = null; }
    })().finally(() => { running = null; });
    return running;
  }

  /* Later in the day the service drops the hours that have passed, so what was saved
     for today earlier is kept where the new answer has a gap. */
  function saveForecast(doc, forecast) {
    for (const f of forecast.days) {
      const old = doc.days[f.date];
      const saved = { high: f.high ?? old?.high ?? null, low: f.low ?? old?.low ?? null, rain: (f.allDay ? f.rain : null) ?? old?.rain ?? f.rain, measured: false, rainMeasured: false };
      if (!old?.measured) doc.days[f.date] = saved;
      f.high = saved.high; f.low = saved.low;
    }
    doc.forecast = forecast;
  }

  /* ---------- Rain and warmth ---------- */
  /* Your own gauge wins, then the weather station, then what was forecast. */
  function rainOn(doc, day) {
    if (doc.gauge[day] !== undefined) return { inches: doc.gauge[day], from: 'your gauge' };
    const x = doc.days[day];
    return x && x.rain !== null ? { inches: x.rain, from: x.rainMeasured ? 'weather station' : 'forecast' } : null;
  }
  const eachDay = (from, to) => Array.from({ length: Math.max(0, span(from, to)) }, (_, i) => addDays(from, i));
  function rainBetween(doc, from, to) {
    const days = eachDay(from, to);
    const known = days.map((day) => rainOn(doc, day)).filter(Boolean);
    return { inches: known.length ? round2(sum(known.map((x) => x.inches))) : null, known: known.length, guessed: known.filter((x) => x.from === 'forecast').length, of: days.length };
  }
  /* The last so many days. Today only counts once you have read your gauge. */
  function rainLast(doc, n) {
    const end = doc.gauge[today()] !== undefined ? today() : addDays(today(), -1);
    return rainBetween(doc, addDays(end, 1 - n), end);
  }
  /* Growing degree days: the average of the high and low, above 50°F. A low under 50
     counts as 50. (Corn also stops at 86°F; that is left out because this is for the whole garden.) */
  function warmthBetween(doc, from, to) {
    const days = eachDay(from, to);
    const known = days.map((day) => doc.days[day]).filter((x) => x && x.high !== null && x.low !== null);
    return { units: known.length ? Math.round(sum(known.map((x) => Math.max(0, (x.high + Math.max(x.low, 50)) / 2 - 50)))) : null, known: known.length, of: days.length };
  }
  async function rain(days) {
    if (!Number.isInteger(days) || days < 1 || days > KEEP) return null;
    return rainLast(await load(), days).inches;
  }

  /* ---------- Advice ---------- */
  const names = (items) => {
    const all = [...new Set(items.map((x) => x.name))];
    const some = all.length > 5 ? [...all.slice(0, 4), `${all.length - 4} more`] : all;
    return some.length < 2 ? some.join('') : `${some.slice(0, -1).join(', ')} and ${some.at(-1)}`;
  };

  /* What this year's plan says is, or could be, outside now. */
  function planned(doc, garden) {
    const now = new Date();
    const year = now.getFullYear();
    const ended = doc.frosts[year]?.first || iso(Guide.day(year, Guide.fallFrost(), 30)); // tender plants are gone after this
    const seen = new Set();
    return Object.values(plain(garden?.plans?.[year])).flatMap(list).flatMap((e) => {
      const key = `${e.seedId}:${e.round}`;
      if (seen.has(key)) return [];
      seen.add(key);
      const seed = seeds.find((s) => s.id === e.seedId) || { id: e.seedId, name: text(e.name), type: text(e.type) };
      const k = e.round === 2 ? 'out2' : 'out';
      const job = e.round === 2 ? { from: new Date(e.from), to: new Date(e.to), sow: !Guide.second(seed, year).some((j) => j.k === 'inside2') } : Guide.jobs(seed, year).find((j) => j.k === 'out');
      const mark = Today.markOf({ seed, year, k }) || Object.values(plain(garden.beds)).map((b) => Today.markOf({ seed, year, k, bedId: b.id })).find(Boolean);
      if (!job || Number.isNaN(job.from.getTime()) || mark === 'skip') return [];
      const hardy = seed.hardy || Plants.find(seed)?.hardy || '';
      const over = iso(now) > ended && hardy !== 'Yes';
      const due = job.from <= now && iso(job.to) >= iso(now);
      return [{ name: seed.name, type: seed.type, hardy, planted: Boolean(mark) && !over, maybe: !mark && job.from <= now && !over, sowNow: !mark && job.sow && due,
        waiting: !mark && job.from <= noon(addDays(iso(now), 14)) && iso(job.to) >= addDays(iso(now), -14) }];
    });
  }

  /* Mornings still to come, up to `days` ahead. */
  const mornings = (doc, days) => (doc.forecast?.days || []).filter((d) => d.low !== null && d.date <= addDays(today(), days)
    && (d.date > today() || (d.date === today() && new Date().getHours() < 7)));
  const coldest = (items) => items.reduce((a, b) => (b.low < a.low ? b : a), items[0]);
  const morning = (day) => (day === today() ? 'this morning' : day === addDays(today(), 1) ? 'tomorrow morning' : `${weekday(day)} morning`);

  function advise(doc, garden) {
    if (!doc.forecast || !isRecent(doc.forecast.at)) return [];
    const ahead = doc.forecast.days.filter((d) => d.date >= today());
    const plants = planned(doc, garden);
    const outside = plants.filter((p) => p.planted || p.maybe);
    const say = [];
    const add = (what, why, source) => say.push({ text: what, why, source });

    const frosty = mornings(doc, 3).filter((d) => d.low <= WATCH);
    if (frosty.length) {
      const first = frosty[0]; const worst = coldest(frosty);
      const hurt = (p) => p.hardy === 'No' || (p.hardy !== 'Yes' && p.hardy !== '' && worst.low <= HARD);
      const sure = outside.filter((p) => p.planted && hurt(p));
      const maybe = outside.filter((p) => p.maybe && hurt(p));
      const unsure = outside.filter((p) => !p.hardy);
      const when = first.date === today() ? 'now' : first.date === addDays(today(), 1) ? 'before dark tonight' : `before dark on ${weekday(addDays(first.date, -1))}`;
      const why = `The low is forecast at ${worst.low}°F ${morning(worst.date)}. ${worst.low <= FROST ? 'That is freezing, and tender plants are hurt by any frost.' : 'Frost can form at 33 to 36°F, because the ground gets colder than the air.'}${worst.low < HARD ? ' Covers may not be enough below about 28°F.' : ''}${unsure.length ? ` Check the packet for ${names(unsure)}.` : ''}`;
      if (sure.length) add(`Cover ${names(sure)} ${when}.`, why, IOWA_FROST);
      if (maybe.length) add(`If ${names(maybe)} ${maybe.length === 1 ? 'is' : 'are'} outside, cover ${when}.`, why, IOWA_FROST);
      if (!sure.length && !maybe.length) add(plants.length && !unsure.length ? 'Frost is coming, but nothing in your plan should need a cover.' : 'Cover any tender plants that are outside.', why, IOWA_FROST);
    }

    const cold = ahead.filter((d) => d.date > today() && d.low !== null && d.low <= WATCH);
    const wait = plants.filter((p) => p.waiting && !p.sowNow && p.hardy === 'No');
    if (cold.length && wait.length) add(`Hold off on planting out ${names(wait)}.`, `A low of ${coldest(cold).low}°F is forecast for ${morning(coldest(cold).date)}, and frost can kill new plants.`, NC_FROST);

    const hot = ahead.filter((d) => d.date <= addDays(today(), 2) && d.high !== null).reduce((a, b) => (b.high > (a?.high ?? -99) ? b : a), null);
    const wilting = hot ? outside.filter((p) => hot.high >= (TOO_HOT[p.type] ?? 999)) : [];
    if (wilting.length) add('Water in the morning, and give some late afternoon shade if you can.', `${hot.high}°F is forecast ${hot.date === today() ? 'today' : `for ${weekday(hot.date)}`}. Heat like that can make ${names(wilting)} drop flowers. New ones come when it cools down.`, HEAT);

    const fell = rainLast(doc, 7);
    const coming = round2(sum(ahead.filter((d) => d.date <= addDays(today(), 2)).map((d) => d.rain || 0)));
    if (outside.length && (fell.inches || 0) + coming >= INCH) {
      add('You can probably skip watering for now.', `${fell.inches === null ? '' : `About ${fell.inches} inches fell in the last 7 days, and `}${coming} inches ${coming === 1 ? 'is' : 'are'} forecast through ${weekday(addDays(today(), 2))}. Most vegetable gardens need about 1 inch a week. Big plants, or a hot week, may need more. Feel the soil to be sure, since sandy soil dries sooner.`, WATER);
    }

    const soil = [...doc.soil].sort((a, b) => b.date.localeCompare(a.date)).find((x) => x.date >= addDays(today(), -7) && x.date <= today());
    const night = coldest(mornings(doc, 3).length ? mornings(doc, 3) : [{ low: null }]).low;
    const ready = plants.filter((p) => p.sowNow && night !== null && night > (p.hardy === 'Yes' || p.hardy === 'Yes, light frost' ? HARD : WATCH));
    const chilly = soil ? plants.filter((p) => p.sowNow && SPROUT[p.type] && soil.temp < SPROUT[p.type][0]) : [];
    const sow = ready.filter((p) => !chilly.includes(p));
    const wet = ahead.find((d) => d.date === today())?.rain;
    if (sow.length && wet !== undefined && wet !== null && wet < 0.25) add(`Good day to sow ${names(sow)}.`, `It is the right time of year, little rain is forecast today, and the coldest morning coming up is ${night}°F.`, null);
    if (chilly.length) add(`Wait for warmer soil to sow ${names(chilly)}.`, `Your soil was ${soil.temp}°F on ${longDay(soil.date)}. ${[...new Set(chilly.map((p) => p.type))].map((t) => `${t} seed needs at least ${SPROUT[t][0]}°F`).join('. ')}.`, SOIL);

    const lately = eachDay(addDays(today(), -3), addDays(today(), -1)).map((day) => ({ high: doc.days[day]?.high ?? null, rain: rainOn(doc, day)?.inches ?? 0 }));
    const damp = [...lately, ...ahead.filter((d) => d.date <= addDays(today(), 1))].filter((d) => d.high !== null && d.high >= 75 && d.rain >= 0.1);
    if (outside.length && damp.length >= 2) add('Look at the lower leaves of your plants.', 'Warm and wet days help leaf diseases, and they often start near the ground. This is only a reminder to look, not a sign that anything is wrong.', LEAVES);
    return say;
  }

  const active = (doc) => doc.alerts.filter((a) => (a.ends ? a.ends > Date.now() : doc.alertsAt && isRecent(doc.alertsAt)));
  const until = (a) => (a.ends ? ` until ${clock(a.ends)}` : '');
  const todayLine = (d) => [d.high !== null && `High ${d.high}°F`, d.low !== null && `low ${d.low}°F`, d.chance !== null && `${d.chance}% chance of rain`].filter(Boolean).join(', ');

  /* For the Today screen, from saved data only. */
  async function summary() {
    const [doc, garden] = await Promise.all([load(), Store.getGarden()]);
    const now = doc.forecast && isRecent(doc.forecast.at) && doc.forecast.days.find((d) => d.date === today());
    if (!now) return null;
    const best = advise(doc, garden)[0];
    return { line: `${todayLine(now)} (${age(doc.forecast.at)})`, advice: best ? `${best.text} ${best.why}` : '' };
  }

  async function due() {
    try {
      const doc = await load();
      // In deep winter every night is cold, so frost only matters near the growing season or with plants outside.
      const inSeason = (date) => { const y = date.slice(0, 4); return date >= addDays(`${y}-${Guide.frost()}`, -30) && date <= addDays(`${y}-${Guide.fallFrost()}`, 30); };
      const out = planned(doc, await Store.getGarden()).some((p) => p.planted && p.hardy !== 'Yes');
      const frosty = doc.forecast && isRecent(doc.forecast.at) && (out || inSeason(today())) ? mornings(doc, 2).filter((d) => d.low <= WATCH) : [];
      const worst = coldest(frosty);
      return [...(doc.alertsAt && isRecent(doc.alertsAt) ? active(doc).map((a) => ({ text: `Weather alert: ${a.event}${until(a)}` })) : []),
        ...(worst ? [{ text: `${worst.low <= FROST ? 'Frost is likely' : 'Frost is possible'} ${morning(worst.date)}, with a low of ${worst.low}°F` }] : [])];
    } catch (err) { console.warn(err); return []; }
  }

  /* ---------- Screen helpers ---------- */
  const button = (label, onclick, className = 'second wide') => h('button', { type: 'button', className, onclick }, label);
  const link = ([name, href]) => h('a', { href, target: '_blank', rel: 'noopener' }, name);
  const from = (source) => h('p', { className: 'hint' }, 'From ', link(source), '.');
  const facts = (items) => h('div', { className: 'facts' }, items.filter(([value]) => value !== null && value !== undefined).map(([value, label]) => h('div', {}, h('strong', {}, String(value)), h('span', {}, label))));
  const row = (title, sub, onclick) => h('li', {}, h('button', { type: 'button', className: 'card', onclick }, h('span', { className: 'words' }, h('strong', {}, title), h('span', { className: 'sub' }, sub))));
  const back = { closeLabel: 'Back', leave: async () => { await show(); return false; } };
  const screen = (make) => async (...args) => {
    try { await make(...args); } catch (err) { fail('Your weather records could not be opened. Try again.')(err); }
  };

  /* A form that warns before losing changes. */
  function formSheet(title, parts, { done, label = 'Save', save, said = 'Saved.', remove = null }) {
    let dirty = false;
    const go = h('button', { className: 'wide' }, label);
    openSheet(title, h('form', { oninput: () => { dirty = true; }, onsubmit: async (e) => {
      e.preventDefault();
      if (go.disabled) return;
      go.disabled = true;
      try { if ((await save()) === false) { go.disabled = false; return; } await done(); if (said) toast(said); } catch (err) { go.disabled = false; fail('This was not saved. Try again.')(err); }
    } }, parts, go, remove && button('Delete', async () => {
      if (!(await ask('Delete this?', 'It can’t be undone.', 'Delete'))) return;
      try { await change(remove); await done(); toast('Deleted.'); } catch (err) { fail('This was not deleted. Try again.')(err); }
    }, 'plain red wide')), {
      closeLabel: 'Back',
      leave: async () => {
        if (!dirty || await ask('Discard your changes?', 'What you entered here has not been saved.', 'Discard', 'Keep editing')) await done();
        return false;
      },
    });
    return { touched: () => { dirty = true; } };
  }
  const dateBox = (value, more = {}) => textBox(value, { type: 'date', required: true, max: today(), ...more });
  const numberBox = (value, more = {}) => textBox(value, { type: 'number', step: 'any', required: true, inputmode: 'decimal', ...more });

  /* ---------- Main screen ---------- */
  const show = screen(async () => {
    const [doc, garden] = await Promise.all([load(), Store.getGarden()]);
    const area = h('div', {});
    const draw = (now, note, busy) => area.replaceChildren(...[mainParts(now, garden, note, busy, check)].flat().filter(Boolean));
    async function check(force) {
      let now = await load();
      draw(now, '', true);
      const note = await refresh(force);
      now = await load();
      if (area.isConnected) draw(now, note, false);
    }
    draw(doc, '', false);
    openSheet('Weather', area);
    if (doc.on) check(false).catch(fail('The weather could not be checked. Try again.'));
  });

  function mainParts(doc, garden, note, busy, check) {
    const tools = [h('h3', {}, 'Your records'), h('ul', { className: 'cards' },
      row('Rain and warmth', 'Totals, and rain from your own gauge', showRain),
      row('Soil temperature', 'What you measured, and when seeds will sprout', showSoil),
      row('Frost dates', 'The usual dates, and when it really froze', showFrosts),
      row('Hours of daylight', 'How long the days are', showSun))];
    if (!doc.on) {
      return [h('p', {}, 'Weather is off. Turn it on for a forecast, frost warnings and advice for what is in your garden plan.'),
        button('Set up weather', () => showSetup(doc), 'wide'), ...tools];
    }
    const f = doc.forecast;
    const days = (f?.days || []).filter((d) => d.date >= today());
    const alerts = active(doc);
    const advice = advise(doc, garden);
    const now = days.find((d) => d.date === today());
    return [
      h('p', { className: 'hint', role: 'status' }, busy ? 'Checking the weather…' : f ? `Forecast ${age(f.at)}.` : 'No forecast yet.'),
      note && h('p', { className: 'notice' }, note, f && ` This is the last forecast, ${age(f.at)}.`),
      ...alerts.map((a) => h('div', { className: 'notice' }, h('strong', {}, `${a.event}${until(a)}`), a.headline && h('p', {}, a.headline),
        (a.more || a.todo) && h('details', {}, h('summary', {}, 'Read the alert'), a.more && h('p', { className: 'lines' }, a.more), a.todo && h('p', { className: 'lines' }, a.todo)))),
      f && !alerts.length && h('p', { className: 'hint' }, doc.alertsAt && Date.now() - doc.alertsAt < 2 * REST ? 'No weather alerts right now.' : 'Weather alerts could not be checked just now.'),
      f && isRecent(f.at) && facts([[f.now !== null ? `${f.now}°F` : null, 'when last checked'], [now?.high != null ? `${now.high}°F` : null, 'high today'], [now?.low != null ? `${now.low}°F` : null, 'low today'],
        [now?.chance != null ? `${now.chance}%` : null, 'chance of rain today'], [f.wind !== null ? `${f.wind} mph` : null, 'wind'], [f.humid !== null ? `${f.humid}%` : null, 'humidity']]),
      f && !isRecent(f.at) && h('p', {}, 'This forecast is more than a day old, so there is no advice from it.'),
      ...(advice.length ? [h('h3', {}, 'For your garden'), h('ul', { className: 'pairs' }, advice.map((a) => h('li', {}, h('strong', {}, a.text), h('span', { className: 'why hint' }, a.why, a.source && ' ', a.source && link(a.source)))))] : []),
      ...(days.length ? [h('h3', {}, 'Next days'), h('p', { className: 'hint' }, 'The low is for early that morning. Rain amounts are only forecast for about 3 days.'),
        h('ul', { className: 'pairs' }, days.map((d) => h('li', {}, h('strong', {}, dayName(d.date)),
          mornings(doc, 10).includes(d) && d.low <= WATCH && h('span', { className: 'flag low' }, d.low <= FROST ? 'Frost' : 'Frost watch'),
          h('span', { className: 'why' }, [d.words, todayLine(d), d.rain !== null && (d.rain ? `${d.rain} inches of rain or melted snow` : 'No rain'), d.wind !== null && `Wind to ${d.wind} mph`, d.humid !== null && `Humidity ${d.humid}%`].filter(Boolean).join('. ')))))] : []),
      h('button', { type: 'button', className: 'second wide', disabled: busy, onclick: () => check(true).catch(fail('The weather could not be checked. Try again.')) }, busy ? 'Checking…' : 'Check again now'),
      ...tools,
      h('h3', {}, 'Location'),
      h('p', { className: 'hint' }, `Using ${doc.lat}, ${doc.lon}, rounded to about half a mile. Forecasts come from the `, link(['National Weather Service', 'https://www.weather.gov/']), ' and can be wrong.'),
      button('Change location', () => showSetup(doc)),
      button('Turn off and forget my location', async () => {
        if (!(await ask('Turn off weather?', 'Your location and the saved forecast are deleted from this phone. Your rain, temperature, soil and frost records stay.', 'Turn off'))) return;
        try { await turnOff(); await show(); toast('Weather is off. Your location is forgotten.'); } catch (err) { fail('Weather was not turned off. Try again.')(err); }
      }, 'plain red wide'),
    ];
  }

  function turnOff() {
    stop?.();
    return change((d) => { d.on = false; }); // clean() drops the location and forecast
  }

  /* ---------- Turning it on ---------- */
  function showSetup(doc) {
    const lat = numberBox(doc.lat, { min: '-90', max: '90', inputmode: null, placeholder: 'Latitude' });
    const lon = numberBox(doc.lon, { min: '-180', max: '180', inputmode: null, placeholder: 'Longitude' });
    const said = h('p', { className: 'hint', role: 'status' });
    const find = button('Use my location', () => {
      if (!navigator.geolocation) { said.textContent = 'This phone can’t share its location. Type it below.'; return; }
      find.disabled = true;
      said.textContent = 'Finding your location…';
      navigator.geolocation.getCurrentPosition((p) => {
        lat.value = round2(p.coords.latitude); lon.value = round2(p.coords.longitude);
        find.disabled = false; form.touched();
        said.textContent = `Found and rounded. Nothing is sent until you tap ${label}.`;
      }, (err) => {
        find.disabled = false;
        said.textContent = err.code === 1 ? 'Location is not allowed for this app. You can type it below instead.' : 'Your location could not be found. Try again, or type it below.';
      }, { timeout: WAIT, maximumAge: 600000 });
    });
    const label = doc.on ? 'Save location' : 'Turn on weather';
    const form = formSheet(doc.on ? 'Change location' : 'Turn on weather', [
      h('p', {}, 'To get a forecast, this app sends a rounded location, within about half a mile, to the National Weather Service. That is a US government service. It is free and needs no account. It is sent again each time the forecast is updated.'),
      h('p', {}, 'Like any website, it also sees your internet address. Nothing else from this app is sent: not your name, your seeds or your garden plan.'),
      h('p', {}, 'You can turn weather off at any time, and your location is then deleted. It is also left out of backups.'),
      find, said,
      field('Latitude', lat, 'A number like 40.27. It is rounded before it is saved.'),
      field('Longitude', lon, 'A number like -76.88. In the United States it starts with a minus sign.'),
    ], { done: show, label, said: '', save: async () => {
      stop?.();
      await running;
      await change((d) => {
        const [a, b] = [round2(Number(lat.value)), round2(Number(lon.value))];
        if (d.on && d.lat === a && d.lon === b) return;
        Object.assign(d, { on: true, lat: a, lon: b, grid: null, forecast: null, alerts: [], alertsAt: null, tried: null, pastOn: '' });
      });
    } });
  }

  /* ---------- Rain and warmth ---------- */
  const showRain = screen(async () => {
    const doc = await load();
    const yesterday = addDays(today(), -1);
    const year = today().slice(0, 4);
    const before = (day) => { const d = noon(day); d.setFullYear(d.getFullYear() - 1); return iso(d); };
    const enough = (x) => x.known > 0 && x.known >= x.of * 0.9;
    const totals = (label, start, end) => {
      if (start > end) return [];
      const [wet, warm, wetThen, warmThen] = [rainBetween(doc, start, end), warmthBetween(doc, start, end), rainBetween(doc, before(start), before(end)), warmthBetween(doc, before(start), before(end))];
      return [h('h3', {}, label),
        wet.inches === null && warm.units === null ? h('p', { className: 'hint' }, 'No records for these days yet.') : facts([[wet.inches, 'inches of rain'], [warm.units, 'growing degree days']]),
        wet.inches !== null && h('p', { className: 'hint' }, `Rain is from ${wet.known} of ${plural(wet.of, 'day')}${wet.guessed ? `, ${wet.guessed} of them only forecast` : ''}. Warmth is from ${warm.known}.`),
        (enough(wetThen) || enough(warmThen)) && h('p', {}, `Same days last year: ${[enough(wetThen) && `${wetThen.inches} inches of rain`, enough(warmThen) && `${warmThen.units.toLocaleString('en-US')} growing degree days`].filter(Boolean).join(', ')}.`)];
    };
    const logged = Object.keys(doc.gauge).sort().reverse();
    const recent = eachDay(addDays(today(), -30), yesterday).reverse().filter((day) => doc.days[day] || doc.gauge[day] !== undefined);
    openSheet('Rain and warmth', [
      button('Add rain from my gauge', () => showGauge()),
      totals('Last 7 days', addDays(yesterday, -6), yesterday),
      totals('Last 30 days', addDays(yesterday, -29), yesterday),
      totals(`${year} so far`, `${year}-01-01`, yesterday),
      h('p', { className: 'hint' }, 'Growing degree days add up how much warmth plants have had above 50°F. Your gauge is used first, then the nearest weather station, then the forecast. From ', link(DEGREES), '.'),
      logged.length > 0 && h('h3', {}, 'From your gauge'),
      logged.length > 0 && h('ul', { className: 'pairs' }, logged.slice(0, 60).map((day) => h('li', {}, button(longDay(day), () => showGauge(day), 'plain link'), h('span', { className: 'why' }, `${doc.gauge[day]} inches`)))),
      recent.length > 0 && h('details', {}, h('summary', {}, 'Each day this past month'), h('ul', { className: 'pairs' }, recent.map((day) => {
        const x = doc.days[day]; const wet = rainOn(doc, day);
        return h('li', {}, h('strong', {}, longDay(day)), h('span', { className: 'why' }, [x && x.high !== null && `High ${x.high}°F`, x && x.low !== null && `low ${x.low}°F`, x && (x.high !== null || x.low !== null) && (x.measured ? 'measured' : 'only forecast'), wet && `${wet.inches} inches of rain from ${wet.from === 'your gauge' ? wet.from : `the ${wet.from}`}`].filter(Boolean).join(', ')));
      }))),
    ].flat(), back);
  });

  const showGauge = screen(async (day = '') => {
    const doc = await load();
    const date = dateBox(day || today());
    const amount = numberBox(doc.gauge[day], { min: '0', max: '60' });
    formSheet(day ? 'Change rain' : 'Add rain', [field('Date', date), field('Inches of rain', amount, 'Enter 0 for a dry day. This is used instead of the weather service.')], {
      done: showRain,
      save: async () => {
        const to = date.value;
        const taken = (await load()).gauge[to];
        if (to !== day && taken !== undefined && !(await ask('Replace that day?', `${longDay(to)} already has ${taken} inches.`, 'Replace'))) return false;
        await change((d) => { if (day) delete d.gauge[day]; d.gauge[to] = round2(Number(amount.value)); });
        return true;
      },
      remove: day && ((d) => { delete d.gauge[day]; }),
    });
  });

  /* ---------- Soil temperature ---------- */
  const showSoil = screen(async () => {
    const doc = await load();
    const all = [...doc.soil].reverse().sort((a, b) => b.date.localeCompare(a.date));
    const last = all[0];
    openSheet('Soil temperature', [
      h('p', {}, 'Push a soil thermometer about 2 inches into the bed at the same time of day, three days in a row.'),
      h('p', { className: 'hint' }, 'From ', link(['Wisconsin Extension', 'https://hort.extension.wisc.edu/articles/when-is-the-right-time-to-plant-vegetable-seeds-check-soil-temperature']), '.'),
      button('Add a soil temperature', () => showSoilForm()),
      all.length > 0 && h('ul', { className: 'pairs' }, all.slice(0, 60).map((x) => h('li', {}, button(`${x.temp}°F`, () => showSoilForm(x), 'plain link'), h('span', { className: 'why' }, [longDay(x.date), x.where].filter(Boolean).join(', '))))),
      h('h3', {}, 'When seeds will sprout'),
      last && h('p', { className: 'hint' }, `Compared with ${last.temp}°F on ${longDay(last.date)}. Warm soil does not rule out a late frost.`),
      h('ul', { className: 'pairs' }, Object.entries(SPROUT).map(([name, [low, best]]) => h('li', {}, h('strong', {}, name), last && last.temp >= low && h('span', { className: 'flag rating' }, 'Warm enough'),
        h('span', { className: 'why' }, `${low}°F or warmer, best near ${best}°F`)))),
      from(SOIL),
    ], back);
  });

  function showSoilForm(x = null) {
    const date = dateBox(x?.date || today());
    const temp = numberBox(x?.temp, { min: '0', max: '130' });
    const where = textBox(x?.where, { maxLength: 60, placeholder: 'Which bed' });
    const id = x?.id || crypto.randomUUID();
    formSheet(x ? 'Change soil temperature' : 'Add soil temperature', [field('Date', date), field('Temperature in °F', temp), field('Where (if you like)', where)], {
      done: showSoil,
      save: () => change((d) => {
        const next = { id, date: date.value, temp: Number(temp.value), where: where.value.trim() };
        const at = d.soil.findIndex((s) => s.id === id);
        if (at < 0) d.soil.push(next); else d.soil[at] = next;
      }),
      remove: x && ((d) => { d.soil = d.soil.filter((s) => s.id !== id); }),
    });
  }

  /* ---------- Frost dates ---------- */
  const monthDay = (md) => shortDay(Guide.day(2027, md, 0));
  const showFrosts = screen(async () => {
    const doc = await load();
    openSheet('Frost dates', [
      facts([[monthDay(Guide.frost()), 'usual last spring frost'], [monthDay(Guide.fallFrost()), 'usual first fall frost']]),
      h('p', { className: 'hint' }, 'The app plans from these two dates. You can change them on the Calendar screen.'),
      h('h3', {}, 'When it really froze'),
      Object.keys(doc.frosts).length ? h('ul', { className: 'pairs' }, Object.entries(doc.frosts).sort(([a], [b]) => b.localeCompare(a)).map(([year, f]) => h('li', {}, button(year, () => showFrostForm(year), 'plain link'),
        h('span', { className: 'why' }, [f.last && `Last spring frost ${shortDay(noon(f.last))}`, f.first && `First fall frost ${shortDay(noon(f.first))}`].filter(Boolean).join('. ')))))
        : h('p', { className: 'hint' }, 'Nothing written down yet. A few years of real dates show how your own garden differs.'),
      button('Write down a frost', () => showFrostForm()),
    ], back);
  });

  const showFrostForm = screen(async (year = '') => {
    const doc = await load();
    const last = dateBox(doc.frosts[year]?.last, { required: false });
    const first = dateBox(doc.frosts[year]?.first, { required: false });
    formSheet(year ? `Frosts in ${year}` : 'Write down a frost', [
      field('Last frost in spring', last), field('First frost in fall', first, 'Fill in one or both, for the same year.'),
    ], {
      done: showFrosts,
      save: async () => {
        const years = [...new Set([last.value, first.value].filter(Boolean).map((d) => d.slice(0, 4)))];
        const problem = !years.length ? 'Fill in at least one date.' : years.length > 1 ? 'Both dates need to be in the same year.'
          : last.value.slice(5, 7) > '07' ? 'The spring frost should be before August.' : first.value && first.value.slice(5, 7) < '08' ? 'The fall frost should be in August or later.' : '';
        if (problem) { toast(problem); return false; }
        const to = years[0];
        const old = (await load()).frosts[to];
        if (to !== year && old && ((last.value && old.last && old.last !== last.value) || (first.value && old.first && old.first !== first.value))
          && !(await ask('Replace that year?', `${to} already has a frost written down.`, 'Replace'))) return false;
        await change((d) => {
          const had = to === year ? {} : d.frosts[to] || {}; // adding fall later keeps the spring date
          if (year) delete d.frosts[year];
          d.frosts[to] = { last: last.value || had.last || '', first: first.value || had.first || '' };
        });
        return true;
      },
      remove: year && ((d) => { delete d.frosts[year]; }),
    });
  });

  /* ---------- Daylight ----------
     Worked out on the phone with the standard sunrise equation, from the sun's tilt on
     that day. Sunrise is when the top edge shows, 0.833 degrees below level. */
  function dayLength(day, lat) {
    const rad = Math.PI / 180;
    const n = span(`${day.slice(0, 4)}-01-01`, day);
    const tilt = 23.44 * Math.sin(rad * (360 / 365) * (284 + n)) * rad;
    const x = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(tilt)) / (Math.cos(lat * rad) * Math.cos(tilt));
    return Math.round((Math.acos(Math.min(1, Math.max(-1, x))) / rad / 15) * 2 * 60); // minutes
  }
  const hours = (minutes) => `${Math.floor(minutes / 60)} hours ${minutes % 60} minutes`;

  const showSun = screen(async () => {
    const doc = await load();
    const lat = doc.lat ?? 40;
    const date = textBox(today(), { type: 'date', required: true });
    const answer = h('div', { role: 'status' });
    const work = () => {
      if (!isDay(date.value)) { answer.replaceChildren(h('p', { className: 'hint' }, 'Choose a date.')); return; }
      const change7 = dayLength(date.value, lat) - dayLength(addDays(date.value, -7), lat);
      answer.replaceChildren(h('p', { className: 'total' }, hours(dayLength(date.value, lat))),
        h('p', { className: 'hint' }, change7 ? `${plural(Math.abs(change7), 'minute')} ${change7 > 0 ? 'longer' : 'shorter'} than a week before.` : 'About the same as a week before.'));
    };
    date.addEventListener('input', work);
    work();
    const year = today().slice(0, 4);
    openSheet('Hours of daylight', [
      field('Date', date), h('div', { className: 'glance' }, answer),
      h('p', { className: 'hint' }, `Sunrise to sunset, good to within a few minutes${doc.on ? '' : ', for the latitude of south-central Pennsylvania'}. Trees and buildings can shade a bed for part of it.`),
      h('h3', {}, 'Middle of each month'),
      h('dl', {}, MONTHS.flatMap((name, i) => [h('dt', {}, name), h('dd', {}, hours(dayLength(`${year}-${String(i + 1).padStart(2, '0')}-15`, lat)))])),
    ], back);
  });

  return { show, clean, due, rain, summary, refresh, forBackup, forRestore };
})();
