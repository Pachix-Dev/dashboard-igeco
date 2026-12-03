import { NextResponse } from 'next/server'
import { responderProgramaCompleto } from '@/lib/programa-completo'
import { esAnioPrograma } from '@/lib/programa-anio'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET(req: Request, { params }: { params: { anio: string } }) {
  const { anio } = params

  if (!esAnioPrograma(anio)) {
    return NextResponse.json(
      { message: 'El año debe estar entre 1000 y 9999.', status: 400 },
      { status: 400 }
    )
  }

  return responderProgramaCompleto(req, anio)
}
