/**
 * Pruebas de interfaz del sitio con Chrome headless (protocolo de depuración).
 *
 *   npm run dev                       (en otra terminal: sirve la raíz en el 8080)
 *   npm run test:ui                   (o: node --experimental-websocket tools/pruebas-ui.mjs http://localhost:8080)
 *
 * Revisa las cinco páginas en escritorio (1440 px) y celular (390 px): sin
 * desborde horizontal, SEO básico por página, enlaces internos, chips del
 * inicio, menú móvil, preguntas frecuentes, cinta y minga, y que no haya
 * errores de JavaScript. Usa el Chrome instalado (variable CHROME para otra
 * ruta). No requiere dependencias (WebSocket nativo de Node).
 */
import { spawn } from 'node:child_process'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const PORT = 9343
const BASE = (process.argv[2] || 'http://localhost:8080').replace(/\/$/, '')
const PAGINAS = ['/', '/servicios', '/como-trabajamos', '/quienes-somos', '/contacto']

const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(tmpdir(), 'isaminga-pruebas-ui')}`, '--window-size=1440,900', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
async function wsUrl() {
  for (let i = 0; i < 100; i++) {
    try { const t = (await (await fetch(`http://localhost:${PORT}/json`)).json()).find((t) => t.type === 'page'); if (t) return t.webSocketDebuggerUrl } catch {}
    await sleep(200)
  }
  throw new Error('Chrome no respondió')
}
const ws = new WebSocket(await wsUrl())
await new Promise((r) => (ws.onopen = r))
let id = 0; const pend = new Map(); const errores = []
ws.onmessage = (m) => {
  const d = JSON.parse(m.data)
  if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id) }
  if (d.method === 'Runtime.exceptionThrown') errores.push(d.params.exceptionDetails.text + ' ' + (d.params.exceptionDetails.exception?.description || ''))
  if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') errores.push(d.params.entry.text + ' ' + (d.params.entry.url || ''))
}
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable')
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails)); return r.result?.result?.value }
const medidas = (w, h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 })
const ir = async (ruta) => { await send('Page.navigate', { url: BASE + ruta }); await sleep(2000) }
const res = []
const ok = (n, c, d = '') => { res.push([n, !!c]); console.log(c ? 'OK   ' : 'FALLA', n, d) }

