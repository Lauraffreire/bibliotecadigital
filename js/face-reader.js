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

// Versão 1: 11 proporções. A assinatura liga os dados à fotografia original.
async function portraitKey(src) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(src));
  return 'v1-' + Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

function validProportions(shape) {
  return Array.isArray(shape) && shape.length === 11 &&
    shape.every(value => Number.isFinite(value) && value > 0 && value < 5);
}

function authorizedPortraits(book) {
  const photos = new Set();
  if (book.visibility !== 'public') return photos;
  for (const page of [book.coverDesign, ...(book.pages || [])]) {
    if (page?.sourceMemoryId) continue;
    for (const item of page?.elements || []) {
      if (item.type === 'photo' && item.faceComparison === true &&
          /^data:image\/(png|jpeg|webp|gif);base64,/.test(item.src)) photos.add(item.src);
    }
  }
  return photos;
}

async function createFaceReader(signal) {
  const { FilesetResolver, FaceLandmarker } = await import(
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32/vision_bundle.mjs');
  const vision = await FilesetResolver.forVisionTasks(
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32/wasm');
  signal?.throwIfAborted();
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
  return { measure, clear() { canvas.width = 0; }, close() { canvas.width = 0; model.close(); } };
}
