import { auth } from '../state.js'
import { escaparHtml } from '../utils/escape.js'
import { obtenerComentarios, publicarComentario } from '../services/discusionService.js'

function formatearFecha(fecha) {
  const tiempo = Date.parse(fecha)

  if (Number.isNaN(tiempo)) return fecha

  const minutos = Math.max(0, Math.floor((Date.now() - tiempo) / 60000))

  if (minutos === 0) return 'Ahora mismo'
  if (minutos === 1) return 'Hace 1 minuto'
  if (minutos < 60) return `Hace ${minutos} minutos`

  const horas = Math.floor(minutos / 60)

  return horas === 1 ? 'Hace 1 hora' : `Hace ${horas} horas`
}

function crearBotonComentario() {
  return `
    <button class="btn btn--sm" type="button" data-discusion-accion="escribir">
      Escribir comentario
    </button>
  `
}

function crearComentario(comentario) {
  return `
    <article class="discusion__comentario">
      <span class="discusion__avatar" aria-hidden="true">
        ${escaparHtml(comentario.usuario.charAt(0).toUpperCase())}
      </span>

      <div class="discusion__cuerpo">
        <div class="discusion__autor">
          <strong>${escaparHtml(comentario.usuario)}</strong>
          <small>${escaparHtml(formatearFecha(comentario.fecha))}</small>
        </div>

        <p>${escaparHtml(comentario.texto)}</p>
      </div>
    </article>
  `
}

export function crearDiscusionProblema(codigo) {
  const comentarios = obtenerComentarios(codigo)

  return `
    <section class="discusion" id="discusionProblema">

      ${
        comentarios.length
          ? `
            <div class="discusion__cabecera">
              <div>
                <h2>Discusión</h2>
                <p>${comentarios.length} ${comentarios.length === 1 ? 'comentario' : 'comentarios'}</p>
              </div>
              ${crearBotonComentario()}
            </div>

            <div class="discusion__lista">
              ${comentarios.map(crearComentario).join('')}
            </div>
          `
          : `
            <div class="discusion__vacia">
              <span class="discusion__icono" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"/>
                </svg>
              </span>

              <h2>Aún no hay comentarios</h2>
              <p>Sé la primera persona en compartir una duda o una pista.</p>

              ${crearBotonComentario()}
            </div>
          `
      }

      <dialog class="discusion__modal" aria-labelledby="tituloModalComentario">
        <form id="formComentario">
          <h2 id="tituloModalComentario">Escribir comentario</h2>

          <p>Comparte una duda, una pista o una explicación sobre el problema.</p>

          <label for="textoComentario">Tu comentario</label>

          <textarea
            id="textoComentario"
            maxlength="500"
            rows="5"
            placeholder="Escribe tu comentario aquí..."
            required
          ></textarea>

          <div class="discusion__contador">
            <span id="errorComentario" role="alert"></span>
            <span id="contadorComentario">0/500</span>
          </div>

          <div class="discusion__acciones">
            <button class="btn btn--sm btn--ghost" type="button" data-discusion-accion="cancelar">
              Cancelar
            </button>

            <button class="btn btn--sm" type="submit">
              Publicar comentario
            </button>
          </div>
        </form>
      </dialog>
    </section>
  `
}

export function enlazarDiscusionProblema(contenedor, codigo) {
  const seccion = contenedor.querySelector('#discusionProblema')

  if (!seccion) return

  const modal = seccion.querySelector('.discusion__modal')
  const formulario = seccion.querySelector('#formComentario')
  const campo = seccion.querySelector('#textoComentario')
  const contador = seccion.querySelector('#contadorComentario')
  const error = seccion.querySelector('#errorComentario')

  seccion.querySelector('[data-discusion-accion="escribir"]').addEventListener('click', () => {
    if (!auth.user) {
      window.location.hash = '#/login'
      return
    }

    formulario.reset()
    contador.textContent = '0/500'
    error.textContent = ''
    modal.showModal()
    campo.focus()
  })

  seccion.querySelector('[data-discusion-accion="cancelar"]').addEventListener('click', () => {
    modal.close()
  })

  campo.addEventListener('input', () => {
    contador.textContent = `${campo.value.length}/500`
    error.textContent = ''
  })

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault()

    if (!campo.value.trim()) {
      error.textContent = 'Escribe un comentario antes de publicar.'
      campo.focus()
      return
    }

    try {
      if (!publicarComentario(codigo, campo.value)) {
        error.textContent = 'No se pudo publicar el comentario.'
        return
      }
    } catch {
      error.textContent = 'No se pudo guardar el comentario.'
      return
    }

    modal.close()
    seccion.outerHTML = crearDiscusionProblema(codigo)
    enlazarDiscusionProblema(contenedor, codigo)
    contenedor.querySelector('[data-discusion-accion="escribir"]')?.focus()
  })
}
