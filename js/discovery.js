(() => {
  const panel = $('#discovery');
  const launch = $('#discover');
  const normalize = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const tags = (book, key) => key === 'object' ? [] :
    String(book.discovery?.[key] || '').split(',').map(s => s.trim()).filter(Boolean);
  const defaults = {
    likes: ['Música', 'Fotografia', 'Cozinhar', 'Viajar', 'Dança', 'Leitura'],
    object: ['Carta', 'Relógio', 'Livro', 'Fotografia', 'Chave', 'Chávena', 'Caixa', 'Caderno',
      'Máquina fotográfica', 'Bicicleta', 'Guitarra', 'Disco', 'Cassete', 'Telefone', 'Mala',
      'Boneca', 'Brinquedo', 'Avental', 'Anel', 'Colar', 'Pulseira', 'Lenço', 'Postal', 'Bilhete'],
    place: ['Praia', 'Casa', 'Jardim', 'Mar'],
    emotion: ['Alegria', 'Saudade', 'Amor', 'Medo']
  };
  function mentions(book, term, key) {
    const forms = [term];
    if (key === 'object') forms.push(term === 'postal' ? 'postais' : term === 'anel' ? 'aneis' :
      term.split(' ').map(word => word + 's').join(' '));
    return bookPages(book).some(page => [page.title, page.text,
      ...(page.design?.elements || []).map(item => item.text)].some(text =>
      text && forms.some(form => (' ' + normalize(text) + ' ').includes(' ' + form + ' '))));
  }
  function matches(key, value) {
    const term = normalize(value);
    const direct = book => tags(book, key).some(tag => normalize(tag) === term);
    return books.filter(direct).map(book => [book, 'Informação do livro']).concat(
      defaults[key] ? books.filter(book => !direct(book) && mentions(book, term, key))
        .map(book => [book, 'Palavra encontrada na história']) : []);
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
    if (back) add('nav', ['Voltar', back]);
    if (more) add('nav', ['Ver mais', more]);
    add('nav', ['Estante', close]);
  }
  function results(key, value, back, index = 0) {
    const list = matches(key, value);
    const found = list[index];
    if (!found) return screen('Ainda não há livros com essa informação.', [], back);
    const [book, reason] = found;
    screen(book.name, [['Abrir livro', () => {
      close();
      openBook(book.id);
    }, reason + ' · ' + value + (key === 'age' ? ' anos' : '')]], back,
      list.length > 1 ? () => results(key, value, back, (index + 1) % list.length) : null);
  }
  function choose(key, title, back, offset = 0) {
    const terms = new Map();
    for (const tag of [...books.flatMap(book => tags(book, key)), ...(defaults[key] || [])]) {
      if (normalize(tag) && !terms.has(normalize(tag))) terms.set(normalize(tag), tag);
    }
    const options = [...terms.values()].filter(tag => matches(key, tag).length);
    screen(options.length ? title : 'Ainda não há informações para esta escolha.',
      options.slice(offset, offset + 6).map(tag => [tag, () => results(key, tag,
        () => choose(key, title, back, offset))]), back,
      options.length > 6 ? () => choose(key, title, back, offset + 6 >= options.length ? 0 : offset + 6) : null);
  }
  function age(input = '') {
    function update(value) {
      input = value;
      panel.firstChild.textContent = 'Que idade tens? ' + input;
      clearTimeout(timeout);
      timeout = setTimeout(close, 60000);
    }
    const keys = [...'1234567890'].map(n => [n, () => {
      if (input.length < 3 && Number(input + n) <= 125) update(String(Number(input + n)));
    }]);
    keys.push(['Apagar', () => update(input.slice(0, -1))], ['Procurar', () => {
      if (input) results('age', input, () => age());
    }]);
    screen('Que idade tens? ' + input, keys, menu);
    panel.querySelector('.options').style.gridTemplateColumns = 'repeat(3, 1fr)';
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
        if (message.startsWith('A comparar')) preview.hidden = true;
      });
      if (signal.aborted) return;
      if (!match || !books.includes(match.book)) return retry('Não encontrei um retrato individual para comparar.');
      screen(match.book.name, [['Abrir livro', () => {
        close();
        openBook(match.book.id);
      }], ['Repetir', face]], menu);
      const portrait = new Image();
      portrait.alt = 'Fotografia com os traços mais semelhantes';
      portrait.src = match.src;
      const caption = document.createElement('p');
      caption.textContent = 'O retrato com os traços mais parecidos com os teus.';
      panel.firstChild.after(portrait, caption);
    } catch (error) {
      if (!signal.aborted) retry('Não foi possível analisar o rosto. Verifica a câmara e a ligação à Internet.');
    }
  }
  function memories() {
    screen('Escolhe uma memória', [['object', 'Objeto'], ['place', 'Lugar'], ['emotion', 'Emoção']]
      .map(([key, label]) => [label, () => choose(key, label, memories)]), menu);
  }
  function menu() {
    screen('Como queres descobrir uma pessoa?', [
      ['Pelo meu rosto', face, 'A câmara compara o teu rosto sem guardar a imagem'],
      ['Pelas minhas escolhas', () => choose('likes', 'Do que gostas?', menu), 'Encontra um gosto em comum'],
      ['Pela minha idade', () => age(), 'Conhece alguém da tua idade'],
      ['Pelas minhas memórias', memories, 'Escolhe um objeto, lugar ou emoção']
    ]);
  }
  launch.onclick = menu;
})();
