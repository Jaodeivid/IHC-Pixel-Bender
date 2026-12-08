
import { auth } from '../state.js'

let envios = []
let usuarioActual = null
let sesion = 0

function sincronizarUsuario() {
  const usuario = auth.user?.id ?? null

  if (usuario !== usuarioActual) {
    envios = []
    usuarioActual = usuario
    sesion++
  }
}

window.addEventListener('auth-changed', sincronizarUsuario)

export function obtenerSesionProgreso() {
  sincronizarUsuario()
  return sesion
}

export function registrarEnvio(datos, sesionEnvio) {
  sincronizarUsuario()

  if (!usuarioActual || sesionEnvio !== sesion) return

  envios.push({
    ...datos,
    id: envios.length + 1,
    fecha: new Date()
  })
}

export function obtenerEnvios() {
  sincronizarUsuario()
  return [...envios].reverse()
}

function claveFecha(fecha) {
  return fecha.toDateString()
}

export function obtenerProgreso() {
  sincronizarUsuario()

  const aceptados = envios.filter(
    envio => envio.veredicto === 'accepted'
  )

  const primerasSoluciones = new Map()

  for (const envio of aceptados) {
    if (!primerasSoluciones.has(envio.codigo)) {
      primerasSoluciones.set(envio.codigo, envio.fecha)
    }
  }

  const resueltos = primerasSoluciones.size

  const inicioSemana = new Date()
  inicioSemana.setHours(0, 0, 0, 0)
  inicioSemana.setDate(
    inicioSemana.getDate() - ((inicioSemana.getDay() + 6) % 7)
  )

  const resueltosSemana = [...primerasSoluciones.values()]
    .filter(fecha => fecha >= inicioSemana).length

  const actividad = Array.from({ length: 7 }, (_, indice) => {
    const fecha = new Date()
    fecha.setDate(fecha.getDate() - (6 - indice))

    return {
      dia: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][fecha.getDay()],
      cantidad: envios.filter(
        envio => claveFecha(envio.fecha) === claveFecha(fecha)
      ).length,
      actual: indice === 6
    }
  })

  const diasActivos = new Set(
    envios.map(envio => claveFecha(envio.fecha))
  )

  const fechaRacha = new Date()
  let racha = 0

  if (!diasActivos.has(claveFecha(fechaRacha))) {
    fechaRacha.setDate(fechaRacha.getDate() - 1)
  }

  while (diasActivos.has(claveFecha(fechaRacha))) {
    racha++
    fechaRacha.setDate(fechaRacha.getDate() - 1)
  }

  let mejorRacha = 0

  for (const envio of envios) {
    const fecha = new Date(envio.fecha)
    let consecutivos = 0

    while (diasActivos.has(claveFecha(fecha))) {
      consecutivos++
      fecha.setDate(fecha.getDate() - 1)
    }

    mejorRacha = Math.max(mejorRacha, consecutivos)
  }

  return {
    resueltos,
    resueltosSemana,
    totalEnvios: envios.length,
    aceptados: aceptados.length,
    nivelActual: Math.floor(resueltos / 5) + 1,
    nivelSiguiente: Math.floor(resueltos / 5) + 2,
    avanceNivel: resueltos % 5,
    porcentaje: (resueltos % 5) * 20,
    actividad,
    enviosSemana: actividad.reduce(
      (total, dia) => total + dia.cantidad, 0
    ),
    racha,
    mejorRacha,
    primerProblema: aceptados[0]?.fecha ?? null,
    insigniaRacha: mejorRacha >= 3
  }
}
