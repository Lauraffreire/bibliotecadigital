/* Interpretação dos pontos da mão, movimentos, presença e permanência. */
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// Adaptado de Arquivo de memórias: suavização 0,18 e zona morta 0,004.
function smoothHandCursor(previous, raw, elapsed = 1000 / 60) {
  if (!previous) return {
    ...raw
  };
  if (distance(previous, raw) <= .004) return {
    ...previous
  };
  const alpha = 1 - Math.pow(1 - .18, Math.min(100, elapsed) / (1000 / 60));
  return {
    x: previous.x + (raw.x - previous.x) * alpha,
    y: previous.y + (raw.y - previous.y) * alpha
  };
}

function resetNavigation() {
  navigationGesture = null;
}

function trackBookPull(hand, open, closed, now) {
  if (fistStart && now - fistStart.lastSeen > 350) fistStart = null;
  const palm = hand[9];
  const target = shelfBookAt((1 - palm.x) * innerWidth, palm.y * innerHeight);
  if (open) {
    if (!target) {
      fistStart = null;
      return;
    }
    const id = target.dataset.book;
    selectBook(id);
    if (fistStart?.id !== id || fistStart.closedAt !== undefined) {
      fistStart = {id, started: now};
    }
    fistStart.lastSeen = now;
    hint(shelfOpenHint);
    if (now - fistStart.started >= 200) {
      fistStart.ready = true;
      hint('Fecha a mão sobre o livro.');
    }
    return;
  }
  if (!fistStart?.ready) return;
  if (!closed) {
    if (fistStart.closedAt !== undefined || target?.dataset.book !== fistStart.id) fistStart = null;
    return;
  }

  const width = distance(hand[5], hand[17]);
  const length = distance(hand[0], palm);
  const gesture = fistStart;
  if (gesture.closedAt === undefined) {
    if (target?.dataset.book !== gesture.id) {
      fistStart = null;
      return;
    }
    Object.assign(gesture, {closedAt: now, stableSince: now, palm, width, length});
  }
  if (now - gesture.closedAt > 3000) {
    fistStart = null;
    hint(shelfOpenHint);
    return;
  }
  gesture.lastSeen = now;
  if (!gesture.armed) {
    if (target?.dataset.book !== gesture.id) {
      fistStart = null;
      return;
    }
    hint('Mantém a mão fechada e quieta sobre a lombada.');
    if (!width || !length || distance(palm, gesture.palm) > .025 ||
        Math.abs(width - gesture.width) > gesture.width * .08 ||
        Math.abs(length - gesture.length) > gesture.length * .08) {
      Object.assign(gesture, {stableSince: now, palm, width, length});
    }
    if (now - gesture.stableSince < 280) return;
    Object.assign(gesture, {armed: true, palm, width, length});
  }
  hint('Mantém a mão fechada e puxa-a para junto do corpo.');
  // Ao afastar-se da câmara, a palma diminui nas duas dimensões da imagem.
  const widthRatio = width / gesture.width;
  const lengthRatio = length / gesture.length;
  if (distance(palm, gesture.palm) > .10 || Math.abs(widthRatio - lengthRatio) > .12) {
    fistStart = null;
    hint(shelfOpenHint);
    return;
  }
  const size = Math.max(widthRatio, lengthRatio);
  if (size > .76 && size <= .95) gesture.sawRetreat = true;
  if (size > .76 || !gesture.sawRetreat) {
    gesture.pulledAt = null;
    return;
  }
  gesture.pulledAt ??= now;
  if (now - gesture.pulledAt >= 180) {
    fistStart = null;
    lastGesture = now;
    openBook(gesture.id);
  }
}

