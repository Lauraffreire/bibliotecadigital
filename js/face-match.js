// O livro recebido do Neon é substituído a cada revisão da coleção.
const portraitCache = new WeakMap();
async function bookPortraits(book) {
  if (!book.faceProfiles || book.visibility !== 'public') return [];
  if (!portraitCache.has(book)) {
    const matches = [];
    for (const src of authorizedPortraits(book)) {
      const shape = book.faceProfiles[await portraitKey(src)];
      if (validProportions(shape)) matches.push({ book, src, shape });
    }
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
      if (!books.includes(candidate.book)) continue;
      const score = candidate.shape.reduce((sum, value, i) => sum + (value - visitor[i]) ** 2, 0);
      if (!best || score < best.score) best = {...candidate, score};
    }
    return best;
  } finally {
    reader.close();
  }
}
