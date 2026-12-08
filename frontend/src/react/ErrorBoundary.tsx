import React, { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import { getLocaleFromUrl } from "@/i18n/urlUtils";
import { translateFromDict } from "@/i18n/translateCore";

interface Props {
  children?: ReactNode;
  fallback?: ReactNode;
  errorsDict?: Record<string, string>;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    // Update state so the next render will show the fallback UI.
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const locale = typeof window !== "undefined" ? getLocaleFromUrl(window.location.pathname) : "en";
      const testDict = (globalThis as any).__TEST_I18N_DICTS__?.[locale];
      const errSource = this.props.errorsDict ? { errors: this.props.errorsDict } : testDict;

      return (
        <div className="flex flex-col items-center justify-center min-h-[400px] p-6 text-center bg-surface-container-lowest rounded-2xl border border-outline-variant/30">
          <AlertCircle className="w-10 h-10 text-error mb-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
          <h2 className="text-xl font-bold text-on-surface mb-2">
            {translateFromDict(errSource, "errors.title500", undefined, "Something went wrong")}
          </h2>
          <p className="text-on-surface-variant text-sm max-w-md mb-6">
            {translateFromDict(errSource, "errors.desc500", undefined, "An unexpected error occurred. Please reload the page.")}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-primary text-white font-bold rounded-xl hover:bg-primary/90 transition-colors shadow-md"
          >
            {translateFromDict(errSource, "errors.reload", undefined, "Reload")}
          </button>
          {process.env.NODE_ENV === 'development' && this.state.error && (
            <div className="mt-6 p-4 bg-error-container text-on-error-container text-left text-xs font-mono rounded-lg overflow-auto max-w-full">
              {this.state.error.toString()}
            </div>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}
