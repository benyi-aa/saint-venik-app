/* Saint Venik · barra del carrito: 3x2 + envío gratis. La arma snippets/sv-barra-carrito.liquid
 * (umbral, textos y estado inicial en data-*); aquí se dibuja y se repinta cada vez que cambia el
 * carrito (eventos del tema Impulse: cart:updated, cart:build, ajaxProduct:added, cart:open).
 * Movimiento: el relleno crece, el punto burdeo late en la punta del tramo que toca, la meta
 * siguiente palpita, al desbloquear una meta salta con chispas y el monto que falta cuenta.
 * Detalle en docs/tema.md «Barra del carrito: 3x2 + envío gratis». */
(function () {
  var el = document.getElementById('sv-bcar');
  if (!el || el.dataset.listo) return;
  el.dataset.listo = '1';
  var T = {};
  try { T = JSON.parse(el.dataset.t || '{}'); } catch (e) {}
  var umbral = Number(el.dataset.umbral) || 0;
  var msg = el.querySelector('.sv-bcar__msg');
  var tramos = el.querySelectorAll('.sv-bcar__tramo i');
  var h3 = el.querySelector('[data-h="3"]'), he = el.querySelector('[data-h="e"]');
  var l3 = el.querySelector('[data-l="3"]'), le = el.querySelector('[data-l="e"]');
  /* El 3x2 se llama distinto en cada tienda (.cl «LLEVA 3 PAGA 2», .com «3POR2»). */
  var RE3 = /3\s*(x|por|for)\s*2|lleva\s*3|paga\s*2|buy\s*3|pay\s*(for\s*)?2|2\s*\+\s*1|b2g1/i;
  var quieto = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function dinero(c) {
    try { if (window.theme && theme.Currency && theme.settings) return theme.Currency.formatMoney(c, theme.settings.moneyFormat); } catch (e) {}
    return '$' + Math.round(c / 100).toLocaleString('es-CL');
  }
  function tasa() {
    var r = window.Shopify && Shopify.currency && Number(Shopify.currency.rate);
    return r > 0 ? r : 1;
  }
  function txt(k, v) {
    var s = T[k] || '';
    Object.keys(v || {}).forEach(function (x) { s = s.split('{' + x + '}').join(v[x]); });
    return s;
  }

  /* Chispas burdeo y grises que salen de la meta al desbloquearla. */
  function chispas(h) {
    if (quieto) return;
    for (var i = 0; i < 10; i++) {
      var c = document.createElement('span');
      var a = (Math.PI * 2 * i) / 10 + Math.random() * 0.4, r = 18 + Math.random() * 14;
      c.className = 'sv-bcar__chispa';
      c.style.setProperty('--x', Math.cos(a) * r + 'px');
      c.style.setProperty('--y', Math.sin(a) * r + 'px');
      c.style.setProperty('--c', i % 3 === 2 ? '#b5b5b5' : '#7f1d2d');
      h.appendChild(c);
      setTimeout(function (x) { x.remove(); }.bind(null, c), 900);
    }
  }
  function marcar(h, l, ok, antes) {
    h.classList.toggle('is-ok', ok);
    l.classList.toggle('is-ok', ok);
    if (ok && antes === false) {
      h.classList.remove('is-pop'); void h.offsetWidth; h.classList.add('is-pop');
      chispas(h);
    }
  }

  /* El monto que falta cuenta hasta el nuevo valor en vez de saltar. */
  var montoAntes = null, animando = 0;
  function contar(span, desde, hasta) {
    if (quieto || desde === null || desde === hasta) { span.textContent = dinero(hasta); return; }
    var yo = ++animando, t0 = performance.now(), dur = 650;
    (function paso(t) {
      if (yo !== animando) return;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      span.textContent = dinero(Math.round(desde + (hasta - desde) * e));
      if (p < 1) requestAnimationFrame(paso);
    })(t0);
  }

  var textoAntes = '';
  function escribir(html, falta) {
    var poner = function () {
      msg.innerHTML = html.split('{m}').join('<span class="sv-bcar__m"></span>');
      var s = msg.querySelector('.sv-bcar__m');
      if (s) contar(s, montoAntes, falta);
      montoAntes = s ? falta : null;
    };
    if (html === textoAntes) { var s = msg.querySelector('.sv-bcar__m'); if (s) { contar(s, montoAntes, falta); montoAntes = falta; } return; }
    var primera = !textoAntes;
    textoAntes = html;
    if (primera || quieto) { poner(); return; }
    msg.classList.add('is-sale');
    setTimeout(function () { poner(); msg.classList.remove('is-sale'); }, 180);
  }

  var previo = { t3: null, te: null };
  function pintar(c) {
    var n = c.n, total = c.t;
    if (!n) { el.setAttribute('data-vacia', ''); previo = { t3: null, te: null }; textoAntes = ''; montoAntes = null; return; }
    el.removeAttribute('data-vacia');
    var meta = Math.ceil(umbral * tasa());
    var listo3 = !!c.d;
    var listoE = meta > 0 && total >= meta;
    var falta = Math.max(0, meta - total);

    tramos[0].style.width = (listo3 ? 100 : Math.min(n, 2) / 3 * 100) + '%';
    tramos[1].style.width = (meta > 0 ? Math.min(100, total / meta * 100) : 0) + '%';
    /* El punto burdeo va en la punta del tramo que toca ahora; la meta siguiente palpita. */
    var foco = !listo3 && n < 3 ? 0 : (!listoE ? 1 : -1);
    tramos[0].classList.toggle('is-foco', foco === 0);
    tramos[1].classList.toggle('is-foco', foco === 1);
    /* El envío avanza en gris mientras el 3x2 no esté listo: así la barra se lee de izquierda a derecha. */
    tramos[1].classList.toggle('is-suave', foco === 0 && !listoE);
    h3.classList.toggle('is-sig', foco === 0);
    he.classList.toggle('is-sig', foco === 1);
    marcar(h3, l3, listo3, previo.t3);
    marcar(he, le, listoE, previo.te);
    previo = { t3: listo3, te: listoE };

    var falta3 = listo3 ? 0 : Math.max(1, 3 - n);
    var m;
    if (!listoE) {
      if (listo3) m = txt('e');
      else if (n >= 3) m = txt('e0');
      else m = falta3 === 1 ? txt('a1') : txt('a', { n: falta3, j: falta3 === 1 ? T.j1 : T.jn });
    } else if (listo3) {
      m = n % 3 === 2 ? txt('otra') : txt('ok');
    } else if (n >= 3) {
      m = txt('eok0');
    } else {
      m = falta3 === 1 ? txt('eok') : txt('eok2', { n: falta3 });
    }
    escribir(m, falta);
  }

  function desdeCarrito(cart) {
    var n = 0, d = false;
    (cart.items || []).forEach(function (i) {
      if (i.gift_card) return;
      n += i.quantity;
      (i.line_level_discount_allocations || []).forEach(function (a) {
        var da = a.discount_application || {};
        if (a.amount > 0 && RE3.test(da.title || '')) d = true;
      });
      (i.discounts || []).forEach(function (x) { if (x.amount > 0 && RE3.test(x.title || '')) d = true; });
    });
    return { n: n, t: cart.total_price, d: d };
  }

  var pidiendo = 0;
  function refrescar(cart) {
    if (cart && cart.items) { pintar(desdeCarrito(cart)); return; }
    var yo = ++pidiendo;
    fetch((window.Shopify && Shopify.routes && Shopify.routes.root || '/') + 'cart.js', { credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (c) { if (yo === pidiendo) pintar(desdeCarrito(c)); })
      .catch(function () {});
  }

  /* Estado inicial que trae el HTML; con 3 o más joyas se pide cart.js para saber si el 3x2 se
   * aplicó de verdad (hay joyas que podrían no entrar en la promoción). */
  try {
    var ini = JSON.parse(el.dataset.cart || '{}');
    if (ini.n >= 3) refrescar(); else pintar({ n: ini.n || 0, t: ini.t || 0, d: false });
  } catch (e) { refrescar(); }

  document.addEventListener('cart:updated', function (e) { refrescar(e.detail && e.detail.cart); });
  ['cart:build', 'ajaxProduct:added', 'cart:open'].forEach(function (ev) {
    document.addEventListener(ev, function () { setTimeout(refrescar, 60); });
  });
})();
