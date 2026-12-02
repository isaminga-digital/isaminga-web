/**
 * Fuente única de la configuración del sitio de Isaminga Digital.
 *
 * Variante de un solo dominio del flujo documentado en
 * C:\Proyectos\INCBA\docs\Flujo-Sitios-Web-GitHub-Pages.md (basado en el
 * generador de incba-web). Isaminga tiene un solo mercado y un solo dominio,
 * así que SITES tiene una única entrada y no hay hreflang ni variantes CL/dev.
 *
 * ESTADO (2026-12-02): el sitio es la versión final elegida entre las tres
 * propuestas de diseño (que quedan en el tag local `propuestas-2026-09`):
 * cinco páginas separadas, cada una con su URL, título, descripción y h1.
 * CSS propio en css/estilos.css, sin dependencias.
 */

export const HOST = 'https://isamingadigital.cl'

export const SITES = {
  cl: {
    id: 'cl',
    host: HOST,
    lang: 'es-CL',
    locale: 'es_CL',
    robots: 'index, follow',
    sitemap: true,
    cname: 'isamingadigital.cl',
  },
}

/**
 * Datos del negocio para los datos estructurados del inicio
 * (ProfessionalService). Son los mismos que se publican en el sitio.
 */
export const NEGOCIO = {
  nombre: 'Isaminga Digital',
  descripcion:
    'Consultora de transformación digital en Temuco: análisis de procesos, análisis presupuestario en TI, desarrollo de sistemas a medida y automatización.',
  telefono: '+56996471981',
  correo: 'marcelo.jaramillo@isamingadigital.cl',
  calle: 'Trizano 250',
  ciudad: 'Temuco',
  region: 'La Araucanía',
  pais: 'CL',
  zona: 'Sur de Chile',
}

/**
 * Piso de palabras de contenido por página. Bajo mientras quedan textos por
 * validar; subir a 300 (como hace INCBA) cuando estén cerrados.
 */
export const MINIMO_PALABRAS_DEFAULT = 8

/**
 * Topes de SEO: los puntos donde Google trunca título y descripción.
 */
export const LIMITES = { title: 60, description: 158 }

/**
 * Páginas del sitio, en el orden del menú. Cada página lista las secciones
 * de src/sections/ que la componen. Exactamente una sección por página lleva
 * el <h1>; las demás usan <h2>. `nav` es la etiqueta del menú (null = fuera
 * del menú: el inicio va en el logo y Contacto en el botón "Conversemos").
 * El pie lista todas las páginas menos el inicio, con `nav` o `breadcrumb`.
 */
export const PAGES = [
  {
    slug: '',
    title: 'Transformación digital en Temuco | Isaminga Digital',
    description:
      'Consultora de transformación digital con oficina en Temuco. Entendemos tu negocio, ordenamos procesos e inversión en TI y construimos lo que hace falta.',
    nav: null,
    breadcrumb: null,
    sections: ['inicio'],
  },
  {
    slug: 'servicios',
    title: 'Servicios de transformación digital | Isaminga Digital',
    description:
      'Transformación digital, análisis de procesos, análisis presupuestario en TI, desarrollo de sistemas a medida y automatización para empresas medianas y pymes.',
    nav: 'Servicios',
    breadcrumb: 'Servicios',
    sections: ['servicios'],
  },
  {
    slug: 'como-trabajamos',
    title: 'Cómo trabajamos | Isaminga Digital',
    description:
      'Cómo trabaja Isaminga Digital: diagnóstico, plan, ejecución y seguimiento, con un resultado concreto para la gerencia al cierre de cada etapa.',
    nav: 'Cómo trabajamos',
    breadcrumb: 'Cómo trabajamos',
    sections: ['como-trabajamos'],
  },
  {
    slug: 'quienes-somos',
    title: 'Quiénes somos | Isaminga Digital',
    description:
      'Isaminga Digital es una consultora de transformación digital con presencia en el sur de Chile, dirigida por Marcelo Jaramillo.',
    nav: 'Quiénes somos',
    breadcrumb: 'Quiénes somos',
    sections: ['quienes-somos'],
  },
  {
    slug: 'contacto',
    title: 'Contacto en Temuco | Isaminga Digital',
    description:
      'Conversemos sobre tu empresa. Oficina en Trizano 250, Temuco, con atención presencial y cita previa. Correo y WhatsApp.',
    nav: null,
    breadcrumb: 'Contacto',
    sections: ['contacto'],
  },
]
