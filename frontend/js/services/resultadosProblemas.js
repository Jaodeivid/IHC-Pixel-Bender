import { auth } from '../state.js'

const PREFIJO = 'resultadosProblemas'

function obtenerClave() {
  const usuario = auth.user?.id

  if (!usuario) {
    return null
  }

  return `${PREFIJO}:${usuario}`
}

export function obtenerResultadosProblemas() {
  const clave = obtenerClave()

  if (!clave) {
    return {}
  }

  try {
    const datos = JSON.parse(window.localStorage.getItem(clave) ?? '{}')
    return datos && typeof datos === 'object' && !Array.isArray(datos) ? datos : {}
  } catch {
    return {}
  }
}

export function obtenerResultadoProblema(codigo) {
  return obtenerResultadosProblemas()[String(codigo).toUpperCase()] ?? null
}

export function registrarResultadoProblema(codigo, lenguaje, resultado) {
  const clave = obtenerClave()

  if (!clave || resultado?.estado !== 'accepted') {
    return false
  }

  const tiempos = (resultado.pruebas ?? [])
    .map((prueba) => prueba.tiempo)
    .filter((tiempo) => Number.isFinite(tiempo) && tiempo >= 0)

  if (!tiempos.length) {
    return false
  }

  const tiempo = Math.max(...tiempos)
  const codigoNormalizado = String(codigo).toUpperCase()
  const resultados = obtenerResultadosProblemas()
  const anterior = resultados[codigoNormalizado]

  if (anterior && Number.isFinite(anterior.tiempo) && anterior.tiempo <= tiempo) {
    return false
  }

  resultados[codigoNormalizado] = {
    codigo: codigoNormalizado,
    tiempo,
    lenguaje,
    fecha: new Date().toISOString()
  }

  try {
    window.localStorage.setItem(clave, JSON.stringify(resultados))
    return true
  } catch {
    return false
  }
}

export function obtenerEstadisticasProblemas() {
  const resultados = obtenerResultadosProblemas()
  const resueltos = Object.keys(resultados).length

  return {
    resueltos,
    puntos: resueltos * 100
  }
}
