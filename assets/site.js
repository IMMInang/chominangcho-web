// Mark the current page in the menu
document.querySelectorAll('.site-head nav a').forEach(a => {
  if (a.getAttribute('href') === location.pathname) a.setAttribute('aria-current', 'page');
});

// Home: icons can be dragged around like on a desk; a click without dragging opens the work
const desk = document.querySelector('.desk');
if (desk) {
  // Links are natively draggable; that would cancel our own dragging after a few pixels
  desk.addEventListener('dragstart', e => e.preventDefault());
  let top = 100;
  desk.querySelectorAll('.icon').forEach(icon => {
    let sx, sy, ox, oy, moved = false, id = null;
    icon.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      id = e.pointerId; moved = false;
      sx = e.clientX; sy = e.clientY;
      ox = icon.offsetLeft; oy = icon.offsetTop;
      icon.style.zIndex = ++top;
      icon.setPointerCapture(id);
    });
    icon.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (!moved && Math.hypot(dx, dy) < 5) return;
      moved = true; icon.classList.add('dragging');
      icon.style.left = (ox + dx) / desk.clientWidth * 100 + '%';
      icon.style.top = (oy + dy) / desk.clientHeight * 100 + '%';
    });
    const end = () => { id = null; icon.classList.remove('dragging'); };
    icon.addEventListener('pointerup', end);
    icon.addEventListener('pointercancel', end);
    icon.addEventListener('click', e => { if (moved) { e.preventDefault(); moved = false; } });
  });
}

// Videos load only after a click (no data goes to Vimeo/YouTube before that)
document.querySelectorAll('.embed').forEach(box => {
  box.querySelector('button').addEventListener('click', () => {
    const f = document.createElement('iframe');
    let src = box.dataset.src;
    src += (src.includes('?') ? '&' : '?') + 'autoplay=1';
    f.src = src;
    f.allow = 'autoplay; fullscreen; picture-in-picture';
    f.allowFullscreen = true;
    box.replaceChildren(f);
  });
});

// Silent loops play by themselves while they are on the screen, and stay still if the visitor prefers less motion
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const seen = new IntersectionObserver(list => list.forEach(e => e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause()), { rootMargin: '200px' });
  document.querySelectorAll('video.loop').forEach(v => seen.observe(v));
}

// Archived panoramas: a time opens in the frame above instead of a new tab
document.querySelectorAll('.pano').forEach(pano => {
  pano.querySelectorAll('.links a').forEach(a => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const box = pano.querySelector('.embed');
    box.dataset.src = a.href;
    const button = box.querySelector('button');
    if (button) button.click(); else box.querySelector('iframe').src = a.href;
    pano.querySelectorAll('.links a').forEach(b => b.style.fontWeight = b === a ? 'bold' : '');
    box.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }));
});

// Cyberstone, poem: the spaces between words are marked blue, a few are left out
document.querySelectorAll('.blue-gaps [data-l]').forEach(box => {
  const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  let n = 0;
  nodes.forEach(node => {
    if (!/\S\s+\S/.test(node.data)) return;
    const parts = node.data.split(/(?<=\S)(\s+)(?=\S)/);
    node.replaceWith(...parts.map((t, i) => {
      if (i % 2 === 0 || n++ % 7 === 4) return t;
      const gap = document.createElement('span');
      gap.className = 'gap';
      gap.textContent = ' ';
      return gap;
    }));
  });
});

// Works with several versions: a menu shows one at a time, the one marked first in the page is the newest
document.querySelectorAll('.version-tabs').forEach(tabs => {
  const all = [...document.querySelectorAll('.version')];
  const show = v => {
    all.forEach(s => s.hidden = s.dataset.v !== v);
    tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
  };
  tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(b.dataset.v); });
  show(all[0].dataset.v);
});

