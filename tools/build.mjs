/**
 * Generador del sitio de Isaminga Digital.
 *
 *   node tools/build.mjs [--out DIR]   -> isamingadigital.cl (por defecto en dist/)
 *   node tools/build.mjs --out=.       -> la raíz del repo, que es lo que publica GitHub Pages
 *   node tools/build.mjs --preview      -> dist-preview/ para el repo espejo de preview
 *
 * Variante de un solo dominio del generador de incba-web (ver
 * C:\Proyectos\INCBA\docs\Flujo-Sitios-Web-GitHub-Pages.md). Cada página se
 * arma con los partials de src/partials/ (head, nav, footer) y las secciones de
 * src/sections/; todo lo que describe cada página sale de src/site.config.mjs.
 * El CSS (css/estilos.css) y el JavaScript (js/main.js) son archivos propios,
 * sin compilación.
 *
 * El build es determinista y valida antes de escribir: si algo no cumple,
 * aborta sin tocar el disco y dice qué.
 */

import { readFileSync, writeFileSync, readdirSync, rmSync, mkdirSync, cpSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SITES, PAGES, NEGOCIO, LIMITES, MINIMO_PALABRAS_DEFAULT } from '../src/site.config.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SRC = join(ROOT, 'src')

const read = (...p) => readFileSync(join(SRC, ...p), 'utf8')
const countOf = (hay, needle) => hay.split(needle).length - 1
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function fill(tpl, vars) {
  return tpl.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? vars[k] : m))
}

const urlOf = (site, slug) => (slug ? `${site.host}/${slug}` : `${site.host}/`)
const pathOf = (slug) => (slug ? `/${slug}` : '/')

// Página de contacto: destino del botón "Conversemos" del menú.
const CONTACTO = 'contacto'

function jsonLd(site, page) {
  const blocks = []
  if (page.slug === '') {
    blocks.push({
      '@context': 'https://schema.org',
      '@type': 'ProfessionalService',
      name: NEGOCIO.nombre,
      description: NEGOCIO.descripcion,
      url: `${site.host}/`,
      logo: `${site.host}/img/logo.png`,
      image: `${site.host}/img/logo.png`,
      telephone: NEGOCIO.telefono,
      email: NEGOCIO.correo,
      address: {
        '@type': 'PostalAddress',
        streetAddress: NEGOCIO.calle,
        addressLocality: NEGOCIO.ciudad,
        addressRegion: NEGOCIO.region,
        addressCountry: NEGOCIO.pais,
      },
      areaServed: NEGOCIO.zona,
    })
  } else {
    const trail = [{ name: 'Inicio', path: '/' }, { name: page.breadcrumb }]
    blocks.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: trail.map((n, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: n.name,
        item: n.path ? `${site.host}${n.path}` : urlOf(site, page.slug),
      })),
    })
  }
  return blocks
    .map((b) => `  <script type="application/ld+json">\n${JSON.stringify(b, null, 2).replace(/^/gm, '  ')}\n  </script>`)
    .join('\n')
}

// Enlaces del menú y del pie, con el marcado del diseño.
const actual = (slug, currentSlug) => (slug === currentSlug ? ' aria-current="page"' : '')

function menuEscritorio(currentSlug) {
  const enlaces = PAGES.filter((p) => p.nav).map((p) => `        <a href="${pathOf(p.slug)}"${actual(p.slug, currentSlug)}>${p.nav}</a>`)
  enlaces.push(`        <a class="boton boton-principal" href="${pathOf(CONTACTO)}"${actual(CONTACTO, currentSlug)}>Conversemos</a>`)
  return enlaces.join('\n')
}

function menuMovil(currentSlug) {
  const enlaces = PAGES.filter((p) => p.nav).map((p) => `        <li><a href="${pathOf(p.slug)}"${actual(p.slug, currentSlug)}>${p.nav}</a></li>`)
  enlaces.push(`        <li><a class="boton boton-principal" href="${pathOf(CONTACTO)}"${actual(CONTACTO, currentSlug)}>Conversemos</a></li>`)
  return enlaces.join('\n')
}

function enlacesPie() {
  return PAGES.filter((p) => p.slug)
    .map((p) => `            <li><a href="${pathOf(p.slug)}">${p.nav || p.breadcrumb}</a></li>`)
    .join('\n')
}

