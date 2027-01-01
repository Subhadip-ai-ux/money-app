import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering error.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('PayMint crashed during render:', error, errorInfo);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6 text-slate-900 dark:bg-[#0B0F1A] dark:text-slate-100">
          <div className="w-full max-w-md rounded-3xl bg-white p-7 text-center shadow-lg dark:bg-[#131829] dark:ring-1 dark:ring-slate-800">
            <h1 className="text-xl font-bold text-[#1E1B4B] dark:text-white">
              Something went wrong
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex min-h-[42px] items-center justify-center rounded-full bg-[#1E1B4B] px-5 text-xs font-semibold text-white hover:bg-[#2a2668] dark:bg-emerald-500 dark:text-slate-950"
            >
              Reload PayMint
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
