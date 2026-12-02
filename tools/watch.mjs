/**
 * Modo de trabajo local: sirve la raíz del repo (lo mismo que publica GitHub
 * Pages) y regenera las páginas cada vez que cambia algo en src/, css/ o js/.
 * Los cambios de css/ y js/ también regeneran, porque las páginas llevan un
 * ?v=<hash> de esos archivos.
 *
 *   npm run dev            -> http://localhost:8080
 *   npm run dev -- --port=8090
 *
 * El servidor responde sin caché, así que basta con F5.
 */
import { spawn, spawnSync } from 'node:child_process'
import { watch } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const port = (process.argv.find((a) => a.startsWith('--port=')) || '--port=8080').split('=')[1]

function build(motivo) {
  const inicio = Date.now()
  const r = spawnSync(process.execPath, [join(ROOT, 'tools', 'build.mjs'), '--out=.'], { cwd: ROOT, encoding: 'utf8' })
  const hora = new Date().toLocaleTimeString('es-CL', { hour12: false })
  if (r.status === 0) console.log(`[${hora}] regenerado (${motivo}) en ${Date.now() - inicio} ms`)
  else console.log(`[${hora}] el build falló (${motivo}):\n${(r.stderr || r.stdout).trim()}`)
}

build('inicio')

const servidor = spawn(process.execPath, [join(ROOT, 'tools', 'serve.mjs'), '.', `--port=${port}`], { cwd: ROOT, stdio: 'inherit' })
servidor.on('exit', (code) => process.exit(code ?? 0))
process.on('SIGINT', () => { servidor.kill(); process.exit(0) })

// fs.watch recursivo funciona en Windows y macOS; en Linux requiere Node 20+.
let temporizador = null
function programar(archivo) {
  clearTimeout(temporizador)
  temporizador = setTimeout(() => build(archivo || 'cambio'), 300)
}
for (const dir of ['src', 'css', 'js']) {
  watch(join(ROOT, dir), { recursive: true }, (_, archivo) => programar(`${dir}/${archivo}`))
}
console.log('vigilando src/, css/ y js/; Ctrl+C para salir')
