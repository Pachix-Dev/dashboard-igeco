'use client';

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { updateProfile } from '@/lib/actions/profile';
import { useToaster } from '@/context/ToasterContext';
import { v4 as uuidv4 } from 'uuid';
import Image from 'next/image';
import ProfileFormModal from './ProfileFormModal';
import { useTranslations } from 'next-intl';
import { EVENT_OPTIONS } from '@/lib/events';
import { STAND_SQUARE_METERS_OPTIONS } from '@/lib/stand-space';

export default function EditProfileModal({ profile, onClose }: { profile: any; onClose: () => void }) {
  const { notify } = useToaster();
  const t = useTranslations('ProfilePage.modal');
  const [isPending, startTransition] = useTransition();
  const [formData, setFormData] = useState({
    photo: profile.photo || '',
    previewUrl: profile.photo || null,
  });

  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: {
      name: profile.name || '',
      event: profile.event || '',
      square_meters: profile.square_meters || '',
      address: profile.address || '',
      phone: profile.phone || '',
      photo: profile.photo || '',
    }
  });
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Crear URL temporal para preview
      const previewUrl = URL.createObjectURL(file);
      setFormData({ photo: file, previewUrl });
    }
  };

  async function onSubmit(values: any) {
    let photoValue = values.photo;

    // Si hay un archivo de logo (File object), subirlo primero
    if (formData.photo instanceof File) {
      const uploadFormData = new FormData();
      uploadFormData.append('image', formData.photo);
      uploadFormData.append('uuid', uuidv4());
      
      try {
        const res = await fetch('/api/upload/logo', { method: 'POST', body: uploadFormData });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          notify(err?.error || 'Error al subir el logo', 'error');
          return;
        }
        const data = await res.json();
        photoValue = data.path;
        notify(t('toast.logoSuccess'), 'success');
      } catch (error) {
        notify('Error al subir el logo', 'error');
        return;
      }
    }

    const fd = new FormData();
    fd.append('name', values.name);
    fd.append('event', values.event);
    fd.append('square_meters', values.square_meters);
    fd.append('address', values.address);
    fd.append('phone', values.phone);
    fd.append('photo', photoValue);

    startTransition(async () => {
      const result = await updateProfile(fd);
      if (result.success) {
        notify(t('toast.updateSuccess'), 'success');
        onClose();
      } else {
        notify(result.error || t('toast.updateError'), 'error');
      }
    });
  }

  return (
    <ProfileFormModal
      title={t('title')}
      submitLabel={t('save')}
      isSubmitting={isPending}
      onSubmit={handleSubmit(onSubmit)}
      onClose={onClose}
    >
                {/* Avatar Preview */}
                <div className="flex flex-col items-center gap-4">
                    <div className='space-y-3'>
                      <label className='flex items-center justify-center w-full px-4 py-3 bg-slate-800/50 border-2 border-dashed border-slate-600 rounded-lg cursor-pointer hover:bg-slate-800 hover:border-blue-500 transition-all group'>
                        <div className='flex flex-col items-center'>
                          <svg
                            className='w-8 h-8 text-slate-400 group-hover:text-blue-400 transition-colors'
                            fill='none'
                            stroke='currentColor'
                            viewBox='0 0 24 24'
                          >
                            <path
                              strokeLinecap='round'
                              strokeLinejoin='round'
                              strokeWidth='2'
                              d='M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12'
                            />
                          </svg>
                          <span className='mt-2 text-sm text-slate-400 group-hover:text-blue-400'>
                            Haz clic para subir una imagen
                          </span>
                        </div>
                        <input
                          type='file'
                          accept='image/png, image/jpeg, image/jpg, image/webp'
                          onChange={handleFileChange}
                          className='hidden'
                          disabled={isPending}
                        />
                      </label>

                      {(formData.previewUrl ||
                        (typeof formData.photo === 'string' &&
                          formData.photo)) && (
                        <div className='flex justify-center'>
                          <div className='relative group'>
                            {formData.previewUrl && typeof formData.previewUrl === 'string' && formData.previewUrl.startsWith('blob:') ? (
                              <Image
                                src={formData.previewUrl}
                                alt='Vista previas'
                                className='w-32 h-32 object-cover rounded-xl border-2 border-slate-700'
                                width={128}
                                height={128}
                                unoptimized
                              />
                            ) : (
                              <Image
                                src={
                                  `/logos/${formData.photo}`
                                }
                                alt='Vista previa'
                                className='w-32 h-32 object-cover rounded-xl border-2 border-slate-700'
                                width={128}
                                height={128}
                              />
                            )}
                            <div className='absolute inset-0 bg-black/50 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center'>
                              <span className='text-white text-xs'>
                                Vista previa
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                </div>

                {/* Grid inputs */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1">{t('form.name')} *</label>
                    <input
                        {...register('name', { required: t('form.nameRequired') })}
                        disabled={isPending}
                        className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                    />
                    {errors.name && <p className="mt-1 text-xs text-red-400">{String(errors.name.message)}</p>}
                    </div>

                    <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1">{t('form.event')} *</label>
                    <select
                        {...register('event', { required: t('form.eventRequired') })}
                        disabled={isPending}
                        className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                    >
                        <option value="">{t('form.eventSelect')}</option>
                        {EVENT_OPTIONS.map((eventName) => (
                          <option key={eventName} value={eventName}>
                            {eventName}
                          </option>
                        ))}
                    </select>
                    {errors.event && <p className="mt-1 text-xs text-red-400">{String(errors.event.message)}</p>}
                    </div>

                    <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1">{t('form.squareMeters')}</label>
                    <select
                        {...register('square_meters')}
                        disabled={isPending}
                        className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                    >
                        <option value="">{t('form.squareMetersSelect')}</option>
                        {STAND_SQUARE_METERS_OPTIONS.map((squareMeters) => (
                          <option key={squareMeters} value={squareMeters}>
                            {squareMeters} m2
                          </option>
                        ))}
                    </select>
                    </div>

                    <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-400 mb-1">{t('form.address')}</label>
                    <input
                        {...register('address')}
                        disabled={isPending}
                        className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                    />
                    </div>

                    <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-400 mb-1">Teléfono</label>
                    <input
                        {...register('phone')}
                        disabled={isPending}
                        placeholder="+52 123 456 7890"
                        className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                    />
                    </div>

                </div>

    </ProfileFormModal>
  );
}
