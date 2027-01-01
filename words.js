/* Finds and reads printed words in a picture. It all runs on the phone: the
   PaddleOCR reading models and ONNX Runtime are in vendor/ocr, loaded on first use. */
const Words = (() => {
  let ready;
  async function load() {
    const url = (f) => new URL(`vendor/ocr/${f}`, document.baseURI).href;
    const ort = await import(url('ort.wasm.min.mjs'));
    ort.env.wasm.numThreads = 1;
    ort.env.logLevel = 'error';
    ort.env.wasm.wasmPaths = url('');
    const get = async (f) => { const r = await fetch(url(f)); if (!r.ok) throw new Error(`Could not load ${f}`); return new Uint8Array(await r.arrayBuffer()); };
    const [det, rec, keys] = await Promise.all([get('det.onnx'), get('rec.onnx'), get('keys.txt')]);
    const make = (m) => ort.InferenceSession.create(m, { executionProviders: ['wasm'], logSeverityLevel: 3 });
    return { ort, det: await make(det), rec: await make(rec), keys: ['', ...new TextDecoder().decode(keys).replace(/\r/g, '').replace(/\n$/, '').split('\n'), ' '] };
  }
  const start = () => (ready ??= load().catch((e) => { ready = undefined; throw e; }));
  const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

  /* Pixels as the three-plane numbers the models expect. */
  function tensor(ort, canvas, mean, std) {
    const { width: w, height: h } = canvas;
    const px = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    const out = new Float32Array(3 * w * h);
    for (let i = 0; i < w * h; i += 1) for (let c = 0; c < 3; c += 1) out[c * w * h + i] = (px[i * 4 + 2 - c] / 255 - mean[c]) / std[c];
    return new ort.Tensor('float32', out, [1, 3, h, w]);
  }

  /* The smallest tilted box around a set of points. */
  function tightBox(points) {
    points.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = (list) => { const s = []; for (const p of list) { while (s.length > 1 && cross(s.at(-2), s.at(-1), p) <= 0) s.pop(); s.push(p); } s.pop(); return s; };
    const hull = [...half(points), ...half([...points].reverse())];
    let best = null;
    for (let i = 0; i < hull.length; i += 1) {
      const a = hull[i]; const b = hull[(i + 1) % hull.length];
      const t = Math.atan2(b[1] - a[1], b[0] - a[0]); const c = Math.cos(t); const s = Math.sin(t);
      let x0 = Infinity; let x1 = -Infinity; let y0 = Infinity; let y1 = -Infinity;
      for (const [x, y] of hull) { const u = x * c + y * s; const v = y * c - x * s; x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v); }
      const area = (x1 - x0) * (y1 - y0);
      if (!best || area < best.area) best = { area, w: x1 - x0, h: y1 - y0, t, cx: ((x0 + x1) / 2) * c - ((y0 + y1) / 2) * s, cy: ((x0 + x1) / 2) * s + ((y0 + y1) / 2) * c };
    }
    if (!best) return null;
    // Turn it so the text runs closest to level.
    while (best.t > Math.PI / 4) { best.t -= Math.PI / 2; [best.w, best.h] = [best.h, best.w]; }
    while (best.t <= -Math.PI / 4) { best.t += Math.PI / 2; [best.w, best.h] = [best.h, best.w]; }
    return best;
  }

  async function find({ ort, det }, src, side) {
    const k = side / Math.max(src.width, src.height);
    const snap = (n) => Math.max(32, Math.round((n * k) / 32) * 32);
    const small = canvasOf(snap(src.width), snap(src.height));
    const pen = small.getContext('2d', { willReadFrequently: true }); pen.imageSmoothingQuality = 'high'; pen.drawImage(src, 0, 0, small.width, small.height);
    const out = await det.run({ [det.inputNames[0]]: tensor(ort, small, [0.485, 0.456, 0.406], [0.229, 0.224, 0.225]) });
    const map = out[det.outputNames[0]].data; const w = small.width; const h = small.height;
    const seen = new Uint8Array(w * h); const boxes = []; const stack = [];
    for (let i = 0; i < w * h; i += 1) {
      if (seen[i] || map[i] < 0.3) continue;
      let sum = 0; let n = 0; const edge = []; stack.push(i); seen[i] = 1;
      while (stack.length) {
        const p = stack.pop(); const x = p % w; const y = (p - x) / w; sum += map[p]; n += 1; let rim = false;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const a = x + dx; const b = y + dy;
          if (a < 0 || b < 0 || a >= w || b >= h || map[b * w + a] < 0.3) { rim = true; continue; }
          if (!seen[b * w + a]) { seen[b * w + a] = 1; stack.push(b * w + a); }
        }
        if (rim) edge.push([x, y]);
      }
      if (n < 12 || sum / n < 0.55) continue;
      const box = tightBox(edge); if (!box || Math.min(box.w, box.h) < 3) continue;
      const grow = ((box.w * box.h) * 1.6) / (2 * (box.w + box.h));
      const sx = src.width / w; const sy = src.height / h;
      boxes.push({ cx: box.cx * sx, cy: box.cy * sy, w: (box.w + 2 * grow) * sx, h: (box.h + 2 * grow) * sy, t: box.t });
    }
    return boxes;
  }

  async function readBox({ ort, rec, keys }, src, box, turn) {
    const [bw, bh] = turn ? [box.h, box.w] : [box.w, box.h];
    const line = canvasOf(Math.max(16, Math.min(1600, Math.round((bw / bh) * 48))), 48);
    const pen = line.getContext('2d', { willReadFrequently: true }); pen.imageSmoothingQuality = 'high';
    pen.translate(line.width / 2, 24); pen.scale(line.width / bw, 48 / bh); pen.rotate(-box.t - turn); pen.drawImage(src, -box.cx, -box.cy);
    const out = await rec.run({ [rec.inputNames[0]]: tensor(ort, line, [0.5, 0.5, 0.5], [0.5, 0.5, 0.5]) });
    const { data, dims } = out[rec.outputNames[0]]; const [, steps, size] = dims;
    let text = ''; let sum = 0; let n = 0; let last = 0;
    for (let s = 0; s < steps; s += 1) {
      let at = 0; for (let c = 1; c < size; c += 1) if (data[s * size + c] > data[s * size + at]) at = c;
      if (at && at !== last) { text += keys[at] ?? ''; sum += data[s * size + at]; n += 1; }
      last = at;
    }
    return { text: text.trim(), sure: n ? sum / n : 0 };
  }

  /* Every piece of text found: { text, sure, x, y, w, h, t }, t being its tilt. */
  async function readOne(src, side = 960) {
    const m = await start(); const lines = []; let rest = 0;
    for (const box of (await find(m, src, side)).slice(0, 120)) {
      if (performance.now() - rest > 60) { await new Promise((r) => setTimeout(r)); rest = performance.now(); } // lets taps through
      const upright = box.h > box.w * 1.5;
      let best = null;
      for (const turn of upright ? [Math.PI / 2, -Math.PI / 2] : [0]) { const r = await readBox(m, src, box, turn); if (!best || r.sure > best.sure) best = r; }
      if (best.text && best.sure > 0.6) lines.push({ ...best, x: box.cx, y: box.cy, t: box.t, w: upright ? box.h : box.w, h: upright ? box.w : box.h });
    }
    return lines.sort((a, b) => a.y - b.y || a.x - b.x);
  }
  /* One picture at a time: the reader can't do two at once. */
  let line = Promise.resolve();
  const read = (src, side) => { const job = line.then(() => readOne(src, side)); line = job.catch(() => {}); return job; };

  return { read };
})();
