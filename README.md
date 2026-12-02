# Isaminga Digital: sitio institucional

Sitio de un solo dominio: **isamingadigital.cl**, servido desde este repo vía GitHub Pages.
Es la variante de un solo dominio del flujo documentado en
`C:\Proyectos\INCBA\docs\Flujo-Sitios-Web-GitHub-Pages.md` (basado en `INCBA/incba-web`).

**Estado (2026-12-02):** versión final, elegida entre tres propuestas de diseño. Cinco páginas
separadas, cada una con su URL, título, descripción y h1:

| Página | URL | Contenido |
|---|---|---|
| Inicio | `/` | Hero con el panal de hexágonos (las chips llevan a cada servicio), sectores, primera reunión, preguntas frecuentes, cierre |
| Servicios | `/servicios` | Los cinco servicios, cada uno con su ancla (`#transformacion`, `#procesos`, `#presupuesto`, `#sistemas`, `#automatizacion`) |
| Cómo trabajamos | `/como-trabajamos` | El método en cuatro etapas, con lo que recibe la empresa en cada una |
| Quiénes somos | `/quienes-somos` | Presentación, ficha del director, cinta de servicios y la minga digital |
| Contacto | `/contacto` | Formulario (arma un correo) y canales |

Las tres propuestas de diseño (con su visor) quedan en el tag local `propuestas-2026-09`.

HTML generado, CSS y JavaScript propios, sin dependencias ni compilación: alcanza con Node 20.

## Cómo se edita

**Los `.html` de la raíz, `sitemap.xml` y `robots.txt` son generados. No los edites.** Se
editan las fuentes y se regenera:

```bash
npm run build        # -> los .html de la raíz + sitemap + robots
```

| Qué querés cambiar | Dónde |
|---|---|
| Texto de una página | `src/sections/<página>.html` (inicio, servicios, como-trabajamos, quienes-somos, contacto) |
| Páginas, títulos, descripciones y orden del menú | `PAGES` en `src/site.config.mjs` |
| Datos del negocio para los datos estructurados | `NEGOCIO` en `src/site.config.mjs` |
| Encabezado, pie o `<head>` | `src/partials/` (los enlaces del menú y del pie los arma el generador desde `PAGES`) |
| Colores, tipografía y estilos | `css/estilos.css` (paleta en las variables de `:root`) |
| Menú móvil, apariciones y formulario | `js/main.js` |
| Íconos | SVG inline (Lucide, licencia ISC) pegados en cada sección |

Los enlaces entre páginas van con URLs limpias (`/servicios`, nunca `servicios.html`) y las
imágenes con rutas absolutas (`/img/...`). Cada página lleva exactamente un `<h1>`.

### Trabajar en local

```bash
npm run dev          # sirve la raíz en http://localhost:8080 y regenera al guardar en src/, css/ o js/
npm run test:ui      # con npm run dev corriendo: cinco páginas en 1440 y 390 px, SEO básico, enlaces, menú móvil
```

Para verificar como la CI:

```bash
node tools/build.mjs           # -> dist/
node tools/serve.mjs dist --port=8099
node tools/verify.mjs --port=8099
```

### Si el build falla

El generador valida antes de escribir y no deja nada a medias: título de más de 60 caracteres o
descripción de más de 158, metadatos repetidos entre páginas, más o menos de un `<h1>` por
página (cuenta el texto literal, también dentro de comentarios), tokens sin resolver, rutas de
asset relativas, enlaces internos con `.html` o a páginas que no existen, o contenido por debajo
del piso de palabras (`MINIMO_PALABRAS_DEFAULT` en `site.config.mjs`).

## SEO

- Por página: título, descripción, canonical, Open Graph y Twitter Card desde `PAGES`.
- Datos estructurados: `ProfessionalService` en el inicio (dirección, teléfono, correo y zona,
  desde `NEGOCIO`) y `BreadcrumbList` en las páginas internas.
- `sitemap.xml` y `robots.txt` generados; idioma `es-CL`.
- Fuentes autoalojadas (Inter 3.19 y Lexend 1.007) con precarga; isotipo y logo en WebP.
- Las URLs de `css/estilos.css` y `js/main.js` llevan `?v=<hash del contenido>`, así una
  publicación nueva nunca se muestra con el CSS viejo que GitHub Pages deja cacheado 10 minutos.

## Publicación

Push a `main` publica directo en isamingadigital.cl (GitHub Pages sirve la raíz de esta rama).
El workflow `verificar.yml` corre en cada push y en cada PR: regenera las páginas y compara
contra lo comiteado, y después verifica rutas, h1, idioma y datos estructurados.

### Actualizar el preview

La URL genérica de este repo no sirve para previsualizar (con `CNAME` redirige al dominio, y sin
él las rutas absolutas se rompen bajo el subpath). El preview vive en el repo espejo
`isaminga-digital.github.io`, que se sirve en la raíz:

```bash
npm run preview   # -> dist-preview/: el mismo sitio sin CNAME ni sitemap, con noindex y robots en Disallow
# copiar el contenido a un checkout de isaminga-digital/isaminga-digital.github.io, commit y push
```

El repo espejo nunca lleva `CNAME`: con dominio propio, las otras páginas publicadas en
`isaminga-digital.github.io` pasarían a redirigir a ese dominio.

## Pendientes conocidos

- **DNS**: falta apuntar isamingadigital.cl a GitHub Pages (registros A a
  185.199.108/109/110/111.153 y CNAME de `www` a `isaminga-digital.github.io`). Depende del
  acceso a la cuenta de Cloudflare. **El DNS tiene que quedar "DNS only" (nube gris), nunca
  proxiado**, o GitHub deja de renovar el certificado HTTPS. Sin tocar los MX del correo.
  Después: activar "Enforce HTTPS", dar de alta el sitio en Google Search Console y enviar el
  sitemap.
- **Contenido**: reseña y foto del director en Quiénes somos (el lugar está marcado), y la
  imagen de un software real para "Desarrollo de sistemas a medida".
- **Formulario de contacto**: el sitio es estático y no tiene servicio de envío. Por ahora el
  botón abre el programa de correo con el mensaje armado.
- **Favicon**: derivado del isotipo del logo actual; pierde legibilidad a 32 px.
- **Piso de palabras**: subir `MINIMO_PALABRAS_DEFAULT` a 300 cuando los textos estén cerrados.
