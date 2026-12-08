import { obtenerProblema } from '../services/problemasService.js'
import { escaparHtml } from '../utils/escape.js'
import { crearRutaGuiada } from '../components/rutaGuiada.js'
import { crearEditorProblema } from '../components/editorProblema.js'
import { obtenerCasosJuez } from '../data/casosJuez.js'
import { obtenerSolucionesDemostracion } from '../data/solucionesDemostracion.js'
import {
  obtenerContenidoEstatico,
  renderizarPasoEstatico
} from '../data/problemasContenidoEstatico.js'
import { crearModalSalirRuta } from '../components/modalSalirRuta.js'
import { crearCargaProblema, crearErrorProblema } from '../components/estadosProblema.js'
import { obtenerSesionProgreso } from '../services/progresoService.js'

const TABS = [
  { id: '', etiqueta: 'Enunciado' },
  { id: 'solucion', etiqueta: 'Solución explicada' },
  { id: 'discusion', etiqueta: 'Discusión' }
]

const letra = (codigo) => codigo.replace(/^\d+/, '')

let transicionPendiente = null

const CLAVE_RUTA = (codigo) => (codigo === '4A' ? 'rutaGuiada4A' : `rutaGuiada${codigo}`)

const leerProgresoRuta = (claveRuta) => {
  try {
    const guardado = window.sessionStorage.getItem(claveRuta)
    if (!guardado) return null

    const progreso = JSON.parse(guardado)

    if (
      !progreso ||
      (progreso.ultimoPaso !== undefined && !Number.isInteger(progreso.ultimoPaso)) ||
      !Number.isInteger(progreso.pasoEnunciado) ||
      !Number.isInteger(progreso.pasoSolucion) ||
      !['python', 'cpp', 'java'].includes(progreso.lenguaje)
    ) {
      return null
    }

    const pasoEnunciado =
      progreso.pasoEnunciado >= 1 && progreso.pasoEnunciado <= 2 ? progreso.pasoEnunciado : 1

    const pasoSolucion =
      progreso.pasoSolucion >= 3 && progreso.pasoSolucion <= 5 ? progreso.pasoSolucion : 3

    const ultimoPaso =
      progreso.ultimoPaso >= 1 && progreso.ultimoPaso <= 5
        ? progreso.ultimoPaso
        : pasoSolucion >= 4
          ? pasoSolucion
          : pasoEnunciado

    return {
      pasoEnunciado,
      pasoSolucion,
      ultimoPaso,
      lenguaje: progreso.lenguaje
    }
  } catch {
    return null
  }
}

const guardarProgresoRuta = (progreso, claveRuta) => {
  try {
    window.sessionStorage.setItem(claveRuta, JSON.stringify(progreso))
  } catch {
    return
  }
}

const limpiarProgresoRuta = (claveRuta) => {
  try {
    window.sessionStorage.removeItem(claveRuta)
  } catch {
    return
  }
}

/** Convierte cada bloque "ejemplo" en una sección plegable (progressive disclosure, Nielsen #6). */
const hacerPlegables = (raiz) => {
  raiz?.querySelectorAll('section.ejemplo').forEach((sec) => {
    const titulo = sec.querySelector(':scope > .ejemplo__titulo')
    if (!titulo || sec.closest('dialog') || sec.id === 'resultadoEjecucion') return
    if (sec.querySelector('textarea')) return
    const det = document.createElement('details')
    det.className = 'ejemplo ejemplo--plegable'
    det.open = true
    const label = sec.getAttribute('aria-label')
    if (label) det.setAttribute('aria-label', label)
    const sum = document.createElement('summary')
    sum.className = 'ejemplo__cabecera'
    sum.append(titulo)
    const cuerpo = document.createElement('div')
    cuerpo.className = 'ejemplo__cuerpo'
    cuerpo.append(...sec.childNodes)
    det.append(sum, cuerpo)
    sec.replaceWith(det)
  })
}

