import en from './lang/en';

export type Language = 'english' | 'hindi';
export type TranslationKey = keyof typeof en;

const translations: Record<Language, any> = {
  english: en,
  hindi: en, // Fallback to English for now if Hindi is not yet ported
};

export const translate = (language: Language, key: TranslationKey): string => {
  const translation = translations[language]?.[key];
  return translation || en[key] || String(key);
};

export default translations;
