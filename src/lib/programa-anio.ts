export function esAnioPrograma(value: unknown): value is string {
  return typeof value === 'string' && /^[1-9][0-9]{3}$/.test(value)
}

export function rangoAnioPrograma(anio: string): [string, string] {
  return [`${anio}-01-01`, `${anio}-12-31`]
}

export function esFechaDelAnioPrograma(fecha: string, anio: string): boolean {
  if (!esAnioPrograma(anio) || !/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha.slice(0, 4) !== anio) {
    return false
  }

  const date = new Date(`${fecha}T00:00:00Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === fecha
}