// Back to the top, above the "Main page" link of every long page
if (document.documentElement.scrollHeight > innerHeight * 1.5) document.querySelectorAll('main:not(.home) > article').forEach(article => {
  const up = document.createElement('button');
  up.type = 'button';
  up.className = 'to-top';
  up.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22V4M4 12l8-8 8 8"/></svg>Top';
  up.setAttribute('aria-label', 'Back to top');
  up.addEventListener('click', () => scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
  // the link's own line: climb out of the inline tags around it
  let home = [...article.querySelectorAll('a[href="/"]')].pop();
  while (home && home.parentElement !== article && /^(A|B|I|EM|SPAN|SMALL|STRONG)$/.test(home.tagName) && !home.parentElement.querySelector('img, p, div')) home = home.parentElement;
  home ? home.before(up) : article.append(up);
});

// Click a gallery image to see it large
document.querySelectorAll('.gallery img').forEach(img => {
  img.addEventListener('click', () => {
    const lb = document.createElement('div');
    lb.className = 'lightbox';
    const big = img.cloneNode();
    big.loading = 'eager';
    lb.append(big);
    lb.addEventListener('click', () => lb.remove());
    document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { lb.remove(); document.removeEventListener('keydown', esc); } });
    document.body.append(lb);
  });
});

