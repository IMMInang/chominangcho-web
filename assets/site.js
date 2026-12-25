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

// Language buttons: show one version of the text. #en, #ko or #de in the address opens that version
const langButtons = document.querySelectorAll('.lang button');
if (langButtons.length) {
  const show = lang => {
    document.querySelectorAll('article[data-title]').forEach(a => {
      a.hidden = a.lang !== lang;
      if (!a.hidden) document.title = a.dataset.title + ' — Minang Cho';
    });
    langButtons.forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
    document.documentElement.lang = lang;
  };
  const known = [...langButtons].map(b => b.dataset.lang);
  const fromAddress = () => known.find(l => l === location.hash.slice(1));
  show(fromAddress() || known.find(l => navigator.language.toLowerCase().startsWith(l)) || 'en');
  langButtons.forEach(b => b.addEventListener('click', () => {
    show(b.dataset.lang);
    history.replaceState(null, '', '#' + b.dataset.lang);
  }));
  addEventListener('hashchange', () => { if (fromAddress()) show(fromAddress()); });
}
