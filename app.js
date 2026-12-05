// Socias & Sabuesos
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* cabecera con fondo al bajar */
  const cab = $('#cabecera');
  const alBajar = () => cab.classList.toggle('con-fondo', scrollY > 24);
  addEventListener('scroll', alBajar, { passive: true }); alBajar();

  /* entrada del hero */
  const hero = $('.hero');
  const arrancar = () => requestAnimationFrame(() => hero.classList.add('listo'));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(arrancar); else arrancar();
  setTimeout(arrancar, 900);

  /* ---------- la mesa giratoria ---------- */
  const mesa = $('#mesa'), perros = $$('.perro', mesa), cont = $('#mesa-cont');
  const bPausa = $('#mesa-pausa');
  let i = 0, auto = !quieto, reloj = null;
  const total = perros.length;
  const pintar = (nuevo, dir) => {
    if (nuevo === i) return;
    perros[i].classList.remove('activo');
    perros[nuevo].classList.add('activo');
    i = nuevo;
    cont.textContent = `${i + 1} / ${total}`;
    perros.forEach((p, k) => p.setAttribute('aria-hidden', k === i ? 'false' : 'true'));
  };
  const sig = () => pintar((i + 1) % total, 1);
  const ant = () => pintar((i - 1 + total) % total, -1);
  const programar = () => { clearInterval(reloj); if (auto) reloj = setInterval(sig, 4200); };
  const ponerAuto = v => {
    auto = v; programar();
    bPausa.setAttribute('aria-label', v ? 'Pausar el cambio automático' : 'Reanudar el cambio automático');
    bPausa.querySelector('use').setAttribute('href', v ? '#i-pausa' : '#i-play');
  };
  $('#mesa-sig').addEventListener('click', () => { sig(); programar(); });
  $('#mesa-ant').addEventListener('click', () => { ant(); programar(); });
  bPausa.addEventListener('click', () => ponerAuto(!auto));
  mesa.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { sig(); programar(); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { ant(); programar(); e.preventDefault(); }
  });
  mesa.addEventListener('focusin', () => clearInterval(reloj));
  mesa.addEventListener('focusout', programar);
  // arrastrar
  let x0 = null, y0 = null, arr = false;
  mesa.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    x0 = e.clientX; y0 = e.clientY; arr = false;
  });
  mesa.addEventListener('pointermove', e => {
    if (x0 === null) return;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    if (!arr && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) arr = true;
  });
  const soltar = e => {
    if (x0 === null) return;
    const dx = e.clientX - x0;
    if (arr && Math.abs(dx) > 40) { dx < 0 ? sig() : ant(); programar(); }
    x0 = null; arr = false;
  };
  mesa.addEventListener('pointerup', soltar);
  mesa.addEventListener('pointercancel', soltar);
  mesa.addEventListener('pointerleave', soltar);
  // solo gira cuando se ve
  new IntersectionObserver(([en]) => { if (en.isIntersecting) programar(); else clearInterval(reloj); }, { threshold: .3 }).observe(mesa);
  perros.forEach((p, k) => p.setAttribute('aria-hidden', k === 0 ? 'false' : 'true'));
  cont.textContent = `1 / ${total}`;
  if (quieto) ponerAuto(false);

  /* precarga de los perros siguientes */
  addEventListener('load', () => $$('.perro img[loading="lazy"]').forEach(im => { const n = new Image(); n.src = im.currentSrc || im.src; }));

  const activar = () => {};


  /* ---------- desplegable de razas (combobox propio): al abrir se ven todas; escribir filtra ---------- */
  const RAZAS_LISTA = $$('#razas option').map(o => o.value || o.textContent);
  const sinTildes = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  let nCombo = 0;
  const combo = (input, { otra = false } = {}) => {
    const id = 'combo-' + (++nCombo);
    input.removeAttribute('list');
    const caja = document.createElement('div'); caja.className = 'combo';
    input.replaceWith(caja); caja.append(input);
    const flecha = document.createElement('button');
    flecha.type = 'button'; flecha.className = 'combo__flecha'; flecha.tabIndex = -1;
    flecha.setAttribute('aria-label', 'Ver todas las razas');
    flecha.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="m6 9.5 6 6 6-6"/></svg>';
    const lista = document.createElement('ul');
    lista.className = 'combo__lista'; lista.id = id; lista.setAttribute('role', 'listbox'); lista.hidden = true;
    caja.append(flecha, lista);
    Object.entries({ role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'false', 'aria-controls': id }).forEach(([k, v]) => input.setAttribute(k, v));
    let filtro = '', activo = -1, opciones = [];
    const OTRA = '__otra';
    const pintar = () => {
      const f = sinTildes(filtro.trim()), actual = sinTildes(input.value.trim());
      opciones = RAZAS_LISTA.filter(r => !f || sinTildes(r).includes(f));
      if (otra) opciones.push(OTRA);
      lista.innerHTML = '';
      opciones.forEach((r, k) => {
        const li = document.createElement('li');
        li.id = `${id}-${k}`; li.setAttribute('role', 'option');
        const elegida = r !== OTRA && sinTildes(r) === actual;
        li.setAttribute('aria-selected', elegida ? 'true' : 'false');
        if (r === OTRA) { li.className = 'combo__otra'; li.textContent = 'Otra raza o mezcla: escríbela'; }
        else li.textContent = r;
        li.addEventListener('pointerdown', e => e.preventDefault());
        li.addEventListener('click', () => elegir(k));
        lista.append(li);
      });
      if (!opciones.length || (otra && opciones.length === 1 && f)) {
        const li = document.createElement('li'); li.className = 'combo__nada'; li.setAttribute('role', 'presentation');
        li.textContent = filtro.trim() ? `«${filtro.trim()}» vale tal cual` : 'Escribe su raza';
        lista.prepend(li);
      }
      const k = opciones.findIndex(r => r !== OTRA && sinTildes(r) === actual);
      marcar(k >= 0 && !f ? k : -1, true);
    };
    const marcar = (k, centrar) => {
      activo = k;
      $$('[role="option"]', lista).forEach((li, j) => li.classList.toggle('activa', j === k));
      if (k >= 0) {
        input.setAttribute('aria-activedescendant', `${id}-${k}`);
        const li = $(`#${id}-${k}`, lista);
        if (li) li.scrollIntoView({ block: centrar ? 'center' : 'nearest' });
      } else input.removeAttribute('aria-activedescendant');
    };
    const abrir = () => { if (!lista.hidden) return; filtro = ''; lista.hidden = false; input.setAttribute('aria-expanded', 'true'); caja.classList.add('abierto'); pintar(); };
    const cerrar = () => { lista.hidden = true; input.setAttribute('aria-expanded', 'false'); caja.classList.remove('abierto'); input.removeAttribute('aria-activedescendant'); filtro = ''; };
    const avisar = () => { input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true })); };
    const elegir = k => {
      const r = opciones[k];
      if (r === OTRA) { input.value = ''; cerrar(); avisar(); input.focus(); input.placeholder = 'Escribe su raza o su mezcla'; return; }
      input.value = r; cerrar(); avisar(); input.focus();
    };
    input.addEventListener('click', () => lista.hidden ? abrir() : null);
    input.addEventListener('focus', () => { if (matchMedia('(hover: none)').matches) abrir(); });
    flecha.addEventListener('pointerdown', e => e.preventDefault());
    flecha.addEventListener('click', () => { if (lista.hidden) { abrir(); input.focus(); } else cerrar(); });
    input.addEventListener('input', e => {
      if (!e.isTrusted) return;
      if (lista.hidden) { lista.hidden = false; input.setAttribute('aria-expanded', 'true'); caja.classList.add('abierto'); }
      filtro = input.value; pintar();
    });
    input.addEventListener('keydown', e => {
      const n = opciones.length;
      if (e.key === 'ArrowDown') { e.preventDefault(); if (lista.hidden) abrir(); else marcar(Math.min(n - 1, activo + 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (lista.hidden) abrir(); else marcar(Math.max(0, activo - 1)); }
      else if (e.key === 'Home' && !lista.hidden) { e.preventDefault(); marcar(0); }
      else if (e.key === 'End' && !lista.hidden) { e.preventDefault(); marcar(n - 1); }
      else if (e.key === 'Enter' && !lista.hidden) { e.preventDefault(); if (activo >= 0) elegir(activo); else cerrar(); }
      else if (e.key === 'Escape' && !lista.hidden) { e.preventDefault(); e.stopPropagation(); cerrar(); }
      else if (e.key === 'Tab') cerrar();
    });
    input.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== input) cerrar(); }, 120));
  };
  $$('input[list="razas"]').forEach(inp => combo(inp, { otra: inp.id === 'c-raza' }));

  /* ---------- prepara tu cita ---------- */
  const form = $('#form-cita'), burbuja = $('#burbuja'), wa = $('#enviar-wa');
  const val = n => (form.elements[n] && form.elements[n].value || '').trim();
  const marcados = n => $$(`input[name="${n}"]:checked`, form).map(x => x.value);
  const unir = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' o ' + a.at(-1);
  const radio = n => ($(`input[name="${n}"]:checked`, form) || {}).value || '';
  const unirY = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a.at(-1);
  // lo que pone «¿Qué perro tienes?» en la cita: el pelo solo viaja si el campo Raza sigue diciendo esa raza (razaDe),
  // y el servicio sugerido (servAuto) se cambia solo si el cliente no ha elegido servicio él mismo
  let razaPelo = '', razaDe = null, servAuto = null;
  const componer = () => {
    const nombre = val('nombre'), raza = val('raza'), notas = val('notas');
    const tam = radio('tamano'), servs = marcados('servicio'), pelo = radio('pelo');
    let t = `¡Hola, Miriam! Quería cita para ${nombre || 'mi perro'}`;
    if (raza && tam) t += `, un ${raza.toLowerCase()} ${tam.replace(', de', ' (de')})`;
    else if (raza) t += `, un ${raza.toLowerCase()}`;
    else if (tam) t += `, ${tam.replace(', de', ' (de')})`;
    t += '.';
    if (razaPelo && raza === (razaDe || '')) t += `\nTiene ${razaPelo.charAt(0).toLowerCase() + razaPelo.slice(1)}.`;
    if (servs.length) t += `\n${servs.length > 1 ? 'Servicios' : 'Servicio'}: ${unirY(servs).toLowerCase()}.`;
    if (pelo) t += `\n${pelo === 'sin nudos' ? 'Viene sin nudos' : 'Ahora tiene el pelo ' + pelo}.`;
    const dias = marcados('cuando').map(d => 'el ' + d), fr = marcados('franja');
    if (dias.length || fr.length) t += `\nMe viene mejor ${[unir(dias), unir(fr)].filter(Boolean).join(' ')}.`;
    if (notas) t += `\nAdemás: ${notas.charAt(0).toLowerCase() + notas.slice(1).replace(/[.\s]+$/, '')}.`;
    t += `\n¿Qué día tienes y cuánto sería? ¡Gracias!`;
    return t;
  };
  // el mensaje se escribe solo mientras eliges; si lo cambias a mano, se respeta y se ofrece rehacerlo
  const rehacer = $('#rehacer'), copiar = $('#copiar');
  let editado = false, escrito = '';
  const ajustar = () => { if (!CSS.supports('field-sizing', 'content')) { burbuja.style.height = 'auto'; burbuja.style.height = burbuja.scrollHeight + 'px'; } };
  const enlazar = () => {
    wa.href = 'https://wa.me/34647658405?text=' + encodeURIComponent(burbuja.value.trim());
    $$('a[data-wa-mensaje]').forEach(a => { a.href = wa.href; });
    const rt = $('#resumen-txt'); if (rt) rt.textContent = burbuja.value.replace(/^¡Hola, Miriam!\s*/, '').replace(/\s*\n\s*/g, ' · ');
  };
  const refrescar = () => {
    const t = componer();
    if (!editado) { burbuja.value = t; ajustar(); }
    else if (t !== escrito) rehacer.hidden = false;
    escrito = t; enlazar();
  };
  burbuja.addEventListener('input', () => {
    editado = burbuja.value !== escrito; if (!editado) rehacer.hidden = true;
    ajustar(); enlazar();
  });
  rehacer.addEventListener('click', () => {
    editado = false; rehacer.hidden = true; burbuja.value = escrito; ajustar(); enlazar(); burbuja.focus();
  });
  let relojCopia = null;
  copiar.addEventListener('click', async () => {
    const t = burbuja.value.trim();
    try { await navigator.clipboard.writeText(t); }
    catch (e) { burbuja.select(); document.execCommand('copy'); burbuja.setSelectionRange(0, 0); }
    copiar.classList.add('hecho'); copiar.setAttribute('aria-label', 'Mensaje copiado'); copiar.title = 'Copiado';
    clearTimeout(relojCopia);
    relojCopia = setTimeout(() => { copiar.classList.remove('hecho'); copiar.setAttribute('aria-label', 'Copiar el mensaje'); copiar.title = 'Copiar'; }, 1800);
  });
  // el botón de la ficha de raza abre WhatsApp directamente, con el mensaje ya escrito
  const razaCita = $('#raza-cita');
  form.addEventListener('input', refrescar);
  form.addEventListener('change', refrescar);
  wa.addEventListener('click', e => {
    const n = $('#c-nombre'), err = $('#e-nombre');
    if (!n.value.trim()) {
      e.preventDefault(); n.setAttribute('aria-invalid', 'true'); err.hidden = false; n.focus();
    } else { n.removeAttribute('aria-invalid'); err.hidden = true; }
  });
  $('#c-nombre').addEventListener('input', e => { if (e.target.value.trim()) { e.target.removeAttribute('aria-invalid'); $('#e-nombre').hidden = true; } });
  // los botones de cada servicio rellenan el formulario
  const casilla = v => $(`input[name="servicio"][value="${v}"]`, form);
  // sugerencia de la raza: solo si el cliente no ha elegido servicio; cambia la sugerencia anterior y nada más
  const sugerirServicio = v => {
    const propios = marcados('servicio').filter(x => x !== servAuto);
    if (propios.length) { servAuto = null; refrescar(); return; }
    if (servAuto && casilla(servAuto)) casilla(servAuto).checked = false;
    servAuto = v || null;
    if (v && casilla(v)) casilla(v).checked = true;
    refrescar();
  };
  $$('input[name="servicio"]', form).forEach(x => x.addEventListener('change', e => { if (e.isTrusted) servAuto = null; }));
  // «Pedir baño», «Pedir deslanado»…: lo añade a lo elegido (no quita otros)
  const marcarServicio = v => { const r = casilla(v); if (r) { r.checked = true; if (servAuto === v) servAuto = null; refrescar(); } };
  $$('[data-servicio]').forEach(b => b.addEventListener('click', () => marcarServicio(b.dataset.servicio)));
  refrescar();

  /* en móvil el formulario va antes que el mensaje: al pedir cita desde una raza o un servicio,
     se centra el mensaje verde de WhatsApp entre la cabecera fija y la barra inferior */
  const apilado = matchMedia('(max-width:960px)');
  const centrarMensaje = () => {
    const m = $('.mensaje'), r = m.getBoundingClientRect();
    const barra = $('.barra-movil'), rb = barra && getComputedStyle(barra).display !== 'none' ? barra.getBoundingClientRect() : null;
    const arriba = cab.getBoundingClientRect().bottom, abajo = rb ? rb.top : innerHeight;
    const hueco = abajo - arriba;
    const margen = r.height > hueco - 24 ? 12 : (hueco - r.height) / 2;
    scrollTo({ top: scrollY + r.top - arriba - margen, behavior: quieto ? 'auto' : 'smooth' });
  };
  const irAlMensaje = e => {
    if (!apilado.matches) return;
    e.preventDefault();
    centrarMensaje();
    wa.focus({ preventScroll: true });
  };
  // un toque: el enlace abre WhatsApp (no se cancela) y, por detrás, la página queda en el mensaje
  // «Pedir cita» de la ficha: pone esa raza en la cita y lleva al formulario (el envío es siempre el mismo botón)
  razaCita.addEventListener('click', e => {
    e.preventDefault();
    if (razaVista && razaVista !== razaAplicada) aplicarRaza(razaVista);   // la que se ve, aunque la pusiera la rotación
    pararRazas();
    $('#cita').scrollIntoView({ behavior: quieto ? 'auto' : 'smooth' });
    const n = $('#c-nombre'); setTimeout(() => n.focus({ preventScroll: true }), quieto ? 0 : 500);
  });
  $$('[data-servicio]').forEach(b => b.addEventListener('click', irAlMensaje));
  $$('.serv').forEach(a => a.addEventListener('click', e => {
    if (e.target.closest('a,button') || getSelection().toString()) return;
    a.querySelector('[data-servicio]').click();
  }));

  /* ---------- ¿qué perro tienes? ---------- */
  const RAZAS = {
    caniche:   { n: 'Caniche', pelo: 'Pelo rizado', tab: 'rizado', serv: 'Baño y corte', foto: 'img/mesa/caniche-albaricoque.webp', recorte: true, t: 'El pelo rizado no se cae: crece sin parar y hay que cortarlo. A tijera, a máquina o con el estilo osito del caniche de la mesa.' },
    agua:      { n: 'Perro de agua español', pelo: 'Rizo cerrado con subpelo', tab: 'rizado', serv: 'Baño y corte', foto: 'img/fotos/descanso-800.webp', t: 'Se enreda rápido y los nudos se pegan a la piel. Por aquí pasan unos cuantos y, como dice Marisa, «siempre sale guapetón».' },
    schnauzer: { n: 'Schnauzer', pelo: 'Pelo duro', tab: 'duro', serv: 'Baño y corte', foto: 'img/fotos/llegada-800.webp', t: 'Barba, cejas y faldas a tijera; el cuerpo a máquina o con stripping, que conserva la textura y el color.' },
    westie:    { n: 'Westie', pelo: 'Pelo duro', tab: 'duro', serv: 'Baño y corte', foto: 'img/mesa/westie.webp', recorte: true, t: 'La cabeza redonda de crisantemo se hace a tijera, con paciencia. Es una de las razas que más pasan por nuestra mesa.' },
    yorkshire: { n: 'Yorkshire', pelo: 'Pelo largo y fino', tab: 'largo', serv: 'Baño y corte', foto: 'img/mesa/yorkshire.webp', recorte: true, t: 'Largo y sedoso pide cepillo a diario. Si no hay tiempo, un corte de cachorro es más cómodo para todos.' },
    maltes:    { n: 'Maltés o bichón', pelo: 'Pelo largo o rizado blanco', tab: 'largo', serv: 'Baño y corte', foto: 'img/orla/noa-2023.webp', t: 'El blanco se mancha bajo los ojos: la limpieza de ojos va siempre incluida.' },
    pomerania: { n: 'Pomerania', pelo: 'Doble capa', tab: 'doble', serv: 'Deslanado', foto: 'img/fotos/deslanado-800.webp', t: 'No se rapa: la doble capa le protege del frío y del calor. Lo que necesita es un buen deslanado en la muda.' },
    teckel:    { n: 'Teckel de pelo duro', pelo: 'Pelo duro', tab: 'duro', serv: 'Baño y corte', foto: 'img/fotos/stripping-800.webp', t: 'Stripping a mano: se arranca el pelo muerto para que el nuevo salga duro y con su color.' },
    bulldog:   { n: 'Bulldog francés', pelo: 'Pelo corto', tab: 'corto', serv: 'Baño', foto: 'img/mesa/bulldog-frances.webp', recorte: true, t: 'Baño con el champú adecuado para su piel, limpieza de pliegues, oídos y uñas.' },
    shihtzu:   { n: 'Shih tzu', pelo: 'Pelo largo y fino', tab: 'largo', serv: 'Baño y corte', foto: 'img/orla/tati-2022.webp', t: 'Pelo que crece sin parar y se enreda en las orejas y las patas. Corte de cachorro o pelo largo, como lo quieras llevar.' },
    cocker:    { n: 'Cocker', pelo: 'Pelo sedoso con flecos', tab: 'largo', serv: 'Baño y corte', foto: 'img/fotos/bichos-raros-640.webp', t: 'Orejas y flecos de las patas se enredan pronto; la limpieza de oídos, que va incluida, es especialmente importante en esta raza.' },
    golden:    { n: 'Golden o labrador', pelo: 'Doble capa', tab: 'doble', serv: 'Deslanado', foto: 'img/orla/rita-y-su-primer-banito-2023.webp', t: 'Sueltan mucho en la muda. Un baño con deslanado deja menos pelo por casa y un perro más fresco.' },
    nordico:   { n: 'Husky, shiba o pastor', pelo: 'Doble capa', tab: 'doble', serv: 'Deslanado', foto: 'img/orla/magno-2020.webp', t: 'No se rapan: la doble capa les aísla del frío y del calor. Lo suyo es un buen deslanado en primavera y en otoño.' },
    chihuahua: { n: 'Chihuahua', pelo: 'Pelo corto o largo', tab: 'corto', serv: 'Baño', foto: 'img/orla/geko-2022.webp', t: 'Pequeño y friolero: baño rápido, secado suave en cabina y uñas al día.' },
    mestizo:   { n: 'Mestizo', pelo: 'Cada uno es un mundo', tab: null, serv: '', foto: 'img/orla/lola-2024.webp', t: 'Depende de su pelo. Cuéntale cómo lo tiene en la cita y te dirá qué le conviene.' },
  };
  const PELOS = {
    rizado: { pelo: 'Pelo rizado', serv: 'Baño y corte', t: 'El rizo no se cae y se enreda: necesita corte y cepillado frecuente.' },
    duro:   { pelo: 'Pelo duro', serv: 'Baño y corte', t: 'Se arregla a tijera y a máquina o con stripping, que conserva la textura y el color.' },
    largo:  { pelo: 'Pelo largo y fino', serv: 'Baño y corte', t: 'Pide cepillo a diario; si no hay tiempo, un corte cómodo es más amable que los nudos.' },
    doble:  { pelo: 'Doble capa', serv: 'Deslanado', t: 'No se rapa: lo que necesita es retirar el subpelo muerto en la muda.' },
    corto:  { pelo: 'Pelo corto', serv: 'Baño', t: 'Baño con el champú adecuado para su piel, oídos y uñas.' },
  };
  /* el momento: la mesa no se mueve y el perro se transforma encima (capas recortadas de la misma serie) */
  const perrosMesa = $('#raza-perros');
  let turno = 0;
  const ponerPerro = (raza, alt) => {
    const t = ++turno;
    const salir = () => $$('.raza__perro:not(.sale)', perrosMesa).forEach(v => {
      v.classList.add('sale'); v.alt = '';
      v.addEventListener('animationend', () => v.remove(), { once: true });
      setTimeout(() => v.remove(), 900);
    });
    if (!raza) { salir(); return; }
    const im = new Image();
    im.className = 'raza__perro'; im.width = 840; im.height = 651; im.alt = alt;
    im.src = `img/razas/capas/${raza}.webp?v=c2`;
    (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => {
      if (t !== turno) return;
      salir(); perrosMesa.append(im);
    });
  };
  const otro = $('#raza-otro');
  const fichaOtra = () => {
    const nombre = $('#otra-raza').value.trim(), p = ($('input[name="otro-pelo"]:checked') || {}).value;
    const campoRaza = $('#c-raza');
    if (nombre) { campoRaza.value = nombre; razaDe = nombre; }
    else if (razaDe !== null && campoRaza.value === razaDe) { campoRaza.value = ''; razaDe = ''; }
    if (!p) {
      ponerPerro(null);
      pintarOtro(nombre);
      $('#raza-pelo').textContent = nombre || 'Tu perro';
      $('#raza-texto').textContent = 'Cada pelo pide su cuidado: dinos cómo es el suyo y te decimos qué le conviene.';
      razaPelo = '';
      $$('.serv').forEach(a => a.classList.toggle('recomendado', false)); sugerirServicio(null);
      ficha.hidden = false; refrescar(); return;
    }
    const d = PELOS[p];
    ponerPerro(null);
    pintarOtro(nombre);
    $('#raza-pelo').textContent = `${nombre || 'Tu perro'}: ${d.pelo.toLowerCase()}`;
    $('#raza-texto').textContent = d.t;
    ficha.hidden = false;
    $$('.serv').forEach(a => a.classList.toggle('recomendado', a.dataset.serv === d.serv));
    razaPelo = d.pelo;
    sugerirServicio(d.serv);
  };
  let fotoPropia = null;
  const pintarOtro = nombre => {
    $('#raza-mascota').hidden = !!fotoPropia;
    $('#raza-polaroid').hidden = !fotoPropia;
    $('#raza-pol-nombre').textContent = val('nombre') || nombre || 'Tu perro';
  };
  $('#foto-perro').addEventListener('change', e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    if (fotoPropia) URL.revokeObjectURL(fotoPropia);
    fotoPropia = URL.createObjectURL(f);
    $('#raza-subida').src = fotoPropia;
    fichaOtra();
  });
  $('#c-nombre').addEventListener('input', () => { if (!otro.hidden) $('#raza-pol-nombre').textContent = val('nombre') || $('#otra-raza').value.trim() || 'Tu perro'; });
  $('#otra-raza').addEventListener('input', fichaOtra);
  $$('input[name="otro-pelo"]').forEach(r => r.addEventListener('change', fichaOtra));
  const ficha = $('#raza-ficha'), chipsRaza = $$('#raza-chips button');
  // precarga y decodifica las 15 capas antes de que la sección llegue a pantalla: el cambio nunca espera a la red
  const capasListas = [];
  new IntersectionObserver((es, o) => {
    if (!es[0].isIntersecting) return;
    chipsRaza.forEach(b => { if (b.dataset.raza === 'otra') return; const im = new Image(); im.src = `img/razas/capas/${b.dataset.raza}.webp?v=c2`; capasListas.push(im.decode ? im.decode().catch(() => {}) : null); });
    o.disconnect();
  }, { rootMargin: '900px 0px' }).observe($('#raza-chips'));
  // mostrar = solo la ficha (la usa también la rotación); aplicar = rellena la cita (solo cuando alguien elige)
  // los textos de la ficha cambian con un fundido corto (sale 160 ms, entra 240 ms); el último cambio manda
  const textosFicha = [$('#raza-pelo'), $('#raza-texto')];
  let relojTextos = null;
  const cambiarTextos = (pelo, texto, animar) => {
    clearTimeout(relojTextos);
    const poner = () => { textosFicha[0].textContent = pelo; textosFicha[1].textContent = texto; textosFicha.forEach(e => e.classList.remove('fuera')); };
    if (!animar) { poner(); return; }
    textosFicha.forEach(e => e.classList.add('fuera'));
    relojTextos = setTimeout(poner, quieto ? 0 : 160);
  };
  let razaVista = null, razaAplicada = null;
  const mostrarRaza = b => {
    chipsRaza.forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    otro.hidden = true; $('#raza-mascota').hidden = true; $('#raza-polaroid').hidden = true;
    const r = RAZAS[b.dataset.raza];
    ponerPerro(b.dataset.raza, `${r.n} en la mesa rosa`);
    cambiarTextos(`${r.n}: ${r.pelo.toLowerCase()}`, r.t, !ficha.hidden);
    ficha.hidden = false; razaVista = b;
  };
  const aplicarRaza = b => {
    const r = RAZAS[b.dataset.raza];
    $$('.serv').forEach(a => a.classList.toggle('recomendado', !!r.serv && a.dataset.serv === r.serv));
    // grupos («Husky, shiba o pastor», «Golden o labrador») no son una raza: no se escriben en el campo
    const nombreCampo = r.n === 'Maltés o bichón' ? 'Maltés' : / o /.test(r.n) ? '' : r.n;
    $('#c-raza').value = nombreCampo; razaDe = nombreCampo;
    razaPelo = r.tab && !/ o /.test(r.pelo) ? r.pelo : ''; razaAplicada = b;
    sugerirServicio(r.serv);
  };
  chipsRaza.forEach(b => { b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', () => {
    pararRazas();
    if (b.dataset.raza === 'otra') {
      chipsRaza.forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
      otro.hidden = false; ficha.hidden = true; razaVista = null; $('#otra-raza').focus(); fichaOtra(); return;
    }
    ficha.setAttribute('aria-live', 'polite');
    mostrarRaza(b); aplicarRaza(b);
  }); });

  /* rotación: cada 3 s la siguiente raza; se para para siempre al elegir; pausa con ratón, foco, fuera de pantalla o pestaña oculta */
  const cajaRaza = $('.raza'), bPausaRaza = $('#raza-pausa');
  const ciclo = chipsRaza.filter(b => b.dataset.raza !== 'otra');
  // un solo temporizador: el primer cambio a los 2 s de verla y luego cada 2,5 s exactos (≈2 s quieto + 0,44 s de transición)
  const PRIMERO = 2000, CADA = 2500;
  let relojRaza = null, proximo = 0, rotar = !quieto, parada = quieto, encima = false, visible = false;
  const puede = () => rotar && !parada && !encima && visible && !document.hidden;
  const tick = () => {
    relojRaza = null;
    if (!puede()) return;
    const k = ciclo.indexOf(razaVista); mostrarRaza(ciclo[(k + 1) % ciclo.length]);
    proximo += CADA;
    relojRaza = setTimeout(tick, Math.max(0, proximo - performance.now()));
  };
  const revisar = () => {
    if (!puede()) { clearTimeout(relojRaza); relojRaza = null; return; }
    if (relojRaza) return;                                  // ya en marcha: no se reinicia
    proximo = performance.now() + PRIMERO;
    relojRaza = setTimeout(tick, PRIMERO);
  };
  const pintarPausa = () => {
    bPausaRaza.hidden = parada;
    bPausaRaza.setAttribute('aria-label', rotar ? 'Pausar el cambio automático de raza' : 'Reanudar el cambio automático de raza');
    bPausaRaza.querySelector('use').setAttribute('href', rotar ? '#i-pausa' : '#i-play');
  };
  function pararRazas() { parada = true; revisar(); pintarPausa(); }
  bPausaRaza.addEventListener('click', () => { rotar = !rotar; revisar(); pintarPausa(); });
  cajaRaza.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { encima = true; revisar(); } });
  cajaRaza.addEventListener('pointerleave', () => { encima = false; revisar(); });
  cajaRaza.addEventListener('focusin', e => { if (e.target !== bPausaRaza) pararRazas(); });
  cajaRaza.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && !e.target.closest('#raza-pausa')) pararRazas(); });
  document.addEventListener('visibilitychange', revisar);
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; revisar(); }, { threshold: .35 }).observe($('#raza-ficha'));
  mostrarRaza(ciclo[0]);   // el westie (cliente real, gmaps_46), elegido al cargar; la portada empieza por el caniche
  pintarPausa();

  /* ---------- servicios: foto que sigue al cursor ---------- */
  const flota = $('#serv-flota'), lista = $('#lista-serv');
  if (flota && matchMedia('(hover: hover) and (min-width: 1021px)').matches) {
    $$('.serv', lista).forEach(a => {
      a.addEventListener('pointerenter', () => { flota.src = a.dataset.foto; flota.classList.add('visible'); });
      a.addEventListener('pointerleave', () => flota.classList.remove('visible'));
    });
    lista.addEventListener('pointermove', e => {
      const r = lista.getBoundingClientRect();
      flota.style.transform = `translate(${e.clientX - r.left + 28}px, ${e.clientY - r.top - 140}px)`;
    });
  }

  /* ---------- móvil: mientras se rellena la cita, el mensaje va resumido abajo y la barra de contacto se aparta ---------- */
  {
    const formCita = $('#form-cita'), msg = $('#mensaje-cita'), resumen = $('#resumen'), barra = $('.barra-movil');
    let enForm = false, msgVisto = false;
    const pintar = () => {
      document.body.classList.toggle('rellenando', enForm);
      resumen.classList.toggle('visible', enForm && !msgVisto);
    };
    new IntersectionObserver(([e]) => { enForm = e.isIntersecting; pintar(); }, { rootMargin: '-20% 0px -20% 0px' }).observe(formCita);
    new IntersectionObserver(([e]) => { msgVisto = e.isIntersecting; pintar(); }, { threshold: .35 }).observe(msg);
    resumen.addEventListener('click', e => { e.preventDefault(); centrarMensaje(); });
  }

  /* ---------- menú del móvil ---------- */
  const hoja = $('#hoja-menu'), abrir = $('#abrir-menu'), cerrar = $('#cerrar-menu');
  const menu = v => { hoja.hidden = !v; abrir.setAttribute('aria-expanded', v); document.body.style.overflow = v ? 'hidden' : ''; (v ? cerrar : abrir).focus(); };
  abrir.addEventListener('click', () => menu(true));
  cerrar.addEventListener('click', () => menu(false));
  $$('a', hoja).forEach(a => a.addEventListener('click', () => menu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !hoja.hidden) menu(false); });
  hoja.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const f = $$('a[href],button:not([hidden])', hoja); const pri = f[0], ult = f.at(-1);
    if (e.shiftKey && document.activeElement === pri) { e.preventDefault(); ult.focus(); }
    else if (!e.shiftKey && document.activeElement === ult) { e.preventDefault(); pri.focus(); }
  });

  /* ---------- abierto ahora (hora de Madrid) ---------- */
  try {
    // festivos nacionales y de la Comunidad de Madrid (cerrado): revisar cada año
    const FESTIVOS = new Set(['2026-03-21', '2026-04-02', '2026-04-03', '2026-05-01', '2026-05-02', '2026-06-24', '2026-08-15', '2026-10-12', '2026-11-02', '2026-12-07', '2026-12-08', '2026-12-25', '2027-01-01', '2027-01-06', '2027-03-19', '2027-03-25', '2027-03-26', '2027-05-01', '2027-08-16', '2027-10-12', '2027-11-01', '2027-12-06', '2027-12-08', '2027-12-25']);
    const TRAMOS = [[], [[600, 1080]], [[600, 1080]], [[600, 1080]], [[600, 1080]], [[600, 1080]], []];   // por día de la semana (0 = domingo), en minutos
    const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    const hm = x => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`;
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
    const f0 = Date.UTC(+p.year, +p.month - 1, +p.day), wd = new Date(f0).getUTCDay(), min = +p.hour * 60 + +p.minute;
    const tramos = k => FESTIVOS.has(new Date(f0 + k * 864e5).toISOString().slice(0, 10)) ? [] : TRAMOS[(wd + k) % 7];
    const hoy = tramos(0), ahora = hoy.find(([a, b]) => min >= a && min < b), luego = hoy.find(([a]) => min < a);
    const abierto = !!ahora;
    let txt;
    if (ahora) txt = `Abierto · hasta las ${hm(ahora[1])}`;
    else if (luego) txt = `Cerrado · abre hoy a las ${hm(luego[0])}`;
    else for (let k = 1; k < 15; k++) { const t = tramos(k); if (t.length) { txt = `Cerrado · abre ${k === 1 ? 'mañana' : 'el ' + DIAS[(wd + k) % 7]} a las ${hm(t[0][0])}`; break; } }
    $$('[data-estado]').forEach(est => { est.classList.toggle('abierto', abierto); est.querySelector('span').textContent = txt; });
    const fila = $(`#horario tr[data-dia="${wd}"]`); if (fila) fila.classList.add('hoy');
  } catch (e) {}

})();

/* indicador de desplazamiento: se va en cuanto se baja un poco (y deja de ser enfocable) */
;(() => { const d = document.querySelector('.desliza'); if (!d) return; const ver = () => d.classList.toggle('fuera', scrollY > 40); addEventListener('scroll', ver, { passive: true }); ver(); })();
