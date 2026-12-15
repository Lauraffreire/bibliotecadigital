// Distâncias entre pontos faciais, relativas à largura das maçãs do rosto.
// As coordenadas normalizadas do MediaPipe têm escalas diferentes em x e y.
function facialProportions(points, width, height) {
  const distance = (a, b) => Math.hypot((points[a].x - points[b].x) * width,
    (points[a].y - points[b].y) * height);
  const span = distance(234, 454);
  const left = distance(1, 234), right = distance(1, 454);
  if (span < 65 || Math.abs(left - right) > span * .24) return null;
  return [[10, 152], [127, 356], [172, 397], [136, 365], [33, 263],
    [133, 362], [168, 2], [98, 327], [2, 152], [168, 152], [61, 291]]
    .map(([a, b]) => distance(a, b) / span);
}

function bookPortraits(book) {
  const photos = new Set();
  for (const page of [{design: book.coverDesign}, ...bookPages(book)]) {
    if (photoSource(page.photo)) photos.add(page.photo);
    for (const item of page.design?.elements || []) {
      if (item.type === 'photo' && photoSource(item.src)) photos.add(item.src);
    }
  }
  return [...photos];
}

async function compareBookFaces(camera, signal, status) {
  const candidates = books.flatMap(book => bookPortraits(book).map(src => ({book, src})));
  if (!candidates.length) return null;
  if (!camera.srcObject || camera.readyState < 2) throw new Error('Câmara indisponível');
  status('A preparar a comparação…');
  const { FilesetResolver, FaceLandmarker } = await import(
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32/vision_bundle.mjs');
  const vision = await FilesetResolver.forVisionTasks(
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32/wasm');
  signal.throwIfAborted();
  const model = await FaceLandmarker.createFromOptions(vision, {
    baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task' },
    runningMode: 'IMAGE',
    numFaces: 2
  });
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  function measure(source, w, h) {
    const scale = Math.min(1, 800 / Math.max(w, h));
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    const faces = model.detect(canvas).faceLandmarks;
    if (faces.length !== 1) return faces.length ? 'multiple' : null;
    return facialProportions(faces[0], canvas.width, canvas.height);
  }
  try {
    const samples = [];
    while (samples.length < 3) {
      await new Promise(resolve => setTimeout(resolve, 180));
      signal.throwIfAborted();
      const sample = measure(camera, camera.videoWidth, camera.videoHeight);
      if (!Array.isArray(sample)) {
        samples.length = 0;
        status(sample === 'multiple' ? 'Só uma pessoa de cada vez.' : 'Aproxima-te e olha de frente para a câmara.');
        continue;
      }
      samples.push(sample);
      status('Mantém o rosto centrado…');
    }
    const visitor = samples[0].map((_, i) => samples.reduce((sum, s) => sum + s[i], 0) / samples.length);
    canvas.width = 0;
    let best = null;
    for (const [index, candidate] of candidates.entries()) {
      signal.throwIfAborted();
      status('A comparar fotografias… ' + (index + 1) + ' / ' + candidates.length);
      const photo = new Image();
      photo.src = candidate.src;
      try { await photo.decode(); } catch { continue; }
      await new Promise(requestAnimationFrame);
      signal.throwIfAborted();
      const shape = measure(photo, photo.naturalWidth, photo.naturalHeight);
      if (!Array.isArray(shape)) continue;
      const score = shape.reduce((sum, value, i) => sum + (value - visitor[i]) ** 2, 0);
      if (!best || score < best.score) best = {...candidate, score};
    }
    return best;
  } finally {
    canvas.width = 0;
    model.close();
  }
}
