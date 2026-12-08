export function crearCargaRanking() {
  return `
    <div class="ranking-estado__mensaje" role="status">
      <span class="ranking-estado__spinner" aria-hidden="true"></span>
      <div>
        <strong>Cargando ranking...</strong>
        <p>Estamos actualizando las posiciones de esta semana.</p>
      </div>
    </div>
    <div class="ranking-tabla-skeleton" aria-hidden="true">
      <div class="ranking-tabla-skeleton__cabecera">
        ${Array.from({ length: 4 }, () => '<span></span>').join('')}
      </div>
      ${Array.from(
        { length: 8 },
        () => `
          <div class="ranking-tabla-skeleton__fila">
            <span class="ranking-tabla-skeleton__puesto"></span>
            <div class="ranking-tabla-skeleton__usuario">
              <span class="ranking-tabla-skeleton__avatar"></span>
              <span class="ranking-tabla-skeleton__nombre"></span>
            </div>
            <span class="ranking-tabla-skeleton__dato"></span>
            <span class="ranking-tabla-skeleton__dato"></span>
          </div>
        `
      ).join('')}
    </div>
  `
}

export function crearRankingVacio() {
  return `
    <div class="ranking-estado ranking-estado--centrado">
      <div class="ranking-estado__icono ranking-estado__icono--vacio" aria-hidden="true">♜</div>
      <h2>Todavía no hay clasificación</h2>
      <p>Cuando se resuelvan los primeros problemas, el ranking aparecerá aquí.</p>
      <a class="btn" href="#/problemas">Explorar problemas →</a>
    </div>
  `
}

export function crearErrorRanking() {
  return `
    <div class="ranking-estado ranking-estado--centrado" role="alert">
      <div class="ranking-estado__icono ranking-estado__icono--error" aria-hidden="true">⚠</div>
      <h2>No pudimos cargar el ranking</h2>
      <p>Comprueba tu conexión e inténtalo de nuevo.</p>
      <div class="ranking-estado__acciones">
        <button class="btn" type="button" data-ranking-accion="reintentar">↻ Reintentar</button>
        <a class="btn btn--ghost" href="#/problemas">Volver a problemas</a>
      </div>
    </div>
  `
}

export function crearTablaRanking(participantes, usuarioActual, estadisticas, periodo, pais) {
  const escapar = (valor) =>
    String(valor).replace(/[&<>"']/g, (caracter) => {
      const entidades = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      }

      return entidades[caracter]
    })

  const numero = (valor) => new Intl.NumberFormat('es-ES').format(valor)

  const tieneProblemasResueltos = estadisticas.resueltos > 0
  const tienePosicion = tieneProblemasResueltos && estadisticas.posicion != null
  const tituloClasificacion = tienePosicion
    ? `Tu posición: #${numero(estadisticas.posicion)} · ${escapar(usuarioActual)}`
    : `Sin clasificar · ${escapar(usuarioActual)}`

  const filas = participantes
    .map((participante, indice) => {
      const posicion = indice + 1
      const clasePosicion = posicion <= 3 ? `ranking-tabla__puesto--${posicion}` : ''

      return `
        <tr${participante.usuario === usuarioActual ? ' class="ranking-tabla__yo" aria-current="true"' : ''}>
          <td>
            <span class="ranking-tabla__puesto ${clasePosicion}">${posicion}</span>
          </td>
          <td>
            <div class="ranking-tabla__usuario">
              <span class="ranking-tabla__avatar">${escapar(participante.usuario.charAt(0).toUpperCase())}</span>
              <span>${escapar(participante.usuario)}${participante.usuario === usuarioActual ? ' <span class="ranking-tabla__etiqueta-yo">Tú</span>' : ''}</span>
            </div>
          </td>
          <td class="ranking-tabla__numero">${numero(participante.resueltos)}</td>
          <td class="ranking-tabla__numero ranking-tabla__puntos">${numero(participante.puntos)}</td>
        </tr>
      `
    })
    .join('')

  const mensajePeriodo = {
    semana: 'Esta semana',
    mes: 'Este mes',
    siempre: 'Clasificación histórica'
  }

  return `
    <div class="ranking-resultados">
      <div class="ranking-resultados__encabezado">
        <div>
          <h2>Clasificación de participantes</h2>
          <p>${mensajePeriodo[periodo]} · ${pais === 'todos' ? 'Todos los países' : escapar(pais)}</p>
        </div>
        <span class="ranking-resultados__total">${participantes.length} participantes</span>
      </div>

      <div class="ranking-tabla__contenedor">
        <table class="ranking-tabla">
          <thead>
            <tr>
              <th scope="col">Posición</th>
              <th scope="col">Usuario</th>
              <th scope="col">Resueltos</th>
              <th scope="col">Puntos</th>
            </tr>
          </thead>
          <tbody>
            ${
              filas ||
              `
                <tr>
                  <td colspan="4" class="ranking-tabla__sin-resultados">
                    No hay participantes para este país.
                  </td>
                </tr>
              `
            }
          </tbody>
        </table>
      </div>

      <div class="ranking-mi-posicion">
        <div class="ranking-mi-posicion__principal">
          <span class="ranking-mi-posicion__avatar">${escapar(usuarioActual.charAt(0).toUpperCase())}</span>
          <div>
            <span class="ranking-mi-posicion__etiqueta">TU CLASIFICACIÓN</span>
            <h3>${tituloClasificacion}</h3>
            <p>Estudiante principiante</p>
          </div>
        </div>

        <div class="ranking-mi-posicion__estadisticas">
          <div>
            <strong>${estadisticas.resueltos}</strong>
            <span>${estadisticas.resueltos === 1 ? 'Problema resuelto' : 'Problemas resueltos'}</span>
          </div>
          <div>
            <strong>${numero(estadisticas.puntos)}</strong>
            <span>Puntos</span>
          </div>
        </div>

        <div class="ranking-mi-posicion__pie">
          ${
            tieneProblemasResueltos
              ? `<span>✓ ${numero(estadisticas.resueltos)} ${estadisticas.resueltos === 1 ? 'problema completado' : 'problemas completados'}</span>`
              : '<span>Resuelve tu primer problema para entrar en la clasificación.</span>'
          }
          <a href="#/mi-progreso">Ver mi progreso →</a>
        </div>
      </div>
    </div>
  `
}
