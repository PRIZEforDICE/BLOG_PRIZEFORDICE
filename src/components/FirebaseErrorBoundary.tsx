import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class FirebaseErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อฐานข้อมูล',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application render error:', error, info?.componentStack);
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && typeof parsed.error === 'string') {
          friendly = parsed.error;
        }
      } catch {
        // Not JSON
      }

      return (
        <div className="min-h-screen bg-white text-[#111111] flex items-center justify-center p-6">
          <div className="max-w-md w-full border border-neutral-200 rounded-2xl p-6 space-y-4">
            <h1 className="text-lg font-bold text-[#111111]">
              ไม่สามารถดำเนินการได้ในขณะนี้
            </h1>
            <p className="text-sm text-neutral-600 leading-relaxed break-words">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-[#111111] text-white text-xs font-medium hover:bg-[#7C3AED] transition-colors cursor-pointer"
            >
              โหลดหน้าใหม่
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
