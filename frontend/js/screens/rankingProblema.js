import { auth } from '../state.js'
import { escaparHtml } from '../utils/escape.js'
import { rankingWatermelon } from '../data/rankingProblemaDatos.js'

export function montarRankingProblema(vista, { params }) {
  const codigo = (params[0] ?? '').toUpperCase()

  if (codigo !== '4A') {
    vista.innerHTML = `
      <main class="ranking-problema">
        <h1>Ranking no disponible</h1>
        <p>Por ahora solo está disponible el ranking de 4A · Watermelon.</p>
        <a class="btn" href="#/problemas">Volver a problemas</a>
      </main>
    `
    return
  }

  const metadata = auth.user?.user_metadata ?? {}
  const nombreUsuario =
    metadata.username ||
    metadata.user_name ||
    metadata.nombre ||
    metadata.full_name ||
    auth.user?.email?.split('@')[0] ||
    'Aprendiz'

  const lenguajes = {
    python: 'Python 3',
    cpp: 'C++17',
    java: 'Java 17'
  }

  let envioActual = null

  try {
    const guardado = JSON.parse(window.sessionStorage.getItem('editorProblema:4A') || '{}')

    const veredicto = guardado.veredicto

    if (veredicto?.resultado?.estado === 'accepted') {
      const tiempos = (veredicto.resultado.pruebas ?? [])
        .map((prueba) => prueba.tiempo)
        .filter(Number.isFinite)

      if (tiempos.length > 0) {
        envioActual = {
          usuario: nombreUsuario,
          tiempo: Math.max(...tiempos),
          lenguaje: lenguajes[veredicto.lenguaje] ?? 'Desconocido',
          actual: true
        }
      }
    }
  } catch {
    envioActual = null
  }

  const participantes = [
    ...rankingWatermelon.participantes,
    ...(envioActual ? [envioActual] : [])
  ].sort((a, b) => a.tiempo - b.tiempo)

  const filas = participantes
    .map((participante, indice) => {
      const posicion = indice + 1
      const nombre = escaparHtml(participante.usuario)
      const inicial = escaparHtml(participante.usuario.charAt(0).toUpperCase())
      const clase = participante.actual ? 'ranking-problema__fila-actual' : ''
      const medalla = posicion <= 3 ? 'ranking-problema__medalla' : ''

      return `
        <tr class="${clase}">
          <td>
            <span class="${medalla}">${posicion <= 3 ? '♙ ' : ''}${posicion}</span>
          </td>
          <td>
            <div class="ranking-problema__usuario">
              <span class="ranking-problema__avatar">${inicial}</span>
              <strong>${nombre}</strong>
              ${participante.actual ? '<span class="ranking-problema__distintivo">Tu envío</span>' : ''}
            </div>
          </td>
          <td>${participante.tiempo} ms</td>
          <td><span class="ranking-problema__lenguaje">${participante.lenguaje}</span></td>
        </tr>
      `
    })
    .join('')

  vista.innerHTML = `
    <main class="ranking-problema">
      <div class="ranking-problema__navegacion">
        <nav class="migas" aria-label="Ruta de navegación">
          <a href="#/problemas">Problemas</a>
          <span aria-hidden="true">/</span>
          <a href="#/problema/4A?reanudar=1">4A Watermelon</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Ranking</span>
        </nav>

        <a class="btn btn--sm btn--ghost" href="#/problema/4A?reanudar=1">
          ← Volver al problema
        </a>
      </div>

      <header class="ranking-problema__encabezado">
        <span class="ranking__etiqueta">RANKING DEL PROBLEMA</span>
        <h1>Envíos más rápidos de 4A Watermelon</h1>
        <p>Compara los tiempos de las soluciones aceptadas.</p>
      </header>

      <section class="ranking-problema__resumen">
        <div>
          <span class="ranking-problema__codigo">⌘</span>
          <div>
            <strong>A. Watermelon</strong>
            <p>Nivel 800 · Inicial · Matemáticas</p>
          </div>
        </div>
        <div class="ranking-problema__total">
          <strong>${rankingWatermelon.enviosAceptados}</strong>
          <span>envíos aceptados</span>
        </div>
      </section>

      <section class="ranking-problema__panel">
        <div class="ranking-problema__tabla-contenedor">
          <table class="ranking-problema__tabla">
            <thead>
              <tr>
                <th scope="col">Posición</th>
                <th scope="col">Usuario</th>
                <th scope="col">Tiempo</th>
                <th scope="col">Lenguaje</th>
              </tr>
            </thead>
            <tbody>${filas}</tbody>
          </table>
        </div>

        <p class="ranking-problema__nota">
          ⓘ Los participantes de referencia son simulados.
          ${
            envioActual
              ? 'Tu tiempo corresponde a una ejecución aceptada por el juez.'
              : 'Envía una solución aceptada para comparar tu tiempo.'
          }
          Esta clasificación es de demostración.
        </p>
      </section>
    </main>
  `
}
