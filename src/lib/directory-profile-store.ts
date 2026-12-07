import type { PoolConnection } from 'mysql2/promise'
import db from '@/lib/db'
import {
  DIRECTORY_LINK_FIELDS,
  validateDirectoryField,
  type DirectoryLinkField,
  type DirectoryLinks,
  type StoredDirectoryField,
} from '@/lib/directory-profile'

export type DirectoryChange = [field: StoredDirectoryField, value: string | null, onlyIfMissing?: boolean]

export function readDirectoryLinks(row: Record<string, unknown>): DirectoryLinks {
  return {
    webpage: typeof row.webpage === 'string' ? row.webpage || null : null,
    facebook: typeof row.facebook === 'string' ? row.facebook || null : null,
    instagram: typeof row.instagram === 'string' ? row.instagram || null : null,
    linkedin: typeof row.linkedin === 'string' ? row.linkedin || null : null,
    youtube: typeof row.youtube === 'string' ? row.youtube || null : null,
  }
}

export function directoryLinkChanges(input: Partial<DirectoryLinks>): [DirectoryLinkField, string][] {
  const changes: [DirectoryLinkField, string][] = []
  for (const field of DIRECTORY_LINK_FIELDS) {
    const rawValue = input[field]
    if (rawValue === undefined) continue

    const value = rawValue?.trim() ?? ''
    if (validateDirectoryField(field, value)) throw new Error(`Invalid directory link: ${field}`)
    changes.push([field, value])
  }
  return changes
}

export async function withDirectoryTransaction<T>(work: (connection: PoolConnection) => Promise<T>): Promise<T> {
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    const result = await work(connection)
    await connection.commit()
    return result
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

export async function saveDirectoryFields(connection: PoolConnection, userId: number, changes: DirectoryChange[]) {
  if (!changes.length) return

  const columns = changes.map(([field]) => `\`${field}\``)
  const placeholders = columns.map(() => '?').join(', ')
  const assignments = columns.map((column, index) => changes[index][2]
    ? `${column} = COALESCE(${column}, VALUES(${column}))`
    : `${column} = VALUES(${column})`,
  ).join(', ')
  // Una cadena vacía conserva la decisión de quitar un enlace al volver a ejecutar la migración.
  const values = changes.map(([field, value]) =>
    value ?? (DIRECTORY_LINK_FIELDS.some(link => link === field) ? '' : null),
  )
  await connection.query(
    `INSERT INTO exhibitor_directory_profiles (user_id, ${columns.join(', ')})
     VALUES (?, ${placeholders}) ON DUPLICATE KEY UPDATE ${assignments}`,
    [userId, ...values],
  )
}
