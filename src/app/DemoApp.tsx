import React from 'react';
import { AppProviders } from './AppProviders';
import { AppRouter } from './AppRouter';

export default function DemoApp() {
  return (
    <AppProviders>
      <aside className="demo-notice">
        Fictional demo · Changes are saved in this browser
      </aside>
      <AppRouter />
    </AppProviders>
  );
}
