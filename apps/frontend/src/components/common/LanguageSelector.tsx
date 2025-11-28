'use client';

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supportedLanguages } from '@/lib/i18n';
import Select from '@/components/ui/Select';

interface LanguageSelectorProps {
  className?: string;
  showLabel?: boolean;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  className = '',
  showLabel = true,
}) => {
  const { i18n, t } = useTranslation('common');
  const [isChanging, setIsChanging] = useState(false);

  const handleLanguageChange = async (event: React.ChangeEvent<HTMLSelectElement>) => {
    const languageCode = event.target.value;
    if (languageCode === i18n.language) return;
    
    setIsChanging(true);
    try {
      await i18n.changeLanguage(languageCode);
      
      // Update document direction for RTL languages
      const isRTL = ['ur'].includes(languageCode); // Add RTL languages here
      document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
      document.documentElement.lang = languageCode;
      
      // Store preference in localStorage
      localStorage.setItem('i18nextLng', languageCode);
    } catch (error) {
      console.error('Failed to change language:', error);
    } finally {
      setIsChanging(false);
    }
  };

  const languageOptions = Object.entries(supportedLanguages).map(([code, name]) => ({
    value: code,
    label: name,
  }));

  return (
    <div className={`language-selector ${className}`}>
      <Select
        label={showLabel ? t('language.select') : undefined}
        value={i18n.language}
        onChange={handleLanguageChange}
        disabled={isChanging}
        options={languageOptions}
        className="min-w-[150px]"
      />
      {isChanging && (
        <div className="mt-1 text-xs text-gray-500">
          {t('messages.loading')}
        </div>
      )}
    </div>
  );
};

export default LanguageSelector;