export function montarProblema(vista, { params }) {
  const [codigoCrudo = '', seccionCruda = ''] = params
  const codigo = codigoCrudo.toUpperCase()
  let seccion = TABS.some((t) => t.id === seccionCruda) ? seccionCruda : ''
  const pasoTransicion =
    transicionPendiente?.codigo === codigo && transicionPendiente?.seccion === seccion
      ? transicionPendiente.paso
      : null

  transicionPendiente = null

  vista.innerHTML = `<main class="problema">${crearCargaProblema()}</main>`
  const main = vista.querySelector('main')
  main.addEventListener('click', (evento) => {
    const boton = evento.target.closest('[data-problema-accion="reintentar"]')

    if (!boton || !main.contains(boton)) return

    montarProblema(vista, { params })
  })
  vista.insertAdjacentHTML('beforeend', crearModalSalirRuta())
  const modalSalir = vista.querySelector('.modal-salir-ruta')
  let destinoSalida = '#/ruta-guiada'
  const limpiarIntercepcion = () => {
    document.removeEventListener('click', interceptarNavegacion, true)
    window.removeEventListener('hashchange', verificarSalida)
  }

  const interceptarNavegacion = (evento) => {
    if (!main.isConnected) {
      limpiarIntercepcion()
      return
    }

    const enlace = evento.target.closest('#nav a[href^="#/"]')
    if (!enlace) return

    evento.preventDefault()
    destinoSalida = enlace.getAttribute('href')

    if (!modalSalir.open) {
      modalSalir.showModal()
    }
  }

  const verificarSalida = () => {
    if (!main.isConnected) {
      limpiarIntercepcion()
    }
  }

  document.addEventListener('click', interceptarNavegacion, true)
  window.addEventListener('hashchange', verificarSalida)

  modalSalir.addEventListener('click', (evento) => {
    const accion = evento.target.closest('[data-modal-accion]')?.dataset.modalAccion

    if (accion === 'cerrar' || accion === 'continuar') {
      modalSalir.close()
    }
  })

  const noEncontrado = (mensaje) => {
    main.innerHTML = `
      <div class="banner banner--warning" role="alert">
        <span class="banner__icon" aria-hidden="true">!</span>
        <div class="banner__body">
          <span class="banner__title">${mensaje.titulo}</span>
          <span>${mensaje.texto}</span>
        </div>
      </div>
      <p><a class="btn btn--sm" href="#/problemas">Ver todos los problemas</a></p>`
  }

  obtenerProblema(codigo)
    .then(({ data, error }) => {
      if (!main.isConnected) return

      if (error) {
        main.innerHTML = crearErrorProblema()
        return
      }

      if (!data) {
        return noEncontrado({
          titulo: 'Ese problema no existe',
          texto: `No encontramos «${escaparHtml(codigoCrudo)}». Búscalo en el catálogo.`
        })
      }

      document.title = `${data.code} · ${data.title} | Codeforces`

      const base = `#/problema/${encodeURIComponent(data.code)}`
      const etiquetas = (data.problem_tags ?? []).map((pt) => pt.tags).filter(Boolean)
      const ejemplos = [...(data.problem_examples ?? [])].sort((a, b) => a.position - b.position)
      const titulo = `${escaparHtml(letra(data.code))}. ${escaparHtml(data.title)}`
      const soluciones = obtenerSolucionesDemostracion(data.code)
      const contenidoEstatico = obtenerContenidoEstatico(data.code)
      const claveProgresoRuta = CLAVE_RUTA(data.code.toUpperCase())
      modalSalir.addEventListener('click', (evento) => {
        if (evento.target.closest('[data-modal-accion="guardar"]')) {
          guardarEstadoActual()
          modalSalir.close()
          transicionPendiente = null
          limpiarIntercepcion()
          window.location.hash = destinoSalida
        }
      })
      const lenguajeInicial = 'python'
      const esSandia = data.code.toUpperCase() === '4A'
      const maximoPaso = 5
      const mostrarRuta = seccion !== 'discusion'

      const progresoGuardado = leerProgresoRuta(claveProgresoRuta)

      const progresoRuta = progresoGuardado ?? {
        pasoEnunciado: 1,
        pasoSolucion: 3,
        ultimoPaso: 1,
        lenguaje: lenguajeInicial
      }

      let lenguajeSeleccionado = progresoRuta.lenguaje
      const casos = obtenerCasosJuez(data, contenidoEstatico)
      const editor = crearEditorProblema({ data, titulo, casos, soluciones, contenidoEstatico })
      let ejecutando = false

      let pasoActual =
        seccion === 'solucion' ? progresoRuta.pasoSolucion : progresoRuta.pasoEnunciado

      const reanudarRuta = mostrarRuta && progresoGuardado !== null

      if (mostrarRuta && reanudarRuta && progresoGuardado && pasoTransicion === null) {
        const pasoGuardado = Math.min(progresoRuta.ultimoPaso, maximoPaso)
        const seccionGuardada = pasoGuardado >= 3 ? 'solucion' : ''

        if (seccionGuardada !== seccion) {
          transicionPendiente = {
            codigo,
            seccion: seccionGuardada,
            paso: pasoGuardado
          }

          window.location.hash = `${base}${seccionGuardada ? '/solucion' : ''}`
          return
        }

        pasoActual = pasoGuardado
      }

      if (
        mostrarRuta &&
        pasoTransicion !== null &&
        ((seccion === '' && pasoTransicion <= 2) ||
          (seccion === 'solucion' && pasoTransicion >= 3 && pasoTransicion <= 5))
      ) {
        pasoActual = pasoTransicion
      }

      const guardarEstadoActual = () => {
        if (seccion === '') {
          progresoRuta.pasoEnunciado = pasoActual
        }

        if (seccion === 'solucion') {
          progresoRuta.pasoSolucion = pasoActual
        }
        progresoRuta.ultimoPaso = pasoActual
        progresoRuta.lenguaje = lenguajeSeleccionado
        guardarProgresoRuta(progresoRuta, claveProgresoRuta)
      }

      const proximamente = (texto) => `
      <div class="banner banner--warning">
        <span class="banner__icon" aria-hidden="true">!</span>
        <div class="banner__body">
          <span class="banner__title">Próximamente</span>
          <span>${texto}</span>
        </div>
      </div>`

      const contenidoEnunciadoOriginal = `
      <h1 class="problema__titulo">${titulo}</h1>
      ${data.summary ? `<p class="problema__resumen">${escaparHtml(data.summary)}</p>` : ''}
      <h2 class="problema__h2">Enunciado</h2>
      <p class="problema__texto">${escaparHtml(data.statement)}</p>

      <div class="problema__entrada-salida">
        <section class="ejemplo" aria-label="Descripción de la entrada">
          <h3 class="ejemplo__titulo">Entrada</h3>
          <p class="ejemplo__exp">${escaparHtml(data.input_description || 'Consulta el formato de entrada indicado en el enunciado.')}</p>
        </section>
        <section class="ejemplo" aria-label="Descripción de la salida">
          <h3 class="ejemplo__titulo">Salida</h3>
          <p class="ejemplo__exp">${escaparHtml(data.output_description || 'Imprime el resultado solicitado por el problema.')}</p>
        </section>
      </div>

      <h2 class="problema__h2">Ejemplo</h2>
      ${
        ejemplos
          .map(
            (e, i) => `
            <section class="ejemplo" aria-label="Ejemplo ${i + 1}">
              <h3 class="ejemplo__titulo">Ejemplo ${i + 1}</h3>
              <div class="ejemplo__par">
                <div>
                  <span class="ejemplo__et">Entrada</span>
                  <pre>${escaparHtml(e.input)}</pre>
                </div>
                <div>
                  <span class="ejemplo__et">Salida</span>
                  <pre>${escaparHtml(e.output)}</pre>
                </div>
              </div>
              ${e.explanation ? `<p class="ejemplo__exp">${escaparHtml(e.explanation)}</p>` : ''}
            </section>`
          )
          .join('') ||
        '<p class="problema__texto">No hay ejemplos registrados para este problema.</p>'
      }`

      const contenidoEnunciado = contenidoEstatico
        ? `<h1 class="problema__titulo">${titulo}</h1>${renderizarPasoEstatico(data, 1, escaparHtml)}`
        : contenidoEnunciadoOriginal

      const contenidoEntenderOriginal = `
      <h1 class="problema__titulo">${titulo}</h1>
      <h2 class="problema__h2">Entender el problema</h2>
      <p class="problema__texto">
        Pete y Billy necesitan dividir una sandía en dos partes.
        Ambas deben pesar un número par de kilos y tener un peso mayor que cero.
      </p>

      <section class="ejemplo" aria-label="Ejemplo de división válida">
        <h3 class="ejemplo__titulo">¿Por qué 8 funciona?</h3>
        <div class="ejemplo__par">
          <div>
            <span class="ejemplo__et">Peso total</span>
            <pre>8 kg</pre>
          </div>
          <div>
            <span class="ejemplo__et">División posible</span>
            <pre>2 + 6</pre>
          </div>
        </div>
        <p class="ejemplo__exp">
          Las dos partes son pares y positivas. Por eso la respuesta es YES.
        </p>
      </section>

      <section class="ejemplo" aria-label="Ejemplo de división inválida">
        <h3 class="ejemplo__titulo">¿Por qué 2 no funciona?</h3>
        <div class="ejemplo__par">
          <div>
            <span class="ejemplo__et">Peso total</span>
            <pre>2 kg</pre>
          </div>
          <div>
            <span class="ejemplo__et">Resultado</span>
            <pre>NO</pre>
          </div>
        </div>
        <p class="ejemplo__exp">
          No es posible obtener dos partes pares y positivas a partir de 2 kg.
        </p>
      </section>

      <h2 class="problema__h2">La condición</h2>
      <p class="problema__texto">
        El peso debe ser par y mayor que 2.
        Si el peso es 1, 2 o 3, la respuesta es NO.
      </p>
      <p class="problema__texto">
        Antes de implementar, identifica esta condición y decide cuándo
        corresponde mostrar YES o NO.
      </p>`

      const contenidoEntender = contenidoEstatico
        ? `<h1 class="problema__titulo">${titulo}</h1>${renderizarPasoEstatico(data, 2, escaparHtml)}`
        : esSandia
          ? contenidoEntenderOriginal
          : `<h1 class="problema__titulo">${titulo}</h1>
             <h2 class="problema__h2">Entender el problema</h2>
             <p class="problema__texto">${escaparHtml(data.statement)}</p>
             <p class="problema__texto">Identifica los datos de entrada y las condiciones de la salida.</p>`

      const contenidoDisenarOriginal = `
      <h1 class="problema__titulo">${titulo}</h1>
      <h2 class="problema__h2">Diseñar la solución</h2>
      <p class="problema__texto">
        Definimos la estrategia para resolver el problema antes de programar.
      </p>

      <section class="ejemplo" aria-label="Estrategia de solución">
        <h3 class="ejemplo__titulo">Estrategia</h3>
        <p class="ejemplo__exp">
          Verificar si el peso de la sandía puede dividirse en dos partes
          enteras, positivas y pares.
        </p>
      </section>

      <section class="ejemplo" aria-label="Condición de solución">
        <h3 class="ejemplo__titulo">Condición</h3>
        <p class="ejemplo__exp">
          La división es posible si el peso es mayor que 2 y es un número par.
        </p>
        <pre>w &gt; 2 y w % 2 == 0</pre>
      </section>

      <section class="ejemplo" aria-label="Resultado de solución">
        <h3 class="ejemplo__titulo">Resultado</h3>
        <p class="ejemplo__exp">
          Si se cumple la condición, la respuesta es YES.
          En caso contrario, la respuesta es NO.
        </p>
      </section>

      <section class="ejemplo" aria-label="Ejemplos de aplicación">
        <h3 class="ejemplo__titulo">Ejemplos de aplicación</h3>
        <div class="ejemplo__par">
          <div>
            <span class="ejemplo__et">w = 8</span>
            <pre>YES</pre>
          </div>
          <div>
            <span class="ejemplo__et">w = 2</span>
            <pre>NO</pre>
          </div>
        </div>
        <p class="ejemplo__exp">
          Con 8 kg es posible formar dos partes pares positivas.
          Con 2 kg no es posible.
        </p>
      </section>`

      const contenidoDisenar = contenidoEstatico
        ? `<h1 class="problema__titulo">${titulo}</h1>${renderizarPasoEstatico(data, 3, escaparHtml)}`
        : esSandia
          ? contenidoDisenarOriginal
          : `<h1 class="problema__titulo">${titulo}</h1>
             <h2 class="problema__h2">Diseñar la solución</h2>
             <p class="problema__texto">Organiza tu estrategia antes de programar y comprueba los ejemplos del enunciado.</p>`

      const contenidoSolucion =
        pasoActual === 5
          ? editor.renderizarVeredicto(lenguajeSeleccionado, base)
          : pasoActual === 4
            ? editor.renderizarEditor(lenguajeSeleccionado)
            : contenidoDisenar
      const contenido = {
        '': pasoActual === 2 ? contenidoEntender : contenidoEnunciado,
        solucion: contenidoSolucion,
        discusion: `
        <h1 class="problema__titulo">Discusión</h1>
        ${proximamente('Aquí podrás comentar el problema con otros usuarios.')}`
      }[seccion]

      main.innerHTML = `
      <nav class="migas" aria-label="Ruta de navegación">
        <a href="#/problemas">Problemas</a>
        <span aria-hidden="true">/</span>
        <a href="${base}">${escaparHtml(data.code)}</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">${escaparHtml(data.title)}</span>
      </nav>

      
      <nav class="tabs" aria-label="Secciones del problema">
        ${TABS.map(
          (t) => `
            <a
              class="tabs__tab"
              href="${base}${t.id ? '/' + t.id : ''}"
              ${t.id === seccion ? 'aria-current="page"' : ''}
            >${t.etiqueta}</a>`
        ).join('')}
      </nav>

      <div class="problema__layout">
        <article class="problema__contenido">
          ${contenido}
        </article>

        <div class="problema__laterales">
          <details class="lateral datos-problema">
            <summary class="datos-problema__cabecera">
              <span>Datos del problema</span>
              <span class="datos-problema__flecha" aria-hidden="true"></span>
            </summary>

            <div class="datos-problema__contenido">
              <dl class="lateral__datos">
                <div>
                  <dt>Dificultad</dt>
                  <dd>${data.rating}</dd>
                </div>
                <div>
                  <dt>Tiempo límite</dt>
                  <dd>${data.time_limit_ms / 1000} s</dd>
                </div>
                <div>
                  <dt>Memoria</dt>
                  <dd>${data.memory_limit_mb} MB</dd>
                </div>
                <div>
                  <dt>Etiquetas</dt>
                  <dd>${
                    etiquetas.length
                      ? etiquetas
                          .map(
                            (t) =>
                              `<a class="etiqueta" href="#/problemas?tag=${encodeURIComponent(t.slug)}">${escaparHtml(t.name)}</a>`
                          )
                          .join(' ')
                      : '—'
                  }</dd>
                </div>
              </dl>

              <p class="lateral__nota">
                Puedes ejecutar tu código y revisar el veredicto mediante la ruta guiada.
              </p>

              <a class="btn btn--sm btn--ghost" href="#/problemas">
                Volver a problemas
              </a>
            </div>
          </details>

          ${mostrarRuta ? crearRutaGuiada(pasoActual, maximoPaso) : ''}
        </div>
      </div>`

      const configurarAccesosRuta = () => {
  const pasos = main.querySelectorAll(
    '.ruta-guiada__lista .ruta-guiada__paso'
  )

  pasos.forEach((paso, indice) => {
    const numero = indice + 1

    if (numero >= pasoActual) {
      paso.style.cursor = 'default'
      return
    }

    const boton = document.createElement('button')

    boton.type = 'button'
    boton.className = 'ruta-juez__acceso'
    boton.dataset.rutaAccion = 'ir-paso'
    boton.dataset.paso = String(numero)
    boton.setAttribute('aria-label', `Volver al paso ${numero}`)

    while (paso.firstChild) {
      boton.appendChild(paso.firstChild)
    }

    paso.appendChild(boton)
  })
}

      configurarAccesosRuta()
      hacerPlegables(main.querySelector('.problema__contenido'))

      const mostrarEnConsola = (html, estado, abrir = false) => {
        const consola = main.querySelector('#resultadoEjecucion')
        if (!consola) return
        const etiqueta = consola.querySelector('#estadoConsola')
        consola.querySelector('#salidaEjecucion').innerHTML = html
        etiqueta.textContent = estado
        etiqueta.className = 'consola__estado'
        if (estado.startsWith('✓')) etiqueta.classList.add('resultado-juez--correcto')
        if (estado.startsWith('✕')) etiqueta.classList.add('resultado-juez--error')
        if (abrir) consola.open = true
      }

      const configurarEditor = () => {
        const selector = main.querySelector('#lenguajeDemostracion')
        const campo = main.querySelector('#codigoDemostracion')
        if (!selector || !campo) return

        const resaltado = main.querySelector('#codigoResaltado')

        const sincronizarVista = () => {
          if (!resaltado) return
          resaltado.parentElement.scrollTop = campo.scrollTop
          resaltado.parentElement.scrollLeft = campo.scrollLeft
        }

        const resaltar = () => {
          const prism = window.Prism
          const gramatica = prism?.languages?.[lenguajeSeleccionado]
          const panel = campo.parentElement
          if (!resaltado || !gramatica) {
            panel.classList.remove('editor-juez--resaltado')
            return
          }
          resaltado.innerHTML = prism.highlight(campo.value + '\n', gramatica, lenguajeSeleccionado)
          panel.classList.add('editor-juez--resaltado')
          sincronizarVista()
        }

        campo.addEventListener('scroll', sincronizarVista)
        resaltar()

        campo.addEventListener('input', () => {
          editor.cambiarCodigo(lenguajeSeleccionado, campo.value)
          resaltar()
          mostrarEnConsola(
            '<p class="ejemplo__exp">Ejecuta el ejemplo para comprobar tu código actualizado.</p>',
            'Sin ejecutar'
          )
        })

        selector.addEventListener('change', () => {
          lenguajeSeleccionado = selector.value
          guardarEstadoActual()
          main.querySelector('.problema__contenido').innerHTML =
            editor.renderizarEditor(lenguajeSeleccionado)
          configurarEditor()
          hacerPlegables(main.querySelector('.problema__contenido'))
        })
      }

      if (mostrarRuta && pasoActual === 4) configurarEditor()

      if (!mostrarRuta) return

      const actualizarPaso = (nuevoPaso) => {
  if (
    !Number.isInteger(nuevoPaso) ||
    nuevoPaso < 1 ||
    nuevoPaso > maximoPaso ||
    nuevoPaso > pasoActual + 1 ||
    !main.isConnected
  ) return

        const nuevaSeccion = nuevoPaso >= 3 ? 'solucion' : ''

        // Cambio de sección (2 → 3): se actualiza la URL sin volver a pintar toda la pantalla
        if (nuevaSeccion !== seccion) {
          seccion = nuevaSeccion
          history.pushState(null, '', `${base}${nuevaSeccion ? '/' + nuevaSeccion : ''}`)
          main.querySelectorAll('.tabs__tab').forEach((enlace, i) => {
            if (TABS[i].id === seccion) enlace.setAttribute('aria-current', 'page')
            else enlace.removeAttribute('aria-current')
          })
        }

        if (nuevaSeccion === 'solucion') {
          progresoRuta.pasoSolucion = nuevoPaso
        } else {
          progresoRuta.pasoEnunciado = nuevoPaso
        }
        progresoRuta.ultimoPaso = nuevoPaso
        progresoRuta.lenguaje = lenguajeSeleccionado
        guardarProgresoRuta(progresoRuta, claveProgresoRuta)

        pasoActual = nuevoPaso
        guardarEstadoActual()

        const articulo = main.querySelector('.problema__contenido')

        if (seccion === '') {
          articulo.innerHTML = pasoActual === 1 ? contenidoEnunciado : contenidoEntender
        } else if (seccion === 'solucion') {
          articulo.innerHTML =
            pasoActual === 3
              ? contenidoDisenar
              : pasoActual === 4
                ? editor.renderizarEditor(lenguajeSeleccionado)
                : editor.renderizarVeredicto(lenguajeSeleccionado, base)

          if (pasoActual === 4) configurarEditor()
        }

        hacerPlegables(articulo)

        const panelAnterior = main.querySelector('.ruta-guiada')

        if (panelAnterior) {
          panelAnterior.outerHTML = crearRutaGuiada(pasoActual, maximoPaso)
          configurarAccesosRuta()
        }
      }

      const ejecutar = async (enviar) => {
        const campo = main.querySelector('#codigoDemostracion')
        const resultados = main.querySelector('#resultadoEjecucion')
        if (!campo || !resultados || ejecutando) return

        const mostrarEstado = (mensaje, tipo = 'info') => {
          const esError = tipo === 'error'
          const html = esError
            ? `<div class="banner banner--error" role="alert">
                 <span class="banner__icon" aria-hidden="true">✕</span>
                 <div class="banner__body">
                   <span class="banner__title">No se pudo evaluar tu código</span>
                   <span>${escaparHtml(mensaje)}</span>
                   <button class="banner__action" type="button" data-ruta-accion="${enviar ? 'enviar' : 'ejecutar'}">Reintentar</button>
                 </div>
               </div>`
            : `<p class="ejemplo__exp">${escaparHtml(mensaje)}</p>`
          const estado = esError ? '✕ Error' : ejecutando ? 'En curso…' : 'Aviso'
          mostrarEnConsola(html, estado, true)
          resultados.scrollIntoView({ block: 'nearest' })
        }

        if (!campo.value.trim() || !casos.length) {
          mostrarEstado(
            casos.length
              ? 'Escribe código antes de ejecutar.'
              : 'No hay casos de prueba disponibles.'
          )
          return
        }

        const lenguaje = lenguajeSeleccionado
        const codigoFuente = campo.value
        ejecutando = true
        const controles = [
          ...main.querySelectorAll('[data-ruta-accion], #codigoDemostracion, #lenguajeDemostracion')
        ].filter((control) => !control.disabled)
        controles.forEach((control) => {
          control.disabled = true
        })

        // Estado Loading: el botón cambia de texto para evitar dobles envíos
        const textosOriginales = new Map()
        if (enviar) {
          controles.forEach((control) => {
            if (control.dataset.rutaAccion === 'enviar') {
              textosOriginales.set(control, control.textContent)
              control.textContent = 'Enviando…'
            }
          })
        }

        mostrarEstado(
          enviar ? 'Enviando solución al juez… Espera el resultado.' : 'Ejecutando ejemplo…'
        )

        try {
          const sesionEnvio = obtenerSesionProgreso()

const resultado = await editor.ejecutar(
  lenguaje,
  codigoFuente,
  enviar
)

if (!main.isConnected) return

if (enviar) {
  editor.guardarVeredicto(
    lenguaje,
    resultado,
    codigoFuente,
    sesionEnvio
  )

  actualizarPaso(5)
} else {
            mostrarEnConsola(
              editor.resultadoHtml(resultado),
              resultado.pruebas[0].estado === 'accepted' ? '✓ Correcto' : '✕ Revisar',
              true
            )
          }
        } catch (error) {
          if (main.isConnected)
            mostrarEstado(
              /servidor|disponible/i.test(error.message ?? '')
                ? 'No pudimos conectar con el juez. Inténtalo de nuevo en unos minutos.'
                : error.message || 'No se pudo completar la evaluación.',
              'error'
            )
        } finally {
          textosOriginales.forEach((texto, control) => {
            control.textContent = texto
          })
          ejecutando = false
          controles.forEach((control) => {
            control.disabled = false
          })
        }
      }

      main.addEventListener('click', (evento) => {
        const enlaceRanking = evento.target.closest('[data-ranking-problema]')

        if (enlaceRanking && main.contains(enlaceRanking)) {
          guardarEstadoActual()
          return
        }

        const boton = evento.target.closest('[data-ruta-accion]')
        if (!boton || !main.contains(boton) || boton.disabled) return

        const accion = boton.dataset.rutaAccion

        if (accion === 'ir-paso') {
  const destino = Number(boton.dataset.paso)

  if (
    Number.isInteger(destino) &&
    destino >= 1 &&
    destino < pasoActual
  ) {
    actualizarPaso(destino)
  }

  return
}

        if (accion === 'anterior') {
          actualizarPaso(pasoActual - 1)
          return
        }

        if (accion === 'siguiente' && pasoActual < maximoPaso) {
          actualizarPaso(pasoActual + 1)
          return
        }

        if (accion === 'ejecutar' && pasoActual === 4) {
          ejecutar(false)
          return
        }

        if (accion === 'enviar' && pasoActual === 4) {
          const campo = main.querySelector('#codigoDemostracion')
          if (!casos.length || !campo?.value.trim()) {
            ejecutar(false)
            return
          }
          main.querySelector('#confirmarEnvioJuez').showModal()
          return
        }

        if (accion === 'confirmar-envio' && pasoActual === 4) {
          main.querySelector('#confirmarEnvioJuez').close()
          ejecutar(true)
          return
        }

        if (accion === 'cancelar-envio') {
          main.querySelector('#confirmarEnvioJuez').close()
          return
        }

        if (accion === 'salir') {
          guardarEstadoActual()
          destinoSalida = '#/ruta-guiada'
          modalSalir.showModal()
          return
        }

        if (accion === 'finalizar') {
          limpiarProgresoRuta(claveProgresoRuta)
          editor.limpiar()
          transicionPendiente = null
          window.location.hash = '#/ruta-guiada'
        }
      })
    })
    .catch(() => {
      if (!main.isConnected) return
      main.innerHTML = crearErrorProblema()
    })
}