// A lateral prepara o sentido; a chegada ao centro confirma uma única ação.
function navigationDirection(hand, now) {
  const bounds = $(currentBook ? '#spread' : '#shelf').getBoundingClientRect();
  const screenX = (1 - hand[9].x) * innerWidth, screenY = hand[9].y * innerHeight;
  if (!bounds.width || !bounds.height || screenX < bounds.left || screenX > bounds.right ||
      screenY < bounds.top || screenY > bounds.bottom) {
    resetNavigation();
    return 0;
  }
  const x = (screenX - bounds.left) / bounds.width;
  if (!navigationGesture || now-navigationGesture.lastSeen > NAVIGATION.gapMs) {
    navigationGesture = {armed:false,centerSince:null,candidate:0,since:null,lastSeen:now};
  }
  const gesture = navigationGesture;
  gesture.lastSeen = now;
  if (Math.abs(x-.5) <= NAVIGATION.center) {
    gesture.candidate=0;
    gesture.since=null;
    gesture.centerSince ??= now;
    if (!gesture.armed || now-lastGesture < NAVIGATION.cooldownMs) return 0;
    const progress=Math.min(1,(now-gesture.centerSince)/NAVIGATION.holdMs);
    $('#hand-cursor').style.setProperty('--progress',progress);
    if (progress<1) return 0;
    const direction=gesture.direction;
    gesture.armed=false;
    gesture.direction=0;
    return direction;
  }
  gesture.centerSince=null;
  const direction = currentBook ? (x >= NAVIGATION.right ? 1 : x <= NAVIGATION.left ? -1 : 0) :
    shelfEdgeDirection(screenX, screenY);
  if (!direction || direction !== gesture.candidate) {
    gesture.candidate=direction;
    gesture.since=direction ? now : null;
    return 0;
  }
  if (now-gesture.since >= NAVIGATION.sideMs) {
    gesture.armed=true;
    gesture.direction=direction;
  }
  return 0;
}

function navigationHint() {
  const center = currentBook ? 'ao centro do livro' : 'ao centro da estante';
  return navigationGesture?.armed ?
    ('Traz a mão '+center+(navigationGesture.direction>0 ? ' para avançar.' : ' para recuar.')) :
    (currentBook ? 'Dentro do livro: margem direita → centro avança; margem esquerda → centro recua.' :
      'Mão aberta: último livro à direita → centro para avançar; primeiro à esquerda → centro para recuar.');
}
// BetweenLines usa ombros e ancas; só consideramos pontos visíveis no enquadramento.
function bodyInFrame(result) {
  return (result.landmarks || []).some(pose => [11, 12, 23, 24].filter(index => {
    const point = pose[index];
    return point && (point.visibility ?? 0) > .3 && point.x >= 0 && point.x <= 1 && point.y >= 0 &&
      point.y <= 1;
  }).length >= 2);
}

function palmArea(hand) {
  return Math.abs((hand[5].x - hand[17].x) * (hand[0].y - hand[9].y) -
    (hand[5].y - hand[17].y) * (hand[0].x - hand[9].x));
}

