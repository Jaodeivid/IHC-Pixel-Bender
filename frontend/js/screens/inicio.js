import { HERO } from '../data/hero.js'
import {
  obtenerProgreso,
  obtenerEnvios
} from '../services/progresoService.js'

import { escaparHtml } from '../utils/escape.js'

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
    </main>
  `
}

export function montarMiProgreso(vista) {
  const progreso = obtenerProgreso()
  const envios = obtenerEnvios()

  const {
    resueltos,
    nivelActual,
    nivelSiguiente,
    avanceNivel,
    porcentaje
  } = progreso

  const problemasPorNivel = 5

  if (resueltos === 0) {
    montarProgresoVacio(vista)
    return
  }

  vista.innerHTML = `
    <section class="mi-progreso-page">
      <div class="mi-progreso-container">
        <!-- 1. Encabezado de sección -->
        <div class="section-header">
          <div class="label">TU APRENDIZAJE</div>
          <h1>Mi progreso</h1>
          <p class="subtitle">Sigue tus avances y retoma tus soluciones</p>
          <button class="btn-continuar" type="button">
            Continuar ruta guiada
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
          </button>
        </div>

        <!-- 2. Tarjetas de indicadores -->
        <div class="indicadores">
          <div class="tarjeta-indicador">
            <div class="icono-contenedor" style="background: var(--secondary); color: var(--primary);">
              <svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="">
                <circle cx="12" cy="12" r="10"/><path d="M8 12l4 4 4-4"/>
              </svg>
            </div>
            <div class="contenido">
              <div class="etiqueta">Problemas resueltos</div>
<div class="valor">${resueltos}</div>
<div class="complementario">Problemas únicos</div>
            </div>
          </div>

          <div class="tarjeta-indicador">
            <div class="icono-contenedor" style="background: var(--secondary); color: var(--primary);">
              <svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.1"/><path d="M22 4L2 18"/>
              </svg>
            </div>
            <div class="contenido">
              <div class="etiqueta">Envíos</div>
              <div class="valor">8</div>
              <div class="complementario">5 aceptados</div>
            </div>
          </div>

          <div class="tarjeta-indicador">
            <div class="icono-contenedor" style="background: var(--secondary); color: var(--primary);">
              <svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width=""><path d="M22 12l-5 5-5-5M12 5v14"/></svg>
            </div>
            <div class="contenido">
              <div class="etiqueta">Racha</div>
              <div class="valor">2 días</div>
              <div class="complementario">Mejor racha: 4 días</div>
            </div>
          </div>
        </div>

        <!-- 3. Barra de progreso de nivel -->
        <div class="progreso-nivel">
          <div class="info-nivel">
            <div>
              <div class="etiqueta-nivel">Nivel actual</div>
              <div class="nivel-actual">Nivel ${nivelActual}</div>
            </div>
            <svg class="flecha" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            <div>
              <div class="etiqueta-siguiente">Siguiente nivel</div>
              <div class="nivel-siguiente">Nivel ${nivelSiguiente}</div>
            </div>
          </div>
          <div class="barra-progreso">
            <div class="relleno-progreso" style="width: ${porcentaje}%"></div>
          </div>
          <div class="progreso-texto">
  <span class="izquierda">
    ${avanceNivel} de ${problemasPorNivel} problemas para subir de nivel
  </span>
  <span class="derecha">${porcentaje} %</span>
</div>
        </div>

        <!-- 4. Actividad semanal e insignias -->
        <div class="contenido-abajo">
          <!-- Actividad semanal -->
          <div class="tarjeta-actividad">
            <div class="cabecera">
              <div>
                <div class="titulo">Actividad semanal</div>
                <div class="subtitulo">Envíos de los últimos 7 días</div>
              </div>
              <span class="etiqueta-contador">8 envíos</span>
            </div>
            
<div class="dias-semana">
  ${progreso.actividad.map(dia => `
    <div
      class="dia ${dia.actual ? 'dia-dia-actual' : ''}"
      data-dia="${dia.dia}"
    >
      <span class="abreviatura">${dia.dia}</span>
      <span class="cantidad">${dia.cantidad}</span>

      <div class="barra-dia">
        <div
          class="relleno"
          style="height: ${
            dia.cantidad /
            Math.max(
              1,
              ...progreso.actividad.map(d => d.cantidad)
            ) * 100
          }%"
        ></div>
      </div>
    </div>
  `).join('')}
</div>

            </div>
          </div>

          <!-- Insignias -->
          <div class="tarjeta-insignias">
            <div class="cabecera">
              <div>
                <div class="titulo">Insignias</div>
                <div class="subtitulo">Pequeños logros, grandes avances</div>
              </div>
              <span class="etiqueta-contador">1 de 2</span>
            </div>
            <div class="contenido-insignias">
              <div class="tarjeta-insignia">
                <svg class="icono-medalla" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width=""><path d="M12 2L4 7l8 5 8-5-8-5z"/><path d="M4 7h16"/><circle cx="12" cy="17" r="2"/></svg>
                <div class="info">
                  <div class="titulo-insignia">Primer problema</div>
                  <div class="subtitulo-insignia">
  Resuelto el ${progreso.primerProblema.toLocaleDateString('es-BO')}
