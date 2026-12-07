'use server';

import db from '@/lib/db';
import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';
import { revalidatePath } from 'next/cache';
import type { RowDataPacket } from 'mysql2/promise';
import { DIRECTORY_FIELDS, DIRECTORY_LINK_FIELDS, DIRECTORY_PROFILE_COLUMNS, validateDirectoryField, type DirectoryField, type DirectoryLinks } from '@/lib/directory-profile';
import { directoryLinkChanges, saveDirectoryFields, withDirectoryTransaction, type DirectoryChange } from '@/lib/directory-profile-store';
import { normalizeSquareMeters } from '@/lib/stand-space';

interface JWTPayload {
  id: number;
  email: string;
  role: string;
}

async function getProfileUserId() {
  const token = cookies().get('access_token')?.value;
  if (!token) return;

  const secret = new TextEncoder().encode(process.env.JWT_SECRET!);
  const { payload } = await jwtVerify(token, secret) as { payload: JWTPayload };
  return payload.id;
}

export async function getProfile() {
  try {
    const userId = await getProfileUserId();
    if (!userId) return { success: false, error: 'Usuario no encontrado' };

    const [rows] = await db.query(
      `SELECT u.id, u.name, u.email, u.company, u.event, u.stand, u.square_meters, u.description,
        u.description_en, u.address, u.photo, u.phone, u.x, u.tiktok, u.status,
        ${DIRECTORY_PROFILE_COLUMNS.map(field => `d.${field}`).join(', ')}
       FROM users u LEFT JOIN exhibitor_directory_profiles d ON d.user_id = u.id
       WHERE u.id = ?`,
      [userId]
    );
    const users = rows as any[];

    if (users.length === 0) {
      return { success: false, error: 'Usuario no encontrado' };      
    }

    return users[0];
  } catch (error: any) {
    console.error('Error fetching profile:', error);
    return { success: false, error: 'Usuario no encontrado' };
  }
}

export async function updateProfile(formData: FormData) {
  try {
    const userId = await getProfileUserId();
    if (!userId) return { success: false, error: 'No access token' };

    const name = formData.get('name') as string;
    const company = formData.get('company') as string;
    const event = formData.get('event') as string;
    const stand = formData.get('stand') as string;
    const square_meters = normalizeSquareMeters(formData.get('square_meters'));
    const description = formData.get('description') as string;
    const description_en = formData.get('description_en') as string;
    const address = formData.get('address') as string;
    let photo = formData.get('photo') as string;
    const phone = formData.get('phone') as string;
    const x = formData.get('x') as string;
    const tiktok = formData.get('tiktok') as string;
    const links: Partial<DirectoryLinks> = {};
    for (const field of DIRECTORY_LINK_FIELDS) {
      if (formData.has(field)) links[field] = formData.get(field) as string | null;
    }
    const linkChanges = directoryLinkChanges(links);

    if (!name || !company || !event) {
      return { success: false, error: 'name, company y event son requeridos' };
    }

    // Limpiar ruta: si viene "/logos/nombre.ext" o "/api/logos/nombre.ext", guardar solo "nombre.ext"
    if (photo) {
      photo = photo.replace(/^(\/logos\/|\/api\/logos\/)/, '');
    }

    await withDirectoryTransaction(async connection => {
      await connection.query(
        'UPDATE users SET name = ?, company = ?, event = ?, stand = ?, square_meters = ?, description = ?, description_en = ?, address = ?, photo = ?, phone = ?, x = ?, tiktok = ? WHERE id = ?',
        [name, company, event, stand || null, square_meters, description || null, description_en || null, address || null, photo || null, phone || null, x || null, tiktok || null, userId]
      );
      await saveDirectoryFields(connection, userId, linkChanges);
    });

    revalidatePath('/[locale]/dashboard/profile', 'page');
    return { success: true };
  } catch (err: any) {
    console.error('Error updating profile:', err);
    return { success: false, error: 'Error al actualizar perfil' };
  }
}

export async function updateDirectoryProfile(formData: FormData) {
  try {
    const userId = await getProfileUserId();
    if (!userId) return { success: false as const };

    const errors: Partial<Record<DirectoryField, NonNullable<ReturnType<typeof validateDirectoryField>>>> = {};
    const profileChanges: [DirectoryField, string | null][] = [];
    const directoryChanges: DirectoryChange[] = [];

    for (const field of DIRECTORY_FIELDS) {
      const entries = formData.getAll(field);
      if (!entries.length) continue;
      if (entries.length !== 1 || typeof entries[0] !== 'string') {
        errors[field] = 'invalidOption';
        continue;
      }

      const value = entries[0].trim();
      const error = validateDirectoryField(field, value);
      if (error) {
        errors[field] = error;
        continue;
      }

      // NULL permite precargar la descripción anterior; una cadena vacía es un borrado explícito.
      const storedValue = field === 'directory_description_es' || field === 'directory_description_en' ? value : value || null;
      if (field === 'company' || field === 'stand') profileChanges.push([field, storedValue]);
      else directoryChanges.push([field, storedValue]);
    }

    if (Object.keys(errors).length) return { success: false as const, errors };
    if (!profileChanges.length && !directoryChanges.length) return { success: false as const };

    const updated = await withDirectoryTransaction(async connection => {
      const [users] = await connection.query<RowDataPacket[]>('SELECT id FROM users WHERE id = ? FOR UPDATE', [userId]);
      if (!users.length) return false;

      if (profileChanges.length) {
        const assignments = profileChanges.map(([field]) => `\`${field}\` = ?`).join(', ');
        await connection.query(`UPDATE users SET ${assignments} WHERE id = ?`, [
          ...profileChanges.map(([, value]) => value), userId,
        ]);
      }

      await saveDirectoryFields(connection, userId, directoryChanges);
      return true;
    });
    if (!updated) return { success: false as const };

    revalidatePath('/[locale]/dashboard/profile', 'page');
    return { success: true as const };
  } catch (error) {
    console.error('Error updating directory profile:', error);
    return { success: false as const };
  }
}