function processHands(result, now) {
  const hands = result.landmarks || [];
  if (!hands.length) {
    trackPhotoMotion('hand', [], now);
    drawHandFeedback([]);
    $('#hand-cursor').hidden = true;
    smoothedCursor = null;
    trackedWrist = null;
    resetNavigation();
    fistStart = null;
    resetDwell();
    if (gesturePhoto) closePhoto();
    if (now - lastHandSeen > 1500) hint(currentBook ?
      (coverClosed ? 'A abrir o livro…' :
        'Volta a enquadrar a mão para continuar. O livro permanece aberto.') :
      shelfOpenHint);
    return;
  }
  // A maior palma é uma aproximação à mão mais próxima de uma câmara RGB.
  // Conservar a mão de comando enquanto fica de perfil (a área projetada diminui).
  const nearest = hands.reduce((best,item) => palmArea(item) > palmArea(best) ? item : best);
  const previous = trackedWrist && hands.reduce((best,item) => distance(item[0],trackedWrist) < distance(best[0],trackedWrist) ? item : best);
  const hand = previous && distance(previous[0],trackedWrist) < .15 ? previous : nearest;
  const handIndex = hands.indexOf(hand);
  const handedness = (result.handedness || result.handednesses)?.[handIndex]?.[0];
  if ((handedness?.score ?? 1) >= .7 && ['Left', 'Right'].includes(handedness?.categoryName)) {
    $('#instruction').dataset.side = handedness.categoryName === 'Left' ? 'right' : 'left';
  }
  if (trackedWrist && previous !== hand) {
    photoMotionSamples.delete('hand');
    fistStart = null;
  }
  trackPhotoMotion('hand', [hand[0], hand[5], hand[9], hand[17]], now);
  const worldHand = result.worldLandmarks?.[handIndex] || null;
  drawHandFeedback(hands,hand);
  if (trackedWrist && distance(trackedWrist, hand[0]) > .2) {
    smoothedCursor = null;
    resetNavigation();
    fistStart = null;
    resetDwell();
  }
  trackedWrist = {
    ...hand[0]
  };
  const elapsed = lastHandSeen ? now - lastHandSeen : 1000 / 60;
  lastHandSeen = now;
  lastPresence = now;
  const palm = hand[9],
    scale = Math.max(distance(hand[0], hand[9]), .02);
  const fingerDistance = (a,b) => {
    const points = worldHand || hand, video = $('#camera');
    const width = worldHand ? 1 : (video.videoWidth || 640);
    const height = worldHand ? 1 : (video.videoHeight || 480);
    return Math.hypot((points[a].x-points[b].x)*width,(points[a].y-points[b].y)*height,
      ((points[a].z ?? 0)-(points[b].z ?? 0))*width);
  };
  const extended = [8, 12, 16, 20].map(tip => fingerDistance(tip,0) > fingerDistance(tip-2,0)*1.13);
  const thumbOpen = fingerDistance(4,17) > fingerDistance(3,17)*1.15;
  const pointing = extended[0] && !extended[1] && !extended[2] && !extended[3];
  const open = extended.every(Boolean),
    closed = extended.every(value => !value) && !thumbOpen;
  const navigating = open;
  hint(coverClosed ? 'A abrir o livro…' : closed ? (currentBook ?
    'Abre a mão para folhear: direita → centro avança; esquerda → centro recua. Aponta para selecionar os botões.' :
    shelfOpenHint) : pointing ?
    'Indicador reconhecido. Mantém o cursor sobre um botão.' : open ?
    navigationHint() :
    'Mão detetada. Abre a palma ou estende apenas o indicador.');
  smoothedCursor = smoothHandCursor(smoothedCursor, {
    x: 1 - hand[open || closed ? 9 : 8].x,
    y: hand[open || closed ? 9 : 8].y
  }, elapsed);
  const cursor = $('#hand-cursor'),
    x = smoothedCursor.x * innerWidth,
    y = smoothedCursor.y * innerHeight;
  cursor.hidden = false;
  cursor.style.left = x + 'px';
  cursor.style.top = y + 'px';
  if (coverClosed) {
    dwellAt(x, y, pointing, now);
    return;
  }
  const spread = distance(hand[4], hand[8]) / scale;
  if (currentBook && !coverClosed && !navigating && extended[0] && thumbOpen && spread > .8) {
    if (!$('#photo-view').open) {
      const target = document.elementFromPoint(x, y)?.closest('[data-photo]');
      if (target) {
        showPhoto(target.dataset.photo, true, target.querySelector('img')?.alt || target.alt,
          target.classList.contains('developing-photo'));
        zoomStart = spread;
      }
    }
    if (gesturePhoto) {
      resetNavigation();
      $('#photo-view img').style.transform = 'scale(' + number(spread / (zoomStart || spread), 1, 2, 1) + ')';
      resetDwell();
      return;
    }
  } else if (gesturePhoto) closePhoto();
  if ($('#photo-view').open) {
    resetNavigation();
    dwellAt(x, y, pointing, now);
    return;
  }
  dwellAt(x, y, pointing, now);
  if (navigating) {
    const direction = navigationDirection(hand, now);
    if (direction) {
      lastGesture = now;
      if (currentBook) turn(direction);
      else slideShelf(direction);
      hint((direction > 0 ? 'Avançar. ' : 'Recuar. ') + 'Leva a mão à lateral e volta ao centro para repetir.');
    } else hint(navigationHint());
  } else resetNavigation();
  if (!currentBook) trackBookPull(hand, open, closed, now);
}

function resetDwell() {
  dwellTarget = null;
  dwellStart = 0;
  dwellDone = false;
  $('#hand-cursor').style.setProperty('--progress', 0);
}

function dwellAt(x, y, pointing, now) {
  const target = pointing ? document.elementFromPoint(x, y)?.closest('[data-dwell],dialog[open] .close') :
    null;
  if (!target || target.disabled) {
    resetDwell();
    return;
  }
  if (target !== dwellTarget) {
    dwellTarget = target;
    dwellStart = now;
    dwellDone = false;
  }
  const progress = Math.min(1, (now - dwellStart) / DWELL_MS);
  $('#hand-cursor').style.setProperty('--progress', progress);
  if (progress === 1 && !dwellDone) {
    target.click();
    lastGesture = now;
    resetNavigation();
    if (target.hasAttribute('data-dwell-repeat')) {
      dwellStart = now;
      $('#hand-cursor').style.setProperty('--progress', 0);
    } else dwellDone = true;
  }
}
