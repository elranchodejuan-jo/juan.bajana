/** DOM emulation only (jsdom): checks the Mascotas con Luna page logic, not its layout. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

const html = await readFile(new URL('../mascotas/index.html', import.meta.url), 'utf8');
const script = await readFile(new URL('../mascotas/mascotas.js', import.meta.url), 'utf8');

const abiertas = [];
test.after(() => abiertas.forEach((w) => w.close()));
function cargar(guardado) {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'https://vetjb.com/mascotas/' });
  if (guardado) dom.window.localStorage.setItem('mascotas-plan-31', JSON.stringify(guardado));
  dom.window.eval(script);
  abiertas.push(dom.window);
  return dom.window;
}
const enviar = (w, form) => form.dispatchEvent(new w.Event('submit', { cancelable: true }));

test('la página es independiente: no carga los estilos ni la navegación del sitio principal', () => {
  assert.doesNotMatch(html, /css\/styles\.css/);
  assert.doesNotMatch(html, /navMenu|nav-menu/);
});

test('cada imagen referenciada existe', async () => {
  const w = cargar();
  const imgs = [...w.document.querySelectorAll('img[src]')];
  assert.ok(imgs.length > 0);
  for (const img of imgs) await readFile(new URL('..' + img.getAttribute('src'), import.meta.url));
});

test('CALMA (sin importar mayúsculas ni espacios) lleva al plan; PETARDO, a qué hacer', () => {
  const w = cargar();
  const form = w.document.querySelector('[data-buscador]');
  form.elements.namedItem('palabra').value = '  calma ';
  enviar(w, form);
  assert.equal(w.location.hash, '#calma');
  form.elements.namedItem('palabra').value = 'Petardo';
  enviar(w, form);
  assert.equal(w.location.hash, '#petardo');
  form.elements.namedItem('palabra').value = 'xyz';
  enviar(w, form);
  assert.match(w.document.querySelector('[data-estado]').textContent, /Aún no hay material/);
});

test('cada palabra del buscador apunta a una sección que existe', () => {
  const w = cargar();
  const destinos = [...script.matchAll(/"(#[a-z]+)"/g)].map((m) => m[1]);
  assert.ok(destinos.length > 0);
  for (const d of destinos) assert.ok(w.document.querySelector(d), `falta la sección ${d}`);
});

test('el plan cuenta lo marcado, lo guarda y se puede desmarcar', () => {
  const w = cargar();
  const casillas = [...w.document.querySelectorAll('[data-plan] input[data-paso]')];
  const progreso = w.document.querySelector('[data-plan-progreso]');
  assert.equal(progreso.textContent, `0 de ${casillas.length} listos`);
  casillas[0].checked = true;
  casillas[0].dispatchEvent(new w.Event('change'));
  assert.equal(progreso.textContent, `1 de ${casillas.length} listos`);
  assert.deepEqual(JSON.parse(w.localStorage.getItem('mascotas-plan-31')), [casillas[0].dataset.paso]);
  w.document.querySelector('[data-plan-borrar]').click();
  assert.equal(progreso.textContent, `0 de ${casillas.length} listos`);
  assert.deepEqual(JSON.parse(w.localStorage.getItem('mascotas-plan-31')), []);
});

test('el plan recuerda lo marcado y avisa cuando está completo', () => {
  const pasos = [...new JSDOM(html).window.document.querySelectorAll('[data-plan] input[data-paso]')].map((c) => c.dataset.paso);
  assert.equal(new Set(pasos).size, pasos.length, 'cada paso tiene un nombre distinto');
  const w = cargar(pasos);
  assert.match(w.document.querySelector('[data-plan-progreso]').textContent, /¡Listo!/);
  assert.equal(w.document.querySelector('[data-plan]').dataset.completo, 'true');
});
