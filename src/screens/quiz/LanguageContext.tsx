import React, { createContext, useContext, useMemo } from 'react';
import t, { Language } from './translations';

type TR = typeof t.english;

type LanguageContextType = {
  language: Language;
  tr: TR;
};

const LanguageContext = createContext<LanguageContextType>({
  language: 'english',
  tr: t.english,
});

export const LanguageProvider = ({
  language,
  children,
}: {
  language: Language;
  children: React.ReactNode;
}) => {
  const value = useMemo(() => ({
    language,
    tr: t[language] ?? t.english,
  }), [language]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLang = () => useContext(LanguageContext);

export default LanguageContext;
