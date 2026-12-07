import { obtenerSesion } from './authService.js'

const URL_JUEZ_PUBLICA = 'https://unhearing-distaste-agenda.ngrok-free.dev/api/juez'
const URL_JUEZ_LOCAL = 'http://127.0.0.1:8765/api/juez'
const ES_LOCAL = ['localhost', '127.0.0.1'].includes(window.location.hostname)

export async function evaluarCodigo(lenguaje, codigo, casos, limite) {
  const url = ES_LOCAL ? URL_JUEZ_LOCAL : URL_JUEZ_PUBLICA

  if (!url || (!ES_LOCAL && !url.startsWith('https://'))) {
    throw new Error('El juez todavía no tiene una dirección HTTPS configurada.')
  }

  const sesion = await obtenerSesion()
  if (!sesion?.access_token) {
    throw new Error('Inicia sesión para ejecutar o enviar código al juez.')
  }

  let respuesta

  try {
    respuesta = await window.fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sesion.access_token}`,
        ...(!ES_LOCAL ? { 'ngrok-skip-browser-warning': 'true' } : {})
      },
      body: JSON.stringify({ lenguaje, codigo, casos, limite }),
      signal: window.AbortSignal.timeout(390000)
    })
  } catch {
    throw new Error(
      'El juez no está disponible. Comprueba que el servidor de compilación esté encendido.'
    )
  }

  let resultado
  try {
    resultado = await respuesta.json()
  } catch {
    throw new Error('El juez no está disponible o el túnel HTTPS no está conectado.')
  }

  if (!respuesta.ok) {
    throw new Error(resultado.error || 'No se pudo ejecutar el código.')
  }

  if (!Array.isArray(resultado.pruebas) || !resultado.pruebas.length) {
    throw new Error('El juez devolvió una respuesta inválida.')
  }

  return resultado
}
