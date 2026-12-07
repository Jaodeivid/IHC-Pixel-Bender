const CASOS_ADICIONALES = {
  '4A': [
    ['1', 'NO'],
    ['3', 'NO'],
    ['4', 'YES'],
    ['99', 'NO'],
    ['100', 'YES']
  ],
  '71A': [
    ['3\na\nabcdefghij\nabcdefghijk', 'a\nabcdefghij\na9k'],
    ['1\nlocalization', 'l10n']
  ],
  '231A': [
    ['1\n0 0 1', '0'],
    ['3\n1 1 1\n0 1 1\n1 0 1', '3']
  ],
  '158A': [
    ['4 2\n0 0 0 0', '0'],
    ['5 3\n5 4 4 4 0', '4']
  ],
  '266A': [
    ['1\nR', '0'],
    ['6\nRGBRGB', '0']
  ],
  '50A': [
    ['1 1', '0'],
    ['3 3', '4'],
    ['16 16', '128']
  ],
  '112A': [
    ['aaaaa\nAABAA', '-1'],
    ['Z\na', '1']
  ],
  '339B': [
    ['5 1\n1', '0'],
    ['5 4\n5 1 1 4', '8']
  ]
}

export function obtenerCasosJuez(problema, contenidoEstatico) {
  const ejemplos = contenidoEstatico?.examples ?? problema.problem_examples ?? []
  const casos = ejemplos.map(({ input, output }) => ({ input, output }))
  const adicionales = CASOS_ADICIONALES[problema.code.toUpperCase()] ?? []

  return [...casos, ...adicionales.map(([input, output]) => ({ input, output }))]
}
