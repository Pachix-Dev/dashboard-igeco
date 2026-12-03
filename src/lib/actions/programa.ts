'use server';

import db from '@/lib/db';
import { revalidatePath } from 'next/cache';
import type { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { esAnioPrograma, esFechaDelAnioPrograma, rangoAnioPrograma } from '@/lib/programa-anio';
import type { Escenario, ProgramaDia, Conferencia } from '@/types/programa';

// Listados
export async function getEscenarios(): Promise<Escenario[]> {
  const [rows] = await db.query<any[]>(
    'SELECT id, name, feria, description, description_eng, location, capacity, active, created_at, updated_at FROM escenarios ORDER BY id DESC'
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    feria: r.feria ?? undefined,
    description: r.description ?? undefined,
    description_eng: r.description_eng ?? undefined,
    location: r.location ?? undefined,
    capacity: r.capacity ?? undefined,
    active: !!r.active,
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
  }));
}

export async function getAniosPrograma(): Promise<string[]> {
  const [rows] = await db.query<RowDataPacket[]>(
    'SELECT DISTINCT YEAR(date) AS anio FROM programa_dias'
  );
  return rows.map((row) => String(row.anio)).filter(esAnioPrograma);
}

export async function getDias(escenarioId?: number, anio?: string): Promise<ProgramaDia[]> {
  const fecha = anio ? 'CAST(pd.date AS CHAR) AS date' : 'pd.date';
  let query = `
      SELECT pd.id, pd.escenario_id, ${fecha}, pd.name, pd.description, pd.active, pd.created_at,
        e.name as escenario_name, e.location as escenario_location, e.feria as escenario_feria
    FROM programa_dias pd
    LEFT JOIN escenarios e ON pd.escenario_id = e.id
    WHERE pd.active = 1
  `;
  const params: (number | string)[] = [];
  if (anio) {
    query += ' AND pd.date BETWEEN ? AND ?';
    params.push(...rangoAnioPrograma(anio));
  }
  if (escenarioId) {
    query += ' AND pd.escenario_id = ?';
    params.push(escenarioId);
  }
  query += ' ORDER BY pd.date ASC';
  const [rows] = await db.query<any[]>(query, params);
  return rows as any;
}

export async function getConferencias(diaId?: number, anio?: string): Promise<Conferencia[]> {
  let query = `
    SELECT pc.*, pd.date, pd.name as dia_name, e.id as escenario_id, e.name as escenario_name, e.feria as escenario_feria,
           COUNT(pcp.id) as total_ponentes
    FROM programa_conferencias pc
    LEFT JOIN programa_dias pd ON pc.dia_id = pd.id
    LEFT JOIN escenarios e ON pd.escenario_id = e.id
    LEFT JOIN programa_conferencia_ponentes pcp ON pc.id = pcp.conferencia_id
    WHERE pc.active = 1
  `;
  const params: (number | string)[] = [];
  if (anio) {
    query += ' AND pd.active = 1 AND pd.date BETWEEN ? AND ?';
    params.push(...rangoAnioPrograma(anio));
  }
  if (diaId) {
    query += ' AND pc.dia_id = ?';
    params.push(diaId);
  }
  query += ' GROUP BY pc.id ORDER BY pc.start_time ASC';
  const [rows] = await db.query<any[]>(query, params);
  return rows as any;
}

export async function getConferenciaById(id: number, anio?: string): Promise<any | null> {
  const filtroAnio = anio ? ' AND pd.active = 1 AND pd.date BETWEEN ? AND ?' : '';
  const [confs]: any = await db.query(
    `SELECT pc.*, pd.date, pd.name as dia_name, e.id as escenario_id, e.name as escenario_name, e.feria as escenario_feria
     FROM programa_conferencias pc
     LEFT JOIN programa_dias pd ON pc.dia_id = pd.id
     LEFT JOIN escenarios e ON pd.escenario_id = e.id
     WHERE pc.id = ? AND pc.active = 1${filtroAnio}`,
    anio ? [id, ...rangoAnioPrograma(anio)] : [id]
  );
  if (!confs || confs.length === 0) return null;
  const conf = confs[0];
  const [ponentes]: any = await db.query(
    `SELECT pcp.*, p.name, p.position, p.company, p.photo
     FROM programa_conferencia_ponentes pcp
     INNER JOIN ponentes p ON pcp.ponente_id = p.id AND p.estatus = 1
     WHERE pcp.conferencia_id = ?
     ORDER BY pcp.order_index`,
    [id]
  );
  conf.ponentes = ponentes;
  return conf;
}

// Escenarios CRUD
export async function addEscenario(data: { name: string; feria: string; description?: string; description_eng?: string; location?: string; capacity?: number }) {
  const { name, feria, description, description_eng, location, capacity } = data;
  if (!name || !feria) return { success: false, error: 'El nombre y la feria son requeridos' };
  await db.query('INSERT INTO escenarios (name, feria, description, description_eng, location, capacity, active) VALUES (?, ?, ?, ?, ?, ?, 1)', [name, feria, description || null, description_eng || null, location || null, capacity || null]);
  revalidatePath('/[locale]/dashboard/programa', 'page');
  return { success: true };
}

