import { useTranslation as useI18nTranslation } from 'react-i18next';
import { useRTL } from '@/lib/rtl';

/**
 * Enhanced useTranslation hook that includes RTL support
 */
export const useTranslation = (namespace?: string) => {
  const translation = useI18nTranslation(namespace);
  const rtl = useRTL(translation.i18n.language);

  return {
    ...translation,
    rtl,
    isRTL: rtl.isRTL,
    direction: rtl.direction,
  };
};

export default useTranslation;