import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// Import translation files
import en from '../locales/en.json';
import hi from '../locales/hi.json';
import bn from '../locales/bn.json';
import gu from '../locales/gu.json';
import mr from '../locales/mr.json';
import pa from '../locales/pa.json';
import ta from '../locales/ta.json';
import te from '../locales/te.json';
import ur from '../locales/ur.json';
import bh from '../locales/bh.json';

const resources = {
  en: {
    translation: en
  },
  hi: {
    translation: hi
  },
  bn: {
    translation: bn
  },
  gu: {
    translation: gu
  },
  mr: {
    translation: mr
  },
  pa: {
    translation: pa
  },
  ta: {
    translation: ta
  },
  te: {
    translation: te
  },
  ur: {
    translation: ur
  },
  bh: {
    translation: bh
  }
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    debug: false,
    interpolation: {
      escapeValue: false
    },
    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      caches: ['localStorage']
    }
  });

export default i18n;
