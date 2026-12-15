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

  const lista = $('#lista');

  // Se crean una sola vez; después solo se actualiza el estado.
  const filas = NEGOCIO.sucursales.map((s) => {
    const li = document.createElement('li');
    li.innerHTML = `
      <div class="quien"><h3></h3><p></p></div>
      <div class="barra-h"><b style="left:${pct(s.abre)}%;width:${pct(s.cierra) - pct(s.abre)}%"><span>${doce(s.abre)} a ${doce(s.cierra)}</span></b><i></i></div>
      <span class="chapa"></span>
      <a class="ir" target="_blank" rel="noopener">Cómo llegar</a>`;
    li.querySelector('h3').textContent = s.nombre;
    li.querySelector('.quien p').textContent = s.direccion || '';
    const a = li.querySelector('a');
    a.href = mapa(s);
    a.setAttribute('aria-label', `Cómo llegar a Maizito ${s.nombre}`);
    lista.append(li);
    return { s, li, chapa: li.querySelector('.chapa'), ahora: li.querySelector('.barra-h i') };
  });

  const actualizar = () => {
    const h = horaLocal();
    const solo = $('#abiertas').checked;
    let n = 0;
    for (const { s, li, chapa, ahora } of filas) {
      const abierta = h >= s.abre && h < s.cierra;
      if (abierta) n++;
      const porCerrar = abierta && s.cierra - h <= 1;
      li.classList.toggle('abierta', abierta);
      chapa.textContent = porCerrar ? 'Cierra pronto' : abierta ? 'Abierta' : `Abre ${doce(s.abre)}`;
      ahora.hidden = h < INICIO || h > FIN;
      ahora.style.left = `${pct(h)}%`;
      li.hidden = solo && !abierta;
    }
    const total = filas.length;
    const texto = n === 0 ? 'Abrimos desde las 6 a.m.'
      : n === total ? `Las ${total} sucursales están abiertas`
      : n === 1 ? '1 sucursal abierta ahora'
      : `${n} sucursales abiertas ahora`;
    $('#estado span').textContent = texto;
    $('#estado').classList.toggle('si', n > 0);
    $('#resumen').textContent = n ? `${texto}. La línea marca la hora actual en Torreón.` : 'A esta hora están cerradas. Etnias es la primera en abrir, a las 6 a.m.';
    $('#vacio').hidden = !(solo && n === 0);
  };
  $('#abiertas').addEventListener('change', actualizar);
  actualizar();
  setInterval(actualizar, 30000);

  // Menú en móvil
  const boton = $('.abre'), menu = $('#menu');
  const alternar = (si) => {
    menu.classList.toggle('visible', si);
    boton.setAttribute('aria-expanded', si);
    boton.setAttribute('aria-label', si ? 'Cerrar menú' : 'Abrir menú');
  };
  boton.addEventListener('click', () => alternar(!menu.classList.contains('visible')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) alternar(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') alternar(false); });

  if (NEGOCIO.whatsapp) {
    const m = $('#mensaje');
    m.href = `https://wa.me/${NEGOCIO.whatsapp}?text=${encodeURIComponent('Hola, Maizito. Quiero hacer un pedido.')}`;
    m.textContent = 'Escribir por WhatsApp';
  }
}
