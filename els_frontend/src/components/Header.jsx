import { Terminal, Zap } from 'lucide-react';
import { useStore } from '../store/useStore';

export default function Header() {
  const { mode, setMode, isConnected } = useStore();

  return (
    <header className="terminal-surface sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary flex items-center justify-center" style={{ background: 'var(--color-primary)' }}>
              <Terminal className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-semibold">SIEM Terminal</h1>
              <p className="text-xs text-gray-500">Natural Language Query Interface</p>
            </div>
          </div>

          {/* Mode & Status */}
          <div className="flex items-center gap-4">
            {mode && (
              <>
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-gray-500">Mode:</span>
                  <span className="font-mono text-accent" style={{ color: mode === 'connected' ? 'var(--color-accent)' : 'var(--color-secondary)' }}>
                    {mode === 'builder' ? 'Query Builder' : 'Connected'}
                  </span>
                </div>

                {mode === 'connected' && (
                  <div className="flex items-center gap-2">
                    <div className={isConnected ? 'status-online' : 'status-offline'} />
                    <span className="text-sm text-gray-500">
                      {isConnected ? 'Connected' : 'Disconnected'}
                    </span>
                  </div>
                )}

                <button
                  onClick={() => setMode(null)}
                  className="btn-ghost text-sm"
                >
                  Change Mode
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