// Languages. Text blocks marked data-l="en|ko|de" are shown by site.css for the chosen language only.
// The choice travels in the address (#ko), so nothing is stored in the visitor's browser.
const LANGS = [['en', 'EN'], ['ko', '한글'], ['de', 'DE']];
const MENU = {
  '/': ['Index', '메인', 'Index'],
  '/List/': ['Archive', '전시 아카이브', 'Archiv'],
  '/CV/': ['CV', '약력', 'Vita'],
  '/CONTACT/': ['Contact', '연락처', 'Kontakt'],
  '/shop/': ['Shop', '숍', 'Shop'],
  '/statement/': ['Statement', '작가노트', 'Statement'],
  '/commission/': ['Commission', '작업 의뢰', 'Auftragsarbeiten'],
  '/letter/': ['Letter', '레터', 'Letter'],
  '/membership/': ['Membership', '멤버십', 'Mitgliedschaft'],
  '/datenschutz/': ['Privacy', '개인정보 처리방침', 'Datenschutz'],
};
// Short phrases that repeat on the work pages, matched on the whole text
const PHRASES = [
  ['Main page', '메인 페이지', 'Startseite'],
  ['text', '글', 'Text'],
  ['more series', '시리즈 더 보기', 'Mehr aus der Serie'],
  ['Installation view', '설치 전경', 'Installationsansicht'],
  ['survey documentation', '설문 기록', 'Dokumentation der Umfrage'],
  ['go to video/sound web page', '영상/사운드 웹페이지로 가기', 'Zur Video-/Sound-Webseite'],
  ['notes', '노트', 'Notizen'],
  ['gogo and reset installation', 'gogo and reset 설치 전경', 'gogo and reset, Installation'],
  ['Kor-operation working process diagram', 'Kor-operation 작업 과정 다이어그램', 'Kor-operation, Diagramm des Arbeitsprozesses'],
  ['Place to Space Video working process diagram', 'Place to Space 영상 작업 과정 다이어그램', 'Place to Space, Diagramm des Video-Arbeitsprozesses'],
  // Materials
  ['Full HD video, 3’42”', '풀 HD 영상, 3’42”', 'Full-HD-Video, 3’42”'],
  ['Full HD Video(7’30” loop),', '풀 HD 영상(7’30” 반복 재생),', 'Full-HD-Video (7’30”, Loop),'],
  ['chroma-key green polyester fabric, metal pipe, wheels, 170x170x145cm', '크로마키 그린 폴리에스터 천, 금속 파이프, 바퀴, 170x170x145cm', 'chromakey-grüner Polyesterstoff, Metallrohr, Rollen, 170x170x145cm'],
  ['Performance, live stream, smartphones, computers, monitors, electronic cables, flowing water', '퍼포먼스, 라이브 스트리밍, 스마트폰, 컴퓨터, 모니터, 전선, 흐르는 물', 'Performance, Livestream, Smartphones, Computer, Monitore, elektronische Kabel, fließendes Wasser'],
  ['dimensions variable', '가변 크기', 'Maße variabel'],
  ['Seowanggongwon X gong-won, Seoul', '서왕공원, 공-원, 서울', 'Seowanggongwon X gong-won, Seoul'],
  ['sound, text, variety of individual devices, Zoom', '사운드, 텍스트, 다양한 개인 기기, Zoom', 'Klang, Text, verschiedene private Geräte, Zoom'],
  ['(the audience participatory performance), 10’00”', '(관객 참여 퍼포먼스), 10’00”', '(partizipative Performance mit Publikum), 10’00”'],
  ['hoses, plexiglas, steel, diphenhydramine, bolts, nuts modular installation', '호스, 플렉시글라스, 강철, 디펜히드라민, 볼트, 너트, 모듈형 설치', 'Schläuche, Plexiglas, Stahl, Diphenhydramin, Schrauben, Muttern, modulare Installation'],
  ['live streaming gameplay, dimensions and time variable', '라이브 스트리밍 게임 플레이, 가변 크기, 가변 시간', 'Livestream-Gameplay, Maße und Dauer variabel'],
  ['metal pipe, acrylic pipe, cable tie,', '금속 파이프, 아크릴 파이프, 케이블 타이,', 'Metallrohr, Acrylrohr, Kabelbinder,'],
  ['diphenhydramine soft capsules, noise insulation material, plastic net, 65x51.7x36cm', '디펜히드라민 연질 캡슐, 방음재, 플라스틱 망, 65x51.7x36cm', 'Diphenhydramin-Weichkapseln, Schalldämmmaterial, Kunststoffnetz, 65x51.7x36cm'],
  ['gelatin, 5x18x5cm(one piece), dimension variable', '젤라틴, 5x18x5cm(한 점), 가변 크기', 'Gelatine, 5x18x5cm (ein Stück), Maße variabel'],
  ['Full HD Video(4’15”)', '풀 HD 영상(4’15”)', 'Full-HD-Video (4’15”)'],
  ['plexiglas, steel, hose, water, modular installation', '플렉시글라스, 강철, 호스, 물, 모듈형 설치', 'Plexiglas, Stahl, Schlauch, Wasser, modulare Installation'],
  ['Installation View', '설치 전경'],
  ['Multimedia installation, 100 x 103 x 200 cm', '멀티미디어 설치, 100 x 103 x 200 cm', 'Multimedia-Installation, 100 x 103 x 200 cm'],
  ['Interactive Installation, PVC curtain, metal pipes, Acrylic tubes, Concrete, eyelets, steel wire, bolt and nuts, projector, Touchscreen, Computing device, LLaMA language model, emotion words collected from the web, collected document fragments, printer, Tracing paper.', '인터랙티브 설치, PVC 커튼, 금속 파이프, 아크릴 튜브, 콘크리트, 아일릿, 강철 와이어, 볼트와 너트, 프로젝터, 터치스크린, 컴퓨터 장치, LLaMA 언어 모델, 웹에서 수집한 감정 단어, 수집한 문서 조각, 프린터, 트레이싱지.', 'Interaktive Installation, PVC-Vorhang, Metallrohre, Acrylröhren, Beton, Ösen, Stahldraht, Schrauben und Muttern, Projektor, Touchscreen, Computer, LLaMA-Sprachmodell, aus dem Netz gesammelte Emotionswörter, gesammelte Dokumentfragmente, Drucker, Transparentpapier.'],
  ['web interface, LLM-generated text, AI-generated video (prompted by personal records),', '웹 인터페이스, LLM 생성 텍스트, AI 생성 영상(개인 기록을 프롬프트로 사용),', 'Web-Interface, LLM-generierter Text, KI-generiertes Video (aus persönlichen Aufzeichnungen generiert),'],
  [', 2025-present', ', 2025–현재', ', 2025–heute'],
  ['About', '프로젝트 소개', 'Über das Projekt'],
  ['Version 1', '버전 1', 'Version 1'],
  ['Version 2', '버전 2', 'Version 2'],
  ['Version 1, 2025', '버전 1, 2025', 'Version 1, 2025'],
  ['Version 2, 2026', '버전 2, 2026', 'Version 2, 2026'],
  ['web interface, LLM-generated text, AI-generated video (generated from personal records),', '웹 인터페이스, LLM 생성 텍스트, AI 생성 영상(개인 기록으로 생성),', 'Web-Interface, LLM-generierter Text, KI-generiertes Video (aus persönlichen Aufzeichnungen generiert),'],
  ['collected physical stones, concrete stone, USB stick, plaster, silicone, wall drawing', '수집한 실제 돌, 콘크리트 돌, USB 스틱, 석고, 실리콘, 벽 드로잉', 'gesammelte physische Steine, Betonstein, USB-Stick, Gips, Silikon, Wandzeichnung'],
  ['dimensions variable, infinite duration', '가변 크기, 무한한 시간', 'Maße variabel, Dauer unendlich'],
  ['200 × 200 × 200 cm (main structure)', '200 × 200 × 200 cm(주 구조물)', '200 × 200 × 200 cm (Hauptstruktur)'],
  ['dimensions variable (printer and prints)', '가변 크기(프린터와 인쇄물)', 'Maße variabel (Drucker und Ausdrucke)'],
  ['collected physical stones, fishing line, smartphone, tablet, concrete, plaster, silicone, poem drawn on paper', '수집한 실제 돌, 낚싯줄, 스마트폰, 태블릿, 콘크리트, 석고, 실리콘, 종이에 시 드로잉', 'gesammelte physische Steine, Angelschnur, Smartphone, Tablet, Beton, Gips, Silikon, Gedicht als Zeichnung auf Papier'],
  ['Time-based object, 60-min timer, 3D-printed statues, Acrylic', '시간 기반 오브제, 60분 타이머, 3D 프린트 조각상, 아크릴', 'Zeitbasiertes Objekt, 60-Minuten-Timer, 3D-gedruckte Figuren, Acryl'],
  ['Streaming six YouTube browsers, Chrome extension, horse and confetti animation,', '여섯 개의 유튜브 브라우저 스트리밍, 크롬 확장 프로그램, 말과 색종이 조각 애니메이션,', 'Streaming von sechs YouTube-Browsern, Chrome-Erweiterung, Pferde- und Konfetti-Animation,'],
  ['pencil drawing on drafting vellum, red fabric ribbon, Pipe', '제도용 벨럼지에 연필 드로잉, 빨간 천 리본, 파이프', 'Bleistiftzeichnung auf Transparentpapier, rotes Stoffband, Rohr'],
  ['looping video clip', '반복 재생 영상', 'Videoclip im Loop'],
  ['GIF animation, two carrel desks with chairs, dog training clicker', 'GIF 애니메이션, 칸막이 책상과 의자 두 세트, 개 훈련용 클리커', 'GIF-Animation, zwei Lesekabinen mit Stühlen, Hundetraining-Klicker'],
  ['MAGIC TOUCH, Gallery TYA, Seoul', 'MAGIC TOUCH, Gallery TYA, 서울', 'MAGIC TOUCH, Gallery TYA, Seoul'],
  ['CONTENT MACHINES – Jouissance, Upstream Gallery, Amsterdam, 2026', 'CONTENT MACHINES – Jouissance, Upstream Gallery, 암스테르담, 2026', 'CONTENT MACHINES – Jouissance, Upstream Gallery, Amsterdam, 2026'],
  ['AI-generated video (trained on highway datasets), smartphones, metronomes, conductive thread, plexiglass, acrylic panels, bolts, and nuts, mirror, projected video, transparent sofa, water and hose.', 'AI 생성 영상(고속도로 데이터셋으로 학습), 스마트폰, 메트로놈, 전도성 실, 플렉시글라스, 아크릴판, 볼트와 너트, 거울, 프로젝션 영상, 투명 소파, 물과 호스.', 'KI-generiertes Video (trainiert mit Highway-Datensätzen), Smartphones, Metronome, leitfähiger Faden, Plexiglas, Acrylplatten, Schrauben und Muttern, Spiegel, projiziertes Video, transparentes Sofa, Wasser und Schlauch.'],
  ['AI-generated video loops (trained on dashcam footage from the internet and the artist’s own footage, prompted with road signs around Nürnberg), scroll-activated,', 'AI 생성 반복 영상(인터넷 대시캠 영상과 작가의 영상으로 학습, 뉘른베르크 주변 도로 표지판을 프롬프트로 사용), 스크롤로 작동,', 'KI-generierte Videoloops (trainiert mit Dashcam-Aufnahmen aus dem Internet und eigenen Aufnahmen, gepromptet mit Straßenschildern rund um Nürnberg), scroll-aktiviert,'],
  ['smartphones and chargers, metronomes, conductive thread, copper, plexiglass, bolts, nuts, wood', '스마트폰과 충전기, 메트로놈, 전도성 실, 구리, 플렉시글라스, 볼트, 너트, 나무', 'Smartphones und Ladegeräte, Metronome, leitfähiger Faden, Kupfer, Plexiglas, Schrauben, Muttern, Holz'],
  ['Multi-monitor installation, YouTube live stream and single-channel video,', '멀티 모니터 설치, 유튜브 라이브 스트리밍과 단채널 비디오,', 'Multi-Monitor-Installation, YouTube-Livestream und Einkanalvideo,'],
  ['ongoing two-way process', '두 방향으로 계속되는 과정', 'fortlaufender Prozess in zwei Richtungen'],
  ['Multimedia installation, four different videos and sounds, loop', '멀티미디어 설치, 서로 다른 영상과 소리 네 개, 반복 재생', 'Multimedia-Installation, vier verschiedene Videos und Klänge, Loop'],
  ['Multimedia installation, projection mapping,', '멀티미디어 설치, 프로젝션 매핑,', 'Multimedia-Installation, Projection Mapping,'],
  ['plexiglass, bolts, nuts, fabric, weight, plywood, digital projector', '플렉시글라스, 볼트, 너트, 천, 추, 합판, 디지털 프로젝터', 'Plexiglas, Schrauben, Muttern, Stoff, Gewicht, Sperrholz, Digitalprojektor'],
  ['wax, fire, digital drawing, variable size', '왁스, 불, 디지털 드로잉, 가변 크기', 'Wachs, Feuer, digitale Zeichnung, Größe variabel'],
  ['(recorded video 4’1”)', '(기록 영상 4’1”)', '(aufgezeichnetes Video, 4’1”)'],
  ['Online Exhibition', '온라인 전시', 'Online-Ausstellung'],
];
const langBar = document.createElement('div');
langBar.className = 'lang';
langBar.setAttribute('role', 'group');
langBar.setAttribute('aria-label', 'Language');
langBar.innerHTML = LANGS.map(([l, name]) => `<button type="button" data-lang="${l}" lang="${l}">${name}</button>`).join('');
(document.querySelector('.site-head') || document.querySelector('.home')).append(langBar);

