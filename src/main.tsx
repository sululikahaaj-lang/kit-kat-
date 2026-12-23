import React, { Component, ErrorInfo, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('App error caught:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#fff5f5] flex flex-col items-center justify-center p-6 text-center font-sans">
          <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center text-[#e50914] text-2xl font-black mb-4 shadow-sm">
            🍫
          </div>
          <h1 className="text-xl font-black text-neutral-900 mb-2">KitKat Daily Wealth</h1>
          <p className="text-xs text-neutral-500 mb-6 max-w-xs">
            The page encountered a loading glitch. Tap below to reload.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-[#e50914] text-white font-bold text-sm rounded-full shadow-lg shadow-red-500/30 active:scale-95 transition"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
