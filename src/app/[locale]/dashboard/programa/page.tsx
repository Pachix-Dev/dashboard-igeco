import { ProgramaClient } from '@/components/programa/ProgramaClient'
import { getAniosPrograma, getConferencias, getDias, getEscenarios } from '@/lib/actions/programa'
import { esAnioPrograma } from '@/lib/programa-anio'
import { unstable_noStore as noStore } from 'next/cache'

export default async function ProgramaPage({
  searchParams
}: {
  searchParams: { anio?: string | string[] }
}) {
  noStore()
  const anioActual = Number(new Intl.DateTimeFormat('en', {
    year: 'numeric',
    timeZone: 'America/Mexico_City',
  }).format(new Date()))
  const anio = esAnioPrograma(searchParams.anio) ? searchParams.anio : String(Math.max(2027, anioActual))
  const [aniosGuardados, escenarios, dias, conferencias] = await Promise.all([
    getAniosPrograma(),
    getEscenarios(),
    getDias(undefined, anio),
    getConferencias(undefined, anio),
  ])
  const anios = Array.from(new Set([anio, String(anioActual), String(anioActual + 1), ...aniosGuardados]))
    .sort((a, b) => Number(b) - Number(a))

  return (
    <section className='mx-auto space-y-8 px-6 py-10'>
      <ProgramaClient anio={anio} anios={anios} escenarios={escenarios} dias={dias} conferencias={conferencias} />
    </section>
  )
}
