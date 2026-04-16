import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';
import uk from './locales/uk';
import en from './locales/eng';

const deviceLanguage = getLocales()?.[0]?.languageCode ?? 'uk';

i18n
  .use(initReactI18next)
  .init({
    compatibilityJSON: 'v4',
    lng: deviceLanguage === 'en' ? 'en' : 'uk',
    fallbackLng: 'uk',
    interpolation: {
      escapeValue: false,
    },
    resources: {
      uk: {
        translation: uk,
      },
      en: {
        translation: en,
      },
    },
  });

export default i18n;