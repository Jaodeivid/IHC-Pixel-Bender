const PASOS = [
  {
    numero: 1,
    titulo: 'Ver enunciado',
    descripcion: 'Lee el objetivo, la entrada, la salida y los ejemplos del problema.',
    indicacion: 'Identifica qué solicita el problema.'
  },
  {
    numero: 2,
    titulo: 'Entender el problema',
    descripcion: 'Interpreta la información, las condiciones y el resultado esperado.',
    indicacion: 'Comprueba qué condiciones debe cumplir una respuesta válida.'
  },
  {
    numero: 3,
    titulo: 'Diseñar la solución',
    descripcion: 'Define la estrategia necesaria para resolver el problema.',
    indicacion: 'Organiza el procedimiento antes de escribir el código.'
  },
  {
    numero: 4,
    titulo: 'Implementar',
    descripcion: 'Observa cómo se traduce la condición al lenguaje seleccionado.',
    indicacion: 'Revisa el código resuelto antes de simular su envío al juez.'
  },
  {
    numero: 5,
    titulo: 'Enviar al juez',
    descripcion:
      'El envío simulado ha sido evaluado. Revisa el veredicto y los resultados de las pruebas.',
    indicacion: 'Has completado los cinco pasos de la demostración.'
  }
]

export function crearRutaGuiada(numeroPaso = 1) {
  const paso = PASOS.find((elemento) => elemento.numero === numeroPaso) ?? PASOS[0]
  const porcentaje = (paso.numero / PASOS.length) * 100

  const nombres = [
    'Leer enunciado',
    'Entender',
    'Diseñar la solución',
    'Implementar',
    'Revisar resultado'
  ]

  const descripciones = [
    'Objetivo y ejemplo.',
    'Casos y condición.',
    'Estrategia y regla.',
    'Código y prueba.',
    'Veredicto y ajustes.'
  ]

  const pasosHtml = PASOS.map((elemento, indice) => {
    const completado = elemento.numero < paso.numero
    const actual = elemento.numero === paso.numero
    const estado = completado ? 'completado' : actual ? 'actual' : 'pendiente'

    return `
      <li class="ruta-guiada__paso ruta-guiada__paso--${estado}" ${
        actual ? 'aria-current="step"' : ''
      }>
        <span class="ruta-guiada__numero" aria-hidden="true">
          ${
            completado
              ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>'
              : elemento.numero
          }
        </span>
        <span class="ruta-guiada__paso-texto">
          <strong>${nombres[indice]}</strong>
          <small>${descripciones[indice]}</small>
        </span>
      </li>
    `
  }).join('')

  const accion = paso.numero === 4 ? 'enviar' : paso.numero === 5 ? 'finalizar' : 'siguiente'

  const textoAccion =
    paso.numero === 4 ? 'Enviar al juez' : paso.numero === 5 ? 'Finalizar ruta' : 'Siguiente paso'

  return `
    <section class="ruta-guiada" aria-label="Ruta de tu primer problema">
      <div class="ruta-guiada__encabezado">
        <span class="ruta-guiada__icono" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="7" height="7" rx="2"/>
            <rect x="14" y="14" width="7" height="7" rx="2"/>
            <path d="M10 6h4a4 4 0 0 1 4 4v4"/>
          </svg>
        </span>
        <div>
          <span class="ruta-guiada__etiqueta">RUTA GUIADA</span>
          <h2 class="ruta-guiada__titulo">Ruta de tu primer problema</h2>
        </div>
      </div>

      <div class="ruta-guiada__progreso">
        <div class="ruta-guiada__progreso-texto">
          <span>Paso ${paso.numero} de ${PASOS.length}</span>
          <span>${porcentaje} %</span>
        </div>
        <div
          class="ruta-guiada__barra"
          role="progressbar"
          aria-label="Progreso de la ruta guiada"
          aria-valuemin="0"
          aria-valuemax="100"
          aria-valuenow="${porcentaje}"
        >
          <div class="ruta-guiada__avance" style="width: ${porcentaje}%"></div>
        </div>
      </div>

      <ol class="ruta-guiada__lista">
        ${pasosHtml}
      </ol>

      <div class="ruta-guiada__inferior">
        <p class="ruta-guiada__aviso">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9"/>
            <path d="M12 11v5M12 7h.01"/>
          </svg>
          <span>Un paso cada vez. Tu avance se guarda automáticamente.</span>
        </p>

        <div class="ruta-guiada__acciones">
          <button
            class="btn btn--sm btn--ghost"
            type="button"
            data-ruta-accion="anterior"
            ${paso.numero === 1 ? 'disabled' : ''}
          >← Atrás</button>

          <button
            class="btn btn--sm"
            type="button"
            data-ruta-accion="${accion}"
          >${textoAccion} →</button>
        </div>

        ${
          paso.numero < 5
            ? `<button class="ruta-guiada__salir" type="button" data-ruta-accion="salir">Salir de la ruta</button>`
            : ''
        }
      </div>
    </section>
  `
}
