(() => {
  const panel = $('#discovery');
  const launch = $('#discover');
  const normalize = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const tags = (book, key) => key === 'object' ? [] :
    String(book.discovery?.[key] || '').split(',').map(s => s.trim()).filter(Boolean);
  const drawings = {
    Carta: 'M6 14H58V50H6Z M6 14L32 35 58 14M6 50L24 29M58 50L40 29',
    Relógio: 'M23 16L25 3H39L41 16M23 48L25 61H39L41 48M32 14a18 18 0 1 0 .1 0M32 21V32L41 37',
    Livro: 'M32 17Q21 9 5 12V49Q19 46 32 54Q45 46 59 49V12Q43 9 32 17V54M12 22L24 25M40 25L52 22',
    Fotografia: 'M10 5H54V59H10ZM16 11H48V44H16ZM16 38L27 25 37 36 42 31 48 39M38 17a3 3 0 1 0 .1 0',
    Chave: 'M32 30A15 15 0 1 0 24 38L46 60 57 49 51 43 46 48 41 43 46 38 40 32 36 36ZM17 15a4 4 0 1 0 .1 0',
    Chávena: 'M10 24H46V34Q46 51 28 51T10 34ZM46 27Q65 26 56 39L44 42M6 55H55M22 17Q16 12 22 6M34 17Q28 12 34 6',
    Caixa: 'M6 19L32 7 58 19 32 31ZM6 19V45L32 58 58 45V19M32 31V58M19 13L45 25V36',
    Caderno: 'M13 6H53V58H13ZM7 16H19M7 27H19M7 38H19M7 49H19M27 19H45M27 26H41',
    'Máquina fotográfica': 'M5 18H20L24 11H40L44 18H59V52H5ZM32 23a12 12 0 1 0 .1 0M49 24H53',
    Bicicleta: 'M15 31a12 12 0 1 0 .1 0M49 31a12 12 0 1 0 .1 0M15 43L24 24H43L31 43H15M31 43L21 16M16 16H26M49 43L40 11H49',
    Guitarra: 'M37 24L52 5 59 12 40 30Q44 41 33 42C31 66 3 60 6 42Q8 33 19 31Q21 19 32 24ZM25 32a5 5 0 1 0 .1 0M14 42L22 50',
    Disco: 'M32 5a27 27 0 1 0 .1 0M32 22a10 10 0 1 0 .1 0M32 31v2M12 32Q13 17 26 13M52 32Q51 47 38 51',
    Cassete: 'M5 13H59V51H5ZM13 51L18 41H46L51 51M19 23a6 6 0 1 0 .1 0H45a6 6 0 1 1-.1 12H19',
    Telefone: 'M6 23Q5 6 32 6T58 23L45 25 42 17H22L19 25ZM23 25H41L55 45V56H9V45ZM32 32a8 8 0 1 0 .1 0',
    Mala: 'M5 18H59V52H5ZM23 18V10H41V18M16 18V52M48 18V52',
    Boneca: 'M32 5a11 11 0 1 0 .1 0M26 27L15 48H49L38 27M26 48V59M38 48V59M9 34L25 28M55 34L39 28M28 15h1M35 15h1',
    Brinquedo: 'M9 38V19H25V38H54V51H9ZM38 38V27H50V38M19 48a5 5 0 1 0 .1 0M44 48a5 5 0 1 0 .1 0M6 19H28M42 20Q35 13 44 8',
    Avental: 'M24 18Q24 1 32 4Q40 4 40 18M23 17H41Q41 29 49 31L53 58H11L15 31Q23 29 23 17ZM23 36H41V46Q32 52 23 46Z',
    Anel: 'M32 22a19 19 0 1 0 .1 0M32 22L20 11 25 5H39L44 11ZM20 11H44',
    Colar: 'M9 7Q9 41 32 44Q55 41 55 7M32 44L25 52 32 60 39 52Z',
    Pulseira: 'M32 10a22 22 0 1 0 .1 0M32 17a15 15 0 1 0 .1 0M28 8H36V19H28Z',
    Lenço: 'M8 9H56L32 55ZM18 15H46L32 42ZM32 55L41 60',
    Postal: 'M5 13H59V51H5ZM34 19V45M44 19H53V28H44ZM40 35H53M40 41H50M10 37L18 25 29 37Z',
    Bilhete: 'M5 16H59V26a6 6 0 0 0 0 12V48H5V38a6 6 0 0 0 0-12ZM42 16V21M42 27V36M42 42V48M16 27H32M16 35H28'
  };
  const defaults = {
    likes: ['Música', 'Fotografia', 'Culinária', 'Viagens', 'Dança', 'Livros', 'Animais', 'Natureza', 'Desporto', 'Jardinagem', 'Cinema', 'Artes'],
    object: Object.keys(drawings),
    traits: ['Aventureira', 'Carinhosa', 'Reservada', 'Divertida', 'Sonhadora', 'Teimosa',
      'Criativa', 'Organizada', 'Espontânea', 'Curiosa']
  };
  function passage(book, term, key) {
    const forms = [term];
    if (key === 'traits') forms.push(term.replace(/a$/, 'o'));
    if (key === 'likes') forms.push(...({culinaria: ['cozinhar'], viagens: ['viajar'], livros: ['leitura', 'livro']}[term] || []));
    if (key === 'object') forms.push(term === 'postal' ? 'postais' : term === 'anel' ? 'aneis' :
      term.split(' ').map(word => word + 's').join(' '));
    let best;
    bookPages(book).forEach((page, index) => {
      const blocks = [page.text, ...(page.design?.elements || [])
        .filter(item => ['text', 'postit'].includes(item.type)).map(item => item.text), page.title];
      for (const block of blocks) {
        if (!block) continue;
        const text = String(block).replace(/\s+/g, ' ').trim();
        const words = ' ' + normalize(text) + ' ';
        const pos = Math.max(...forms.map(form => words.indexOf(' ' + form + ' ')));
        if (pos < 0 || (best && best.length >= text.length)) continue;
        const start = Math.max(0, Math.min(pos - 75, text.length - 220));
        const excerpt = (start ? '…' : '') + text.slice(start, start + 220) + (text.length > start + 220 ? '…' : '');
        best = {book, index, excerpt, length: text.length};
      }
    });
    return best;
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
    const logo = document.querySelector('.installation-title .brand-wordmark')?.cloneNode(true);
    if (logo) {
      logo.setAttribute('aria-hidden', 'true');
      panel.append(logo);
    }
    function add(parent, [label, action, detail]) {
      const button = document.createElement('button');
      button.dataset.dwell = '';
      button.textContent = label;
      if (detail) button.appendChild(document.createElement('small')).textContent = detail;
      button.onclick = action;
      panel.querySelector(parent).append(button);
    }
    options.forEach(option => add('.options', option));
    if (back) add('nav', ['Voltar', back]);
    if (more) add('nav', ['Ver mais', more]);
    add('nav', ['Estante', close]);
  }
  function note(text) {
    const line = document.createElement('p');
    line.textContent = text;
    panel.querySelector('.options').before(line);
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
      grid.classList.add('quiz');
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
    const {book, reasons, score} = list[index];
    screen(book.name, [['Abrir livro', () => {
      close();
      openBook(book.id);
    }], ['Outra descoberta', menu]], back, list.length > 1 ?
      () => showMatches(list, back, (index + 1) % list.length) : null);
    const result = document.createElement('div');
    result.className = 'match-result';
    const details = document.createElement('div');
    const caption = document.createElement('strong');
    caption.textContent = score === undefined ? 'Esta pessoa tem a tua idade.' :
      index ? 'Também tens coisas em comum com esta pessoa.' :
      'Pelas tuas respostas, esta é a pessoa com quem mais te pareces.';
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
      const same = books.filter(book => Number(tags(book, 'age')[0]) === Number(input));
      if (!same.length) return screen('Ainda não há ninguém com essa idade.', [['Escolher outra idade', age]], menu);
      showMatches(same.map(book => ({book, reasons: ['Têm a mesma idade · ' + input + (input === '1' ? ' ano' : ' anos')]})), age);
    }]);
    screen('', keys, menu);
    const grid = panel.querySelector('.options');
    grid.classList.add('quiz');
    const submit = grid.lastElementChild;
    submit.className = 'primary';
    update('');
  }

  function objects(offset = 0) {
    const options = defaults.object.filter(label => books.some(book => passage(book, normalize(label), 'object')));
    const back = () => objects(offset);
    function reveal(label, position = 0) {
      const stories = books.map(book => passage(book, normalize(label), 'object')).filter(Boolean);
      const story = stories[position];
      if (!story) return objects();
      screen(label + ' · ' + story.book.name, [['Ler a história', () => {
        if (!books.includes(story.book)) return reveal(label);
        close();
        openBook(story.book.id);
        spreadIndex = Math.floor(story.index / 2);
        openCover();
      }, 'Página ' + (story.index + 1)]], back, stories.length > 1 ?
        () => reveal(label, (position + 1) % stories.length) : null);
      note('«' + story.excerpt + '»');
    }
    if (offset >= options.length) offset = 0;
    screen(options.length ? 'O que tem cada objeto para revelar?' : 'Ainda não há objetos nas histórias.',
      options.slice(offset, offset + 6).map(label => [label, () => reveal(label)]), menu,
      options.length > 6 ? () => objects(offset + 6) : null);
    const gallery = panel.querySelector('.options');
    gallery.classList.add('gallery');
    for (const button of gallery.children) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 64 64');
      svg.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS(svg.namespaceURI, 'path');
      path.setAttribute('d', drawings[button.textContent]);
      svg.append(path);
      button.append(svg);
    }
  }
  async function face() {
    screen('Olha de frente para a câmara', [], menu);
    faceSession = new AbortController();
    const { signal } = faceSession;
    const preview = document.createElement('video');
    preview.muted = preview.autoplay = preview.playsInline = true;
    preview.srcObject = $('#camera').srcObject;
    const status = document.createElement('p');
    panel.querySelector('nav').before(preview, status);
    const retry = message => screen(message, [['Tentar novamente', face]], menu);
    try {
      const match = await compareBookFaces($('#camera'), signal, message => {
        status.textContent = message;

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
      caption.textContent = 'Este é o livro da pessoa com os traços mais parecidos com os teus.';
      const pair = document.createElement('div');
      pair.className = 'face-pair';
      preview.srcObject = $('#camera').srcObject;
      pair.append(preview, portrait, resultCover(match.book));
      panel.firstChild.after(pair, caption);
    } catch (error) {
      if (!signal.aborted) retry('Não foi possível analisar o rosto. Verifica a câmara e a ligação à Internet.');
    }
  }
  function menu() {
    screen('Como queres descobrir uma pessoa?', [
      ['Pelo meu rosto', face, 'Compara o teu rosto com os retratos, sem guardar a imagem'],
      ['A minha personalidade', questionnaire, 'Escolhe os teus gostos e traços de personalidade'],
      ['A mesma idade', age, 'Encontra alguém da tua idade'],
      ['Explorar um objeto', () => objects(), 'Descobre a história por trás de cada objeto']
    ]);
    const routes = panel.querySelector('.options');
    routes.classList.add('routes');
    for (const button of routes.children) {
      const title = button.firstChild.textContent;
      button.setAttribute('aria-label', title + '. ' + button.querySelector('small').textContent);
      button.insertAdjacentHTML('beforeend', brandLettering(title));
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
