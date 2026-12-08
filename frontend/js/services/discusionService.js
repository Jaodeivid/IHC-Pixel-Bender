import { auth } from '../state.js'
import { obtenerComentariosIniciales } from '../data/discusionDatos.js'

const PREFIJO = 'comentariosDiscusion:'

function obtenerClave(codigo) {
  return `${PREFIJO}${auth.user?.id ?? 'visitante'}:${String(codigo).toUpperCase()}`
}

function obtenerComentariosSesion(codigo) {
  try {
    return JSON.parse(window.sessionStorage.getItem(obtenerClave(codigo)) ?? '[]')
  } catch {
    return []
  }
}

export function obtenerComentarios(codigo) {
  return [...obtenerComentariosIniciales(codigo), ...obtenerComentariosSesion(codigo)]
}

export function publicarComentario(codigo, texto) {
  const contenido = texto.trim()

  if (!auth.user || !contenido || contenido.length > 500) return false

  const comentarios = obtenerComentariosSesion(codigo)

  comentarios.push({
    id: window.crypto.randomUUID(),
    usuario: auth.user.user_metadata?.username ?? 'Usuario',
    texto: contenido,
    fecha: new Date().toISOString()
  })

  window.sessionStorage.setItem(obtenerClave(codigo), JSON.stringify(comentarios))

  return true
}

export function limpiarComentariosSesion() {
  Object.keys(window.sessionStorage)
    .filter((clave) => clave.startsWith(PREFIJO))
    .forEach((clave) => window.sessionStorage.removeItem(clave))
}
