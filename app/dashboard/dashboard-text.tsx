'use client';

import { createContext, useContext } from 'react';

export type DashboardLanguage = 'en'|'hi'|'hinglish';
export const DashboardLanguageContext = createContext<DashboardLanguage>('en');

export function DashboardText({en,hi,hinglish}:{en:string;hi:string;hinglish:string}) {
  const language = useContext(DashboardLanguageContext);
  return <span lang={language === 'hi' ? 'hi' : language === 'hinglish' ? 'hi-Latn' : 'en'}>{ {en,hi,hinglish}[language] }</span>;
}
