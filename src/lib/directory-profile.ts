import { isValidEmail } from '@/lib/validation'

export const DIRECTORY_FIELD_LENGTHS = {
  company: 255,
  stand: 100,
  directory_sector: 120,
  directory_participation: 10,
  directory_contact_name: 160,
  directory_contact_position: 120,
  directory_contact_phone: 32,
  directory_contact_email: 254,
  directory_country: 100,
  directory_postal_code: 24,
  directory_state: 120,
  directory_city: 120,
  directory_neighborhood: 160,
  directory_street: 180,
  directory_street_number: 40,
  directory_description_es: 250,
  directory_description_en: 250,
  directory_product_category: 120,
  directory_products_services: 120,
  webpage: 2048,
  instagram: 2048,
  facebook: 2048,
  linkedin: 2048,
  youtube: 2048,
  directory_video_url: 2048,
} as const

export type DirectoryField = keyof typeof DIRECTORY_FIELD_LENGTHS
export type DirectoryProfileValues = Record<DirectoryField, string>
export const DIRECTORY_FIELDS = Object.keys(DIRECTORY_FIELD_LENGTHS) as DirectoryField[]
export const DIRECTORY_ADDRESS_FIELDS = [
  'directory_country', 'directory_postal_code', 'directory_state', 'directory_city',
  'directory_neighborhood', 'directory_street', 'directory_street_number',
] as const
export const DIRECTORY_DESCRIPTION_FIELDS = ['directory_description_es', 'directory_description_en'] as const
export type StoredDirectoryField = Exclude<DirectoryField, 'company' | 'stand'>
export const DIRECTORY_PROFILE_COLUMNS = DIRECTORY_FIELDS.filter(
  (field): field is StoredDirectoryField => field !== 'company' && field !== 'stand',
)

export const DIRECTORY_LINK_FIELDS = ['webpage', 'facebook', 'instagram', 'linkedin', 'youtube'] as const
export type DirectoryLinkField = (typeof DIRECTORY_LINK_FIELDS)[number]
export type DirectoryLinks = Record<DirectoryLinkField, string | null>

type CatalogOption = { value: string; labelKey: string }

export const DIRECTORY_CATALOGS = {
  directory_sector: [
    { value: 'Monitoreo y tratamiento del agua', labelKey: 'sectors.waterMonitoringAndTreatment' },
    { value: 'Economía circular y valorización de residuos', labelKey: 'sectors.circularEconomyAndWasteValorization' },
    { value: 'Bioeconomía y aprovechamiento de recursos naturales', labelKey: 'sectors.bioeconomyAndNaturalResources' },
    { value: 'Infraestructura y ciudades sostenibles', labelKey: 'sectors.infrastructureAndSustainableCities' },
    { value: 'Energía solar', labelKey: 'sectors.solarEnergy' },
    { value: 'Eficiencia energética', labelKey: 'sectors.energyEfficiency' },
    { value: 'Almacenamiento', labelKey: 'sectors.energyStorage' },
    { value: 'Energía eólica', labelKey: 'sectors.windEnergy' },
    { value: 'Hidrógeno renovable', labelKey: 'sectors.renewableHydrogen' },
    { value: 'Servicios y consultoría', labelKey: 'sectors.servicesAndConsulting' },
    { value: 'Componentes y equipo', labelKey: 'sectors.componentsAndEquipment' },
  ],
} satisfies Record<string, readonly CatalogOption[]>

export const DIRECTORY_PARTICIPATION = ['exhibitor', 'sponsor', 'both'] as const

export function getDirectoryCatalog(field: DirectoryField): readonly CatalogOption[] | undefined {
  if (field in DIRECTORY_CATALOGS) {
    return DIRECTORY_CATALOGS[field as keyof typeof DIRECTORY_CATALOGS]
  }
}

export function getDirectoryProfileValues(profile: Record<string, unknown>): DirectoryProfileValues {
  const values = Object.fromEntries(DIRECTORY_FIELDS.map(field => [field, String(profile[field] ?? '')])) as DirectoryProfileValues
  values.directory_description_es = String(profile.directory_description_es ?? profile.description ?? '')
  values.directory_description_en = String(profile.directory_description_en ?? profile.description_en ?? '')
  return values
}

export const DIRECTORY_URL_FIELDS: readonly DirectoryField[] = [...DIRECTORY_LINK_FIELDS, 'directory_video_url']

export function validateDirectoryField(field: DirectoryField, value: string) {
  const text = value.trim()
  if (!text) return field === 'company' ? 'required' : undefined
  if (text.length > DIRECTORY_FIELD_LENGTHS[field]) return 'tooLong'

  const catalog = getDirectoryCatalog(field)
  if (catalog && !catalog.some(option => option.value === text)) return 'invalidOption'
  if (field === 'directory_participation' && !DIRECTORY_PARTICIPATION.some(option => option === text)) {
    return 'invalidOption'
  }
  if (field === 'directory_contact_email' && !isValidEmail(text)) return 'invalidEmail'
  if (field === 'directory_contact_phone') {
    const phone = text.replace(/[\s().-]/g, '')
    if (!/^(?:\+[1-9]\d{7,14}|\d{10,15})$/.test(phone)) return 'invalidPhone'
  }
  if (DIRECTORY_URL_FIELDS.includes(field)) {
    try {
      const url = new URL(text)
      if (!/^https?:\/\//i.test(text) || !url.hostname || url.username || url.password) return 'invalidUrl'
    } catch {
      return 'invalidUrl'
    }
  }
}
