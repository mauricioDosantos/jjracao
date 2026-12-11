(function () {
  'use strict';
  var DATA_URL = 'data/site.json';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var brl = function (n) { return 'R$ ' + Number(n).toFixed(2).replace('.', ','); };

  var ICONS = {
    tag: '<path d="M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L3 13V3h10l7.6 7.6a2 2 0 010 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    store: '<path d="M3 9l1.5-5h15L21 9M3 9v11h18V9M3 9h18M9 20v-6h6v6"/>',
    truck: '<path d="M1 6h13v10H1zM14 10h4l3 3v3h-7"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    chat: '<path d="M21 12a8 8 0 01-11.8 7L3 21l2-5.2A8 8 0 1121 12z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.5 12h11L21 7H6"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    left: '<path d="M15 5l-7 7 7 7"/>',
    right: '<path d="M9 5l7 7-7 7"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="M21 16l-5-5L5 21"/>'
  };
  var svg = function (n, size) { return '<svg viewBox="0 0 24 24" width="' + (size || 22) + '" height="' + (size || 22) + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[n] + '</svg>'; };
  var WA_ICON = '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 01-11.8 7L3 21l2-5.2A8 8 0 1121 12z"/><path d="M9 9.5c0 3 2.500 5.500 5.500 5.500l1-1.500-2-1-.8.800c-.8-.4-1.500-1.100-1.900-1.900l.8-.8-1-2z"/></svg>';

  var cfg, cart = {}; // cart: name -> {qty, price}

  /* ---------- helpers ---------- */
  function ph(label, cls) {
    return '<div class="ph ' + (cls || '') + '">' + svg('image', 28) + '<span>' + esc(label || 'Imagem') + '</span></div>';
  }
  function img(src, alt, cls) {
    if (!src) return ph(alt, cls);
    return '<img src="' + esc(src) + '" alt="' + esc(alt) + '" loading="lazy" data-ph="' + esc(alt) + '">';
  }
  // placeholder automático quando o arquivo não existe
  document.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG' && t.dataset.ph !== undefined) {
      var d = document.createElement('div');
      d.innerHTML = ph(t.dataset.ph);
      t.replaceWith(d.firstChild);
    }
  }, true);
  var wa = function (text) {
    var u = cfg.site.whatsapp;
    return text ? u + (u.indexOf('?') > -1 ? '&' : '?') + 'text=' + encodeURIComponent(text) : u;
  };
  var discount = function (p) { return p.oldPrice && p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0; };

  /* ---------- product card ---------- */
  function card(p) {
    var d = discount(p);
    return '<article class="card" data-name="' + esc(p.name) + '" data-price="' + p.price + '">' +
      '<div class="card-media">' + (d ? '<span class="badge">-' + d + '%</span>' : '') + img(p.image, p.name) + '</div>' +
      '<div class="card-body"><h3 class="card-title">' + esc(p.name) + '</h3>' +
      '<div class="old">' + (p.oldPrice ? 'De: ' + brl(p.oldPrice) : '') + '</div>' +
      '<div class="price">' + brl(p.price) + '</div>' +
      '<div class="wholesale ' + (p.wholesale ? '' : 'none') + '">' + (p.wholesale ? brl(p.wholesale) + ' no atacado' : '&nbsp;') + '</div>' +
      '<div class="ctl"></div></div></article>';
  }
  function renderCtl(c) {
    var name = c.dataset.name, it = cart[name], ctl = $('.ctl', c);
    ctl.innerHTML = it
      ? '<div class="stepper"><button data-act="dec" aria-label="Diminuir">−</button><span>' + it.qty + '</span><button data-act="inc" aria-label="Aumentar">+</button></div>'
      : '<button class="add" data-act="add">Adicionar</button>';
  }
  function syncCards() { $$('.card').forEach(renderCtl); }

  /* ---------- carousel row ---------- */
  function carousel(inner, id) {
    return '<div class="carousel" id="' + id + '"><button class="arrow prev" aria-label="Anterior">' + svg('left', 18) + '</button>' +
      '<div class="row">' + inner + '</div><button class="arrow next" aria-label="Próximo">' + svg('right', 18) + '</button></div>';
  }

  /* ---------- sections ---------- */
  function header() {
    var s = cfg.site;
    return '<div class="announce">' + esc(s.announcement) + '</div>' +
      '<header class="header"><div class="container header-row">' +
      '<button class="burger" id="openMenu" aria-label="Abrir menu">' + svg('menu', 26) + '</button>' +
      '<a class="logo" href="#top">' + img(s.logo, s.name, 'dark').replace('<img', '<img class="logo-img"') + '<span>' + esc(s.name.toUpperCase().replace(' DISTRIBUIDORA', '')) + '<small>DISTRIBUIDORA</small></span></a>' +
      '<form class="search" id="searchForm" role="search"><input type="search" id="q" placeholder="O que você procura para o seu pet?" aria-label="Buscar"><button aria-label="Buscar">' + svg('search') + '</button></form>' +
      '<div class="hactions"><a class="txt" href="' + esc(wa()) + '" target="_blank" rel="noopener">Acessar</a><span class="txt sep">|</span><a class="txt" href="' + esc(wa()) + '" target="_blank" rel="noopener">Cadastrar</a>' +
      '<button class="cart-btn" id="openCart" aria-label="Carrinho">' + svg('cart', 26) + '<b id="cartCount">0</b></button></div></div>' +
      '<nav class="nav"><div class="container"><ul>' + cfg.nav.map(function (n) { return '<li><a href="#recomendados">' + esc(n) + '</a></li>'; }).join('') + '</ul></div></nav></header>' +
      '<div class="drawer left" id="menuDrawer"><div class="shade" data-close></div><aside class="panel"><div class="panel-head"><span>Departamentos</span><button data-close aria-label="Fechar">' + svg('close') + '</button></div><div class="panel-body">' +
      cfg.nav.map(function (n) { return '<a href="#recomendados" data-close>' + esc(n) + '</a>'; }).join('') + '</div></aside></div>' +
      '<div class="drawer right" id="cartDrawer"><div class="shade" data-close></div><aside class="panel"><div class="panel-head"><span>Carrinho</span><button data-close aria-label="Fechar">' + svg('close') + '</button></div><div class="panel-body" id="cartBody"></div>' +
      '<div class="panel-foot"><div class="total"><span>Total</span><span id="cartTotal">R$ 0,00</span></div><a class="btn block" id="checkout" target="_blank" rel="noopener" href="#">Finalizar no WhatsApp</a></div></aside></div>';
  }

  function hero() {
    var sc = cfg.sideCard;
    var slides = cfg.banners.map(function (b) {
      var pic = b.image
        ? '<picture>' + (b.mobileImage ? '<source media="(max-width:767px)" srcset="' + esc(b.mobileImage) + '">' : '') + '<img src="' + esc(b.image) + '" alt="' + esc(b.title) + '" data-ph="' + esc(b.title) + '"></picture>'
        : ph('Banner ' + b.title, 'dark');
      return '<a class="slide" href="' + esc(b.link || '#') + '">' + pic + '<div class="slide-text"><h2>' + esc(b.title) + '</h2><p>' + esc(b.subtitle) + '</p><span class="btn yellow">Ver ofertas</span></div></a>';
    }).join('');
    return '<section class="container hero" id="top"><div class="slider" id="slider"><div class="track">' + slides + '</div>' +
      '<button class="arrow prev" aria-label="Anterior">' + svg('left', 18) + '</button><button class="arrow next" aria-label="Próximo">' + svg('right', 18) + '</button>' +
      '<div class="dots">' + cfg.banners.map(function (_, i) { return '<button aria-label="Slide ' + (i + 1) + '"></button>'; }).join('') + '</div></div>' +
      '<aside class="side-card" id="contato"><span class="tag">' + svg('store', 16) + ' ' + esc(cfg.site.location) + '</span><h2>' + esc(sc.title) + '</h2><p>' + esc(sc.text) + '</p>' +
      '<div class="chips">' + sc.bullets.map(function (b) { return '<span>✓ ' + esc(b) + '</span>'; }).join('') + '</div>' +
      '<a class="btn yellow" href="' + esc(wa()) + '" target="_blank" rel="noopener">' + esc(sc.cta) + ' ›</a></aside></section>';
  }

  function benefits() {
    return '<div class="container"><div class="benefits">' + cfg.benefits.map(function (b) {
      return '<div class="benefit"><span class="ic">' + svg(b.icon, 22) + '</span><div><b>' + esc(b.title) + '</b><small>' + esc(b.text) + '</small></div></div>';
    }).join('') + '</div></div>';
  }

  function categories() {
    return '<section class="container block"><div class="cats">' + cfg.categoryCircles.map(function (c) {
      return '<a class="cat" href="#recomendados"><span class="circ">' + img(c.image, c.name, 'round') + '</span>' + esc(c.name) + '</a>';
    }).join('') + '</div></section>';
  }

  function recommended() {
    var r = cfg.recommended;
    return '<section class="container block" id="recomendados"><h2 class="sec-title">' + esc(r.title) + '</h2>' +
      carousel(r.products.map(card).join(''), 'car-rec') + '</section>';
  }

  function combo() {
    var c = cfg.combo;
    return '<section class="container block"><div class="combo"><div class="combo-hero">' + (c.image ? img(c.image, c.title) : '') +
      '<span class="tagc">' + esc(c.label) + '</span><h3>' + esc(c.title) + '</h3><a class="btn yellow" href="' + esc(wa('Olá! Quero saber dos combos.')) + '" target="_blank" rel="noopener">Quero o combo</a></div>' +
      '<div class="combo-cards">' + c.products.map(card).join('') + '</div></div></section>';
  }

  function offers() {
    var o = cfg.offers;
    return '<section class="container block" id="ofertas"><h2 class="sec-title">' + esc(o.title) + '</h2><div class="offers">' + o.cards.map(function (c) {
      return '<div class="offer"><div class="t"><b class="b">' + esc(c.badge) + '</b><h3>' + esc(c.title) + '</h3><p>' + esc(c.text) + '</p>' +
        '<a class="btn yellow" href="' + esc(wa('Olá! Tenho interesse em: ' + c.title)) + '" target="_blank" rel="noopener">' + esc(c.cta) + '</a></div><div class="im">' + img(c.image, c.title) + '</div></div>';
    }).join('') + '</div></section>';
  }

  function brands() {
    var b = cfg.brands;
    return '<section class="container block brands"><h2 class="sec-title">' + esc(b.title) + '</h2>' +
      carousel(b.items.map(function (i) { return '<div class="brand">' + img(i.image, i.name) + '</div>'; }).join(''), 'car-brands') + '</section>';
  }

  function favorites() {
    return cfg.favorites.map(function (f) {
      return '<section class="container block fav" data-fav="' + esc(f.id) + '"><h2 class="sec-title">' + esc(f.title) + '</h2>' +
        '<div class="fav-top"><div class="fav-banner">' + img(f.bannerImage, f.bannerTitle, 'dark') + '<h3>' + esc(f.bannerTitle) + '</h3></div>' +
        carousel(f.products.map(card).join(''), 'car-' + f.id) + '</div>' +
        '<div class="tabs">' + f.tabs.map(function (t, i) { return '<button class="tab' + (i === f.tabs.length - 1 ? ' on' : '') + '">' + esc(t) + '</button>'; }).join('') + '</div></section>';
    }).join('');
  }

  function bigBanner() {
    var b = cfg.bigBanner;
    return '<section class="container block"><div class="big">' + (b.image ? img(b.image, b.title) : '') + '<div class="t"><h2>' + esc(b.title) + '</h2><p>' + esc(b.text) + '</p>' +
      '<a class="btn yellow" href="' + esc(wa('Olá! Quero saber dos produtos Agro/Jardinagem.')) + '" target="_blank" rel="noopener">' + esc(b.cta) + '</a></div></div></section>';
  }

  function access() {
    return '<section class="container block"><h2 class="sec-title" style="justify-content:center">Acesse por categoria</h2><div class="access">' + cfg.accessCategories.map(function (c) {
      return '<a class="a" href="#recomendados"><span class="circ">' + img(c.image, c.name, 'round') + '</span>' + esc(c.name) + '</a>';
    }).join('') + '</div></section>';
  }

  function insta() {
    var g = cfg.instagramGallery;
    return '<section class="container block"><h2 class="sec-title">' + esc(g.title) + '<a href="' + esc(cfg.site.instagram) + '" target="_blank" rel="noopener">@jjracaodistribuidora ›</a></h2><div class="insta">' +
      g.items.map(function (i) { return '<a href="' + esc(cfg.site.instagram) + '" target="_blank" rel="noopener" title="' + esc(i.caption) + '">' + img(i.image, i.caption) + '</a>'; }).join('') + '</div></section>';
  }

  function footer() {
    var s = cfg.site, f = cfg.footer;
    return '<footer><div class="news"><div class="container"><h3>Cadastre-se e receba as ofertas antes de todos!</h3>' +
      '<form id="newsForm"><div class="f1"><input type="email" required placeholder="Seu melhor e-mail" aria-label="E-mail"><button class="btn yellow">Receber ofertas</button></div>' +
      '<div class="pets"><span>Quais pets você possui?</span><label><input type="checkbox"> Gato</label><label><input type="checkbox"> Cachorro</label><label><input type="checkbox"> Pássaro</label></div><div class="ok" id="newsOk"></div></form></div></div>' +
      '<div class="container fcols"><div class="fbrand">' + img(s.logo, s.name, 'dark') + '<p><b>' + esc(s.name) + '</b></p><p>' + esc(s.tagline) + '</p><p>' + esc(s.address) + '</p><p>' + esc(s.hours) + '</p><p>' + esc(s.phone) + '</p></div>' +
      f.columns.map(function (c) { return '<div><h4>' + esc(c.title) + '</h4><ul>' + c.links.map(function (l) { return '<li><a href="#top">' + esc(l) + '</a></li>'; }).join('') + '</ul></div>'; }).join('') +
      '</div><div class="legal">' + esc(f.legal) + ' © ' + new Date().getFullYear() + '</div></footer>' +
      '<a class="wa-float" href="' + esc(wa()) + '" target="_blank" rel="noopener" aria-label="WhatsApp">' + WA_ICON + '</a><div class="toast" id="toast"></div>';
  }

  /* ---------- behaviours ---------- */
  function initSlider() {
    var el = $('#slider'); if (!el) return;
    var track = $('.track', el), n = $$('.slide', el).length, dots = $$('.dots button', el), i = 0, timer;
    function go(k) { i = (k + n) % n; track.style.transform = 'translateX(-' + i * 100 + '%)'; dots.forEach(function (d, j) { d.classList.toggle('on', j === i); }); }
    function auto() { clearInterval(timer); timer = setInterval(function () { go(i + 1); }, 5000); }
    $('.prev', el).onclick = function () { go(i - 1); auto(); };
    $('.next', el).onclick = function () { go(i + 1); auto(); };
    dots.forEach(function (d, j) { d.onclick = function () { go(j); auto(); }; });
    var x0 = null;
    el.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    el.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) { go(i + (dx < 0 ? 1 : -1)); auto(); } x0 = null; });
    go(0); auto();
  }
  function initCarousels() {
    $$('.carousel').forEach(function (c) {
      var row = $('.row', c);
      $('.prev', c).onclick = function () { row.scrollBy({ left: -row.clientWidth * 0.8, behavior: 'smooth' }); };
      $('.next', c).onclick = function () { row.scrollBy({ left: row.clientWidth * 0.8, behavior: 'smooth' }); };
    });
  }
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('show'); }, 1800);
  }
  function renderCart() {
    var names = Object.keys(cart), count = 0, total = 0;
    names.forEach(function (n) { count += cart[n].qty; total += cart[n].qty * cart[n].price; });
    $('#cartCount').textContent = count;
    $('#cartTotal').textContent = brl(total);
    $('#cartBody').innerHTML = names.length
      ? names.map(function (n) { return '<div class="cart-item"><span>' + cart[n].qty + '× ' + esc(n) + '</span><b>' + brl(cart[n].qty * cart[n].price) + '</b></div>'; }).join('')
      : '<div class="cart-empty">Seu carrinho está vazio.<br>Adicione produtos para continuar.</div>';
    var msg = 'Olá! Gostaria de fazer um pedido:\n' + names.map(function (n) { return '• ' + cart[n].qty + 'x ' + n; }).join('\n') + '\nTotal estimado: ' + brl(total);
    $('#checkout').href = names.length ? wa(msg) : wa();
    syncCards();
  }
  function toggle(id, open) { $('#' + id).classList.toggle('open', open); document.body.style.overflow = open ? 'hidden' : ''; }

  function bind() {
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (b) {
        var c = b.closest('.card'), name = c.dataset.name, act = b.dataset.act;
        if (act === 'add') { cart[name] = { qty: 1, price: parseFloat(c.dataset.price) }; toast('Produto adicionado'); }
        else if (act === 'inc') cart[name].qty++;
        else if (act === 'dec') { if (--cart[name].qty <= 0) delete cart[name]; }
        renderCart(); return;
      }
      if (e.target.closest('#openCart')) return toggle('cartDrawer', true);
      if (e.target.closest('#openMenu')) return toggle('menuDrawer', true);
      if (e.target.closest('[data-close]')) { toggle('cartDrawer', false); toggle('menuDrawer', false); return; }
      var tab = e.target.closest('.tab');
      if (tab) { $$('.tab', tab.parentNode).forEach(function (t) { t.classList.remove('on'); }); tab.classList.add('on'); }
    });
    $('#searchForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var q = $('#q').value.trim().toLowerCase(); if (!q) return;
      var hit = $$('.card').filter(function (c) { return c.dataset.name.toLowerCase().indexOf(q) > -1; })[0];
      if (hit) { hit.scrollIntoView({ behavior: 'smooth', block: 'center' }); hit.style.outline = '3px solid #e10e1b'; setTimeout(function () { hit.style.outline = ''; }, 2000); }
      else toast('Nenhum produto encontrado');
    });
    $('#newsForm').addEventListener('submit', function (e) { e.preventDefault(); $('#newsOk').textContent = 'Obrigado! Você receberá nossas ofertas.'; e.target.reset(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { toggle('cartDrawer', false); toggle('menuDrawer', false); } });
  }

  /* ---------- boot ---------- */
  fetch(DATA_URL).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
    cfg = d;
    document.title = cfg.site.name + ' – ' + cfg.site.tagline + ' em ' + cfg.site.location;
    $('#app').innerHTML = header() + '<main>' + hero() + benefits() + categories() + recommended() + combo() + offers() + brands() + favorites() + bigBanner() + access() + insta() + '</main>' + footer();
    initSlider(); initCarousels(); bind(); renderCart();
  }).catch(function (err) {
    $('#app').innerHTML = '<div class="err"><b>Não foi possível carregar <code>' + DATA_URL + '</code>.</b><br><br>Abra o site por um servidor local, por exemplo:<br><code>python3 -m http.server 8000</code><br>e acesse <code>http://localhost:8000</code>.<br><small>' + esc(err.message) + '</small></div>';
  });
})();
