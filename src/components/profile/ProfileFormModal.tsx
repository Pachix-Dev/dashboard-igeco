'use client'

import { useEffect, useId, useRef, type FormEventHandler, type ReactNode } from 'react'
import { useTranslations } from 'next-intl'

interface Props {
  title: string
  subtitle?: string
  submitLabel: string
  isSubmitting: boolean
  submitDisabled?: boolean
  noValidate?: boolean
  onSubmit: FormEventHandler<HTMLFormElement>
  onClose: () => void
  children: ReactNode
}

export default function ProfileFormModal({
  title, subtitle, submitLabel, isSubmitting, submitDisabled, noValidate, onSubmit, onClose, children,
}: Props) {
  const t = useTranslations('ProfilePage.modal')
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const subtitleId = useId()

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      aria-describedby={subtitle ? subtitleId : undefined}
      onCancel={event => {
        event.preventDefault()
        if (!isSubmitting) onClose()
      }}
      className='m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-3xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 text-white shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm'
    >
      <header className='sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-700 bg-slate-900 px-4 py-4 sm:p-6'>
        <div>
          <h2 id={titleId} className='text-xl font-bold sm:text-2xl'>{title}</h2>
          {subtitle && <p id={subtitleId} className='mt-1 text-sm text-slate-300'>{subtitle}</p>}
        </div>
        <button type='button' aria-label={t('cancel')} onClick={onClose} disabled={isSubmitting} className='shrink-0 rounded-lg p-2 text-slate-300 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400 disabled:opacity-50'>
          <svg aria-hidden='true' xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' strokeWidth={1.5} stroke='currentColor' className='h-6 w-6'>
            <path strokeLinecap='round' strokeLinejoin='round' d='M6 18 18 6M6 6l12 12' />
          </svg>
        </button>
      </header>

      <form onSubmit={onSubmit} noValidate={noValidate} aria-busy={isSubmitting} className='space-y-6 p-4 sm:p-6'>
        {children}
        <div className='flex flex-wrap justify-end gap-3 border-t border-slate-700 pt-4'>
          <button type='button' onClick={onClose} disabled={isSubmitting} className='rounded-lg bg-slate-800 px-4 py-2 text-white transition-colors hover:bg-slate-700 disabled:opacity-50'>
            {t('cancel')}
          </button>
          <button type='submit' disabled={isSubmitting || submitDisabled} className='flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white transition-colors hover:bg-blue-500 disabled:opacity-50'>
            {isSubmitting && (
              <svg aria-hidden='true' className='h-4 w-4 animate-spin' xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24'>
                <circle className='opacity-25' cx='12' cy='12' r='10' stroke='currentColor' strokeWidth='4' />
                <path className='opacity-75' fill='currentColor' d='M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z' />
              </svg>
            )}
            {isSubmitting ? t('saving') : submitLabel}
          </button>
        </div>
      </form>
    </dialog>
  )
}
