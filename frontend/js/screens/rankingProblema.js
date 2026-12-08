import { auth } from '../state.js'
import { escaparHtml } from '../utils/escape.js'
import { obtenerRankingProblema } from '../data/rankingProblemaDatos.js'
import { obtenerResultadoProblema } from '../services/resultadosProblemas.js'

const LENGUAJES = {
  python: 'Python 3',
  cpp: 'C++17',
  java: 'Java 17'
}

export function montarRankingProblema(vista, { params }) {
  const codigo = String(params[0] ?? '').toUpperCase()
  const ranking = obtenerRankingProblema(codigo)

  if (!ranking) {
    vista.innerHTML = `
      <main class="ranking-problema">
        <h1>Ranking no disponible</h1>
        <p>No se encontró un ranking para este problema.</p>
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

  const resultadoGuardado = obtenerResultadoProblema(codigo)

  const envioActual =
    resultadoGuardado && Number.isFinite(resultadoGuardado.tiempo)
      ? {
          usuario: nombreUsuario,
          tiempo: resultadoGuardado.tiempo,
          lenguaje: LENGUAJES[resultadoGuardado.lenguaje] ?? 'Desconocido',
          actual: true
        }
      : null

  const participantes = [...ranking.participantes, ...(envioActual ? [envioActual] : [])].sort(
    (a, b) => a.tiempo - b.tiempo
  )

  const posicionActual = participantes.findIndex((participante) => participante.actual) + 1

  const filas = participantes
    .map((participante, indice) => {
      const posicion = indice + 1
      const nombre = escaparHtml(participante.usuario)
      const inicial = escaparHtml(participante.usuario.charAt(0).toUpperCase())
      const clase = participante.actual ? 'ranking-problema__fila-actual' : ''
      const medalla = posicion <= 3 ? 'ranking-problema__medalla' : ''
      const lenguaje = escaparHtml(participante.lenguaje)

      return `
        <tr class="${clase}">
          <td>
            <span class="${medalla}">${posicion <= 3 ? '♙ ' : ''}${posicion}</span>
          </td>
          <td>
            <div class="ranking-problema__usuario">
              <span class="ranking-problema__avatar">${inicial}</span>
              <strong>${nombre}</strong>
              ${
                participante.actual
                  ? '<span class="ranking-problema__distintivo">Tu mejor envío</span>'
                  : ''
              }
            </div>
          </td>
          <td>${participante.tiempo} ms</td>
          <td><span class="ranking-problema__lenguaje">${lenguaje}</span></td>
        </tr>
      `
    })
    .join('')

  const nombreProblema = escaparHtml(ranking.nombre)
  const categoria = escaparHtml(ranking.categoria)
  const tituloProblema = `${codigo} ${nombreProblema}`
  const enlaceProblema = `#/problema/${codigo}?reanudar=1`

  vista.innerHTML = `
    <main class="ranking-problema">
      <div class="ranking-problema__navegacion">
        <nav class="migas" aria-label="Ruta de navegación">
          <a href="#/problemas">Problemas</a>
          <span aria-hidden="true">/</span>
          <a href="${enlaceProblema}">${tituloProblema}</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Ranking</span>
        </nav>

        <a class="btn btn--sm btn--ghost" href="${enlaceProblema}">
          ← Volver al problema
        </a>
      </div>

      <header class="ranking-problema__encabezado">
        <span class="ranking__etiqueta">RANKING DEL PROBLEMA</span>
        <h1>Envíos más rápidos de ${tituloProblema}</h1>
        <p>Compara los tiempos de las soluciones aceptadas.</p>
      </header>

      <section class="ranking-problema__resumen">
        <div>
          <span class="ranking-problema__codigo">⌘</span>
          <div>
            <strong>${tituloProblema}</strong>
            <p>Nivel ${ranking.dificultad} · ${categoria}</p>
          </div>
        </div>
        <div class="ranking-problema__total">
          <strong>${participantes.length}</strong>
          <span>envíos mostrados</span>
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

        ${
          envioActual
            ? `<p class="ranking-problema__nota">
                Tu mejor tiempo aceptado es de ${envioActual.tiempo} ms.
                Ocupas la posición ${posicionActual} en esta clasificación de demostración.
              </p>`
            : `<p class="ranking-problema__nota">
                Todavía no tienes una solución aceptada registrada para este problema.
              </p>`
        }

        <p class="ranking-problema__nota">
          ⓘ Los participantes de referencia son simulados.
          Los tiempos de tus soluciones aceptadas proceden del juez.
          Esta clasificación no representa posiciones oficiales de Codeforces.
        </p>
      </section>
    </main>
  `
}
