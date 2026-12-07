import { auth } from '../state.js'
import {
  crearCargaRanking,
  crearRankingVacio,
  crearErrorRanking,
  crearTablaRanking
} from '../components/estadosRanking.js'
import { participantesRanking, clasificacionActual, factoresPeriodo } from '../data/rankingDatos.js'
import { obtenerEstadisticasProblemas } from '../services/resultadosProblemas.js'

export function montarRanking(vista) {
  let periodo = 'semana'
  let pais = 'todos'
  let estado = 'cargando'
  let temporizador = null

  const usuario = auth.user
  const metadata = usuario?.user_metadata ?? {}
  const nombreUsuario =
    metadata.username ||
    metadata.user_name ||
    metadata.nombre ||
    metadata.full_name ||
    usuario?.email?.split('@')[0] ||
    'Aprendiz'

  const paises = [...new Set(participantesRanking.map((participante) => participante.pais))].sort()

  vista.innerHTML = `
    <main class="ranking">
      <header class="ranking__encabezado">
        <div>
          <span class="ranking__etiqueta">COMUNIDAD</span>
          <h1>Ranking</h1>
          <p>Compara tu progreso y encuentra tu próximo reto.</p>
        </div>

        <label class="ranking__pais">
          <span aria-hidden="true">◎</span>
          <select aria-label="Filtrar por país" data-ranking-pais>
            <option value="todos">Todos los países</option>
            ${paises.map((nombre) => `<option value="${nombre}">${nombre}</option>`).join('')}
          </select>
        </label>
      </header>

      <div class="ranking__periodos" role="group" aria-label="Período del ranking">
        <button class="ranking__periodo is-active" data-periodo="semana" type="button">Esta semana</button>
        <button class="ranking__periodo" data-periodo="mes" type="button">Este mes</button>
        <button class="ranking__periodo" data-periodo="siempre" type="button">Siempre</button>
      </div>

      <section class="ranking__panel" aria-live="polite"></section>
    </main>
  `

  const panel = vista.querySelector('.ranking__panel')

  function obtenerParticipantes() {
    const factor = factoresPeriodo[periodo]

    return participantesRanking
      .filter((participante) => pais === 'todos' || participante.pais === pais)
      .map((participante) => ({
        ...participante,
        resueltos: participante.resueltos * factor,
        puntos: participante.puntos * factor
      }))
      .sort((a, b) => b.puntos - a.puntos)
  }

  function mostrarEstado() {
    if (estado === 'cargando') {
      panel.innerHTML = crearCargaRanking()
      return
    }

    if (estado === 'error') {
      panel.innerHTML = crearErrorRanking()
      return
    }

    if (estado === 'vacio') {
      panel.innerHTML = crearRankingVacio()
      return
    }

    const estadisticas = obtenerEstadisticasProblemas()

    const clasificacionUsuario = {
      ...clasificacionActual,
      posicion: estadisticas.resueltos > 0 ? clasificacionActual.posicion : null,
      resueltos: estadisticas.resueltos,
      puntos: estadisticas.puntos
    }

    panel.innerHTML = crearTablaRanking(
      obtenerParticipantes(),
      nombreUsuario,
      clasificacionUsuario,
      periodo,
      pais
    )
  }

  function simularCarga(resultado = 'datos') {
    clearTimeout(temporizador)
    estado = 'cargando'
    mostrarEstado()

    temporizador = setTimeout(() => {
      if (!vista.isConnected) return
      estado = resultado
      mostrarEstado()
    }, 1200)
  }

  vista.addEventListener('click', (evento) => {
    const botonPeriodo = evento.target.closest('[data-periodo]')

    if (botonPeriodo) {
      periodo = botonPeriodo.dataset.periodo

      vista.querySelectorAll('[data-periodo]').forEach((boton) => {
        const activo = boton.dataset.periodo === periodo
        boton.classList.toggle('is-active', activo)
        boton.setAttribute('aria-pressed', String(activo))
      })

      simularCarga()
      return
    }

    if (evento.target.closest('[data-ranking-accion="reintentar"]')) {
      simularCarga()
    }
  })

  vista.querySelector('[data-ranking-pais]').addEventListener('change', (evento) => {
    pais = evento.target.value
    simularCarga()
  })

  vista.querySelectorAll('[data-periodo]').forEach((boton) => {
    boton.setAttribute('aria-pressed', String(boton.dataset.periodo === periodo))
  })

  simularCarga()

  window.mostrarEstadoRanking = (nuevoEstado) => {
    if (!['cargando', 'vacio', 'error', 'datos'].includes(nuevoEstado)) return
    clearTimeout(temporizador)
    estado = nuevoEstado
    mostrarEstado()
  }
}
