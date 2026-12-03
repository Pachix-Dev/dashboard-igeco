import { NextResponse } from 'next/server'
import { getDias } from '@/lib/actions/programa'
import { esAnioPrograma } from '@/lib/programa-anio'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const anio = searchParams.get('anio') ?? undefined
    if (anio !== undefined && !esAnioPrograma(anio)) {
      return NextResponse.json({ message: 'El año debe estar entre 1000 y 9999.', status: 400 }, { status: 400 })
    }
    const escenarioIdParam = searchParams.get('escenario_id')
    const escenarioId = escenarioIdParam ? Number(escenarioIdParam) : undefined
    const data = await getDias(escenarioId, anio)
    return NextResponse.json({ message: 'OK', status: 200, data })
  } catch (error) {
    console.error('Error GET dias:', error)
    return NextResponse.json({ message: 'Error al obtener días', status: 500 }, { status: 500 })
  }
}
