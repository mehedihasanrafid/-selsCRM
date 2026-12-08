import React, { Suspense, lazy } from 'react';
import { CRM_DATA_MODE } from '../services/api/apiClient';

const Workspace =
  CRM_DATA_MODE === 'demo'
    ? lazy(() => import('./DemoApp'))
    : lazy(() => import('./live/LiveApp'));

class ApplicationBoundary extends React.Component<
  React.PropsWithChildren,
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <main className="live public">
          <h1>SalesDesk could not open this page</h1>
          <button onClick={() => window.location.reload()}>Reload page</button>
        </main>
      );
    return this.props.children;
  }
}

export function App() {
  return (
    <ApplicationBoundary>
      <Suspense fallback={<p role="status">Opening SalesDesk…</p>}>
        <Workspace />
      </Suspense>
    </ApplicationBoundary>
  );
}
