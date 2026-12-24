'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export default class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uygulama hatası:', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] flex items-center justify-center p-6 bg-[#F6F8FC]">
          <div className="max-w-md w-full p-7 rounded-2xl bg-white border border-slate-200 text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-red-50 text-red-700 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="font-display text-xl font-bold text-[#0B1F3A]">Bir Sorun Oluştu</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              İşlem tamamlanırken beklenmeyen bir durumla karşılaşıldı. Tekrar deneyebilirsiniz.
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false })}
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8]"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Tekrar Dene</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
