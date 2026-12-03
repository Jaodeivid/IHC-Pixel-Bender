export function montarRutaGuiadaInicio(vista) {
  vista.innerHTML = `
    <main class="ruta-inicio">
      <div class="ruta-inicio__encabezado">
        <div class="ruta-inicio__simbolo" aria-hidden="true">⇢</div>
        <span class="ruta-inicio__etiqueta">RUTA GUIADA</span>
        <h1>Tu primer problema, paso a paso</h1>
        <p>Te acompañamos desde el enunciado hasta tu primer veredicto, con pasos pequeños y claros.</p>
      </div>

      <div class="ruta-inicio__tarjetas">
        <article class="ruta-inicio__tarjeta">
          <div class="ruta-inicio__tarjeta-superior">
            <span>01</span>
            <span class="ruta-inicio__icono" aria-hidden="true">▤</span>
          </div>
          <h2>Lee el enunciado</h2>
          <p>Identifica qué te piden, la entrada y la salida.</p>
        </article>

        <article class="ruta-inicio__tarjeta ruta-inicio__tarjeta--destacada">
          <div class="ruta-inicio__tarjeta-superior">
            <span>02</span>
            <span class="ruta-inicio__icono" aria-hidden="true">⇢</span>
          </div>
          <h2>Sigue la ruta</h2>
          <p>Avanza por pasos pequeños y comprensibles.</p>
        </article>

        <article class="ruta-inicio__tarjeta">
          <div class="ruta-inicio__tarjeta-superior">
            <span>03</span>
            <span class="ruta-inicio__icono" aria-hidden="true">➤</span>
          </div>
          <h2>Envía y revisa</h2>
          <p>Consulta el veredicto y aprende del resultado.</p>
        </article>
      </div>

      <section class="ruta-inicio__comenzar">
        <div class="ruta-inicio__problema">
          <span class="ruta-inicio__icono" aria-hidden="true">✧</span>
          <div>
            <h2>Empecemos con 4A · Watermelon</h2>
            <p>Tu primer reto de matemáticas, explicado paso a paso.</p>
          </div>
        </div>

        <div class="ruta-inicio__acciones">
          <a class="btn" href="#/problema/4A?origen=ruta-guiada">
            Empezar ruta guiada →
          </a>
          <a class="btn btn--ghost" href="#/problemas">
            Omitir por ahora
          </a>
        </div>
      </section>

      <p class="ruta-inicio__nota">
        Puedes salir de la ruta y volver cuando quieras.
      </p>
    </main>
  `
}