// Versión corta del contenido de css/ y js/: va como ?v= en las URLs para que
// una publicación nueva no conviva con un CSS viejo en la caché del navegador
// (GitHub Pages cachea 10 minutos).
function versionDe(...archivos) {
  const h = createHash('sha1')
  // Saltos de línea normalizados: el hash tiene que dar igual en Windows (CRLF) y en la CI (LF).
  for (const a of archivos) if (existsSync(join(ROOT, a))) h.update(readFileSync(join(ROOT, a), 'utf8').replace(/\r\n/g, '\n'))
  return h.digest('hex').slice(0, 8)
}

function buildPage(site, page, sections, partials, preview) {
  const vars = {
    lang: site.lang,
    host: site.host,
    locale: site.locale,
    // El preview no se indexa: es una copia de revisión mientras no hay dominio.
    robots: preview ? 'noindex, nofollow' : site.robots,
    cssv: versionDe('css/estilos.css'),
    jsv: versionDe('js/main.js'),
  }

  const body = page.sections
    .map((name) => {
      if (!(name in sections)) throw new Error(`falta src/sections/${name}.html (página /${page.slug})`)
      return sections[name].replace(/\n$/, '')
    })
    .join('\n\n')

  const head = fill(partials.head, {
    ...vars,
    title: esc(page.title),
    description: esc(page.description),
    canonical: urlOf(site, page.slug),
    jsonld: jsonLd(site, page),
  })

  const nav = fill(partials.nav, { navLinks: menuEscritorio(page.slug), mobileLinks: menuMovil(page.slug) })
  const footer = fill(partials.footer, { footerLinks: enlacesPie() })

  const html = [head, nav, '', '  <main id="contenido">', body, '  </main>', '', footer].join('\n')

  return { title: page.title, description: page.description, canonical: urlOf(site, page.slug), html, page }
}

function contarPalabras(html) {
  const t = html
    .replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<head\b[\s\S]*?<\/head>/g, ' ')
    .replace(/<header\b[\s\S]*?<\/header>/g, ' ')
    .replace(/<footer\b[\s\S]*?<\/footer>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
  return t.split(/\s+/).filter(Boolean).length
}

