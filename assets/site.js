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
  '/List/': ['Exhibition archive', '전시 아카이브', 'Ausstellungsarchiv'],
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
    const t = walker.currentNode.data.trim();
    const row = PHRASES.find(p => p[0].toLowerCase() === t.toLowerCase());
    if (row && !walker.currentNode.parentElement.closest('[data-l]')) phraseNodes.push([walker.currentNode, [walker.currentNode.data, row[1], row[2]]]);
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
showLang(fromAddress() || LANGS.map(l => l[0]).find(l => navigator.language.toLowerCase().startsWith(l)) || 'en');
langBar.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  history.replaceState(null, '', '#' + b.dataset.lang);
  showLang(b.dataset.lang);
});
addEventListener('hashchange', () => { if (fromAddress()) showLang(fromAddress()); });
