(() => {
  const panel = $('#discovery');
  const launch = $('#discover');
  const normalize = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const tags = (book, key) => key === 'object' ? [] :
    String(book.discovery?.[key] || '').split(',').map(s => s.trim()).filter(Boolean);
  // Recortes sobrepostos, do fundo para a frente. Cada camada usa uma cor da estante.
  const drawings = {
    Carta: [
      ['cream','M3 14L60 13 61 51 4 52Z'],
      ['sand','M3 14L32 39 60 13 33 29Z M4 52L24 30 32 38 40 30 61 51Z'],
      ['wine','M3 14L32 34 60 13 32 39Z'],
      ['paper','M3 14L60 13 32 34Z'],
      ['red','M32 34C25 28 20 38 32 44C44 37 39 28 32 34Z']
    ],
    Relógio: [
      ['ink','M22 2L42 3 45 21H19ZM19 44H45L42 62 22 61Z'],
      ['sand','M32 11a21 21 0 1 0 .1 0M51 27h5v8h-5Z'],
      ['cream','M32 14a18 18 0 1 0 .1 0'],
      ['wine','M31 16h2v4h-2ZM31 44h2v4h-2ZM16 31h4v2h-4ZM44 31h4v2h-4ZM30 22h3v9l9 6-2 2-10-6Z'],
      ['red','M32 29a3 3 0 1 0 .1 0']
    ],
    Livro: [
      ['ink','M1 14L31 19 62 13 63 52 33 56 2 52Z'],
      ['sand','M4 13Q18 10 32 18Q44 10 60 11V48Q44 47 32 54Q19 47 4 49Z'],
      ['cream','M6 9Q22 8 32 16L31 51Q19 44 6 45Z'],
      ['paper','M32 16Q44 8 58 8L57 44Q42 44 32 51Z'],
      ['wine','M38 13L44 11V31L41 28 38 32Z'],
      ['sand','M11 19L26 22V24L11 21ZM11 25L26 28V30L11 27ZM11 31L22 33V35L11 33Z']
    ],
    Fotografia: [
      ['paper','M10 4L54 5 53 60 9 59Z'],
      ['sand','M15 10H49V45H15Z'],
      ['red','M39 14a5 5 0 1 0 .1 0'],
      ['wine','M15 38L26 22 42 45H15Z'],
      ['ink','M15 45L27 36 33 39 42 28 49 36V45Z'],
      ['cream','M23 27L26 22 31 29 26 27 24 29Z']
    ],
    Chave: [
      ['wine','M19 6a16 16 0 1 0 .1 0M22 33L48 60 61 47 55 41 50 46 46 42 51 37 46 32 41 37 30 25Z'],
      ['sand','M19 3a16 16 0 1 0 .1 0M21 30L48 57 61 44 55 38 50 43 46 39 51 34 46 29 41 34 30 22Z'],
      ['cream','M5 19Q7 3 24 5Q10 10 5 19ZM23 29L26 27 49 51 47 53Z'],
      ['ground','M16 9a7 7 0 1 0 .1 0']
    ],
    Chávena: [
      ['cream','M8 21H48Q48 50 29 50Q10 50 8 21ZM45 24Q66 19 58 34Q54 41 42 41L44 37Q57 35 55 29Q54 26 46 28Z'],
      ['paper','M8 21Q8 16 28 16T48 21T28 26T8 21ZM3 50L55 49 49 54 12 55Z'],
      ['ink','M12 21Q12 18 28 18T44 21T28 24T12 21Z'],
      ['sand','M13 26Q19 46 31 49Q13 49 11 25Z'],
      ['cream','M21 14C12 9 24 6 20 1C29 6 18 9 21 14ZM32 13C24 7 35 5 31 0C40 5 29 8 32 13Z']
    ],
    Caixa: [['sand','M4 18L32 6 60 18 32 31Z'],['cream','M4 18L32 30V59L5 46Z'],['wine','M32 30L60 18 59 46 32 59Z'],['paper','M14 14L21 11 48 23 48 35 42 38 42 26Z']],
    Caderno: [['wine','M11 5H55V60H11Z'],['cream','M12 5H53V57H12Z'],['ink','M13 4H54V54H13Z'],['red','M20 4H23V54H20Z'],['cream','M28 15H48V26H28ZM7 12H17V15H7ZM7 23H17V26H7ZM7 34H17V37H7ZM7 45H17V48H7Z']],
    'Máquina fotográfica': [['ink','M3 16H19L24 9H40L45 16H61V53H3Z'],['cream','M3 17H61V26H3ZM32 18a17 17 0 1 0 .1 0'],['wine','M32 21a14 14 0 1 0 .1 0'],['ink','M32 25a10 10 0 1 0 .1 0'],['paper','M28 28a3 3 0 1 0 .1 0'],['red','M50 19H57V23H50Z']],
    Bicicleta: [['ink','M15 29a14 14 0 1 0 .1 0M49 29a14 14 0 1 0 .1 0'],['ground','M15 33a10 10 0 1 0 .1 0M49 33a10 10 0 1 0 .1 0'],['cream','M12 45L23 22H44L32 45ZM18 41H30L39 26H25Z M20 15L23 14 33 43 30 44ZM38 9H51V13H43L51 43 48 44Z'],['ink','M14 14H28V18H14Z']],
    Guitarra: [['sand','M35 26L52 4 61 12 39 32Z'],['cream','M36 24Q50 36 34 42C30 71-7 54 7 36Q10 32 18 30Q20 14 36 24Z'],['ink','M25 30a6 6 0 1 0 .1 0M13 41L16 38 25 48 22 51ZM31 28L48 12 52 16 35 33Z']],
    Disco: [['ink','M32 3a29 29 0 1 0 .1 0'],['red','M32 20a12 12 0 1 0 .1 0'],['cream','M32 30a2 2 0 1 0 .1 0M8 32Q8 13 28 8Q13 14 8 32ZM56 32Q56 51 36 56Q51 50 56 32Z']],
    Cassete: [['ink','M3 12H61V53H3Z'],['cream','M7 16H57V39H7Z'],['wine','M18 22H46V34H18Z'],['ink','M19 21a7 7 0 1 0 .1 0M45 21a7 7 0 1 0 .1 0'],['sand','M19 25a3 3 0 1 0 .1 0M45 25a3 3 0 1 0 .1 0M12 53L17 43H47L52 53Z']],
    Telefone: [['ink','M3 23Q3 6 32 6T61 23L45 25 42 17H22L19 25ZM23 25H41L55 45V56H9V45Z'],['cream','M32 30a11 11 0 1 0 .1 0'],['wine','M32 35a6 6 0 1 0 .1 0']],
    Mala: [['ink','M21 8H43V21H39V12H25V21H21Z'],['sand','M4 17H60V53H4Z'],['wine','M13 17H18V53H13ZM46 17H51V53H46Z'],['cream','M24 28L37 25 39 35 26 38Z']],
    Boneca: [['ink','M32 3a14 14 0 1 0 .1 0'],['sand','M32 10a10 10 0 1 0 .1 0M24 44H29V60H24ZM36 44H41V60H36ZM8 36L25 28H39L56 36 54 40 32 34 10 40Z'],['cream','M26 27L14 49H50L38 27Z'],['ink','M28 17h2v3h-2ZM35 17h2v3h-2Z']],
    Brinquedo: [['cream','M8 38V19H25V38H55V51H8ZM38 38V27H50V38Z'],['ink','M19 45a6 6 0 1 0 .1 0M44 45a6 6 0 1 0 .1 0M5 15H28V20H5ZM12 23H21V32H12Z']],
    Avental: [['cream','M22 18Q22 1 32 3Q42 3 42 18H39Q39 6 32 6T25 18ZM23 17H41Q41 29 49 31L53 58H11L15 31Q23 29 23 17Z'],['red','M23 36H41V46Q32 52 23 46Z']],
    Anel: [['sand','M32 20a20 20 0 1 0 .1 0M32 25a15 15 0 1 0 .1 0'],['paper','M32 23L19 11 25 4H39L45 11Z'],['cream','M19 11H45L32 23Z']],
    Colar: [['sand','M8 7Q8 41 32 45Q56 41 56 7H53Q53 39 32 42Q11 39 11 7Z'],['cream','M32 41L23 51 32 61 41 51Z']],
    Pulseira: [['sand','M32 9a23 23 0 1 0 .1 0M32 17a15 15 0 1 0 .1 0'],['paper','M26 7H38V19H26Z']],
    Lenço: [['cream','M7 9H57L32 56ZM32 55L45 60 40 52Z'],['wine','M17 15H47L32 43Z'],['red','M24 20H40L32 35Z']],
    Postal: [['cream','M4 12H60V52H4Z'],['sand','M8 18H31V45H8Z'],['wine','M34 18H35V46H34ZM39 35H54V37H39ZM39 41H51V43H39ZM8 41L17 26 31 43H8Z'],['red','M43 17H55V29H43ZM25 20a3 3 0 1 0 .1 0']],
    Bilhete: [['cream','M4 16H60V26a6 6 0 0 0 0 12V48H4V38a6 6 0 0 0 0-12Z'],['wine','M42 16H44V21H42ZM42 27H44V36H42ZM42 42H44V48H42ZM14 26H34V30H14ZM14 35H27V37H14Z']]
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
      for (const [color, shape] of drawings[button.textContent]) {
        const path = document.createElementNS(svg.namespaceURI, 'path');
        path.setAttribute('d', shape);
        path.setAttribute('fill', 'var(--' + color + ')');
        path.setAttribute('fill-rule', 'evenodd');
        svg.append(path);
      }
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
    const back = panel.querySelector('nav button');
    back.classList.add('discovery-back');
    back.setAttribute('aria-label', 'Voltar à estante');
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
