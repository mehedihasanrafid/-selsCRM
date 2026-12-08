import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { CRMProvider } from '../state/crm/CRMProvider';

export const AppProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <CRMProvider>
      <BrowserRouter>{children}</BrowserRouter>
    </CRMProvider>
  );
};