export async function updateEscenario(id: number, data: { name: string; feria: string; description?: string; description_eng?: string; location?: string; capacity?: number; active?: boolean }) {
  const { name, feria, description, description_eng, location, capacity, active } = data;
  if (!name || !feria) return { success: false, error: 'El nombre y la feria son requeridos' };
  await db.query('UPDATE escenarios SET name = ?, feria = ?, description = ?, description_eng = ?, location = ?, capacity = ?, active = ? WHERE id = ?', [name, feria, description || null, description_eng || null, location || null, capacity || null, active ? 1 : 0, id]);
  revalidatePath('/[locale]/dashboard/programa', 'page');
  return { success: true };
}

export async function deleteEscenario(id: number) {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    await connection.query('SELECT id FROM escenarios WHERE id = ? FOR UPDATE', [id]);
    const [dias] = await connection.query<RowDataPacket[]>(
      'SELECT id FROM programa_dias WHERE escenario_id = ? LIMIT 1 FOR UPDATE',
      [id]
    );
    if (dias.length > 0) {
      await connection.rollback();
      return { success: false, reason: 'hasDays' as const };
    }
    await connection.query('DELETE FROM escenarios WHERE id = ?', [id]);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  revalidatePath('/[locale]/dashboard/programa', 'page');
  return { success: true };
}

// Días CRUD
export async function addDia(data: { escenario_id: number; date: string; name?: string; description?: string }, anio: string) {
  const { escenario_id, date, name, description } = data;
  if (!escenario_id || !date) return { success: false, error: 'escenario_id y date son requeridos' };
  if (!esFechaDelAnioPrograma(date, anio)) return { success: false, error: 'La fecha debe pertenecer al año seleccionado' };
  // Verificar si existe un día inactivo con mismo escenario_id y date
  const [rows]: any = await db.query('SELECT id FROM programa_dias WHERE escenario_id = ? AND date = ? AND active = 0', [escenario_id, date]);
  if (rows && rows.length > 0) {
    // Reactivar el día existente
    await db.query('UPDATE programa_dias SET active = 1, name = ?, description = ? WHERE id = ?', [name || null, description || null, rows[0].id]);
  } else {
    // Insertar nuevo día
    await db.query('INSERT INTO programa_dias (escenario_id, date, name, description, active) VALUES (?, ?, ?, ?, 1)', [escenario_id, date, name || null, description || null]);
  }
  revalidatePath('/[locale]/dashboard/programa', 'page');
  return { success: true };
}

export async function updateDia(id: number, data: { date: string; name?: string; description?: string; active?: boolean }, anio: string) {
  const { date, name, description, active } = data;
  if (!esFechaDelAnioPrograma(date, anio)) return { success: false, error: 'La fecha debe pertenecer al año seleccionado' };
  const [result] = await db.query<ResultSetHeader>(
    'UPDATE programa_dias SET date = ?, name = ?, description = ?, active = ? WHERE id = ? AND date BETWEEN ? AND ?',
    [date, name || null, description || null, active ? 1 : 0, id, ...rangoAnioPrograma(anio)]
  );
  if (!result.affectedRows) return { success: false, error: 'No se encontró el día en el año seleccionado' };
  revalidatePath('/[locale]/dashboard/programa', 'page');
  return { success: true };
}

export async function deleteDia(id: number, anio: string) {
  if (!esAnioPrograma(anio)) return { success: false };
  const [result] = await db.query<ResultSetHeader>(
    'UPDATE programa_dias SET active = 0 WHERE id = ? AND date BETWEEN ? AND ?',
    [id, ...rangoAnioPrograma(anio)]
  );
  if (!result.affectedRows) return { success: false };
  revalidatePath('/[locale]/dashboard/programa', 'page');
  return { success: true };
}

// Conferencias CRUD
async function existeDiaActivoDelAnio(connection: PoolConnection, diaId: number, anio: string) {
  const [dias] = await connection.query<RowDataPacket[]>(
    'SELECT id FROM programa_dias WHERE id = ? AND active = 1 AND date BETWEEN ? AND ? FOR UPDATE',
    [diaId, ...rangoAnioPrograma(anio)]
  );
  return dias.length > 0;
}

