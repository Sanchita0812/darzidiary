import en from './locales/en';
import hi from './locales/hi';
import or from './locales/or';
import ta from './locales/ta';
import bn from './locales/bn';
import mr from './locales/mr';
import gu from './locales/gu';
import te from './locales/te';
import kn from './locales/kn';
import ml from './locales/ml';
import pa from './locales/pa';
import { DEFAULT_LANGUAGE } from './languages';

export const DICTIONARIES = {
  en,
  hi,
  or,
  ta,
  bn,
  mr,
  gu,
  te,
  kn,
  ml,
  pa,
};

/**
 * Returns a translation lookup function for the given language code.
 * Logs a development-only warning if a key is missing in the active dictionary.
 */
export function createTranslator(langCode) {
  const dict = DICTIONARIES[langCode] || DICTIONARIES[DEFAULT_LANGUAGE];
  return function t(key) {
    if (Object.prototype.hasOwnProperty.call(dict, key)) {
      return dict[key];
    }
    if (import.meta.env.DEV) {
      console.warn(`[i18n] Missing translation key "${key}" for language "${langCode}"`);
    }
    return DICTIONARIES[DEFAULT_LANGUAGE][key] ?? key;
  };
}
