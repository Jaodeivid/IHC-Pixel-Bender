export function crearCargaProblema() {
  return `
    <section class="estado-carga" role="status" aria-live="polite" aria-label="Cargando problema">
      <div class="estado-carga__mensaje">
        <span class="estado-carga__spinner" aria-hidden="true"></span>
        <span>Cargando problema...</span>
      </div>

      <div class="estado-carga__migas">
        <span class="estado-carga__skeleton estado-carga__skeleton--corto"></span>
        <span class="estado-carga__skeleton estado-carga__skeleton--corto"></span>
      </div>

      <div class="estado-carga__tabs">
        <span class="estado-carga__skeleton"></span>
        <span class="estado-carga__skeleton"></span>
        <span class="estado-carga__skeleton"></span>
      </div>

      <div class="estado-carga__layout">
        <div class="estado-carga__panel">
          <span class="estado-carga__skeleton estado-carga__skeleton--titulo"></span>
          <span class="estado-carga__skeleton"></span>
          <span class="estado-carga__skeleton"></span>
          <span class="estado-carga__skeleton estado-carga__skeleton--medio"></span>
          <div class="estado-carga__separacion"></div>
          <span class="estado-carga__skeleton estado-carga__skeleton--subtitulo"></span>
          <span class="estado-carga__skeleton"></span>
          <span class="estado-carga__skeleton estado-carga__skeleton--medio"></span>
        </div>

        <div class="estado-carga__laterales">
          <div class="estado-carga__panel">
            <span class="estado-carga__skeleton estado-carga__skeleton--subtitulo"></span>
            <span class="estado-carga__skeleton"></span>
            <span class="estado-carga__skeleton estado-carga__skeleton--medio"></span>
          </div>
          <div class="estado-carga__panel">
            <span class="estado-carga__skeleton estado-carga__skeleton--subtitulo"></span>
            <span class="estado-carga__skeleton"></span>
            <span class="estado-carga__skeleton"></span>
            <span class="estado-carga__skeleton estado-carga__skeleton--medio"></span>
          </div>
        </div>
      </div>
    </section>
  `
}

export function crearErrorProblema() {
  return `
    <section class="estado-error" role="alert">
      <div class="estado-error__icono" aria-hidden="true">!</div>
      <span class="estado-error__etiqueta">ERROR DE RED</span>
      <h1>No pudimos cargar el problema</h1>
      <p>Comprueba tu conexión e inténtalo de nuevo.</p>
      <button class="btn" type="button" data-problema-accion="reintentar">
        Reintentar
      </button>
    </section>
  `
}
