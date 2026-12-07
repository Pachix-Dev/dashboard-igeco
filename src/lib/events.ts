export const EVENT_OPTIONS = [
  'ECOMONDO',
  'RE+ MEXICO',
  'SMART TECHNOLOGY EXPO'
] as const;

type SupportedLocale = 'es' | 'en' | 'it';
type EventName = (typeof EVENT_OPTIONS)[number];

type EventDetails = {
  name: EventName;
  dates: Record<SupportedLocale, string>;
  venue: Record<SupportedLocale, string>;
};

const EVENT_DETAILS: Record<EventName, EventDetails> = {
  ECOMONDO: {
    name: 'ECOMONDO',
    dates: {
      es: '20 al 22 de abril de 2027',
      en: 'April 20–22, 2027',
      it: '20–22 aprile 2027'
    },
    venue: {
      es: 'Expo Guadalajara, Jalisco',
      en: 'Expo Guadalajara, Jalisco',
      it: 'Expo Guadalajara, Jalisco'
    }
  },
  'RE+ MEXICO': {
    name: 'RE+ MEXICO',
    dates: {
      es: '20 al 22 de abril de 2027',
      en: 'April 20–22, 2027',
      it: '20–22 aprile 2027'
    },
    venue: {
      es: 'Expo Guadalajara, Jalisco',
      en: 'Expo Guadalajara, Jalisco',
      it: 'Expo Guadalajara, Jalisco'
    }
  },
  'SMART TECHNOLOGY EXPO': {
    name: 'SMART TECHNOLOGY EXPO',
    dates: {
      es: '17 al 19 de noviembre de 2027',
      en: 'November 17–19, 2027',
      it: '17–19 novembre 2027'
    },
    venue: {
      es: 'Expo Guadalajara, Jalisco',
      en: 'Expo Guadalajara, Jalisco',
      it: 'Expo Guadalajara, Jalisco'
    }
  }
};

const EVENT_ALIASES: Record<string, EventName> = {
  'ECOMONDO': 'ECOMONDO',
  'RE+ MEXICO': 'RE+ MEXICO',
  'RE+MEXICO': 'RE+ MEXICO',
  'SMART TECHNOLOGY EXPO': 'SMART TECHNOLOGY EXPO'
};

export function getSupportedLocale(locale?: string): SupportedLocale {
  if (locale === 'en' || locale === 'it') return locale;
  return 'es';
}

export function normalizeEventName(event?: string | null): EventName | null {
  if (!event) return null;

  const normalized = event
    .trim()
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .replace(/\s*\+\s*/g, '+');

  return EVENT_ALIASES[normalized] || null;
}

export function getEventDetails(event?: string | null): EventDetails | null {
  const eventName = normalizeEventName(event);
  return eventName ? EVENT_DETAILS[eventName] : null;
}
