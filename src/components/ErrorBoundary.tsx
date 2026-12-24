import { Component, type ErrorInfo, type ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error is handled by the fallback view to avoid a blank screen.
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F2EEE6] px-4 py-16 text-[#131313]">
          <div className="mx-auto max-w-md rounded-xl border border-[#DDD7CC] bg-white p-6">
            <h1 className="text-xl font-bold tracking-tight">Something went wrong</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#524F49]">
              Your saved plan is safe in your browser. Reload the page to continue studying.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 min-h-[44px] w-full rounded-lg bg-[#1E3BD8] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#172FB0]"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
