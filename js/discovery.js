(() => {
  const panel = $('#discovery');
  const launch = $('#discover');
  const normalize = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const tags = (book, key) => String(book.discovery?.[key] || '').split(',').map(s => s.trim()).filter(Boolean);
  const defaults = {
    likes: ['Música', 'Fotografia', 'Culinária', 'Viagens', 'Dança', 'Livros', 'Animais', 'Natureza', 'Desporto', 'Jardinagem', 'Cinema', 'Artes'],
    traits: ['Aventureira', 'Carinhosa', 'Reservada', 'Divertida', 'Sonhadora', 'Teimosa',
      'Criativa', 'Organizada', 'Espontânea', 'Curiosa']
  };
  function passage(book, term, key) {
    const forms = [term];
    if (key === 'traits') forms.push(term.replace(/a$/, 'o'));
    if (key === 'likes') forms.push(...({culinaria: ['cozinhar'], viagens: ['viajar'], livros: ['leitura', 'livro']}[term] || []));
    return bookPages(book).some(page => {
      const blocks = [page.text, ...(page.design?.elements || [])
        .filter(item => ['text', 'postit'].includes(item.type)).map(item => item.text), page.title];
      return blocks.some(block => {
        const words = ' ' + normalize(block) + ' ';
        return forms.some(form => words.includes(' ' + form + ' '));
      });
    });
  }

  function rank(answers) {
    return books.map(book => {
      const reasons = [];
      let score = 0;
      for (const key of ['likes', 'traits']) {
        const profile = tags(book, key).map(normalize);
        const direct = [], story = [];
        for (const value of answers[key]) {
          const term = normalize(value);
          if (profile.includes(term)) direct.push(value);
          else if (passage(book, term, key)) story.push(value);
        }
        // Cada grupo vale 50 pontos. Uma menção na história pesa metade.
        score += 50 * (direct.length + story.length / 2) / answers[key].size;
        if (direct.length) reasons.push((key === 'likes' ? 'Gostos' : 'Personalidade') + ' · ' + direct.join(', '));
        if (story.length) reasons.push('Nas histórias · ' + story.join(', '));
      }
      return {book, score, reasons};
    }).filter(row => row.score > 0).sort((a, b) => b.score - a.score);
  }
  let timeout;
  let faceSession;
  function stopFace() {
    faceSession?.abort();
    faceSession = null;
    const preview = panel.querySelector('video');
    if (preview) preview.srcObject = null;
  }
  window.addEventListener('pagehide', close);
  function close() {
    stopFace();
    clearTimeout(timeout);
    panel.hidden = true;
    panel.replaceChildren();
    $('#installation').inert = false;
    launch.hidden = false;
  }
  function screen(title, options, back, more) {
    stopFace();
    clearTimeout(timeout);
    timeout = setTimeout(close, 60000);
    launch.hidden = true;
    $('#installation').inert = true;
    panel.hidden = false;
    panel.innerHTML = '<h2 id="discovery-title"></h2><div class="options"></div><nav></nav>';
    panel.firstChild.textContent = title;
    function add(parent, [label, action, detail]) {
      const button = document.createElement('button');
      button.dataset.dwell = '';
      button.textContent = label;
      if (detail) button.appendChild(document.createElement('small')).textContent = detail;
      button.onclick = action;
      panel.querySelector(parent).append(button);
    }
    options.forEach(option => add('.options', option));
    const arrow = document.createElement('button');
    arrow.className = 'discovery-back';
    arrow.dataset.dwell = '';
    arrow.setAttribute('aria-label', back ? 'Voltar' : 'Voltar à estante');
    arrow.onclick = back || close;
    panel.append(arrow);
    if (more) add('nav', ['Ver mais', more]);
  }
  function note(text) {
    const line = document.createElement('p');
    line.textContent = text;
    panel.querySelector('.options').before(line);
  }
  function decorateQuiz(grid) {
    grid.classList.add('quiz');
    [...grid.children].forEach((button, index) => {
      const shape = index % 2
        ? 'M0 3L3 0H96L99 6L100 96L96 100L4 99L0 92Z'
        : 'M0 6L4 0L96 1L100 7L99 96L95 100L3 98L1 94Z';
      const bands = index % 2
        ? 'M85 .1H87V99.85L85 99.84Z M91 .05H94V99.96L91 99.94Z'
        : 'M6 .02H9V98.13L6 98.06Z M13 .1H15V98.26L13 98.22Z';
      button.insertAdjacentHTML('beforeend',
        '<svg class="quiz-spine" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">' +
        '<path fill="var(--cover)" d="' + shape + '"/><path fill="var(--band)" d="' + bands + '"/></svg>');
    });
  }
  function questionnaire() {
    const answers = {likes: new Set(), traits: new Set()};
    function step(key) {
      const first = key === 'likes';
      const selected = answers[key];
      const title = first ? 'Os meus gostos' : 'A minha personalidade';
      const toggle = (label, button) => {
        if (selected.has(label)) selected.delete(label);
        else selected.add(label);
        button.setAttribute('aria-pressed', String(selected.has(label)));
        next.disabled = !selected.size;
      };
      screen(title, defaults[key].map(label => [label, event => toggle(label, event.currentTarget)]),
        first ? menu : () => step('likes'));
      note(first ? '1 de 2 · Escolhe um ou mais gostos.' : '2 de 2 · Escolhe os traços que te descrevem.');
      const grid = panel.querySelector('.options');
      decorateQuiz(grid);
      [...grid.children].forEach(button => button.setAttribute('aria-pressed', String(selected.has(button.textContent))));
      const next = document.createElement('button');
      next.textContent = first ? 'Continuar' : 'Ver resultado';
      next.className = 'primary';
      next.dataset.dwell = '';
      next.disabled = !selected.size;
      next.onclick = () => first ? step('traits') : showMatches(rank(answers), () => step('traits'));
      panel.querySelector('nav').append(next);
    }
    step('likes');
  }

  function resultCover(book) {
    const cover = document.createElement('div');
    cover.className = 'match-cover';
    cover.inert = true;
    renderBookCover(cover, book);
    return cover;
  }

  function showMatches(list, back, index = 0) {
    if (!list.length) return screen('Não encontrámos uma correspondência para estas escolhas.', [], back);
    const {book, reasons, ageCaption} = list[index];
    screen(book.name, [['Abrir livro', () => {
      close();
      openBook(book.id);
    }], ['Outra descoberta', menu]], back, list.length > 1 ?
      () => showMatches(list, back, (index + 1) % list.length) : null);
    const result = document.createElement('div');
    result.className = 'match-result';
    const details = document.createElement('div');
    const caption = document.createElement('strong');
    caption.textContent = ageCaption || (
      index ? 'Também tens coisas em comum com esta pessoa.' :
      'Pelas tuas respostas, esta é a pessoa com quem mais te pareces.');
    details.append(caption);
    for (const reason of reasons) {
      const line = document.createElement('p');
      line.textContent = reason;
      details.append(line);
    }
    if (list.length > 1) {
      const counter = document.createElement('small');
      counter.textContent = (index + 1) + ' de ' + list.length + ' pessoas';
      details.append(counter);
    }
    result.append(resultCover(book), details);
    panel.firstChild.after(result);
  }

  function age() {
    let input = '';
    function update(value) {
      input = value;
      panel.firstChild.textContent = 'Que idade tens? ' + (input || '___');
      submit.disabled = !input;
    }
    const keys = [...'1234567890'].map(n => [n, () => {
      const value = Number(input + n);
      if (value <= 125) update(String(value));
    }]);
    keys.push(['Apagar', () => update(input.slice(0, -1))], ['Ver resultado', () => {
      const closest = [];
      let minimum = Infinity;
      for (const book of books) {
        const raw = String(book.discovery?.age ?? '').trim();
        const years = Number(raw);
        if (!raw || !Number.isInteger(years) || years < 0 || years > 125) continue;
        const difference = Math.abs(years - Number(input));
        if (difference > minimum) continue;
        if (difference < minimum) closest.length = 0;
        minimum = difference;
        closest.push({
          book,
          ageCaption: difference === 0 ? 'Esta pessoa tem a tua idade.' : 'Esta pessoa tem a idade mais próxima da tua.',
          reasons: [years + (years === 1 ? ' ano' : ' anos')]
        });
      }
      if (!closest.length) return screen('Ainda não há livros com idade indicada.', [], menu);
      showMatches(closest, age);
    }]);
    screen('', keys, menu);
    const grid = panel.querySelector('.options');
    decorateQuiz(grid);
    const submit = grid.lastElementChild;
    submit.className = 'primary';
    update('');
  }

  function albumPhoto(media, label) {
    const photo = document.createElement('figure');
    photo.className = 'album-photo';
    const legend = document.createElement('figcaption');
    legend.textContent = label;
    photo.append(media, legend);
    return photo;
  }

  async function face() {
    screen('Com quem te pareces?', [], menu);
    faceSession = new AbortController();
    const { signal } = faceSession;
    const preview = document.createElement('video');
    preview.muted = preview.autoplay = preview.playsInline = true;
    preview.srcObject = $('#camera').srcObject;
    const frame = albumPhoto(preview, 'Olha de frente para a câmara');
    frame.classList.add('face-guide');
    const status = frame.querySelector('figcaption');
    status.setAttribute('role', 'status');
    const privacy = document.createElement('p');
    privacy.className = 'face-privacy';
    privacy.textContent = 'A tua imagem não é guardada.';
    panel.querySelector('nav').before(frame, privacy);
    const retry = message => screen(message, [['Tentar novamente', face]], menu);
    try {
      const match = await compareBookFaces($('#camera'), signal, message => {
        if (status.textContent !== message) status.textContent = message;
      });
      if (signal.aborted) return;
      if (!match || !books.includes(match.book)) return retry('Ainda não há retratos autorizados e preparados para comparar.');
      screen(match.book.name, [['Abrir livro', () => {
        close();
        openBook(match.book.id);
      }], ['Repetir', face]], menu);
      const portrait = new Image();
      portrait.alt = 'Fotografia com os traços mais semelhantes';
      portrait.src = match.src;
      const caption = document.createElement('p');
      caption.textContent = 'Entre os retratos da estante, este é o que mais se parece contigo.';
      const pair = document.createElement('div');
      pair.className = 'face-pair';
      preview.srcObject = $('#camera').srcObject;
      pair.append(albumPhoto(preview, 'Tu'), albumPhoto(portrait, match.book.name), resultCover(match.book));
      panel.firstChild.after(pair, caption);
    } catch (error) {
      if (!signal.aborted) retry('Não foi possível analisar o rosto. Verifica a câmara e a ligação à Internet.');
    }
  }
  function menu() {
    screen('Como queres descobrir uma pessoa?', [
      ['Pelo meu rosto', face, 'Compara o teu rosto com os retratos, sem guardar a imagem'],
      ['A minha personalidade', questionnaire, 'Escolhe os teus gostos e traços de personalidade'],
      ['A mesma idade', age, 'Encontra alguém da tua idade']
    ]);
    const routes = panel.querySelector('.options');
    routes.classList.add('routes');
    const bands = [[[10, 3], [17, 3], [91, 3]], [[5, 3], [12.5, 2.5]], [[85, 3]]];
    let index = 0;
    for (const button of routes.children) {
      const title = button.firstChild.textContent;
      button.setAttribute('aria-label', title + '. ' + button.querySelector('small').textContent);
      const stripes = bands[index++].map(([x, width]) =>
        '<rect x="' + x + '%" width="' + width + '%" height="100%"/>').join('');
      button.insertAdjacentHTML('beforeend',
        '<svg class="spine-bands" aria-hidden="true">' + stripes + '</svg>' + brandLettering(title));
    }
  }
  // Contornos das letras recortadas da identidade visual.
  const brandGlyphs = {
    A: [106, 'M0 99 39 1 63 0 106 96 76 100 64 75 36 75 27 99Z M40 61 58 60 48 35Z'],
    B: [64, 'M0 1Q47-4 55 14Q62 30 37 43Q69 52 62 74Q53 99 3 100Z'],
    C: [70, 'M67 0 70 18Q32 18 29 49Q27 80 69 76L69 98Q40 105 19 91Q-4 77 0 47Q6 5 67 0Z'],
    D: [72, 'M0 1Q32-4 53 12Q76 29 71 59Q64 95 1 100Z'],
    E: [69, 'M0 2 65 0 67 17 30 19 30 39 65 37 66 55 30 57 31 82 68 80 69 101 2 100Z'],
    F: [66, 'M0 2 64 0 66 18 30 19 29 39 63 37 63 56 28 57 29 100 1 101Z'],
    G: [94, 'M77 1 81 16Q54 15 42 32Q27 54 40 69Q49 81 67 80L67 63 55 62 55 48 94 45 92 91Q79 103 52 103Q19 104 5 80Q-9 55 9 29Q32-3 77 1Z'],
    H: [86, 'M0 1 28 0 29 38 57 37 58 2 85 0 86 99 57 101 57 57 29 58 28 99 1 100Z'],
    J: [65, 'M8 1 64 0 65 65Q65 105 0 100L2 78Q36 81 36 61L35 20 8 21Z'],
    X: [98, 'M0 3 33 0 50 31 69 1 97 4 65 49 98 97 66 101 48 69 27 100 0 96 32 48Z'],
    I: [29, 'M0 2 27 1 29 99 0 100Z'],
    L: [73, 'M1 1 29 0 28 77 73 72 72 99 0 98Z'],
    M: [115, 'M0 99 15 3 32 1 57 43 83 2 99 1 115 97 87 100 77 50 57 86 33 50 25 99Z'],
    N: [88, 'M0 0 20 7 60 58 59 1 87 1 88 100 59 98 25 58 23 99 0 100Z'],
    O: [96, 'M49 0C78-2 98 21 96 52C94 81 73 102 47 102C18 101-2 80 0 48C1 23 27 0 49 0Z M55 16C43 23 33 39 34 54C34 72 41 82 48 84C57 78 61 63 60 46C60 33 59 20 55 16Z'],
    P: [69, 'M0 1Q34-3 56 9Q72 17 69 33Q65 54 27 63L29 98 1 100Z'],
    R: [75, 'M0 1Q63-4 69 17Q77 36 44 54L75 86 59 101 29 67 29 99 0 101Z'],
    S: [65, 'M60 0 64 18Q21 19 45 43Q70 62 64 79Q57 104 7 101L1 77Q40 78 22 61Q-8 42 1 23Q13 0 60 0Z'],
    T: [80, 'M0 1 80 0 80 20 55 20 50 99 26 100 24 20 0 21Z'],
    U: [84, 'M0 1 30 2Q28 63 33 75Q42 94 49 73Q55 58 54 1L84 2Q85 46 80 70Q74 100 45 102Q10 104 3 72Q-1 52 0 1Z'],
    V: [108, 'M0 3 36 0 57 63 79 1 108 2 70 99 34 101Z'],
    Y: [93, 'M0 10 24 0 47 33 67 0 93 6 57 60 56 102 21 102 33 55Z'],
    '.': [34, 'M0 75 33 73 34 106 2 108Z']
  };

  function brandLettering(text) {
    let width = 0;
    const paths = [...text.toUpperCase()].map(character => {
      if (character === ' ') {
        width += 35;
        return '';
      }
      const [letter, mark] = character.normalize('NFD');
      const [advance, path] = brandGlyphs[letter];
      const accent = {
        '\u0301': ' M36-10 56-29 73-26 55-10Z',
        '\u0303': ' M22-9Q26-31 43-26L56-21Q64-17 68-27L81-24Q76-4 60-8L44-13Q36-17 33-8Z'
      }[mark] || '';
      const glyph = '<path transform="translate(' + width + ')" d="' + path + accent + '"/>';
      width += advance + 8;
      return glyph;
    }).join('');
    return '<svg class="brand-lettering" aria-hidden="true" viewBox="0 -30 ' + (width - 8) +
      ' 140"><g fill="currentColor" fill-rule="evenodd">' + paths + '</g></svg>';
  }
  panel.addEventListener('click', () => {
    if (!panel.hidden) {
      clearTimeout(timeout);
      timeout = setTimeout(close, 60000);
    }
  });
  launch.onclick = menu;
})();
