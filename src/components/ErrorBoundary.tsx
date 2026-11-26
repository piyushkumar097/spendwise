import React from 'react';
import { ServerErrorPage } from '../pages/errors/ErrorPages';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected rendering error.' };
  }

  componentDidCatch(error: Error) {
    try {
      void fetch('/api/errors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          route: window.location.pathname,
          message: error?.message || 'React ErrorBoundary caught error',
          stack: error?.stack?.slice(0, 1200) || '',
          severity: 'fatal'
        })
      });
    } catch {
      // ignore telemetry failure
    }
  }

  render() {
    if (this.state.hasError) {
      return <ServerErrorPage message={this.state.message} onReset={() => window.location.reload()} />;
    }
    return this.props.children;
  }
}
