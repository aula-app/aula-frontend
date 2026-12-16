import { DATE_FORMATS, DEFAULT_FORMAT_DATE_ONLY, DEFAULT_FORMAT_DATE_TIME } from '@/utils/units';
import dayjs from 'dayjs';
import timezone from 'dayjs/plugin/timezone';
import utc from 'dayjs/plugin/utc';
import { useTranslation } from 'react-i18next';

// Extend dayjs with timezone and UTC plugins
dayjs.extend(utc);
dayjs.extend(timezone);

/**
 * Get date format based on provided language
 */
export function getDateFormatForLanguage(language: string, type: 'dateTime' | 'dateOnly' = 'dateTime'): string {
  const lang = language.split('-')[0] as keyof typeof DATE_FORMATS;

  if (lang in DATE_FORMATS) {
    return DATE_FORMATS[lang][type];
  }

  return type === 'dateTime' ? DEFAULT_FORMAT_DATE_TIME : DEFAULT_FORMAT_DATE_ONLY;
}

/**
 * Get display date with specific language
 */
export function getDisplayDateForLanguage(date: string, language: string): string {
  const displayDate = dayjs.utc(date).local();
  return displayDate.format(getDateFormatForLanguage(language, 'dateTime'));
}

/**
 * Get display date (date only) with specific language
 */
export function getDisplayDateOnlyForLanguage(date: string, language: string): string {
  const displayDate = dayjs.utc(date).local();
  return displayDate.format(getDateFormatForLanguage(language, 'dateOnly'));
}

/**
 * Hook for getting locale-aware date formatters
 * Use this in React components for reactive date formatting
 */
export function useDateFormatters() {
  const { i18n } = useTranslation();

  return {
    formatDateTime: (date: string) => getDisplayDateForLanguage(date, i18n.language),
    formatDateOnly: (date: string) => getDisplayDateOnlyForLanguage(date, i18n.language),
    getDateTimeFormat: () => getDateFormatForLanguage(i18n.language, 'dateTime'),
    getDateOnlyFormat: () => getDateFormatForLanguage(i18n.language, 'dateOnly'),
  };
}