function validate(site, built) {
  const problems = []
  const seen = { title: new Map(), description: new Map(), canonical: new Map() }
  const rutas = new Set(PAGES.map((p) => pathOf(p.slug)))

  for (const [slug, page] of built) {
    const ruta = pathOf(slug)

    if (page.title.length > LIMITES.title) {
      problems.push(`${ruta}: título de ${page.title.length} caracteres (máximo ${LIMITES.title})`)
    }
    if (page.description.length > LIMITES.description) {
      problems.push(`${ruta}: descripción de ${page.description.length} caracteres (máximo ${LIMITES.description})`)
    }
    for (const campo of ['title', 'description', 'canonical']) {
      const previo = seen[campo].get(page[campo])
      if (previo !== undefined) problems.push(`${ruta}: ${campo} repetido, ya lo usa ${pathOf(previo)}`)
      else seen[campo].set(page[campo], slug)
    }

    const h1 = countOf(page.html, '<h1')
    if (h1 !== 1) problems.push(`${ruta}: ${h1} etiquetas <h1> (tiene que haber exactamente 1)`)

    const sinResolver = page.html.match(/\{\{\w+\}\}/g)
    if (sinResolver) problems.push(`${ruta}: tokens sin resolver ${[...new Set(sinResolver)].join(', ')}`)

    const relativos = page.html.match(/(?:src|href)="(?:img|css|js|fonts|\.\.\/)/g)
    if (relativos) problems.push(`${ruta}: ${relativos.length} rutas de asset relativas`)

    // URLs limpias: los enlaces internos van a /servicios, nunca a servicios.html.
    const conHtml = page.html.match(/href="[^"#:]*\.html/g)
    if (conHtml) problems.push(`${ruta}: enlaces internos con .html (${[...new Set(conHtml)].join(', ')})`)

    // Cada enlace interno apunta a una página que existe.
    for (const [, destino] of page.html.matchAll(/href="(\/[^"#?]*)/g)) {
      const limpio = destino.replace(/\/$/, '') || '/'
      if (/^\/(img|css|js|fonts)\//.test(destino)) continue
      if (!rutas.has(limpio)) problems.push(`${ruta}: enlace a ${destino}, que no es una página del sitio`)
    }

    const palabras = contarPalabras(page.html)
    const minimo = page.page.minPalabras ?? MINIMO_PALABRAS_DEFAULT
    if (palabras < minimo) {
      problems.push(`${ruta}: ${palabras} palabras de contenido (mínimo ${minimo})`)
    }
  }
  return problems
}

function robotsTxt(site) {
  if (!site.sitemap) return '# No indexar.\nUser-agent: *\nDisallow: /\n'
  return `User-agent: *\nAllow: /\nSitemap: ${site.host}/sitemap.xml\n`
}

function sitemapXml(site) {
  const urls = PAGES.map(
    (p) => `  <url>\n    <loc>${urlOf(site, p.slug)}</loc>\n    <changefreq>monthly</changefreq>\n    <priority>${p.slug === '' ? '1.0' : '0.8'}</priority>\n  </url>`
  ).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}

// Modo preview (--preview): salida para el repo espejo isaminga-digital.github.io,
// mientras el dominio no apunta a GitHub Pages. Mismo sitio, sin CNAME ni
// sitemap, con robots en Disallow y meta robots noindex en cada página.
export function build({ siteId, out, preview = false }) {
  if (preview && out === '.') throw new Error('--preview no puede escribir en la raíz del repo (es producción)')
  const site = SITES[siteId]
  if (!site) throw new Error(`sitio desconocido: ${siteId}`)

  const partials = {
    head: read('partials', 'head.html'),
    nav: read('partials', 'nav.html'),
    footer: read('partials', 'footer.html'),
  }

  const sections = {}
  for (const f of readdirSync(join(SRC, 'sections'))) {
    if (f.endsWith('.html')) sections[f.slice(0, -5)] = read('sections', f)
  }

  const built = PAGES.map((p) => [p.slug, buildPage(site, p, sections, partials, preview)])

  const problems = validate(site, built)
  if (problems.length) {
    console.error(`\nEl build no pasa las validaciones:\n`)
    console.error(problems.map((p) => `  ${p}`).join('\n'))
    console.error('\nNada se escribió en disco.\n')
    process.exit(1)
  }

  const dir = join(ROOT, out)
  if (out !== '.') {
    rmSync(dir, { recursive: true, force: true })
    mkdirSync(dir, { recursive: true })
    for (const asset of ['css', 'js', 'img', 'fonts']) {
      if (existsSync(join(ROOT, asset))) cpSync(join(ROOT, asset), join(dir, asset), { recursive: true })
    }
    if (!preview) writeFileSync(join(dir, 'CNAME'), `${site.cname}\n`)
    writeFileSync(join(dir, '.nojekyll'), '')
  }

  for (const [slug, page] of built) {
    const archivo = join(dir, slug ? `${slug}.html` : 'index.html')
    mkdirSync(dirname(archivo), { recursive: true })
    writeFileSync(archivo, page.html)
  }
  writeFileSync(join(dir, 'robots.txt'), robotsTxt(preview ? { ...site, sitemap: false } : site))
  if (site.sitemap && !preview) writeFileSync(join(dir, 'sitemap.xml'), sitemapXml(site))

  return { site, count: built.length, dir: out }
}

const DEFAULT_OUT = { cl: 'dist' }

// Comparación de rutas nativas en vez de comparar contra "file://" a mano:
// en Windows fileURLToPath resuelve barras y unidad correctamente, la
// comparación de strings cruda fallaba en silencio en este entorno.
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const args = Object.fromEntries(
    process.argv.slice(2).map((a) => {
      const [k, v] = a.replace(/^--/, '').split('=')
      return [k, v ?? true]
    })
  )
  const siteId = args.site || 'cl'
  const preview = args.preview === true
  const out = args.out || (preview ? 'dist-preview' : DEFAULT_OUT[siteId])
  const r = build({ siteId, out, preview })
  console.log(`${siteId}: ${r.count} páginas en ${r.dir}/ (${preview ? 'preview, noindex' : r.site.cname})`)
}
