import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { esFeria } from '@/types/programa';

export async function PUT(req: Request, { params }: { params: { id: number } }) {
  const { name, position_esp, position_eng, company, company_eng, bio_esp, bio_eng, photo, feria } = await req.json();

  if (feria != null && !esFeria(feria)) {
    return NextResponse.json({ message: 'Selecciona una feria válida' }, { status: 400 });
  }

  try {
    // Obtener el UUID actual del ponente
    const [rows]: any = await db.query('SELECT uuid FROM ponentes WHERE id = ?', [params.id]);
    
    if (!rows || rows.length === 0) {
      return NextResponse.json({ message: 'User not found' }, { status: 404 });
    }
    
    // Actualizar los datos en la base de datos
    await db.query(
      `UPDATE ponentes
       SET name = ?, position = ?, position_esp = ?, position_eng = ?, company = ?, company_eng = ?,
           bio_esp = ?, bio_eng = ?, photo = ?, feria = CASE WHEN ? THEN ? ELSE feria END
       WHERE id = ?`,
      [name, position_esp, position_esp, position_eng, company, company_eng, bio_esp, bio_eng, photo, feria !== undefined, feria ?? null, params.id]
    );

    return NextResponse.json({ message: 'User updated' });
  } catch (error) {
    console.error('Error updating user:', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: { id: number } }) {
  const { estatus } = await req.json();

  try {
    const [rows]: any = await db.query('SELECT id FROM ponentes WHERE id = ?', [params.id]);

    if (!rows || rows.length === 0) {
      return NextResponse.json({ message: 'Speaker not found' }, { status: 404 });
    }

    const normalizedStatus = estatus === 0 || estatus === '0' ? 0 : 1;

    await db.query('UPDATE ponentes SET estatus = ? WHERE id = ?', [normalizedStatus, params.id]);

    return NextResponse.json({ message: 'Speaker status updated', estatus: normalizedStatus });
  } catch (error) {
    console.error('Error updating speaker status:', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
