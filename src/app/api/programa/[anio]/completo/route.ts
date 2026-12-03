import { NextResponse } from 'next/server'
import { responderProgramaCompleto } from '@/lib/programa-completo'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET(req: Request, { params }: { params: { anio: string } }) {
  const { anio } = params

  if (!/^[1-9][0-9]{3}$/.test(anio)) {
    return NextResponse.json(
      { message: 'El año debe estar entre 1000 y 9999.', status: 400 },
      { status: 400 }
    )
  }

  return responderProgramaCompleto(req, anio)
}
