const participantesBase = [
  { usuario: 'speedcoder', tiempo: 12, lenguaje: 'C++17' },
  { usuario: 'marina.dev', tiempo: 14, lenguaje: 'Python 3' },
  { usuario: 'diegocode', tiempo: 15, lenguaje: 'Java 17' },
  { usuario: 'sofia.py', tiempo: 16, lenguaje: 'C++17' },
  { usuario: 'andres_ts', tiempo: 16, lenguaje: 'Python 3' },
  { usuario: 'valentina', tiempo: 17, lenguaje: 'Java 17' },
  { usuario: 'mateo.dev', tiempo: 17, lenguaje: 'C++17' },
  { usuario: 'camila_code', tiempo: 19, lenguaje: 'C++17' },
  { usuario: 'nicolas.py', tiempo: 20, lenguaje: 'Python 3' }
]

function crearParticipantes(desplazamiento = 0) {
  return participantesBase.map((participante) => ({
    ...participante,
    tiempo: participante.tiempo + desplazamiento
  }))
}

export const rankingsProblemas = {
  '112A': {
    codigo: '112A',
    nombre: 'Petya y las cadenas',
    dificultad: 1000,
    categoria: 'Cadenas',
    participantes: crearParticipantes(5)
  },
  '158A': {
    codigo: '158A',
    nombre: 'Siguiente ronda',
    dificultad: 800,
    categoria: 'Implementación',
    participantes: crearParticipantes(3)
  },
  '231A': {
    codigo: '231A',
    nombre: 'Equipo',
    dificultad: 800,
    categoria: 'Implementación',
    participantes: crearParticipantes(4)
  },
  '266A': {
    codigo: '266A',
    nombre: 'Piedras sobre la mesa',
    dificultad: 800,
    categoria: 'Cadenas, Implementación',
    participantes: crearParticipantes(6)
  },
  '339B': {
    codigo: '339B',
    nombre: 'Ruta de Xenia',
    dificultad: 1100,
    categoria: 'Implementación',
    participantes: crearParticipantes(10)
  },
  '4A': {
    codigo: '4A',
    nombre: 'Sandía',
    dificultad: 800,
    categoria: 'Matemáticas',
    participantes: crearParticipantes()
  },
  '50A': {
    codigo: '50A',
    nombre: 'Fichas de dominó',
    dificultad: 1000,
    categoria: 'Matemáticas, Voraz',
    participantes: crearParticipantes(7)
  },
  '71A': {
    codigo: '71A',
    nombre: 'Palabras demasiado largas',
    dificultad: 800,
    categoria: 'Cadenas',
    participantes: crearParticipantes(2)
  }
}

export function obtenerRankingProblema(codigo) {
  return rankingsProblemas[String(codigo).toUpperCase()] ?? null
}
