(() => {
  const panel = $('#discovery');
  const launch = $('#discover');
  const normalize = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const tags = (book, key) => key === 'object' ? [] :
    String(book.discovery?.[key] || '').split(',').map(s => s.trim()).filter(Boolean);
  const defaults = {
    likes: ['Música', 'Fotografia', 'Culinária', 'Viagens', 'Dança', 'Livros', 'Animais', 'Natureza', 'Desporto', 'Jardinagem', 'Cinema', 'Artes'],
    object: ['Carta', 'Relógio', 'Livro', 'Fotografia', 'Chave', 'Chávena', 'Caixa', 'Caderno',
      'Máquina fotográfica', 'Bicicleta', 'Guitarra', 'Disco', 'Cassete', 'Telefone', 'Mala',
      'Boneca', 'Brinquedo', 'Avental', 'Anel', 'Colar', 'Pulseira', 'Lenço', 'Postal', 'Bilhete'],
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
        // Cada grupo vale 40 pontos. Uma menção na história pesa metade.
        score += 40 * (direct.length + story.length / 2) / answers[key].size;
        if (direct.length) reasons.push((key === 'likes' ? 'Gostos' : 'Personalidade') + ' · ' + direct.join(', '));
        if (story.length) reasons.push('Nas histórias · ' + story.join(', '));
      }
      const age = tags(book, 'age')[0];
      const gap = age && Number.isFinite(Number(age)) ? Math.abs(Number(age) - Number(answers.age)) : Infinity;
      if (Number.isFinite(gap)) {
        score += 20 / (1 + gap / 5);
        reasons.push(gap === 0 ? 'Têm a mesma idade' : 'Idade no livro · ' + age + ' anos');
      }
      return {book, score, gap, reasons};
    }).filter(row => row.score > 0).sort((a, b) => b.score - a.score || a.gap - b.gap);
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
  function note(text) {
    const line = document.createElement('p');
    line.textContent = text;
    panel.querySelector('.options').before(line);
  }
  function questionnaire() {
    const answers = {likes: new Set(), traits: new Set(), age: ''};
    function step(key) {
      const first = key === 'likes';
      const selected = answers[key];
      const title = first ? '1 de 3 · Do que gostas?' : '2 de 3 · Que traços te descrevem?';
      const toggle = (label, button) => {
        if (selected.has(label)) selected.delete(label);
        else selected.add(label);
        button.setAttribute('aria-pressed', String(selected.has(label)));
        next.disabled = !selected.size;
      };
      screen(title, defaults[key].map(label => [label, event => toggle(label, event.currentTarget)]),
        first ? menu : () => step('likes'));
      note('Escolhe uma ou mais opções.');
      const grid = panel.querySelector('.options');
      grid.classList.add('quiz');
      [...grid.children].forEach(button => button.setAttribute('aria-pressed', String(selected.has(button.textContent))));
      const next = document.createElement('button');
      next.textContent = 'Continuar';
      next.className = 'primary';
      next.dataset.dwell = '';
      next.disabled = !selected.size;
      next.onclick = () => first ? step('traits') : age();
      panel.querySelector('nav').append(next);
    }
    function age() {
      function update(value) {
        answers.age = value;
        panel.firstChild.textContent = '3 de 3 · Que idade tens? ' + (value || '___');
        submit.disabled = !value;
      }
      const keys = [...'1234567890'].map(n => [n, () => {
        const value = Number(answers.age + n);
        if (value <= 125) update(String(value));
      }]);
      keys.push(['Apagar', () => update(answers.age.slice(0, -1))], ['Ver resultado', result]);
      screen('', keys, () => step('traits'));
      const grid = panel.querySelector('.options');
      grid.classList.add('quiz');
      const submit = grid.lastElementChild;
      submit.className = 'primary';
      update(answers.age);
    }
    function result() {
      const found = rank(answers)[0];
      if (!found) return screen('Ainda não há informação suficiente para comparar.', [], age);
      screen(found.book.name, [['Abrir livro', () => {
        close();
        openBook(found.book.id);
      }], ['Recomeçar', questionnaire]], age);
      note('A pessoa mais parecida contigo segundo as tuas respostas.');
      found.reasons.forEach(note);
    }
    step('likes');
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
  function menu() {
    screen('Como queres descobrir uma pessoa?', [
      ['Questionário', questionnaire, 'Descobre com quem tens mais em comum'],
      ['Pelo meu rosto', face, 'A câmara compara o teu rosto sem guardar a imagem'],
      ['Pelos objetos', () => objects(), 'Descobre as histórias que cada objeto guarda']
    ]);
    panel.querySelector('.options').classList.add('routes');
  }
  panel.addEventListener('click', () => {
    if (!panel.hidden) {
      clearTimeout(timeout);
      timeout = setTimeout(close, 60000);
    }
  });
  launch.onclick = menu;
})();
