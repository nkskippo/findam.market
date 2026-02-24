import React from 'react';
import { LanguageProvider } from './LanguageProvider';

export default function LanguageWrapper({ children }) {
  return (
    <LanguageProvider>
      {children}
    </LanguageProvider>
  );
}