export async function addConferencia(data: { dia_id: number; title: string; title_eng: string; description?: string; description_eng?: string; start_time: string; end_time: string; room?: string; language?: string; type: string; capacity?: number; tags?: any[]; company_logo?: string; ponentes?: Array<{ ponente_id: number; role?: string; order_index?: number }> }, anio: string) {
  const { dia_id, title, title_eng, description, description_eng, start_time, end_time, room, language, type, capacity, tags, company_logo, ponentes } = data;
  if (!dia_id || !title || !title_eng || !start_time || !end_time) return { success: false, error: 'Día, título, título en inglés, hora inicio y hora fin son requeridos' };
  if (!esAnioPrograma(anio)) return { success: false, error: 'Año del programa inválido' };
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    if (!await existeDiaActivoDelAnio(connection, dia_id, anio)) {
      await connection.rollback();
      return { success: false, error: 'Selecciona un día activo del año seleccionado' };
    }
    const [result] = await connection.query<ResultSetHeader>(
      `INSERT INTO programa_conferencias 
       (dia_id, title, title_eng, description, description_eng, start_time, end_time, room, \`language\`, type, capacity, tags, company_logo, active) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [dia_id, title, title_eng, description || null, description_eng || null, start_time, end_time, room || null, language || 'es', type || 'presentation', capacity || null, tags ? JSON.stringify(tags) : null, company_logo || '']
    );
    const conferenciaId = result.insertId;
    if (ponentes && Array.isArray(ponentes) && ponentes.length > 0) {
      for (const p of ponentes) {
        await connection.query(
          `INSERT INTO programa_conferencia_ponentes (conferencia_id, ponente_id, role, order_index) VALUES (?, ?, ?, ?)`,
          [conferenciaId, p.ponente_id, p.role || 'speaker', p.order_index || 0]
        );
      }
    }
    await connection.commit();
    revalidatePath('/[locale]/dashboard/programa', 'page');
    return { success: true, id: conferenciaId };
  } catch (error) {
    try { await connection.rollback(); } catch {}
    throw error;
  } finally {
    try { connection.release(); } catch {}
  }
}

export async function updateConferencia(id: number, data: { dia_id?: number; title: string; title_eng: string; description?: string; description_eng?: string; start_time: string; end_time: string; room?: string; language?: string; type: string; capacity?: number; tags?: any[]; company_logo?: string; active?: number; ponentes?: Array<{ ponente_id: number; role?: string; order_index?: number }> }, anio: string) {
  const { dia_id, title, title_eng, description, description_eng, start_time, end_time, room, language, type, capacity, tags, company_logo, active, ponentes } = data;
  if (!title || !title_eng || !start_time || !end_time) return { success: false, error: 'Campos requeridos faltantes' };
  if (!esAnioPrograma(anio)) return { success: false, error: 'Año del programa inválido' };
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [conferencias] = await connection.query<RowDataPacket[]>(
      `SELECT pc.dia_id FROM programa_conferencias pc
       INNER JOIN programa_dias pd ON pc.dia_id = pd.id
       WHERE pc.id = ? AND pc.active = 1 AND pd.active = 1 AND pd.date BETWEEN ? AND ? FOR UPDATE`,
      [id, ...rangoAnioPrograma(anio)]
    );
    if (conferencias.length === 0) {
      await connection.rollback();
      return { success: false, error: 'No se encontró la conferencia en el año seleccionado' };
    }
    if (dia_id && dia_id !== conferencias[0].dia_id && !await existeDiaActivoDelAnio(connection, dia_id, anio)) {
      await connection.rollback();
      return { success: false, error: 'Selecciona un día activo del año seleccionado' };
    }
    await connection.query(
      `UPDATE programa_conferencias 
       SET dia_id = COALESCE(?, dia_id), title = ?, title_eng = ?, description = ?, description_eng = ?, start_time = ?, end_time = ?, room = ?, \`language\` = ?, type = ?, capacity = ?, tags = ?, company_logo = ?, active = COALESCE(?, active)
       WHERE id = ?`,
      [dia_id || null, title, title_eng, description || null, description_eng || null, start_time, end_time, room || null, language || 'es', type || 'presentation', capacity || null, tags ? JSON.stringify(tags) : null, company_logo || '', active ?? null, id]
    );
    if (Array.isArray(ponentes)) {
      await connection.query('DELETE FROM programa_conferencia_ponentes WHERE conferencia_id = ?', [id]);
      for (const p of ponentes) {
        await connection.query(
          `INSERT INTO programa_conferencia_ponentes (conferencia_id, ponente_id, role, order_index) VALUES (?, ?, ?, ?)`,
          [id, p.ponente_id, p.role || 'speaker', p.order_index || 0]
        );
      }
    }
    await connection.commit();
    revalidatePath('/[locale]/dashboard/programa', 'page');
    return { success: true };
  } catch (error) {
    try { await connection.rollback(); } catch {}
    throw error;
  } finally {
    try { connection.release(); } catch {}
  }
}

export async function deleteConferencia(id: number, anio: string) {
  if (!esAnioPrograma(anio)) return { success: false };
  const [result] = await db.query<ResultSetHeader>(
    `UPDATE programa_conferencias pc INNER JOIN programa_dias pd ON pc.dia_id = pd.id
     SET pc.active = 0 WHERE pc.id = ? AND pd.date BETWEEN ? AND ?`,
    [id, ...rangoAnioPrograma(anio)]
  );
  if (!result.affectedRows) return { success: false };
  revalidatePath('/[locale]/dashboard/programa', 'page');
  return { success: true };
}
