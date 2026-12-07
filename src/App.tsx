import React from 'react';
import { Toaster } from 'sonner';
import { OnePlusAudiophileStudio } from './components/OnePlusAudiophileStudio';

class StudioErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="mx-auto max-w-xl mt-16 rounded-2xl border border-red-500/30 bg-[#111114] p-6 text-sm text-zinc-200">
          <div className="font-semibold text-red-400 mb-2">OnePlus Buds 4 Studio Render Error</div>
          <pre className="text-xs font-mono text-zinc-400 whitespace-pre-wrap break-words">
            {this.state.error.message}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 antialiased selection:bg-red-500/25 selection:text-white">
      <Toaster
        theme="dark"
        position="bottom-right"
        toastOptions={{
          style: {
            background: '#111114',
            border: '1px solid rgba(255, 255, 255, 0.10)',
            color: '#f4f4f5',
          },
        }}
      />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <StudioErrorBoundary>
          <OnePlusAudiophileStudio />
        </StudioErrorBoundary>
      </main>
    </div>
  );
}
