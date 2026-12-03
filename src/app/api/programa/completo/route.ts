import { responderProgramaCompleto } from '@/lib/programa-completo'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET(req: Request) {
  return responderProgramaCompleto(req)
}
