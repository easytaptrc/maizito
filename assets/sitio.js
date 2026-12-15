/* ------------------------------------------------------------------
   DATOS DEL NEGOCIO: esto es lo único que hay que editar.
   Horas en formato de 24 h. Si una sucursal tiene dirección exacta,
   se muestra y se usa para el mapa; si no, el mapa busca por nombre.
------------------------------------------------------------------- */
const NEGOCIO = {
  whatsapp: '', // Ejemplo: '5218710000000'. Al llenarlo, el botón de contacto abre WhatsApp.
  zona: 'America/Monterrey',
  sucursales: [
    { nombre: 'Etnias',     abre: 6, cierra: 22 },
    { nombre: 'Senderos',   abre: 7, cierra: 22 },
    { nombre: 'Viñedos II', abre: 7, cierra: 22 },
    { nombre: 'Fresno',     abre: 7, cierra: 22, direccion: 'Blvd. Independencia 3745, local 05' },
    { nombre: 'San Ángel',  abre: 7, cierra: 17 },
    { nombre: 'Santa Fe',   abre: 7, cierra: 17 },
    { nombre: 'Viñedos I',  abre: 7, cierra: 17 },
  ],
};

{
  const $ = (s) => document.querySelector(s);
  const INICIO = 6, FIN = 22; // rango que dibujan las barras de horario

  const horaLocal = () => {
    const p = new Intl.DateTimeFormat('en-US', { timeZone: NEGOCIO.zona, hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
    const n = (t) => Number(p.find((x) => x.type === t).value);
    return n('hour') + n('minute') / 60;
  };
  const doce = (h) => `${h % 12 || 12} ${h < 12 ? 'a.m.' : 'p.m.'}`;
  const pct = (h) => ((h - INICIO) / (FIN - INICIO)) * 100;

  const mapa = (s) => 'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent(`Maizito Tortillería ${s.direccion || s.nombre} Torreón Coahuila`);

  // ---------- Idioma ----------
  // El español vive en el HTML; las traducciones, en idiomas.js.
  let idioma = 'es';
  try { if (localStorage.getItem('maizito-idioma') === 'en') idioma = 'en'; } catch {}
  const L = (es, en) => (idioma === 'en' ? en : es);

  const textos = [];
  const registrar = (es, poner) => {
    const limpio = es.trim().replace(/\s+/g, ' ');
    if (limpio in INGLES) textos.push({ es, en: es.replace(es.trim(), () => INGLES[limpio]), poner });
  };
  const paseo = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (paseo.nextNode()) {
    const n = paseo.currentNode;
    registrar(n.nodeValue, (v) => { n.nodeValue = v; });
  }
  for (const a of ['alt', 'aria-label']) {
    for (const el of document.querySelectorAll(`[${a}]`)) registrar(el.getAttribute(a), (v) => el.setAttribute(a, v));
  }
  registrar(document.title, (v) => { document.title = v; });

  const lista = $('#lista');

  // Se crean una sola vez; después solo se actualiza el estado.
  const filas = NEGOCIO.sucursales.map((s) => {
    const li = document.createElement('li');
    li.innerHTML = `
      <div class="quien"><h3></h3><p></p></div>
      <div class="barra-h"><b style="left:${pct(s.abre)}%;width:${pct(s.cierra) - pct(s.abre)}%"><span></span></b><i></i></div>
      <span class="chapa"></span>
      <a class="ir" target="_blank" rel="noopener"></a>`;
    li.querySelector('h3').textContent = s.nombre;
    li.querySelector('.quien p').textContent = s.direccion || '';
    const a = li.querySelector('a');
    a.href = mapa(s);
    lista.append(li);
    return { s, li, a, rango: li.querySelector('.barra-h span'), chapa: li.querySelector('.chapa'), ahora: li.querySelector('.barra-h i') };
  });

  const actualizar = () => {
    const h = horaLocal();
    const solo = $('#abiertas').checked;
    let n = 0;
    for (const { s, li, a, rango, chapa, ahora } of filas) {
      const abierta = h >= s.abre && h < s.cierra;
      if (abierta) n++;
      const porCerrar = abierta && s.cierra - h <= 1;
      li.classList.toggle('abierta', abierta);
      rango.textContent = `${doce(s.abre)} ${L('a', 'to')} ${doce(s.cierra)}`;
      a.textContent = L('Cómo llegar', 'Directions');
      a.setAttribute('aria-label', L(`Cómo llegar a Maizito ${s.nombre}`, `Directions to Maizito ${s.nombre}`));
      chapa.textContent = porCerrar ? L('Cierra pronto', 'Closing soon') : abierta ? L('Abierta', 'Open') : `${L('Abre', 'Opens')} ${doce(s.abre)}`;
      ahora.hidden = h < INICIO || h > FIN;
      ahora.style.left = `${pct(h)}%`;
      li.hidden = solo && !abierta;
    }
    const total = filas.length;
    const texto = n === 0 ? L('Abrimos desde las 6 a.m.', 'Open from 6 a.m.')
      : n === total ? L(`Las ${total} sucursales están abiertas`, `All ${total} locations are open`)
      : n === 1 ? L('1 sucursal abierta ahora', '1 location open now')
      : L(`${n} sucursales abiertas ahora`, `${n} locations open now`);
    $('#estado span').textContent = texto;
    $('#estado').classList.toggle('si', n > 0);
    $('#resumen').textContent = n ? `${texto}. ${L('La línea marca la hora actual en Torreón.', 'The line marks the current time in Torreón.')}` : L('A esta hora están cerradas. Etnias es la primera en abrir, a las 6 a.m.', 'All locations are closed right now. Etnias opens first, at 6 a.m.');
    $('#vacio').hidden = !(solo && n === 0);
  };
  $('#abiertas').addEventListener('change', actualizar);

  const ponerIdioma = (nuevo) => {
    idioma = nuevo;
    document.documentElement.lang = L('es-MX', 'en');
    for (const t of textos) t.poner(t[idioma]);
    for (const b of document.querySelectorAll('[data-idioma]')) b.setAttribute('aria-pressed', b.dataset.idioma === idioma);
    if (NEGOCIO.whatsapp) {
      const m = $('#mensaje');
      const hola = L('Hola, Maizito. Quiero hacer un pedido.', 'Hi, Maizito. I would like to place an order.');
      m.href = `https://wa.me/${NEGOCIO.whatsapp}?text=${encodeURIComponent(hola)}`;
      m.textContent = L('Escribir por WhatsApp', 'Message us on WhatsApp');
    }
    actualizar();
  };
  const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('.idioma').addEventListener('click', (e) => {
    const b = e.target.closest('[data-idioma]');
    if (!b || b.dataset.idioma === idioma) return;
    ponerIdioma(b.dataset.idioma);
    try { localStorage.setItem('maizito-idioma', idioma); } catch {}
    if (!calma) $('main').animate([{ opacity: 0.15 }, { opacity: 1 }], 350);
  });
  ponerIdioma(idioma);
  setInterval(actualizar, 30000);

  // Menú en móvil
  const boton = $('.abre'), menu = $('#menu');
  const alternar = (si) => {
    menu.classList.toggle('visible', si);
    boton.setAttribute('aria-expanded', si);
    boton.setAttribute('aria-label', si ? L('Cerrar menú', 'Close menu') : L('Abrir menú', 'Open menu'));
  };
  boton.addEventListener('click', () => alternar(!menu.classList.contains('visible')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) alternar(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') alternar(false); });

  // ---------- Animaciones de entrada ----------
  // [selector, tipo, separación en segundos entre hermanos, retraso inicial]
  const ENTRADAS = [
    ['.barra .ancho > *', 'sube', 0.08, 0.1],
    ['.portada .texto > *', 'sube', 0.12, 0.2],
    ['.tortilla', 'crece', 0, 0.25],
    ['.mascota', 'crece', 0, 0.45],
    ['.salsas .cabeza > *, .sucursales .cabeza > *', 'sube', 0.1, 0],
    ['.vaso', 'cuelga', 0.12, 0],
    ['.colgadas h3, .colgadas p', 'sube', 0, 0.3],
    ['.plato', 'izq', 0, 0],
    ['.comanda', 'der', 0, 0.1],
    ['.comanda li', 'sube', 0.1, 0.25],
    ['.desayunos .ancho > div > *', 'sube', 0.1, 0],
    ['.santa', 'sube', 0, 0.15],
    ['figure', 'der', 0, 0.25],
    ['.temporada .ancho > *', 'sube', 0.1, 0],
    ['.papas', 'crece', 0, 0],
    ['.botana h2, .botana li', 'sube', 0.08, 0],
    ['#lista li', 'sube', 0, 0],
    ['.barra-h b', 'barra', 0, 0.2],
    ['.contacto .ancho > *', 'sube', 0.1, 0],
  ];
  const animados = [];
  if (!calma && 'IntersectionObserver' in window) {
    for (const [sel, tipo, paso, inicio] of ENTRADAS) {
      for (const el of document.querySelectorAll(sel)) {
        // Los vasos están cada uno en su tarjeta: el orden lo da la tarjeta.
        const pieza = tipo === 'cuelga' ? el.parentNode : el;
        const orden = [...pieza.parentNode.children].indexOf(pieza);
        el.dataset.a = tipo;
        el.style.setProperty('--d', `${(inicio + orden * paso).toFixed(2)}s`);
        // Al terminar se limpia, para que no se repita ni estorbe a otros efectos.
        el.addEventListener('animationend', function fin(e) {
          if (e.target !== el) return;
          el.classList.remove('ve');
          delete el.dataset.a;
          el.style.removeProperty('--d');
          el.removeEventListener('animationend', fin);
        });
        animados.push(el);
      }
    }
  }
  const empezarEntradas = () => {
    const ojo = new IntersectionObserver((vistos) => {
      for (const v of vistos) {
        if (!v.isIntersecting) continue;
        v.target.classList.add('ve');
        ojo.unobserve(v.target);
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    animados.forEach((el) => ojo.observe(el));
  };

  // ---------- Pantalla de carga ----------
  // Espera la letra y las fotos principales; el resto sigue bajando en segundo plano.
  const raiz = document.documentElement;
  const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const foto = (img) => new Promise((ok) => {
    img.loading = 'eager';
    if (img.complete) return ok();
    img.addEventListener('load', ok, { once: true });
    img.addEventListener('error', ok, { once: true });
  });
  const principales = [...document.querySelectorAll('.logo img, .mascota, .vaso img, .plato')].map(foto);
  principales.push(document.fonts.load('900 1em Montserrat').catch(() => {}));
  let listas = 0;
  for (const p of principales) p.then(() => $('#carga').style.setProperty('--p', ++listas / principales.length));

  Promise.all([espera(1300), Promise.race([Promise.all(principales), espera(5000)])]).then(() => {
    window.maizitoListo = true;
    raiz.classList.replace('carga', 'saliendo');
    for (const img of document.images) img.loading = 'eager';
    setTimeout(() => { if (animados.length) empezarEntradas(); }, calma ? 0 : 350);
    setTimeout(() => { raiz.classList.remove('saliendo'); $('#carga').remove(); }, 800);
  });
}
