/* Reads barcodes from the camera or a photo. All of it runs on the phone. */
const Scanner = (() => {
  const OPTIONS = {
    formats: ['EAN13', 'UPCA', 'UPCE', 'EAN8', 'Code128', 'Code39', 'QRCode'],
    tryHarder: true,
    maxNumberOfSymbols: 1,
  };

  ZXingWASM.prepareZXingModule({
    overrides: { locateFile: (path, prefix) => (path.endsWith('.wasm') ? new URL(`vendor/zxing/${path}`, document.baseURI).href : prefix + path) },
  });

  async function decode(canvas) {
    const image = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, canvas.width, canvas.height);
    const found = (await ZXingWASM.readBarcodes(image, OPTIONS)).find((r) => r.isValid && r.text);
    return found ? Store.cleanCode(found.text) : '';
  }

  const readPhoto = async (file) => decode(await Store.toCanvas(file, 1800));

  /* Shows the camera in `video` and calls onCode once. Returns a stop function. */
  function start(video, onCode, onError) {
    let stopped = false;
    let stream;
    const stop = () => {
      stopped = true;
      stream?.getTracks().forEach((t) => t.stop());
      video.srcObject = null;
    };

    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('no-camera');
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
      });
      if (stopped) return stop(); // closed while the permission question was showing
      video.srcObject = stream;
      await video.play();

      const canvas = document.createElement('canvas');
      const pen = canvas.getContext('2d', { willReadFrequently: true });
      let last = '';
      while (!stopped) {
        if (video.videoWidth) {
          const scale = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
          canvas.width = Math.round(video.videoWidth * scale);
          canvas.height = Math.round(video.videoHeight * scale);
          pen.drawImage(video, 0, 0, canvas.width, canvas.height);
          const code = await decode(canvas);
          if (stopped) return;
          if (code && code === last) { stop(); onCode(code); return; } // two matching reads avoid misreads
          last = code;
        }
        await new Promise((r) => setTimeout(r, 90));
      }
    })().catch((err) => { if (!stopped) { stop(); onError(err); } });

    return stop;
  }

  return { start, readPhoto };
})();
