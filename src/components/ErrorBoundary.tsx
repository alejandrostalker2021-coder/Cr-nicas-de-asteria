import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Error inesperado en la aplicación.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-[100dvh] w-screen bg-[#0A1322] text-[#F4EFE1] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl bg-[#102038] border-2 border-[#E8B84E] p-5 space-y-3 text-center">
            <h1 className="text-lg font-bold text-[#F5D680]">Se produjo un error</h1>
            <p className="text-xs text-[#BFD9F5] break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-[#E8B84E] text-[#14100A] font-bold text-xs cursor-pointer"
            >
              Recargar
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
