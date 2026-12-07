'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { FERIA_OPTIONS } from '@/types/programa'

import { QrPrinterPonente } from './QrPrinterPonentes'
import { EditPonentes } from './EditPonentes'
import Image from 'next/image'

export function ListPonentes({ ponente, eventFilter, onEventFilterChange, onPonenteUpdated, onToggleStatus }) {
  const t = useTranslations('SpeakersPage')

  const [searchTerm, setSearchTerm] = useState('')
  const [page, setPage] = useState(1)
  const itemsPerPage = 6
  const searchQuery = searchTerm.trim().toLowerCase()

  const filteredPonentes = ponente.filter(
    (item) =>
      !searchQuery ||
      item.speaker_name?.toLowerCase().includes(searchQuery) ||
      item.position?.toLowerCase().includes(searchQuery) ||
      item.company?.toLowerCase().includes(searchQuery)
  )
  const totalPages = Math.max(1, Math.ceil(filteredPonentes.length / itemsPerPage))
  const currentPage = Math.min(page, totalPages)
  const currentPonentes = filteredPonentes.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  )

  return (
    <div className='space-y-6'>
      <div className='flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between'>
        <div className='space-y-1'>
          <p className='text-xs font-semibold uppercase tracking-[0.25em] text-slate-500'>
            {t('list.label')}
          </p>
          <h3 className='text-xl font-bold text-white'>{t('list.title')}</h3>
          <p className='text-sm text-slate-400'>{t('list.desc')}</p>
        </div>

        <div className='flex flex-col gap-3 sm:flex-row sm:items-center'>
          <select
            aria-label={t('form.feria')}
            value={eventFilter}
            onChange={(event) => {
              onEventFilterChange(event.target.value)
              setPage(1)
            }}
            className='w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-white transition focus:border-blue-400/60 focus:outline-none sm:w-auto'
          >
            <option value=''>{t('search.allEvents')}</option>
            {FERIA_OPTIONS.map((feria) => (
              <option key={feria} value={feria}>{feria}</option>
            ))}
            <option value='unassigned'>{t('form.feriaUnassigned')}</option>
          </select>

          <div className='relative w-full sm:w-72'>
            <input
              type='text'
              id='Search'
              placeholder={t('search.placeholder')}
              value={searchTerm}
              onChange={(event) => {
                setSearchTerm(event.target.value)
                setPage(1)
              }}
              className='w-full rounded-xl border border-white/10 bg-slate-900/70 py-2.5 pl-10 pr-3 text-sm text-white placeholder-slate-500 shadow-inner shadow-blue-500/10 transition focus:border-blue-400/60 focus:outline-none'
            />
            <span className='pointer-events-none absolute inset-y-0 left-0 grid w-10 place-content-center text-slate-500'>
              <svg
                xmlns='http://www.w3.org/2000/svg'
                fill='none'
                viewBox='0 0 24 24'
                strokeWidth='1.5'
                stroke='currentColor'
                className='h-4 w-4'
              >
                <path
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  d='M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z'
                />
              </svg>
            </span>
          </div>
        </div>
      </div>

      <div className='overflow-hidden rounded-2xl border border-white/10 bg-slate-950/50 shadow-inner shadow-blue-500/5'>
        <div className='overflow-x-auto'>
          <table className='min-w-full divide-y divide-white/5'>
            <thead className='bg-white/5 text-left text-xs font-semibold uppercase tracking-wide text-slate-300'>
              <tr>
                <th className='px-6 py-3'>{t('table.speaker')}</th>
                <th className='px-6 py-3'>{t('table.position')}</th>
                <th className='px-6 py-3'>{t('table.company')}</th>
                <th className='px-6 py-3'>{t('form.feria')}</th>
                {/* <th className='px-6 py-3'>{t('table.prints')}</th> */}
                <th className='px-6 py-3 text-right'>{t('table.actions')}</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-white/5'>
              {currentPonentes.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className='px-6 py-8 text-center text-sm text-slate-400'
                  >
                    {t('empty')}
                  </td>
                </tr>
              ) : (
                currentPonentes.map((item, index) => (
                  <tr
                    key={item.uuid ?? item.email ?? index}
                    className='transition hover:bg-white/5'
                  >
                    <td className='px-6 py-4'>
                      <div className='flex items-center gap-4'>
                        <div className='h-12 w-12 overflow-hidden rounded-full border border-white/10 bg-white/5 flex items-center justify-center'>
                          {item.photo ? (
                            <Image
                              src={`/ponentes/${item.photo}`}
                              className='h-full w-full object-cover'
                              alt={item.speaker_name || 'Ponente'}
                              width={128}
                              height={128}
                            />
                          ) : (
                            <svg
                              xmlns='http://www.w3.org/2000/svg'
                              fill='none'
                              viewBox='0 0 24 24'
                              strokeWidth='1.5'
                              stroke='currentColor'
                              className='w-6 h-6 text-slate-400'
                            >
                              <path
                                strokeLinecap='round'
                                strokeLinejoin='round'
                                d='M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z'
                              />
                            </svg>
                          )}
                        </div>
                        <div>
                          <div className='font-semibold text-white'>
                            {item.speaker_name || t('table.noData')}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className='px-6 py-4'>
                      <span className='inline-flex items-center gap-2 px-3 py-1 text-xs font-semibold text-slate-100'>
                        {item.position || t('table.noData')}
                      </span>
                    </td>

                    <td className='px-6 py-4'>
                      <span className='inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-100'>
                        <span className='h-2 w-2 rounded-full bg-blue-400'></span>
                        {item.company || t('table.noData')}
                      </span>
                    </td>

                    <td className='px-6 py-4 text-sm text-slate-200'>
                      {item.feria || t('form.feriaUnassigned')}
                    </td>

                    {/* <td className='px-6 py-4 text-sm text-slate-200'>
                      {item.impresiones ?? 0}
                    </td> */}

                    <td className='px-6 py-4'>
                      <div className='grid sm:grid-cols-2 gap-2 sm:flex sm:justify-end'>
                        {/* <QrPrinterPonente ponente={item} /> */}
                        <EditPonentes
                          ponente={item}
                          onPonenteUpdated={onPonenteUpdated}
                        />
                        <button
                          type='button'
                          onClick={() => onToggleStatus?.(item)}
                          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${item.estatus === 1 ? 'border-amber-400/30 bg-amber-500/10 text-amber-100 hover:bg-amber-500/20' : 'border-emerald-400/30 bg-emerald-500/10 text-emerald-100 hover:bg-emerald-500/20'}`}
                        >
                          {item.estatus === 1 ? t('actions.deactivate') : t('actions.activate')}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className='flex flex-col gap-3 border-t border-white/10 px-4 py-4 sm:flex-row sm:items-center sm:justify-between'>
          <div className='text-sm text-slate-400'>
            {t('pagination.page', { current: currentPage, total: totalPages })}
          </div>
          <div className='flex items-center gap-2'>
            <button
              onClick={() => setPage(currentPage - 1)}
              disabled={currentPage === 1}
              className='rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40'
            >
              {t('pagination.prev')}
            </button>
            <button
              onClick={() => setPage(currentPage + 1)}
              disabled={currentPage === totalPages}
              className='rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40'
            >
              {t('pagination.next')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