const phraseNodes = [];
document.querySelectorAll('.work').forEach(work => {
  const walker = document.createTreeWalker(work, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const t = walker.currentNode.data.replace(/\s+/g, ' ').trim();
    const row = PHRASES.find(p => p[0].toLowerCase() === t.toLowerCase());
    if (row && !walker.currentNode.parentElement.closest('[data-l]')) phraseNodes.push([walker.currentNode, [walker.currentNode.data, row[1], row[2] ?? walker.currentNode.data]]);
  }
});
const fromAddress = () => LANGS.map(l => l[0]).find(l => l === location.hash.slice(1));
const showLang = lang => {
  const n = LANGS.findIndex(l => l[0] === lang);
  document.documentElement.lang = document.documentElement.dataset.lang = lang;
  langBar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
  document.querySelectorAll('.site-head nav a, .site-foot a, .home-nav a').forEach(a => {
    const row = MENU[a.pathname];
    if (!row) return;
    a.dataset.en ??= a.closest('.site-foot') ? row[0] : a.textContent; // keep the English spelling of each menu
    a.textContent = n ? row[n] : a.dataset.en;
  });
  phraseNodes.forEach(([node, row]) => { node.data = row[n]; });
  const title = document.querySelector(`article[data-title][data-l="${lang}"]`);
  if (title) document.title = title.dataset.title + ' — Minang Cho';
  document.querySelectorAll('a[href^="/"]').forEach(a => { a.setAttribute('href', a.getAttribute('href').split('#')[0] + '#' + lang); });
};
showLang(fromAddress() || 'en');
langBar.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  history.replaceState(null, '', '#' + b.dataset.lang);
  showLang(b.dataset.lang);
});
addEventListener('hashchange', () => { if (fromAddress()) showLang(fromAddress()); });
