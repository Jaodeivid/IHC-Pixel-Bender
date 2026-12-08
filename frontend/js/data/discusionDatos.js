const comentariosIniciales = {
  '4A': [
    {
      id: '4A-1',
      usuario: 'marina.dev',
      texto: 'La clave es comprobar que el peso sea par y mayor que 2.',
      fecha: 'Hace 2 horas'
    },
    {
      id: '4A-2',
      usuario: 'diegocode',
      texto: '¿Por qué cuando el peso es 2 la respuesta debe ser NO?',
      fecha: 'Hace 1 hora'
    },
    {
      id: '4A-3',
      usuario: 'andres_ts',
      texto:
        'Porque ambas partes deben tener un peso par positivo. El menor peso que cumple esa condición es 4.',
      fecha: 'Hace 45 minutos'
    }
  ]
}

export function obtenerComentariosIniciales(codigo) {
  return comentariosIniciales[String(codigo).toUpperCase()] ?? []
}
