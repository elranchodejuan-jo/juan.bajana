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
  for (const img of w.document.querySelectorAll('img')) {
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

test('cada raza tiene carrusel dibujo/foto con crédito y los botones cambian la vista', () => {
  const w = cargar();
  const carruseles = w.document.querySelectorAll('[data-carrusel]');
  assert.equal(carruseles.length, 11);
  for (const c of carruseles) {
    assert.match(c.querySelector('figcaption').textContent, /Foto: .+ · .+ · Wikimedia Commons/);
  }
  const c = carruseles[0];
  c.querySelector('[data-ir="foto"]').click();
  assert.ok(c.querySelector('[data-vista="foto"]').classList.contains('is-activa'));
  assert.equal(c.querySelector('[data-vista="dibujo"]').getAttribute('aria-hidden'), 'true');
  assert.equal(c.querySelector('[data-ir="foto"]').getAttribute('aria-pressed'), 'true');
});
