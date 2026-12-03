'use client'

import { useState, useTransition } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'

import { GestionEscenarios } from './GestionEscenarios'
import { GestionDias } from './GestionDias'
import { GestionConferencias } from './GestionConferencias'
import { VistaCompleta } from './VistaCompleta'
import type { Escenario, ProgramaDia, Conferencia } from '@/types/programa'

type ProgramaClientProps = {
  anio: string
  anios: string[]
  escenarios: Escenario[]
  dias: ProgramaDia[]
  conferencias: Conferencia[]
}

export function ProgramaClient({ anio, anios, escenarios, dias, conferencias }: ProgramaClientProps) {
  const t = useTranslations('ProgramaPage')
  const [activeTab, setActiveTab] = useState('escenarios')
  const [cambiandoAnio, startTransition] = useTransition()
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()

  const cambiarAnio = (siguienteAnio: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('anio', siguienteAnio)
    startTransition(() => router.push(`${pathname}?${params}`, { scroll: false }))
  }

  const tabs = [
    { id: 'escenarios', label: t('tabs.escenarios'), icon: '🏛️' },
    { id: 'dias', label: t('tabs.dias'), icon: '📅' },
    { id: 'conferencias', label: t('tabs.conferencias'), icon: '🎤' },
    { id: 'vista', label: t('tabs.vista'), icon: '👁️' },
  ]

  return (
    <div className='space-y-6'>
      <header>
        <div className='mb-2 flex flex-wrap items-center gap-x-3 gap-y-2'>
          <h1 className='text-2xl font-bold text-white sm:text-3xl'>{t('title')}</h1>
          <span className='rounded-xl border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-200'>
            {t('badge', { count: escenarios.length })}
          </span>
        </div>
        <p className='text-sm text-slate-400'>{t('subtitle')}</p>
      </header>

      <div className='grid gap-3 rounded-2xl border border-blue-400/25 bg-blue-950/25 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-6 sm:px-5'>
        <div>
          <label htmlFor='programa-anio' className='block font-semibold text-white'>
            {t('year')}
          </label>
          <p id='programa-anio-ayuda' className='mt-1 text-sm leading-relaxed text-slate-300'>
            {t('yearHelp')}
          </p>
        </div>
        <select
          id='programa-anio'
          aria-describedby='programa-anio-ayuda'
          value={anio}
          onChange={(event) => cambiarAnio(event.target.value)}
          disabled={cambiandoAnio}
          className='min-h-12 w-full cursor-pointer rounded-xl border border-blue-400/50 bg-slate-950 px-4 font-semibold tabular-nums text-white transition hover:border-blue-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 disabled:cursor-wait disabled:opacity-60 sm:min-w-36'
        >
          {anios.map((opcion) => <option key={opcion} value={opcion}>{opcion}</option>)}
        </select>
      </div>

      {/* Tabs */}
      <div className='border-b border-white/10'>
        <nav className='flex gap-2 overflow-x-auto' aria-label='Tabs'>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-400'
                  : 'border-transparent text-slate-400 hover:border-slate-700 hover:text-slate-300'
              }`}
            >
              <span className='text-lg'>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Contenido de las tabs */}
      <div key={anio} aria-busy={cambiandoAnio} className='min-h-[500px]'>
        {activeTab === 'escenarios' && (
          <GestionEscenarios escenarios={escenarios} />
        )}
        {activeTab === 'dias' && (
          <GestionDias
            anio={anio}
            escenarios={escenarios}
            dias={dias}
          />
        )}
        {activeTab === 'conferencias' && (
          <GestionConferencias
            anio={anio}
            escenarios={escenarios}
            dias={dias}
            conferencias={conferencias}
          />
        )}
        {activeTab === 'vista' && (
          <VistaCompleta anio={anio} escenarios={escenarios} />
        )}
      </div>
    </div>
  )
}
