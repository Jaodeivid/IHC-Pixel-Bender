import { escaparHtml } from '../utils/escape.js'
import { evaluarCodigo } from '../services/juezService.js'
import { registrarResultadoProblema } from '../services/resultadosProblemas.js'
import {
  registrarEnvio,
  obtenerSesionProgreso
} from '../services/progresoService.js'

const LENGUAJES = {
  python: {
    nombre: 'Python 3',
    codigo: 'def main():\n    pass\n\nif __name__ == "__main__":\n    main()'
  },
  cpp: {
    nombre: 'C++17',
    codigo: '#include <iostream>\nusing namespace std;\n\nint main() {\n    return 0;\n}'
  },
  java: {
    nombre: 'Java 17',
    codigo: 'public class Main {\n    public static void main(String[] args) {\n    }\n}'
  }
}

const ESTADOS = {
  accepted: 'Aceptado',
  wrong_answer: 'Respuesta incorrecta',
  time_limit: 'Tiempo excedido',
  compilation_error: 'Error de compilación',
  runtime_error: 'Error de ejecución'
}

export function crearEditorProblema({ data, titulo, casos, soluciones, contenidoEstatico }) {
  const clave = `editorProblema:${data.code}`
  let borradores = {}
  let veredicto = null

  try {
    const guardado = JSON.parse(window.sessionStorage.getItem(clave) ?? '{}')
    borradores = guardado.borradores ?? {}
    veredicto = guardado.veredicto ?? null
  } catch {
    borradores = {}
  }

  const guardar = () => {
    try {
      window.sessionStorage.setItem(clave, JSON.stringify({ borradores, veredicto }))
    } catch {
      return
    }
  }

  const codigoActual = (lenguaje) =>
    borradores[lenguaje] ?? soluciones?.[lenguaje]?.codigo ?? LENGUAJES[lenguaje].codigo

  const nombreLenguaje = (lenguaje) => LENGUAJES[lenguaje].nombre

  const cambiarCodigo = (lenguaje, codigo) => {
    borradores[lenguaje] = codigo
    veredicto = null
    guardar()
  }

  const bloquesComparacion = (prueba) => `
    <div class="ejemplo__par">
      <div><span class="ejemplo__et">Entrada</span><pre>${escaparHtml(prueba.entrada)}</pre></div>
      <div><span class="ejemplo__et">Salida esperada</span><pre>${escaparHtml(prueba.esperada)}</pre></div>
      <div><span class="ejemplo__et">Tu salida</span><pre>${escaparHtml(prueba.salida || 'Sin salida')}</pre></div>
    </div>
    ${prueba.detalle ? `<pre>${escaparHtml(prueba.detalle)}</pre>` : ''}
  `

  const resultadoHtml = (resultado) => {
    const prueba = resultado.pruebas[0]
    const correcto = prueba.estado === 'accepted'
    return `
      <h3 class="ejemplo__titulo resultado-juez--${correcto ? 'correcto' : 'error'}">
        ${correcto ? 'Resultado correcto' : (ESTADOS[prueba.estado] ?? 'Error de evaluación')}
      </h3>
      <p class="ejemplo__exp">${correcto ? 'Tu salida coincide con la esperada.' : 'Revisa tu código e inténtalo de nuevo.'}</p>
      ${bloquesComparacion(prueba)}
    `
  }

  const renderizarEditor = (lenguaje) => {
    const ejemplo = casos[0]
    const explicacion =
      data.code.toUpperCase() === '4A'
        ? 'Primero se lee el peso de la sandía. Después se comprueba que sea mayor que 2 y que sea par. Si ambas condiciones se cumplen, se muestra YES. En caso contrario, se muestra NO.'
        : contenidoEstatico?.disenar?.estrategia

    return `
      <h1 class="problema__titulo">${titulo}</h1>
      <h2 class="problema__h2">Implementar</h2>
      <p class="problema__texto">Escribe tu código, ejecuta el ejemplo y envía tu solución al juez.</p>

      <section class="ejemplo" aria-label="Editor de código">
        <div class="codigo-resuelto__cabecera">
          <h3 class="ejemplo__titulo" id="tituloCodigoResuelto">Solución en ${nombreLenguaje(lenguaje)}</h3>
          <label class="codigo-resuelto__selector">
            <span>Lenguaje</span>
            <select id="lenguajeDemostracion">
              ${Object.entries(LENGUAJES)
                .map(
                  ([id, item]) =>
                    `<option value="${id}" ${lenguaje === id ? 'selected' : ''}>${item.nombre}</option>`
                )
                .join('')}
            </select>
          </label>
        </div>
        <div class="editor-juez__panel">
          <pre class="editor-juez__resaltado" aria-hidden="true"><code id="codigoResaltado"></code></pre>
          <textarea id="codigoDemostracion" class="editor-juez" aria-label="Código fuente" spellcheck="false" autocapitalize="off" autocomplete="off" maxlength="30000" rows="15" wrap="off">\n${escaparHtml(codigoActual(lenguaje))}</textarea>
        </div>
        <p class="ejemplo__exp">Lee los datos de la entrada estándar y escribe únicamente la salida solicitada. En Java, utiliza la clase Main.</p>
      </section>

      ${
        explicacion
          ? `<section class="ejemplo" aria-label="Explicación del código">
        <h3 class="ejemplo__titulo">¿Cómo funciona?</h3>
        <p class="ejemplo__exp">${escaparHtml(explicacion)}</p>
      </section>`
          : ''
      }

      <section class="ejemplo" aria-label="Prueba de ejemplo">
        <h3 class="ejemplo__titulo">Prueba de ejemplo</h3>
        ${
          ejemplo
            ? `<div class="ejemplo__par">
          <div><span class="ejemplo__et">Entrada</span><pre>${escaparHtml(ejemplo.input)}</pre></div>
          <div><span class="ejemplo__et">Salida</span><pre>${escaparHtml(ejemplo.output)}</pre></div>
        </div>`
            : '<p class="ejemplo__exp">Este problema todavía no tiene casos de prueba registrados.</p>'
        }
      </section>

      <div class="codigo-resuelto__cabecera">
        <button type="button" class="btn btn--sm btn--ghost" data-ruta-accion="ejecutar" ${ejemplo ? '' : 'disabled'}>▶ Ejecutar ejemplo</button>
      </div>

      <details class="ejemplo ejemplo--plegable consola" id="resultadoEjecucion">
        <summary class="ejemplo__cabecera">
          <h3 class="ejemplo__titulo">Área de resultados</h3>
          <span class="consola__estado" id="estadoConsola" role="status">Sin ejecutar</span>
        </summary>
        <div class="ejemplo__cuerpo" id="salidaEjecucion" aria-live="polite">
          <p class="ejemplo__exp">Ejecuta el ejemplo para comprobar tu salida.</p>
        </div>
      </details>

      <p class="problema__texto">Pulsa «Enviar al juez» para evaluar todos los casos de prueba disponibles.</p>
      <dialog class="modal-salir-ruta" id="confirmarEnvioJuez" aria-labelledby="tituloEnvioJuez">
        <section class="ejemplo">
          <h3 class="ejemplo__titulo" id="tituloEnvioJuez">¿Enviar tu solución?</h3>
          <p class="ejemplo__exp">Se evaluará tu código con todos los casos registrados.</p>
          <div class="codigo-resuelto__cabecera">
            <button class="btn btn--sm" type="button" data-ruta-accion="confirmar-envio">Enviar solución</button>
            <button class="btn btn--sm btn--ghost" type="button" data-ruta-accion="cancelar-envio">Seguir editando</button>
          </div>
        </section>
      </dialog>
    `
  }

  const renderizarVeredicto = (lenguaje, base) => {
    const resultado = veredicto?.lenguaje === lenguaje ? veredicto.resultado : null
    const correcto = resultado?.estado === 'accepted'
    const tono = !resultado ? 'neutro' : correcto ? 'correcto' : 'error'
    const estado = resultado
      ? (ESTADOS[resultado.estado] ?? 'Error de evaluación')
      : 'Sin evaluación'
    const pruebas = resultado?.pruebas ?? []
    const tiempos = pruebas.map((prueba) => prueba.tiempo).filter(Number.isFinite)

    return `
      <h1 class="problema__titulo">${titulo}</h1>
      <h2 class="problema__h2">Veredicto del juez</h2>
      <p class="problema__texto">Consulta el resultado de la evaluación y vuelve al editor si necesitas corregir tu código.</p>

      <section class="ejemplo ${correcto ? 'veredicto-aceptado' : ''}" aria-label="Resultado de la evaluación">
        <div class="veredicto-aceptado__contenido">
          <span class="resultado-juez--${tono}" aria-hidden="true">${!resultado ? '–' : correcto ? '✓' : '✕'}</span>
          <div>
            <h3 class="veredicto-aceptado__titulo resultado-juez--${tono}">${estado}</h3>
            <p class="ejemplo__exp">${resultado ? `${pruebas.filter((prueba) => prueba.estado === 'accepted').length} de ${resultado.total} pruebas superadas.` : 'Vuelve al paso 4 y envía tu solución.'}</p>
          </div>
        </div>
      </section>

      <section class="ejemplo" aria-label="Detalles del envío">
        <h3 class="ejemplo__titulo">Detalles del envío</h3>
        <dl class="lateral__datos">
          <div><dt>Problema</dt><dd>${titulo}</dd></div>
          <div><dt>Lenguaje</dt><dd>${nombreLenguaje(lenguaje)}</dd></div>
          <div><dt>Estado</dt><dd>${estado}</dd></div>
          <div><dt>Tiempo máximo medido</dt><dd>${tiempos.length ? `${Math.max(...tiempos)} ms` : '—'}</dd></div>
        </dl>
      </section>

      <section class="ejemplo" aria-label="Resultados de las pruebas">
        <h3 class="ejemplo__titulo">Resultados de las pruebas</h3>
        <div class="resultados-pruebas__contenedor" role="region" aria-label="Tabla de resultados de las pruebas" tabindex="0">
          <table class="resultados-pruebas__tabla">
            <thead><tr><th scope="col">Prueba</th><th scope="col">Entrada</th><th scope="col">Esperada</th><th scope="col">Obtenida</th><th scope="col">Estado</th></tr></thead>
            <tbody>
              ${pruebas
                .map(
                  (prueba, i) => `
                <tr>
                  <th scope="row">${i + 1}</th>
                  <td><pre>${escaparHtml(prueba.entrada)}</pre></td>
                  <td><pre>${escaparHtml(prueba.esperada)}</pre></td>
                  <td><pre>${escaparHtml(prueba.salida || '—')}</pre></td>
                  <td><span class="resultados-pruebas__estado resultado-juez--${prueba.estado === 'accepted' ? 'correcto' : 'error'}">${ESTADOS[prueba.estado] ?? 'Error'}</span></td>
                </tr>
                ${prueba.detalle ? `<tr><td colspan="5"><pre>${escaparHtml(prueba.detalle)}</pre></td></tr>` : ''}
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
        <p class="resultados-pruebas__nota">
          Evaluación real de los casos disponibles para este problema.
          El tiempo de tu envío se utilizará para compararlo con el ranking de demostración.
        </p>
        ${
          correcto
            ? `<a class="btn problema__ver-ranking" href="${base}/ranking" data-ranking-problema>♜ Ver ranking del problema →</a>`
            : ''
        }
      </section>
    `
  }

  const limpiar = () => {
    borradores = {}
    veredicto = null
    guardar()
  }

  const ejecutar = (lenguaje, codigo, enviar) =>
    evaluarCodigo(lenguaje, codigo, enviar ? casos : casos.slice(0, 1), data.time_limit_ms)

  const guardarVeredicto = (
  lenguaje,
  resultado,
  codigoFuente,
  sesionEnvio
) => {
  if (sesionEnvio !== obtenerSesionProgreso()) return

  veredicto = { lenguaje, resultado }
  guardar()

  registrarResultadoProblema(data.code, lenguaje, resultado)

  registrarEnvio({
    codigo: data.code,
    problema: titulo,
    lenguaje: nombreLenguaje(lenguaje),
    veredicto: resultado.estado,
    codigoFuente
  }, sesionEnvio)
}

  return {
    renderizarEditor,
    renderizarVeredicto,
    cambiarCodigo,
    codigoActual,
    resultadoHtml,
    ejecutar,
    guardarVeredicto,
    limpiar
  }
}
