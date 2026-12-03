import { HERO } from '../data/hero.js'

export function montarInicio(vista) {
  const pasos = [
    { numero: '01', titulo: 'Encuentra un problema', icono: '⌕' },
    { numero: '02', titulo: 'Sigue la ruta guiada', icono: '⇢' },
    { numero: '03', titulo: 'Revisa tu veredicto', icono: '✓' }
  ]

  vista.innerHTML = `
    <main class="inicio">
      <section class="inicio__principal">
        <div class="inicio__texto">
          <span class="inicio__etiqueta">
            PRÁCTICA DE PROGRAMACIÓN
          </span>

          <h1>${HERO.title}</h1>
          <p>${HERO.lead}</p>

          <div class="inicio__acciones">
            <a class="btn" href="#/ruta-guiada">
              Empezar ruta guiada →
            </a>

            <a class="btn btn--ghost inicio__secundario" href="#/problemas">
              Ver problemas
            </a>
          </div>
        </div>

        <div class="inicio__panel">
          <ol class="inicio__pasos">
            ${pasos
              .map(
                (paso) => `
                  <li class="inicio__paso">
                    <span class="inicio__numero">${paso.numero}</span>
                    <strong>${paso.titulo}</strong>
                    <span class="inicio__icono" aria-hidden="true">
                      ${paso.icono}
                    </span>
                  </li>
                `
              )
              .join('')}
          </ol>
        </div>
      </section>

      <div class="inicio__pie">
        Aprende a tu ritmo · Practica con problemas reales
      </div>
    </main>
  `
}

export function montarMiProgreso(vista) {
  vista.innerHTML = `
    <main class="inicio__pendiente">
      <h1>Mi progreso</h1>
      <p>El seguimiento de problemas resueltos estará disponible próximamente.</p>
      <a class="btn" href="#/ruta-guiada">Continuar ruta guiada</a>
    </main>
  `
}

export function montarRanking(vista) {
  vista.innerHTML = `
    <main class="inicio__pendiente">
      <h1>Ranking</h1>
      <p>La clasificación de participantes estará disponible próximamente.</p>
      <a class="btn" href="#/problemas">Explorar problemas</a>
    </main>
  `
}
