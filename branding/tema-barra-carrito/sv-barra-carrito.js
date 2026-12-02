/* Saint Venik · barra del carrito: 3x2 + envío gratis (versión simple, 2-dic). La arma
 * snippets/sv-barra-carrito.liquid (umbral, textos, estilo, color y estado inicial en data-*); aquí se
 * dibuja y se repinta cada vez que cambia el carrito (eventos del tema Impulse: cart:updated,
 * cart:build, ajaxProduct:added, cart:open). Con el carrito vacío invita a empezar el 3x2.
 * Movimiento, a propósito poco: la barra avanza, las metas pasan a negro y las frases se funden;
 * el monto que falta cuenta hasta el valor nuevo. Nada late ni parpadea.
 * Detalle en docs/tema.md «Barra del carrito: 3x2 + envío gratis». */
(function () {
  var el = document.getElementById('sv-bcar');
  if (!el || el.dataset.listo) return;
  el.dataset.listo = '1';
  var T = {};
  try { T = JSON.parse(el.dataset.t || '{}'); } catch (e) {}
  var umbral = Number(el.dataset.umbral) || 0;
  var quieto = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* El 3x2 se llama distinto en cada tienda (.cl «LLEVA 3 PAGA 2», .com «3POR2»). */
  var RE3 = /3\s*(x|por|for)\s*2|lleva\s*3|paga\s*2|buy\s*3|pay\s*(for\s*)?2|2\s*\+\s*1|b2g1/i;

  /* Para mirar otro estilo o color sin cambiar el panel: ?sv-estilo=linea / ?sv-color=rojo (queda en la pestaña). */
  function pedido(clave, validos) {
    try {
      var m = new RegExp('[?&]' + clave + '=([a-z]+)').exec(location.search);
      if (m && validos.indexOf(m[1]) > -1) sessionStorage.setItem(clave, m[1]);
      var g = sessionStorage.getItem(clave);
      return validos.indexOf(g) > -1 ? g : null;
    } catch (e) { return null; }
  }
  var estilo = pedido('sv-estilo', ['tarjeta', 'linea', 'banda', 'pasos']) || el.dataset.estilo || 'tarjeta';
  var color = pedido('sv-color', ['negro', 'rojo']);
  /* El color propio (#rrggbb) va en style; si se pide negro o rojo por enlace, se quita. */
  if (color) { el.dataset.color = color; el.style.removeProperty('--sv-am'); }
  var raiz = el.querySelector('[data-v="' + estilo + '"]') || el.querySelector('.sv-bcar__v');
  Array.prototype.forEach.call(el.querySelectorAll('.sv-bcar__v'), function (v) { if (v !== raiz) v.remove(); });
  raiz.classList.add('is-act');
  estilo = raiz.getAttribute('data-v');
  function q(s) { return raiz.querySelector(s); }
  function marca(s, clase, si) { var n = q(s); if (n) n.classList.toggle(clase, si); }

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

  /* El monto que falta cuenta hasta el nuevo valor en vez de saltar. */
  function contar(s, desde, hasta) {
    if (quieto || desde == null || desde === hasta) { s.textContent = dinero(hasta); return; }
    var yo = s._yo = (s._yo || 0) + 1, t0 = performance.now(), dur = 600;
    (function paso(t) {
      if (s._yo !== yo) return;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      s.textContent = dinero(Math.round(desde + (hasta - desde) * e));
      if (p < 1) requestAnimationFrame(paso);
    })(t0);
  }
  /* Cambio de frase: se funde en 150 ms; {m} es el monto que falta. Si el carrito cambia otra vez
   * durante el fundido, al terminar se pone la frase y el monto más nuevos (nodo._t y nodo._f). */
  function escribir(nodo, html, falta) {
    if (!nodo) return;
    nodo._f = falta;
    var poner = function () {
      nodo._p = 0;
      nodo.innerHTML = nodo._t.split('{m}').join('<span class="sv-bcar__m"></span>');
      var s = nodo.querySelector('.sv-bcar__m');
      if (s) contar(s, nodo._m, nodo._f);
      nodo._m = s ? nodo._f : null;
    };
    if (html === nodo._t) {
      if (nodo._p) return;
      var s = nodo.querySelector('.sv-bcar__m');
      if (s) { contar(s, nodo._m, falta); nodo._m = falta; }
      return;
    }
    var primera = nodo._t == null;
    nodo._t = html;
    if (primera || quieto) { poner(); return; }
    if (nodo._p) return;
    nodo._p = 1;
    nodo.classList.add('is-sale');
    setTimeout(function () { poner(); nodo.classList.remove('is-sale'); }, 150);
  }

  function mensaje(n, listo3, listoE, u) {
    if (!n) return txt('v', { u: u });
    var f3 = listo3 ? 0 : Math.max(1, 3 - n);
    if (!listoE) {
      if (listo3) return txt('e');
      if (n >= 3) return txt('e0');
      return f3 === 1 ? txt('a1') : txt('a', { n: f3 });
    }
    if (listo3) return n % 3 === 2 ? txt('otra') : txt('ok');
    if (n >= 3) return txt('eok0');
    return f3 === 1 ? txt('eok') : txt('eok2', { n: f3 });
  }

  function pintar(c) {
    var n = c.n, total = c.t;
    var meta = Math.ceil(umbral * tasa());
    var listo3 = !!c.d;
    var listoE = n > 0 && meta > 0 && total >= meta;
    var falta = Math.max(0, meta - total);
    var u = dinero(meta);
    var p3 = listo3 ? 1 : Math.min(n, 2) / 3;
    var pE = meta > 0 ? Math.min(1, total / meta) : 0;
    /* La meta siguiente queda marcada en negro (sin halo); la lograda, negra con check. */
    var foco = !listo3 ? 0 : (!listoE ? 1 : -1);
    marca('[data-h="3"]', 'is-sig', foco === 0);
    marca('[data-h="e"]', 'is-sig', foco === 1);
    marca('[data-h="3"]', 'is-ok', listo3);
    marca('[data-h="e"]', 'is-ok', listoE);
    marca('[data-l="3"]', 'is-ok', listo3);
    marca('[data-l="e"]', 'is-ok', listoE);

    if (estilo === 'pasos') {
      var llenos = listo3 ? 3 : Math.min(n, 2), f3 = Math.max(1, 3 - n);
      Array.prototype.forEach.call(raiz.querySelectorAll('.sv-bcar__seg i'), function (x, k) { x.classList.toggle('is-on', k < llenos); });
      q('.sv-bcar__bar i').style.width = pE * 100 + '%';
      marca('[data-p="3"]', 'is-ok', listo3);
      marca('[data-p="e"]', 'is-ok', listoE);
      escribir(q('[data-p="3"] .sv-bcar__est'), !n ? txt('pv3') : listo3 ? txt('pok') : (f3 === 1 ? txt('pa1') : txt('pa', { n: f3 })), 0);
      escribir(q('[data-p="e"] .sv-bcar__est'), !n ? txt('pve', { u: u }) : listoE ? txt('pok') : txt('pf'), falta);
      return;
    }
    if (estilo === 'tarjeta') {
      var t = raiz.querySelectorAll('.sv-bcar__tramo i');
      t[0].style.width = p3 * 100 + '%';
      t[1].style.width = pE * 100 + '%';
      /* El envío avanza en gris mientras el 3x2 no esté listo: así se lee de izquierda a derecha. */
      t[1].classList.toggle('is-suave', !listo3 && !listoE);
    } else {
      q('.sv-bcar__lin i').style.width = (!listo3 ? p3 * 50 : 50 + pE * 50) + '%';
    }
    escribir(q('.sv-bcar__msg'), mensaje(n, listo3, listoE, u), falta);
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
