/* Percursos de leitura e sequências de gestos com dados determinísticos. */
(async () => {
  const checks = [], styles = [];
  const assert = (condition, label) => { if (!condition) throw Error(label); checks.push(label); };
  const wait = () => new Promise(resolve => setTimeout(resolve, 40));
  const capture = label => {
    styles.push([label, ['body', 'header h1', '#shelf', '.spine', '#reader', '#spread', '.sheet', '#instruction'].map(selector => {
      const node = document.querySelector(selector);
      if (!node) return [selector, null];
      const css = getComputedStyle(node);
      return [selector, ...['display', 'color', 'backgroundColor', 'fontFamily', 'fontSize', 'width', 'height', 'padding', 'position'].map(key => css[key])];
    })]);
  };
  const hand = () => [
    [.5,.85], [.44,.8], [.4,.75], [.36,.68], [.32,.6],
    [.44,.68], [.44,.55], [.44,.45], [.44,.35],
    [.5,.65], [.5,.5], [.5,.39], [.5,.28],
    [.56,.67], [.56,.53], [.56,.43], [.56,.33],
    [.62,.7], [.62,.58], [.62,.5], [.62,.42]
  ].map(([x,y]) => ({x,y,z:0}));
  const move = (direction,start) => {
    for (const [offset,shift] of [[0,.32],[120,.32],[220,.18],[320,0],[440,0]]) {
      const bounds = coverClosed ? coverSlotBounds() :
        currentBook ? document.querySelector('#spread').getBoundingClientRect() : null;
      const x=bounds ? (bounds.left+bounds.width*(.5+direction*shift))/innerWidth : .5+direction*shift;
      const y=bounds ? (bounds.top+bounds.height/2)/innerHeight : .65;
      processHands({landmarks:[hand().map(p=>({...p,x:p.x+.5-x,y:p.y+y-.65}))]},start+offset);
    }
  };
  try {
    while (!books.length || !cameraRunning || !poseModel) {
      if (testErrors.length) throw Error(testErrors.join('; '));
      await wait();
    }
    assert(document.querySelectorAll('[data-book]').length === 1 &&
      document.querySelector('[data-book]').dataset.book === testBook.id, 'Apresentar apenas os livros públicos');
    const savedBooks = books;
    books = [
      {...testBook, id: 'other', name: 'Outra pessoa', discovery: {age: '21', likes: 'Cinema'}},
      {...testBook, discovery: {age: '24', likes: 'Cinema, Artes', traits: 'Curiosa'},
        memories: [{text: 'Guardei uma carta na gaveta.'}]}
    ];
    const select = label => {
      const button = [...document.querySelectorAll('#discovery button')].find(b =>
        b.firstChild?.textContent === label || b.getAttribute('aria-label') === label);
      if (!button || button.disabled) throw Error('Opção indisponível: ' + label);
      button.click();
    };
    document.querySelector('#discover').click();
    const routes = [...document.querySelectorAll('#discovery .routes button')];
    assert(routes.length === 3, 'Três modos de descoberta');
    const bounds = routes.map(button => button.getBoundingClientRect());
    assert(bounds[0].bottom <= bounds[1].top && bounds[1].bottom <= bounds[2].top &&
      bounds[2].bottom <= innerHeight, 'Três lombadas numa coluna');
    const compare = window.compareBookFaces;
    window.compareBookFaces = async (_, signal, status) => {
      status('Mantém o rosto centrado…');
      return {book: books[1], src: testPhoto};
    };
    select('Pelo meu rosto');
    assert(document.querySelector('.face-guide video') &&
      document.querySelector('.face-guide [role=status]')?.textContent === 'Mantém o rosto centrado…',
      'A moldura apresenta a câmara e a orientação atual');
    await wait();
    assert(document.querySelectorAll('.face-pair .album-photo').length === 2 &&
      document.querySelector('.face-pair .match-cover'), 'Dois retratos e a capa do livro');
    assert(document.querySelector('.face-pair video')?.srcObject === document.querySelector('#camera').srcObject &&
      document.querySelector('.face-pair img')?.src === testPhoto, 'Mostrar os dois rostos');
    window.compareBookFaces = compare;
    select('Voltar');
    select('A minha personalidade');
    assert(document.querySelector('#discovery-title').textContent === 'Os meus gostos', 'Título dos gostos');
    ['Cinema','Artes','Continuar'].forEach(select);
    assert(document.querySelector('#discovery-title').textContent === 'A minha personalidade', 'Título da personalidade');
    ['Curiosa','Criativa','Ver resultado'].forEach(select);
    assert(document.querySelector('.match-cover .sheet').getBoundingClientRect().width > 0 &&
      document.querySelector('.match-result strong').textContent.includes('mais te pareces'), 'Capa e legenda no resultado');
    assert(document.querySelector('#discovery-title').textContent === testBook.name, 'Combinar gostos e personalidade sem idade');
    select('Ver mais');
    assert(document.querySelector('#discovery-title').textContent === 'Outra pessoa', 'Mostrar a afinidade seguinte');
    select('Outra descoberta');
    select('Voltar à estante');
    document.querySelector('#discover').click();
    ['A mesma idade','2','1','Ver resultado'].forEach(select);
    assert(document.querySelector('#discovery-title').textContent === 'Outra pessoa', 'Mesma idade');
    ['Voltar','2','2','Ver resultado'].forEach(select);
    assert(document.querySelector('#discovery-title').textContent === 'Outra pessoa', '21 é a idade mais próxima de 22');
    assert(document.querySelector('.match-result').textContent.includes('21 anos'), 'Mostrar a idade real');
    ['Voltar','2','3','Ver resultado'].forEach(select);
    assert(document.querySelector('#discovery-title').textContent === testBook.name, '24 é a idade mais próxima de 23');
    select('Voltar');
    select('Voltar à estante');
    books = savedBooks;
    const logo = document.querySelector('.installation-title');
    const discoverButton = document.querySelector('#discover');
    assert(logo.getBoundingClientRect().right <= discoverButton.getBoundingClientRect().left &&
      discoverButton.getBoundingClientRect().right > innerWidth * .85 &&
      getComputedStyle(discoverButton).backgroundColor === 'rgb(255, 255, 255)' &&
      getComputedStyle(discoverButton, '::after').maskImage !== 'none',
      'Logótipo à esquerda do botão de descoberta');
    const invitation = document.querySelector('footer .website-invitation');
    const shelf = document.querySelector('#shelf');
    assert(logo.querySelector('.brand-wordmark') && !logo.nextElementSibling &&
      invitation.getBoundingClientRect().top >= shelf.getBoundingClientRect().bottom &&
      getComputedStyle(invitation.querySelector('a')).textDecorationLine === 'none',
      'Logótipo sem descrição e convite sob a estante');
    const defaultSpine = document.querySelector('.spine-preset');
    assert(defaultSpine.dataset.shelfStyle === '0' &&
      getComputedStyle(defaultSpine).backgroundColor === 'rgb(244, 230, 204)' &&
      getComputedStyle(defaultSpine).clipPath.startsWith('polygon('),
      'Os livros sem lombada escolhida usam o desenho da referência');
    assert([...shelf.children].every(spine => {
      const {width, height} = spine.getBoundingClientRect();
      return Math.abs(height / width - 4.65) < .01;
    }) && document.documentElement.scrollHeight === innerHeight,
      'As lombadas conservam as proporções e a instalação cabe no ecrã');
    books.push({...testBook, id: 'leaning-test'}, {...testBook, id: 'support-test'});
    renderShelf();
    const lean = shelf.querySelector('[data-book="leaning-test"]');
    const support = shelf.querySelector('[data-book="support-test"]');
    assert(new Set([...shelf.querySelectorAll('[data-book]')].map(spine => spine.style.clipPath)).size === 3,
      'Cada lombada na estante tem um contorno recortado diferente');
    assert(getComputedStyle(lean).transform !== 'none' && getComputedStyle(support).transform === 'none' &&
      Math.abs(lean.getBoundingClientRect().right - support.getBoundingClientRect().left) < 2,
      'A lombada inclinada encosta à lombada seguinte');
    books.splice(1);
    renderShelf();
    books[0].spine = {format: 'terra-lines', background: '#345678', patternColor: '#fedcba', fontSize: 5.5,
      corners: 'rounded'};
    renderShelf();
    const customSpine = document.querySelector('.spine-preset');
    const spineBounds = customSpine.getBoundingClientRect();
    const titleBounds = customSpine.querySelector('span').getBoundingClientRect();
    assert(Math.abs(titleBounds.left + titleBounds.width / 2 - spineBounds.left - spineBounds.width / 2) < 1 &&
      Math.abs(titleBounds.top + titleBounds.height / 2 - spineBounds.top - spineBounds.height / 2) < 1,
      'Centrar o título nos dois eixos da lombada');
    assert(getComputedStyle(customSpine).backgroundColor === 'rgb(52, 86, 120)' &&
      getComputedStyle(customSpine.querySelector('.spine-art')).backgroundImage.includes('fedcba'),
      'Usar as cores personalizadas com o detalhe escolhido');
    assert(getComputedStyle(customSpine.querySelector('span')).fontSize === '5.5px',
      'Respeitar o tamanho guardado nas letras da lombada');
    assert(getComputedStyle(customSpine).borderTopLeftRadius === '0px' && customSpine.style.clipPath.startsWith('polygon('),
      'A estante usa bordas recortadas mesmo em livros guardados com bordas arredondadas');
    assert(testOptions.hand.numHands === 4 && testOptions.hand.minHandDetectionConfidence === .65 && testOptions.hand.minTrackingConfidence === .6, 'Configuração de deteção das mãos preservada');
    assert(testOptions.pose.numPoses === 2 && testOptions.media.audio === false, 'Deteção de presença sem captura de áudio');
    assert(DWELL_MS === 1300 && ABSENCE_MS === 60000, 'Tempos de seleção e ausência preservados');
    capture('estante');
    selectBook(testBook.id);
    assert(document.querySelector('.spine.selected'), 'Destacar livro selecionado');
    const closed = hand();
    for (const tip of [8,12,16,20]) closed[tip] = {x:.52,y:.8,z:0};
    const time = performance.now() + 2000;
    processHands({landmarks:[closed]}, time - 2600);
    processHands({landmarks:[closed]}, time);
    processHands({landmarks:[closed.map(p => ({...p,x:.5+(p.x-.5)*.7}))]}, time + 200);
    assert(!currentBook, 'Uma redução só na largura da mão mantém o livro na estante');
    processHands({landmarks:[closed.map(p => ({...p,x:.5+(p.x-.5)*.86,y:.7+(p.y-.7)*.86}))]}, time + 280);
    const coverPreview = document.querySelector('#cover-preview');
    assert(!document.querySelector('#book-contribution').hidden &&
      document.querySelector('#book-code').textContent === testBook.code &&
      document.querySelector('#book-contribution a').hash === '#codigo',
      'Mostrar o código do livro e o acesso ao formulário de contribuição');
    assert(currentBook?.id === testBook.id && !coverPreview.hidden &&
      coverPreview.textContent.includes('Capa de teste') && document.querySelector('#spread').hidden,
      'Puxar com o polegar visível mostra a capa fechada');
    if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
      assert(coverPreview.getAnimations({subtree: true}).length > 0, 'O livro sai da estante e roda para mostrar a capa');
    }
    assert(getComputedStyle(logo).visibility === 'hidden' &&
      document.querySelector('#book-contribution').getBoundingClientRect().right > innerWidth / 2,
      'Leitura sem logótipo e com código à direita');
    move(-1, time + 500);
    assert(!coverPreview.hidden, 'O gesto de recuar mantém a capa fechada');
    const coverBounds = coverSlotBounds();
    assert(Math.abs(coverBounds.left + coverBounds.width / 2 - innerWidth / 2) < 2,
      'A capa fechada fica centrada no ecrã');
    const swipe = (start, positions, pose = hand, height = .5) => {
      const y = (coverBounds.top + height * coverBounds.height) / innerHeight;
      for (const [index, position] of positions.entries()) {
        const x = (coverBounds.left + position * coverBounds.width) / innerWidth;
        const points = pose(index);
        processHands({landmarks: [points.map(point => ({
          ...point, x: point.x - points[9].x + 1 - x, y: point.y - points[9].y + y
        }))]}, time + start + index * 70);
      }
    };
    swipe(1000, [.85, .83, .78, .76]);
    assert(!coverPreview.hidden, 'Pequenos movimentos sobre a capa não abrem o livro');
    swipe(1400, [.85, .66, .48, .25], () => closed);
    assert(!coverPreview.hidden, 'Um deslize com a mão fechada não abre a capa');
    swipe(1800, [.85, .66, .48, .25], hand, -.05);
    assert(!coverPreview.hidden, 'Um deslize fora do livro não abre a capa');
    swipe(2200, [.85, .66, .48, .25], index => index === 1 ? closed : hand());
    assert(!coverPreview.hidden, 'Fechar a mão durante o deslize cancela o gesto');
    swipe(2600, [.85, .85, .85, .25]);
    assert(!coverPreview.hidden, 'Um salto de deteção sem passar pelo centro não abre a capa');
    swipe(3000, [.62, .46, .28]);
    assert(spreadIndex === 0 && coverPreview.hidden && !document.querySelector('#spread').hidden &&
      !document.querySelector('#next').disabled, 'O deslize com a mão aberta sobre a capa abre a primeira dupla');
    const firstSpread = document.querySelector('#spread');
    assert(firstSpread.children[0].textContent.trim() === 'Página de teste' &&
      firstSpread.children[1].textContent.trim() === 'Segunda página', 'Páginas 1 e 2 aparecem na ordem do editor');
    const rightPageBounds = firstSpread.children[1].getBoundingClientRect();
    assert(Math.abs(coverBounds.left + coverBounds.width / 2 - rightPageBounds.left) < 1 &&
      Math.abs(coverBounds.top - rightPageBounds.top) < 1 &&
      Math.abs(coverBounds.width - rightPageBounds.width) < 1 &&
      Math.abs(coverBounds.height - rightPageBounds.height) < 1,
      'Cada página mantém as dimensões e a altura da capa centrada');
    const openingLeaf = firstSpread.querySelector('.reader-leaf');
    if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
      assert(openingLeaf?.children[0].textContent.includes('Capa de teste') &&
        openingLeaf.children[1].textContent.trim() === firstSpread.firstElementChild.textContent.trim() &&
        getComputedStyle(firstSpread.firstElementChild).visibility === 'hidden',
        'A capa roda para a esquerda com a página 1 no verso');
      assert(getComputedStyle(openingLeaf).animationName === 'reader-turn-leaf',
        'A capa parte da mesma posição e usa a mesma rotação das folhas');
      assert(getComputedStyle(firstSpread).boxShadow === 'none',
        'A moldura fica oculta durante a abertura');
      await Promise.all(openingLeaf.getAnimations().map(animation => animation.finished));
      await wait();
    }
    assert(getComputedStyle(firstSpread.firstElementChild).visibility === 'visible',
      'A página 1 fica visível à esquerda quando a capa assenta');
    assert(getComputedStyle(firstSpread).boxShadow !== 'none', 'A moldura aparece com o livro aberto');
    processHands({landmarks:[closed]}, time + 1500);
    assert(document.querySelector('#instruction').textContent.includes('folhear') && !document.querySelector('#instruction').textContent.includes('abrir o livro'), 'Livro aberto apresenta instruções de leitura mesmo com a mão fechada');
    capture('leitura');
    const oldIndex = spreadIndex;
    processHands({landmarks:[]}, time + 1550);
    assert(currentBook?.id === testBook.id && spreadIndex === oldIndex, 'Baixar a mão mantém o livro aberto');
    const gestureStart = time + 3900;
    resetNavigation();
    for (let i=0;i<6;i++) processHands({landmarks:[hand().map(p=>({...p,x:p.x-.32}))]},gestureStart+i*100);
    assert(spreadIndex===0,'Mão já na lateral não ativa navegação sem passar pelo centro');
    assert(navigationGesture===null,'Mão fora do livro não prepara o gesto de folhear');
    resetNavigation();
    const stationaryPage = document.querySelector('#spread').firstElementChild;
    move(1,gestureStart+1000);
    assert(spreadIndex===1,'Direita para centro avança');
    const spread = document.querySelector('#spread');
    assert(Number(getComputedStyle(spread.querySelector('.developing-photo img')).opacity) < .4 &&
      getComputedStyle(spread.querySelector('.photo:not(.developing-photo) img')).opacity === '1',
      'Só a fotografia marcada começa desvanecida');
    if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
      assert(document.querySelector('.reader-leaf:not(.reader-leaf-backward)'), 'A instalação anima o avanço da folha');
      assert(spread.firstElementChild === stationaryPage, 'A página que não vira mantém-se durante a animação');
    }
    processHands({landmarks:[]}, gestureStart+1500);
    for(let i=0;i<8;i++) processHands({landmarks:[hand()]},gestureStart+1600+i*100);
    assert(spreadIndex===1,'Manter a mão ao centro não repete o avanço');
    assert(spread.style.getPropertyValue('--photo-reveal') === '0', 'A mão parada não revela a fotografia');
    for(const [offset,shift] of [[2400,.18],[2500,.32],[2620,.32]]) {
      processHands({landmarks:[hand().map(p=>({...p,x:p.x-shift}))]},gestureStart+offset);
    }
    assert(spreadIndex===1,'Ir do centro à lateral apenas prepara e não vira páginas');
    move(-1,gestureStart+3200);
    assert(spreadIndex===0,'Esquerda para centro recua');
    if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
      assert(document.querySelector('.reader-leaf-backward'), 'A instalação anima o recuo da folha');
    }
    move(1,gestureStart+4600);
    assert(spreadIndex===1,'Novo percurso direita para centro volta a avançar');
    const beginning = Number(spread.style.getPropertyValue('--photo-reveal'));
    for (let i = 0; i < 12; i++) {
      const points = hand().map(point => ({...point, x: point.x + (i % 2 ? .08 : 0)}));
      processHands({landmarks: [points]}, gestureStart + 5200 + i * 70);
    }
    assert(beginning < 1 && spread.style.getPropertyValue('--photo-reveal') === '1',
      'O movimento detetado revela a fotografia até ficar nítida');
    turn(1);
    assert(spreadIndex === 1, 'Não ultrapassar a última página');
    showPhoto(testPhoto, true, 'Fotografia de teste');
    assert(document.querySelector('#photo-view').open, 'Abrir fotografia para ampliação');
    const zoomHand = hand();
    for (const tip of [12,16,20]) zoomHand[tip] = {x:.52,y:.8,z:0};
    zoomStart = distance(zoomHand[4], zoomHand[8]) / distance(zoomHand[0], zoomHand[9]);
    zoomHand[4].x -= .2;
    processHands({landmarks:[zoomHand]}, gestureStart + 500);
    const zoom = Number(document.querySelector('#photo-view img').style.transform.match(/scale\(([^)]+)\)/)?.[1]);
    assert(zoom > 1 && zoom <= 2, 'Abertura dos dedos controla a ampliação');
    turn(-1);
    assert(spreadIndex === 1, 'Fotografia aberta bloqueia a mudança de página');
    processHands({landmarks:[]}, gestureStart + 1000);
    assert(!document.querySelector('#photo-view').open, 'Retirar a mão fecha a ampliação');
    const target = document.querySelector('#previous');
    const rect = target.getBoundingClientRect();
    const x = rect.x + rect.width/2, y = rect.y + rect.height/2;
    dwellAt(x,y,true,10000);
    dwellAt(x,y,true,10600);
    assert(spreadIndex === 1, 'Permanência incompleta não ativa o botão');
    dwellAt(x,y,false,10700);
    assert(dwellTarget === null, 'Afastar o indicador cancela a seleção');
    dwellAt(x,y,true,11000);
    dwellAt(x,y,true,11000 + DWELL_MS);
    assert(spreadIndex === 0, 'Permanência completa ativa o botão uma vez');
    readingPages.push({title: 'Página adicional'}, {title: 'Última página'});
    renderSpread();
    const forward = document.querySelector('#next').getBoundingClientRect();
    const pointForward = now => dwellAt(forward.x + forward.width / 2, forward.y + forward.height / 2, true, now);
    pointForward(14000);
    pointForward(14000 + DWELL_MS);
    assert(spreadIndex === 1, 'Manter o indicador sobre a seta avança uma dupla de páginas');
    pointForward(14000 + DWELL_MS * 2);
    assert(spreadIndex === 2 && document.querySelector('#next').disabled,
      'Manter o indicador na seta repete a viragem até à última dupla');
    pointForward(14000 + DWELL_MS * 3);
    assert(spreadIndex === 2, 'A repetição para quando não há mais páginas');
    const big = hand(), small = hand().map(p => ({...p,x:p.x*.5,y:p.y*.5}));
    processHands({landmarks:[small,big], handedness: [
      [{categoryName: 'Left', score: .99}], [{categoryName: 'Right', score: .99}]
    ]}, gestureStart + 3000);
    assert(trackedWrist.x === big[0].x, 'Maior palma recebe o controlo entre várias mãos');
    const instruction = document.querySelector('#instruction');
    const footerStyle = getComputedStyle(instruction.parentElement);
    const leftInset = parseFloat(footerStyle.paddingLeft);
    const rightInset = parseFloat(footerStyle.paddingRight);
    assert(instruction.dataset.side === 'left' && leftInset >= 12 &&
      Math.abs(instruction.getBoundingClientRect().left - leftInset) <= 1,
      'A mão direita de comando coloca as instruções no canto inferior esquerdo');
    processHands({landmarks: [big], handedness: [[{categoryName: 'Left', score: .99}]]}, gestureStart + 3100);
    assert(instruction.dataset.side === 'right' && rightInset >= 12 &&
      Math.abs(innerWidth - instruction.getBoundingClientRect().right - rightInset) <= 1,
      'A mão esquerda de comando coloca as instruções no canto inferior direito');
    hint('Mantém a mão aberta e move-a ao longo da estante para continuares a explorar os livros. '.repeat(3).trim());
    assert(getComputedStyle(instruction).whiteSpace === 'nowrap' && instruction.scrollWidth <= instruction.clientWidth &&
      innerHeight - instruction.getBoundingClientRect().bottom <= 3,
      'As instruções longas cabem numa linha junto à margem inferior');
    assert(bodyInFrame({landmarks:[Array.from({length:25}, () => ({x:.5,y:.5,visibility:1}))]}), 'Reconhecer presença corporal no enquadramento');
    const savedPresence = lastPresence;
    cameraLoop(savedPresence + ABSENCE_MS + 1);
    assert(currentBook === null && document.querySelector('#reader').hidden, 'Ausência prolongada regressa à estante');
    books.push(...Array.from({length: 7}, (_, index) => ({...testBook, id: 'shelf-test-' + index})));
    renderShelf();
    const shelfWindow = shelf.getBoundingClientRect();
    const nextShelfButton = document.querySelector('#shelf-right').getBoundingClientRect();
    assert(Math.abs(nextShelfButton.left - shelfWindow.right) <= 12, 'A seta fica junto à estante');
    assert(shelf.children.length === 6 && [...shelf.children].every(book => {
      const bounds = book.getBoundingClientRect();
      return bounds.left >= shelfWindow.left && bounds.right <= shelfWindow.right + 1;
    }), 'A estante mostra seis livros inteiros sem cortar o seguinte');
    const shelfTime = Math.max(lastGesture+1000,performance.now()+1000);
    const moveFromSpine = (book, start) => {
      resetNavigation();
      const bounds = book.getBoundingClientRect();
      const from = (bounds.left + bounds.width / 2) / innerWidth;
      const center = (shelfWindow.left + shelfWindow.width / 2) / innerWidth;
      const y = (bounds.top + bounds.height / 2) / innerHeight;
      for (const [index, fraction] of [0, 0, .33, .66, 1, 1].entries()) {
        const x = from + (center - from) * fraction;
        processHands({landmarks: [hand().map(point => ({...point, x: point.x + .5 - x,
          y: point.y + y - .65}))]}, start + index * 120);
      }
    };
    moveFromSpine(shelf.children[4], shelfTime);
    assert(shelfStart === 0, 'Começar num livro intermédio não avança a estante');
    moveFromSpine(shelf.lastElementChild, shelfTime + 1000);
    if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
      const slideAnimations = shelf.getAnimations({subtree: true}).filter(animation => animation.id === 'shelf-slide');
      assert(slideAnimations.length === 7, 'Seis livros e a lombada que sai deslizam em conjunto');
      await Promise.allSettled(slideAnimations.map(animation => animation.finished));
      await wait();
    }
    assert(shelfStart === 1 && shelf.children.length === 6 &&
      shelf.firstElementChild.dataset.book === 'shelf-test-0' &&
      shelf.lastElementChild.dataset.book === 'shelf-test-5', 'O gesto mostra só o livro seguinte e oculta o primeiro');
    moveFromSpine(shelf.firstElementChild, shelfTime + 2500);
    await Promise.allSettled(shelf.getAnimations({subtree: true}).map(animation => animation.finished));
    await wait();
    assert(shelfStart === 0 && shelf.firstElementChild.dataset.book === testBook.id,
      'O gesto começa no primeiro livro à esquerda para recuar');
    books.splice(1);
    renderShelf();
    openBook(testBook.id);
    document.querySelector('#return-shelf').click();
    assert(currentBook === null && document.querySelector('#reader').hidden,
      'Fechar o livro regressa imediatamente à estante');
    openBook(testBook.id);
    testBooks = [];
    await loadBooks();
    assert(currentBook === null && !document.querySelector('[data-book]'),
      'A estante fica vazia após a remoção do último livro público');
    stopCamera();
    assert(testStopped && !cameraRunning && handModel === null && poseModel === null, 'Libertar câmara e modelos ao terminar');
    const clientSource = await (await fetch('/supabase/client.js')).text();
    let clientOptions;
    const queryFilters = [];
    const rows = Array.from({length:101}, (_, index) => ({
      id: String(index), owner_id: 'test-owner', visibility: 'public',
      updated_at: 'test-revision', data: {name: 'Livro ' + index, memories: []}
    }));
    const testWindow = {
      POY_SUPABASE_CONFIG: {url: 'https://example.test', publishableKey: 'test-key'},
      supabase: {createClient: (url, key, options) => {
        clientOptions = options;
        return {from: name => {
          if (name !== 'poy_books') throw Error('Consulta fora da coleção de livros');
          const query = {
            select: () => query,
            eq: (name, value) => {queryFilters.push([name,value]); return query;},
            order: () => query,
            range: async (start, end) => ({data: rows.slice(start, end+1)})
          };
          return query;
        }};
      }}
    };
    const client = new Function('window', clientSource + ';return window.PoyCloud;')(testWindow);
    const collection = await client.publicBooks();
    assert(collection.length === 101 && queryFilters.every(([name,value]) => name === 'visibility' && value === 'public'), 'Cliente Supabase pagina e filtra livros públicos');
    assert(!clientOptions.auth.persistSession && !clientOptions.auth.autoRefreshToken && !clientOptions.auth.detectSessionInUrl, 'Cliente da instalação não reutiliza sessões');
    assert(!testErrors.length, 'Sem erros JavaScript: ' + testErrors.join('; '));
    document.body.innerHTML = '<pre id="test-result">PASS\n' + checks.join('\n') + '\nSTYLES:' + JSON.stringify(styles) + '</pre>';
  } catch (error) {
    stopCamera();
    document.body.innerHTML = '<pre id="test-result">FAIL: ' + String(error.stack || error).replace(/</g, '&lt;') + '\n' + testErrors.join('\n') + '</pre>';
  }
})();
