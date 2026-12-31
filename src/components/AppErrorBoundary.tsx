import { Component, type ErrorInfo, type ReactNode } from 'react';

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  message: string;
}

/**
 * Prevents silent blank screens when an unexpected runtime or WebGL error occurs.
 */
export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Terjadi gangguan tak terduga saat memuat studio.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[AppErrorBoundary]', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#0b1017] p-6 text-slate-100">
        <div className="w-full max-w-md rounded-2xl border border-slate-700/80 bg-[#121923] p-6 text-center shadow-2xl">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/20 text-2xl text-amber-300">
            !
          </div>
          <h1 className="text-lg font-extrabold text-white">Studio Perlu Dimuat Ulang</h1>
          <p className="mt-2 text-sm text-slate-300">
            Tampilan mengalami gangguan sesaat. Klik tombol di bawah untuk memuat ulang tanpa menghapus proyek tersimpan.
          </p>
          <p className="mt-3 truncate rounded-lg bg-slate-900/80 px-3 py-2 font-mono text-xs text-rose-300">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="mt-5 w-full rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-extrabold text-slate-950 transition hover:bg-amber-300 active:scale-95"
          >
            Muat Ulang Studio
          </button>
        </div>
      </div>
    );
  }
}
