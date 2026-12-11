'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useToaster } from '@/context/ToasterContext'
import { updateDirectoryProfile } from '@/lib/actions/profile'
import ProfileFormModal from './ProfileFormModal'
import {
  DIRECTORY_ADDRESS_FIELDS,
  DIRECTORY_DESCRIPTION_FIELDS,
  DIRECTORY_FIELDS,
  DIRECTORY_FIELD_LENGTHS,
  DIRECTORY_PARTICIPATION,
  DIRECTORY_URL_FIELDS,
  getDirectoryCatalog,
  validateDirectoryField,
  type DirectoryField,
  type DirectoryProfileValues,
} from '@/lib/directory-profile'

const sections: readonly { name: string; fields: readonly DirectoryField[] }[] = [
  { name: 'company', fields: ['company', 'directory_sector', 'stand', 'directory_participation'] },
  { name: 'contact', fields: ['directory_contact_name', 'directory_contact_position', 'directory_contact_phone', 'directory_contact_email'] },
  { name: 'address', fields: DIRECTORY_ADDRESS_FIELDS },
  { name: 'products', fields: [...DIRECTORY_DESCRIPTION_FIELDS, 'directory_product_category', 'directory_products_services'] },
  { name: 'media', fields: ['webpage', 'instagram', 'facebook', 'linkedin', 'youtube', 'directory_video_url'] },
]

const fieldClass = 'w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2.5 text-base text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 disabled:opacity-60'

interface DirectoryProfileProps {
  profile: DirectoryProfileValues
  prefilledDescriptions: readonly DirectoryField[]
}

export function DirectoryProfileButton({ profile, prefilledDescriptions }: DirectoryProfileProps) {
  const t = useTranslations('ProfilePage.directory')
  const [open, setOpen] = useState(false)

  return (
    <>
      <button type='button' onClick={() => setOpen(true)} className='rounded-lg border border-blue-400/40 bg-slate-900 px-4 py-2 text-sm font-semibold text-blue-100 hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 grid grid-flow-col items-center gap-2'>
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" className="size-6">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25" />
        </svg>
        {t('title')}
      </button>
      {open && <DirectoryProfileForm profile={profile} prefilledDescriptions={prefilledDescriptions} onClose={() => setOpen(false)} />}
    </>
  )
}

function DirectoryProfileForm({ profile, prefilledDescriptions, onClose }: DirectoryProfileProps & { onClose: () => void }) {
  const t = useTranslations('ProfilePage.directory')
  const { notify } = useToaster()
  const {
    register, handleSubmit, setError,
    formState: { defaultValues, dirtyFields, errors, isSubmitting },
  } = useForm<DirectoryProfileValues>({
    defaultValues: profile,
    values: profile,
    resetOptions: { keepDirtyValues: true },
  })
  const changedFields = DIRECTORY_FIELDS.filter(field =>
    (dirtyFields[field] || prefilledDescriptions.includes(field)) && getDirectoryCatalog(field)?.length !== 0,
  )

  async function save(values: DirectoryProfileValues) {
    const data = new FormData()
    for (const field of changedFields) {
      data.set(field, values[field].trim())
      if (!dirtyFields[field]) data.append('prefilledDescriptions', field)
    }

    try {
      const result = await updateDirectoryProfile(data)
      if (result.success) {
        notify(t('saved'), 'success')
        onClose()
        return
      }
      if ('errors' in result && result.errors) {
        for (const field of DIRECTORY_FIELDS) {
          const error = result.errors[field]
          if (error) setError(field, { message: t(`errors.${error}`, { max: DIRECTORY_FIELD_LENGTHS[field] }) })
        }
      }
      notify(t('saveError'), 'error')
    } catch {
      notify(t('saveError'), 'error')
    }
  }

  function renderField(field: DirectoryField) {
    const id = `directory-${field}`
    const catalog = getDirectoryCatalog(field)
    const savedValue = profile[field]
    const hasSavedOptionOutsideCatalog = catalog && savedValue && !catalog.some(option => option.value === savedValue)
    const isParticipation = field === 'directory_participation'
    const isDescription = DIRECTORY_DESCRIPTION_FIELDS.some(description => description === field)
    const inputMode = field === 'directory_contact_phone' ? 'tel'
      : field === 'directory_contact_email' ? 'email'
      : DIRECTORY_URL_FIELDS.includes(field) ? 'url' : undefined
    const max = DIRECTORY_FIELD_LENGTHS[field]
    const error = errors[field]?.message
    const descriptionId = isDescription ? `${id}-help` : undefined
    const errorId = error ? `${id}-error` : undefined
    const fieldRegistration = catalog?.length === 0
      ? { disabled: true, value: savedValue }
      : register(field, {
        validate: value => {
          if (value === defaultValues?.[field]) return true
          const error = validateDirectoryField(field, value ?? '')
          return !error || t(`errors.${error}`, { max })
        },
      })
    const props = {
      ...fieldRegistration,
      id,
      'aria-invalid': Boolean(error),
      'aria-describedby': [descriptionId, errorId].filter(Boolean).join(' ') || undefined,
      className: fieldClass,
    }

    return (
      <div key={field} className={`min-w-0 space-y-1.5${isDescription ? ' sm:col-span-2' : ''}`}>
        <label htmlFor={id} className='block text-sm font-medium text-slate-200'>
          {t(`fields.${field}`)}{field === 'company' && <span aria-hidden='true'> *</span>}
        </label>
        {catalog || isParticipation ? (
          <select {...props}>
            <option value=''>{t(catalog?.length === 0 ? 'pendingOptions' : 'selectOption')}</option>
            {catalog?.map(({ value, labelKey }) => <option key={value} value={value}>{t(labelKey)}</option>)}
            {hasSavedOptionOutsideCatalog && <option value={savedValue}>{savedValue}</option>}
            {isParticipation && DIRECTORY_PARTICIPATION.map(value => (
              <option key={value} value={value}>{t(`participation.${value}`)}</option>
            ))}
          </select>
        ) : isDescription ? (
          <textarea {...props} rows={3} maxLength={max} />
        ) : (
          <input
            {...props}
            type='text'
            inputMode={inputMode}
            maxLength={max}
            required={field === 'company'}
            placeholder={field === 'directory_contact_phone' ? '+52 55 1234 5678' : undefined}
          />
        )}
        {descriptionId && <p id={descriptionId} className='text-xs text-slate-400'>{t('descriptionLimit', { max })}</p>}
        {error && <p id={errorId} role='alert' className='text-sm text-rose-300'>{error}</p>}
      </div>
    )
  }

  return (
    <ProfileFormModal
      title={t('title')}
      subtitle={t('subtitle')}
      submitLabel={t('save')}
      isSubmitting={isSubmitting}
      submitDisabled={changedFields.length === 0}
      noValidate
      onSubmit={handleSubmit(save)}
      onClose={onClose}
    >
      {sections.map(({ name, fields }) => (
        <fieldset key={name} disabled={isSubmitting} className='min-w-0 rounded-xl border border-slate-700/70 px-3 pb-4 pt-2 sm:px-4'>
          <legend className='px-2 font-semibold text-white'>{t(`sections.${name}`)}</legend>
          <div className='grid gap-4 sm:grid-cols-2'>{fields.map(renderField)}</div>
        </fieldset>
      ))}
    </ProfileFormModal>
  )
}
