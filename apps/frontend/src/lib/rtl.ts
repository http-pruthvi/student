import { rtlLanguages } from './i18n';

/**
 * Check if a language code is RTL (Right-to-Left)
 */
export const isRTLLanguage = (languageCode: string): boolean => {
  return rtlLanguages.includes(languageCode);
};

/**
 * Get the text direction for a language
 */
export const getTextDirection = (languageCode: string): 'ltr' | 'rtl' => {
  return isRTLLanguage(languageCode) ? 'rtl' : 'ltr';
};

/**
 * Apply RTL styles conditionally
 */
export const rtlClass = (languageCode: string, ltrClass: string, rtlClass: string): string => {
  return isRTLLanguage(languageCode) ? rtlClass : ltrClass;
};

/**
 * Get margin/padding classes that respect RTL
 */
export const getDirectionalClass = (
  languageCode: string,
  property: 'ml' | 'mr' | 'pl' | 'pr',
  value: string
): string => {
  const isRTL = isRTLLanguage(languageCode);
  
  const classMap = {
    ml: isRTL ? `mr-${value}` : `ml-${value}`,
    mr: isRTL ? `ml-${value}` : `mr-${value}`,
    pl: isRTL ? `pr-${value}` : `pl-${value}`,
    pr: isRTL ? `pl-${value}` : `pr-${value}`,
  };
  
  return classMap[property];
};

/**
 * Hook to get RTL-aware classes
 */
export const useRTL = (languageCode: string) => {
  const isRTL = isRTLLanguage(languageCode);
  
  return {
    isRTL,
    direction: getTextDirection(languageCode),
    textAlign: isRTL ? 'text-right' : 'text-left',
    float: {
      left: isRTL ? 'float-right' : 'float-left',
      right: isRTL ? 'float-left' : 'float-right',
    },
    margin: {
      left: (value: string) => isRTL ? `mr-${value}` : `ml-${value}`,
      right: (value: string) => isRTL ? `ml-${value}` : `mr-${value}`,
    },
    padding: {
      left: (value: string) => isRTL ? `pr-${value}` : `pl-${value}`,
      right: (value: string) => isRTL ? `pl-${value}` : `pr-${value}`,
    },
  };
};