try {
  // Sin desborde horizontal en escritorio y celular
  for (const [w, h, nombre] of [[1440, 900, 'escritorio'], [390, 844, 'celular']]) {
    await medidas(w, h)
    for (const p of PAGINAS) {
      await ir(p)
      const ancho = await ev('[document.documentElement.scrollWidth, innerWidth]')
      ok(`${nombre} ${p}: sin desborde horizontal`, ancho[0] <= ancho[1], `${ancho[0]} de ${ancho[1]} px`)
    }
  }

  // SEO básico y enlaces por página
  await medidas(1440, 900)
  const metas = []
  for (const p of PAGINAS) {
    await ir(p)
    const m = await ev(`({
      titulo: document.title,
      desc: (document.querySelector('meta[name=description]') || {}).content || '',
      canonical: (document.querySelector('link[rel=canonical]') || {}).href || '',
      jsonld: document.querySelectorAll('script[type="application/ld+json"]').length,
      h1: document.querySelectorAll('h1').length,
      lang: document.documentElement.lang,
      sinAlt: [...document.images].filter(i => !i.hasAttribute('alt')).length,
      enlaces: [...new Set([...document.querySelectorAll('a[href]')].map(a => a.href).filter(h => h.startsWith(location.origin)).map(h => h.split('#')[0]))],
      actual: [...document.querySelectorAll('.menu a[aria-current=page]')].map(a => a.textContent.trim()),
    })`)
    metas.push([p, m])
    ok(`${p}: título de ${m.titulo.length} caracteres (máximo 60)`, m.titulo.length > 0 && m.titulo.length <= 60, m.titulo)
    ok(`${p}: descripción de ${m.desc.length} caracteres (70 a 158)`, m.desc.length >= 70 && m.desc.length <= 158)
    ok(`${p}: canonical, datos estructurados, un h1, lang es-CL e imágenes con alt`, m.canonical && m.jsonld === 1 && m.h1 === 1 && m.lang === 'es-CL' && m.sinAlt === 0, `canonical=${m.canonical} jsonld=${m.jsonld} h1=${m.h1} sinAlt=${m.sinAlt}`)
    const rotos = []
    for (const u of m.enlaces) { const r = await fetch(u); if (r.status !== 200) rotos.push(`${u} ${r.status}`) }
    ok(`${p}: enlaces internos sin errores (${m.enlaces.length})`, rotos.length === 0, rotos.join(' | '))
  }
  const titulos = metas.map(([, m]) => m.titulo), descs = metas.map(([, m]) => m.desc)
  ok('títulos y descripciones únicos entre páginas', new Set(titulos).size === titulos.length && new Set(descs).size === descs.length)
  const esperado = { '/servicios': 'Servicios', '/como-trabajamos': 'Cómo trabajamos', '/quienes-somos': 'Quiénes somos', '/contacto': 'Conversemos' }
  ok('cada página interna queda marcada como actual en el menú', Object.entries(esperado).every(([p, t]) => { const a = metas.find(([q]) => q === p)[1].actual; return a.length === 1 && a[0] === t }))

  // Inicio
  await ir('/')
  const secciones = await ev(`[...document.querySelectorAll('main > section')].map(s => s.querySelector('h1, h2').textContent.trim())`)
  ok('inicio: hero, sectores, primera reunión, preguntas y cierre', secciones.length === 5, secciones.join(' | '))
  const chips = await ev(`[...document.querySelectorAll('.panal a.chip')].map(a => ({ t: a.textContent.trim(), h: a.getAttribute('href') }))`)
  ok('inicio: tres chips enlazadas a cada servicio', chips.length === 3 && chips.every(c => c.h.startsWith('/servicios#')), JSON.stringify(chips))
  ok('inicio: rótulo "Ten presente lo siguiente:"', await ev(`[...document.querySelectorAll('.lista-check-titulo')].some(e => e.textContent.trim() === 'Ten presente lo siguiente:')`))
  await ev(`document.querySelector('.preguntas summary').click(); 'ok'`)
  ok('inicio: las preguntas frecuentes se abren', await ev(`document.querySelector('.preguntas details').open`))
  for (const c of chips) {
    await ir(c.h)
    const r = await ev(`(() => { const el = document.getElementById(location.hash.slice(1)); if (!el) return null; const h = document.querySelector('.encabezado').getBoundingClientRect().bottom; const t = el.querySelector('h2').getBoundingClientRect().top; return { titulo: el.querySelector('h2').textContent.trim(), visible: t >= h - 1 } })()`)
    ok(`chip "${c.t}": destino existe y el título queda visible`, r && r.visible, JSON.stringify(r))
  }

  // Cómo trabajamos
  await ir('/como-trabajamos')
  ok('cómo trabajamos: cuatro etapas con objetivo y entregables', await ev(`[...document.querySelectorAll('.etapa')].map(e => e.querySelector('h3').textContent.trim()).join(',') === 'Diagnóstico,Plan,Ejecución,Seguimiento' && [...document.querySelectorAll('.etapa')].every(e => e.querySelectorAll('.etapa-rotulo').length === 2 && e.querySelectorAll('li').length >= 2)`))

  // Quiénes somos
  await ir('/quienes-somos')
  const minga = await ev(`({
    fondo: getComputedStyle(document.querySelector('.minga-seccion')).backgroundColor,
    cinta: getComputedStyle(document.querySelector('.cinta')).backgroundColor,
    texto: document.querySelector('.minga blockquote').textContent,
  })`)
  ok('quiénes somos: cinta azul noche y minga con fondo blanco', minga.fondo === 'rgb(255, 255, 255)' && minga.cinta === 'rgb(10, 26, 51)', JSON.stringify({ fondo: minga.fondo, cinta: minga.cinta }))
  ok('quiénes somos: texto de la minga', minga.texto.includes('Nosotros movemos empresas a lo digital, respetando sus bases y estrategias.'))
  ok('quiénes somos: ficha de Director', await ev(`document.querySelector('.ficha-persona .rol').textContent.trim() === 'Director de Isaminga Digital'`))

  // Menú móvil
  await medidas(390, 844)
  await ir('/')
  ok('celular: menú cerrado al cargar', await ev(`getComputedStyle(document.getElementById('menu-movil')).display === 'none'`))
  await ev(`document.querySelector('[data-menu-boton]').click(); 'ok'`); await sleep(200)
  ok('celular: el menú se abre', await ev(`getComputedStyle(document.getElementById('menu-movil')).display !== 'none' && document.querySelector('[data-menu-boton]').getAttribute('aria-expanded') === 'true'`))
  await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); 'ok'`); await sleep(200)
  ok('celular: el menú se cierra con Escape', await ev(`getComputedStyle(document.getElementById('menu-movil')).display === 'none'`))

  ok('sin errores de JavaScript ni recursos rotos', errores.length === 0, errores.join(' | '))
} finally { ws.close(); chrome.kill() }
const f = res.filter((r) => !r[1])
console.log(`\n${res.length - f.length}/${res.length} comprobaciones OK`)
process.exit(f.length ? 1 : 0)