</div>
                </div>
                <span class="etiqueta-estado etiqueta-estado-desbloqueada">Desbloqueada</span>
              </div>

              <div class="tarjeta-insignia">
                <svg class="icono-candado" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width=""><path d="M14.7 6.3a1 1 0 0 1 1.4 1.4l1.6 1.6a1 1 0 0 1-1.4 1.4L15 7.7a1 1 0 0 1-2 0 1 1 0 0 1 0-2.8l1.6-1.6z"/><path d="M1 1a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 1 0 0-2V2a1 1 0 0 0-1-1H2z"/><path d="M6 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z"/></svg>
                <div class="info">
                  <div class="titulo-insignia">3 días seguidos</div>
                  <div class="subtitulo-insignia">
  ${progreso.insigniaRacha
    ? 'Objetivo alcanzado'
    : `Días consecutivos: ${progreso.mejorRacha} de 3`
  }
</div>
                </div>
                <span class="etiqueta-estado ${
  progreso.insigniaRacha
    ? 'etiqueta-estado-desbloqueada'
    : 'etiqueta-estado-bloqueada'
}">
  ${progreso.insigniaRacha ? 'Desbloqueada' : 'Bloqueada'}
</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 5. Mis envíos recientes -->
        <div class="header-con filtros-contenedor">
          <div>
            <div class="titulo">Mis envíos recientes</div>
            <div class="subtitulo">Revisa lo que has enviado y su resultado</div>
          </div>
          <div class="filtros">
            <div class="filtro" role="button" tabindex="0">
              <svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width=""><path d="M22 3L13 14M3 14l10 11"/><circle cx="9" cy="11" r="1"/><circle cx="20" cy="11" r="1"/></svg>
              <span class="texto">Todos los veredictos</span>
              <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width=""><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              <div class="opciones">
                <div class="opcion">
                  <span class="icono-check"></span>
                  Todos los veredictos
                </div>
                <div class="opcion">
                  <span class="icono-check"></span>
                  Aceptado
                </div>
                <div class="opcion">
                  <span class="icono-check"></span>
                  Respuesta incorrecta
                </div>
                <div class="opcion">
                  <span class="icono-check"></span>
                  Tiempo excedido
                </div>
                <div class="opcion">
                  <span class="icono-check"></span>
                  Error de compilación
                </div>
              </div>
            </div>

            <div class="filtro" role="button" tabindex="0">
              <svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              <span class="texto">Todas las fechas</span>
              <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width=""><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              <div class="opciones">
                <div class="opcion">
                  <span class="icono-check"></span>
                  Todas las fechas
                </div>
                <div class="opcion">
                  <span class="icono-check"></span>
                  Hoy
                </div>
                <div class="opcion">
                  <span class="icono-check"></span>
                  Últimos 7 días
                </div>
                <div class="opcion">
                  <span class="icono-check"></span>
                  Últimos 30 días
                </div>
              </div>
            </div>
          </div>
        </div>

        <table class="tabla-envios">
            <thead>
              <tr>
                <th>Problema</th>
                <th>Lenguaje</th>
                <th>Veredicto</th>
                <th>Fecha</th>
                <th></th>
              </tr>
            </thead>
            
<tbody>
  ${envios.map(envio => {
    const veredictos = {
      accepted: ['Aceptado', 'Aceptado'],
      wrong_answer: ['Incorrecto', 'Incorrecta'],
      time_limit: ['Tiempo excedido', 'TiempoExcedido'],
      compilation_error: ['Error compilación', 'ErrorCompilacion'],
      runtime_error: ['Error de ejecución', 'Incorrecta']
    }

    const [texto, clase] = veredictos[envio.veredicto]
      ?? ['Error de evaluación', 'Incorrecta']

    return `
      <tr>
        <td class="col-problema">
          ${escaparHtml(envio.problema)}
        </td>

        <td class="col-lenguaje">
          ${escaparHtml(envio.lenguaje)}
        </td>

        <td>
          <div class="etiqueta-veredicto-${clase}">
            ${texto}
          </div>
        </td>

        <td class="col-fecha">
          ${envio.fecha.toLocaleDateString('es-BO')}
          ·
          ${envio.fecha.toLocaleTimeString('es-BO', {
            hour: '2-digit',
            minute: '2-digit'
          })}
        </td>

        <td class="col-acion">
          <a href="#" data-envio-id="${envio.id}">Abrir</a>
        </td>
      </tr>
    `
  }).join('')}
</tbody>

          </table>
        </div>
      </div>
    </section>
  `
}


function montarProgresoVacio(vista) {
  vista.innerHTML = `
    <section class="mi-progreso-page">
      <div class="mi-progreso-container">

        <header class="progreso-vacio-encabezado">
          <span>TU APRENDIZAJE</span>
          <h1>Mi progreso</h1>
          <p>Sigue tus avances y retoma tus soluciones.</p>
        </header>

        <div class="progreso-vacio-tarjeta">
          <div class="progreso-vacio-contenido">

            <div class="progreso-vacio-icono">
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <circle cx="6" cy="5" r="2.5"/>
                <circle cx="18" cy="19" r="2.5"/>
                <path d="M8.5 5H15a3 3 0 0 1 3 3v1a3 3 0 0 1-3 3H9a3 3 0 0 0 0 6h6.5"/>
              </svg>
            </div>

            <h2>Aún no has resuelto ningún problema</h2>

            <p>
              Tu progreso aparecerá aquí después de tu primera solución.
            </p>

            <div class="progreso-vacio-acciones">
              <a
                class="progreso-vacio-primario"
                href="#/ruta-guiada"
              >
                Empezar ruta guiada
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h14M12 5l7 7-7 7"/>
                </svg>
              </a>

              <a
                class="progreso-vacio-secundario"
                href="#/problemas"
              >
                Explorar problemas
              </a>
            </div>

          </div>
        </div>

      </div>
    </section>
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
