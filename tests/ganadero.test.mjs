/** DOM emulation only (jsdom): checks the Repositorio Ganadero logic, not its layout. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

const html = await readFile(new URL('../ganadero/index.html', import.meta.url), 'utf8');
const script = await readFile(new URL('../ganadero/ganadero.js', import.meta.url), 'utf8');

function cargar() {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'https://vetjb.com/ganadero/' });
  // «Menos movimiento»: el carrusel no arranca temporizadores (jsdom no trae matchMedia).
  dom.window.matchMedia = () => ({ matches: true });
  dom.window.eval(script);
  abiertas.push(dom.window);
  return dom.window;
}
const abiertas = [];
test.after(() => abiertas.forEach((w) => w.close()));
const enviar = (w, form) => form.dispatchEvent(new w.Event('submit', { cancelable: true }));

test('la sección es independiente: no carga los estilos ni la navegación del sitio principal', () => {
  assert.doesNotMatch(html, /css\/styles\.css/);
  assert.doesNotMatch(html, /navMenu|nav-menu/);
});

test('cada imagen de raza referenciada existe', async () => {
  const w = cargar();
  for (const img of w.document.querySelectorAll('img[src]')) {
    await readFile(new URL('..' + img.getAttribute('src'), import.meta.url));
  }
});

test('la palabra del video lleva a su sección, sin importar mayúsculas ni tildes', () => {
  const w = cargar();
  const form = w.document.querySelector('[data-buscador]');
  form.elements.namedItem('palabra').value = '  razas ';
  enviar(w, form);
  assert.equal(w.location.hash, '#razas');
  form.elements.namedItem('palabra').value = 'Párto';
  enviar(w, form);
  assert.equal(w.location.hash, '#parto');
  form.elements.namedItem('palabra').value = 'xyz';
  enviar(w, form);
  assert.match(w.document.querySelector('[data-estado]').textContent, /XYZ/);
});

test('el filtro muestra solo las razas del tipo elegido', () => {
  const w = cargar();
  w.document.querySelector('[data-filtro="cebu"]').click();
  const visibles = [...w.document.querySelectorAll('.raza')].filter((r) => !r.hidden).map((r) => r.querySelector('h3').textContent);
  assert.deepEqual(visibles, ['Gyr', 'Brahman', 'Nelore']);
  w.document.querySelector('[data-filtro="todas"]').click();
  assert.equal([...w.document.querySelectorAll('.raza')].filter((r) => r.hidden).length, 0);
});

test('calculadora: 283 días de gestación dejan 82 días para volver a preñar', () => {
  const w = cargar();
  const form = w.document.querySelector('[data-calculadora]');
  form.elements.namedItem('servicio').value = '2026-01-01';
  form.elements.namedItem('tipo').value = '283';
  enviar(w, form);
  const r = w.document.querySelector('[data-resultado]');
  assert.equal(r.hidden, false);
  assert.match(r.querySelector('[data-parto]').textContent, /11 de octubre de 2026/);
  assert.match(r.querySelector('[data-limite]').textContent, /1 de enero de 2027/);
  assert.match(r.querySelector('[data-explica]').textContent, /82 días/);
});

test('los espacios de redes sin enlace no son enlaces y los enlaces abren en otra pestaña de forma segura', () => {
  const w = cargar();
  for (const r of w.document.querySelectorAll('.red--pronto')) assert.equal(r.tagName, 'SPAN');
  for (const a of w.document.querySelectorAll('a.red')) {
    assert.match(a.href, /^https:\/\//);
    assert.equal(a.rel, 'noopener noreferrer');
  }
});

test('cada raza muestra su foto real con crédito y un «Más información» con datos curiosos y fuente', () => {
  const w = cargar();
  const razas = w.document.querySelectorAll('.raza');
  assert.equal(razas.length, 11);
  for (const r of razas) {
    assert.match(r.querySelector('[data-abrir] img').getAttribute('src'), /^\/ganadero\/img\/fotos\/\w+\.webp$/);
    assert.match(r.querySelector('.raza__credito').textContent, /^Foto: .+ · .+/);
    const mas = r.querySelector('details.raza__mas');
    assert.ok(mas && !mas.open, 'el «Más información» empieza cerrado');
    assert.ok(mas.querySelectorAll('.raza__curiosos li').length >= 2);
    for (const a of mas.querySelectorAll('.raza__fuente a')) {
      assert.match(a.href, /^https:\/\//);
      assert.equal(a.rel, 'noopener noreferrer');
    }
  }
});

test('cada raza tiene su animación y su dibujo (póster) en el sitio', async () => {
  const w = cargar();
  for (const r of w.document.querySelectorAll('.raza')) {
    await readFile(new URL(`../ganadero/anim/${r.dataset.raza}.mp4`, import.meta.url));
    await readFile(new URL(`../ganadero/img/${r.dataset.raza}.webp`, import.meta.url));
  }
});

test('al tocar la foto se abre el visor con esa raza y se puede pasar a la animación', () => {
  const w = cargar();
  const visor = w.document.querySelector('[data-visor]');
  const angus = w.document.querySelector('.raza[data-raza="angus"]');
  angus.querySelector('[data-abrir]').click();
  assert.ok(visor.hasAttribute('open'));
  assert.equal(visor.querySelector('[data-visor-titulo]').textContent, 'Angus');
  assert.equal(visor.querySelector('[data-visor-foto]').getAttribute('src'), '/ganadero/img/fotos/angus.webp');
  assert.match(visor.querySelector('[data-visor-credito]').textContent, /Wikimedia Commons/);
  assert.match(visor.querySelector('[data-visor-video]').getAttribute('src'), /\/ganadero\/anim\/angus\.mp4$/);
  assert.equal(visor.querySelector('[data-punto="0"]').getAttribute('aria-selected'), 'true');
  visor.querySelector('[data-punto="1"]').click();
  assert.equal(visor.querySelector('[data-punto="1"]').getAttribute('aria-selected'), 'true');
  assert.ok(visor.querySelector('[data-paso="1"]').disabled);
  visor.querySelector('[data-cerrar]').click();
  assert.ok(!visor.hasAttribute('open'));
});

test('la palabra TRUCO (ep. 1) lleva a su propia sección, aparte de RAZAS', () => {
  const w = cargar();
  const form = w.document.querySelector('[data-buscador]');
  form.elements.namedItem('palabra').value = 'truco';
  enviar(w, form);
  assert.equal(w.location.hash, '#truco');
  assert.ok(w.document.querySelector('#truco .tipo--leche') && w.document.querySelector('#truco .tipo--carne') && w.document.querySelector('#truco .tipo--doble'));
  assert.ok(w.document.querySelector('.palabras a[href="#truco"]'));
});

test('juego del truco: acierta, explica, muestra el crédito de la foto y cuenta los aciertos', () => {
  const w = cargar();
  const j = w.document.querySelector('[data-juego]');
  assert.equal(j.querySelector('[data-juego-foto]').getAttribute('src'), '/ganadero/img/fotos/holstein.webp');
  assert.match(j.querySelector('[data-juego-credito]').textContent, /^Foto: /);
  j.querySelector('[data-respuesta="leche"]').click();
  assert.match(j.querySelector('[data-juego-resultado]').textContent, /¡Correcto! Es Holstein, de leche/);
  assert.match(j.querySelector('[data-juego-progreso]').textContent, /aciertos: 1/);
  j.querySelector('[data-juego-siguiente]').click();
  j.querySelector('[data-respuesta="leche"]').click(); // la Angus es de carne
  assert.match(j.querySelector('[data-juego-resultado]').textContent, /Casi\. Es Angus, de carne/);
  assert.equal(j.querySelector('[data-respuesta="carne"]').dataset.estado, 'bien');
});

test('«Ejemplos» del truco filtra las razas por ese tipo', () => {
  const w = cargar();
  w.document.querySelector('[data-ver-tipo="carne"]').click();
  const visibles = [...w.document.querySelectorAll('.raza')].filter((r) => !r.hidden).map((r) => r.dataset.raza);
  assert.ok(visibles.includes('angus') && !visibles.includes('holstein'));
});

test('CLIMA y ORDEÑO llevan a sus secciones (con o sin Ñ)', () => {
  const w = cargar();
  const form = w.document.querySelector('[data-buscador]');
  for (const [palabra, destino] of [['clima', '#clima'], ['ORDEÑO', '#ordeno'], ['ordeno', '#ordeno']]) {
    form.elements.namedItem('palabra').value = palabra;
    enviar(w, form);
    assert.equal(w.location.hash, destino);
  }
});

test('clima: al elegir tierra caliente salen Girolando, Gyr y Jersey con su dibujo', async () => {
  const w = cargar();
  w.document.querySelector('[data-clima="caliente"]').click();
  const items = [...w.document.querySelectorAll('.clima__razas li')];
  assert.deepEqual(items.map((li) => li.querySelector('b').textContent), ['Girolando', 'Gyr', 'Jersey']);
  for (const img of w.document.querySelectorAll('.clima__razas img')) {
    await readFile(new URL('..' + img.getAttribute('src'), import.meta.url));
  }
  assert.equal(w.document.querySelector('[data-clima="caliente"]').getAttribute('aria-pressed'), 'true');
  assert.match(w.document.querySelector('.clima__ojo').textContent, /Holstein/);
});

test('ITH: 22 °C con 50 % de humedad da 68 (empieza el estrés); 38 °C con 80 % es severo', () => {
  const w = cargar();
  const form = w.document.querySelector('[data-ith-form]');
  const res = w.document.querySelector('[data-ith-resultado]');
  form.elements.namedItem('temp').value = '22';
  form.elements.namedItem('humedad').value = '50';
  enviar(w, form);
  assert.equal(res.hidden, false);
  assert.equal(res.querySelector('[data-ith-valor]').textContent, 'ITH 68');
  assert.equal(res.querySelector('[data-ith-nivel]').textContent, 'Empieza el estrés');
  form.elements.namedItem('temp').value = '38';
  form.elements.namedItem('humedad').value = '80';
  enviar(w, form);
  assert.equal(res.querySelector('[data-ith-nivel]').textContent, 'Estrés severo');
});

test('cronómetro de ordeño: antes de 60 s prepara, entre 60 y 90 s coloca, después es tarde', async () => {
  const w = cargar();
  const rutina = w.document.querySelector('[data-rutina]');
  const espera = () => new Promise((r) => setTimeout(r, 400));
  let ahora = 1_000_000;
  w.Date.now = () => ahora;
  rutina.querySelector('[data-rutina-iniciar]').click();
  assert.equal(rutina.dataset.fase, 'prepara');
  assert.ok(rutina.querySelector('[data-paso-rutina="1"]').classList.contains('paso--ahora'));
  ahora += 70_000;
  await espera();
  assert.equal(rutina.dataset.fase, 'coloca');
  assert.ok(rutina.querySelector('[data-paso-rutina="4"]').classList.contains('paso--ahora'));
  ahora += 30_000;
  await espera();
  assert.equal(rutina.dataset.fase, 'tarde');
  rutina.querySelector('[data-rutina-reiniciar]').click();
  assert.equal(rutina.dataset.fase, '');
  assert.equal(rutina.querySelector('[data-rutina-seg]').textContent, '0 s');
});
