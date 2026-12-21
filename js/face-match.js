// Retratos fictícios originais do exemplo 09, para instalações anteriores à migração.
// Só são válidos no livro e elemento originais, com a mesma imagem byte a byte.
const demoPortraits = new Map([
  ["5590ed76-7b20-4603-bd8c-c794329e68ff",{"element":"demo0-11","key":"v1-130992269b087f1affce1058400da0a4ade3db66275676bf2da7c4011139bb6b","shape":[1.20421,0.99816,0.85397,0.75428,0.67222,0.26153,0.35133,0.2755,0.50696,0.85827,0.45721]}],
  ["95048596-5a47-482b-bd22-9a558e8fc294",{"element":"demo1-11","key":"v1-9d4ccc51b6ece74e8555a33bf66b1a7df40fcfb1111b74163159e4976d64db10","shape":[1.18091,0.99223,0.85411,0.75241,0.6272,0.25951,0.33749,0.27884,0.51861,0.85609,0.42109]}],
  ["e991de24-201a-4a02-9919-bf38c6fad653",{"element":"demo2-11","key":"v1-1d921ebc3214e0fb940613ac5584fd713c89594ea7afa6bbbc2e2924d1b6d9f8","shape":[1.23096,1.01421,0.81788,0.72256,0.69392,0.26026,0.34859,0.27191,0.54349,0.89208,0.44381]}],
  ["34842d49-6e59-4da2-9ab1-955ae5326cbc",{"element":"demo3-11","key":"v1-292ced2f975a3ce6286f2eaa098ea7463b0c2bb3becab53caaa3acc76e94f14f","shape":[1.16282,1.00054,0.82162,0.722,0.60987,0.26739,0.32728,0.26288,0.52517,0.85235,0.38088]}],
  ["d7262fc9-8870-4ade-ad9a-1c3f23d4cea7",{"element":"demo4-11","key":"v1-998abb940e5773c8fd7a07809be9faef26e5d59656b0d9cb24d311a967940999","shape":[1.25049,1.00073,0.83468,0.74048,0.64966,0.25396,0.35821,0.26197,0.52377,0.88198,0.3704]}],
  ["188c4892-cdf5-462e-b337-98ce6aade883",{"element":"demo5-11","key":"v1-5881dfbf7527e94e79eec05c5c3aa4b6bde06a2e314c4b99638284ba4c8d785a","shape":[1.19917,0.99265,0.84137,0.73687,0.63857,0.2665,0.34822,0.29188,0.51413,0.86224,0.48887]}],
  ["c97b7f32-f779-4584-912b-56748bc22e10",{"element":"demo6-11","key":"v1-759c56e34458745bd31719e9e19fb79595b93f2d4b0422e8360c424fa6715ac9","shape":[1.20285,1.00986,0.82687,0.73092,0.66159,0.26407,0.36029,0.24847,0.5005,0.86073,0.4069]}],
  ["poy-exemplo-ines",{"element":"ines-13","key":"v1-160daf0981071f11f95be80e7ed9ff80477170fdc8e9e120a539757c2a24fdda","shape":[1.22424,1.00033,0.82592,0.72298,0.64509,0.24331,0.3556,0.27153,0.50838,0.86397,0.44047]}]
]);

async function originalDemoPortrait(book) {
  const demo = demoPortraits.get(book.id);
  if (!demo || book.visibility !== 'public') return null;
  for (const page of book.pages || []) {
    if (page.sourceMemoryId) continue;
    const item = page.elements?.find(el => el.id === demo.element && el.type === 'photo');
    if (!item || Object.hasOwn(item, 'faceComparison')) continue;
    if (await portraitKey(item.src) === demo.key) return {book, src: item.src, shape: demo.shape};
  }
  return null;
}

// O livro recebido do Neon é substituído a cada revisão da coleção.
const portraitCache = new WeakMap();
async function bookPortraits(book) {
  if (book.visibility !== 'public') return [];
  if (!portraitCache.has(book)) {
    const matches = [];
    for (const src of authorizedPortraits(book)) {
      const shape = book.faceProfiles?.[await portraitKey(src)];
      if (validProportions(shape)) matches.push({ book, src, shape });
      else if (book.homenagemVersao === 2 && book.pages?.some(page =>
        page.elements?.some(item => item.id?.endsWith?.('-retrato-foto') && item.src === src))) {
        matches.push({ book, src, shape: null });
      }
    }
    const demo = await originalDemoPortrait(book);
    if (demo && !matches.some(match => match.src === demo.src)) matches.push(demo);
    portraitCache.set(book, matches);
  }
  return portraitCache.get(book);
}

async function compareBookFaces(camera, signal, status) {
  const candidates = (await Promise.all(books.map(bookPortraits))).flat();
  signal.throwIfAborted();
  if (!candidates.length) return null;
  if (!camera.srcObject || camera.readyState < 2) throw new Error('Câmara indisponível');
  status('A preparar a comparação…');
  const reader = await createFaceReader(signal);
  try {
    // Os retratos fictícios de 11 chegam sem medidas. Guardá-las só nesta sessão.
    for (const candidate of candidates) {
      if (candidate.shape) continue;
      signal.throwIfAborted();
      const photo = new Image();
      photo.src = candidate.src;
      try { await photo.decode(); } catch { continue; }
      const shape = reader.measure(photo, photo.naturalWidth, photo.naturalHeight);
      if (validProportions(shape)) candidate.shape = shape;
    }
    if (!candidates.some(candidate => candidate.shape)) return null;
    const samples = [];
    while (samples.length < 3) {
      await new Promise(resolve => setTimeout(resolve, 180));
      signal.throwIfAborted();
      const sample = reader.measure(camera, camera.videoWidth, camera.videoHeight);
      if (!Array.isArray(sample)) {
        samples.length = 0;
        status(sample === 'multiple' ? 'Só uma pessoa de cada vez.' : 'Aproxima-te e olha de frente para a câmara.');
        continue;
      }
      samples.push(sample);
      status('Mantém o rosto centrado…');
    }
    const visitor = samples[0].map((_, i) => samples.reduce((sum, s) => sum + s[i], 0) / samples.length);
    reader.clear();
    status('A comparar os traços…');
    let best = null;
    for (const candidate of candidates) {
      if (!candidate.shape || !books.includes(candidate.book)) continue;
      const score = candidate.shape.reduce((sum, value, i) => sum + (value - visitor[i]) ** 2, 0);
      if (!best || score < best.score) best = {...candidate, score};
    }
    return best;
  } finally {
    reader.close();
  }
}
