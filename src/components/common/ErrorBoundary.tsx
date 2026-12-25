import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    // Log diagnostic details only to console; never leak stack traces in UI
    console.error('TNV News unexpected rendering error:', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleGoHome = () => {
    this.setState({ hasError: false });
    window.location.assign('/');
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="min-h-screen flex items-center justify-center p-6 bg-[#F8F5ED] dark:bg-[#101512] text-[#141A15] dark:text-[#EEF2EC]"
        >
          <div className="w-full max-w-md bg-white dark:bg-[#171D19] border border-[#DFD9CC] dark:border-[#2E3831] border-t-[3px] border-t-[#B91C1C] rounded-[4px] p-6 text-center space-y-4 shadow-sm">
            <AlertCircle
              className="h-9 w-9 text-[#B91C1C] dark:text-[#FCA5A5] mx-auto"
              aria-hidden="true"
            />
            <div className="space-y-1.5">
              <h1 className="font-serif text-2xl font-bold text-[#141A15] dark:text-white">
                Something went wrong
              </h1>
              <p className="text-sm text-[#556357] dark:text-[#A9B5AB] leading-relaxed">
                An unexpected error interrupted this page. Your saved records remain intact.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-[4px] bg-[#064B2F] hover:bg-[#003D26] text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064B2F]"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Reload Page
              </button>
              <button
                type="button"
                onClick={this.handleGoHome}
                className="px-4 py-2 text-sm font-semibold rounded-[4px] border border-[#CFC9BA] dark:border-[#39423A] text-[#2C3A2F] dark:text-[#DCE4DD] hover:bg-[#F2F5F0] dark:hover:bg-[#252D26] cursor-pointer"
              >
                Return Home
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
