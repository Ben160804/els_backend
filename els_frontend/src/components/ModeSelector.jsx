import { Terminal, Pencil, Cable } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../store/useStore';
import ConnectForm from './ConnectForm';

export default function ModeSelector() {
  const [showConnect, setShowConnect] = useState(false);
  const setMode = useStore((state) => state.setMode);
  const addMessage = useStore((state) => state.addMessage);

  const handleBuilderMode = () => {
    setMode('builder');
    addMessage({
      type: 'system',
      content: 'Query Builder Mode activated. Create DSL queries without connecting to SIEM. You can connect later.'
    });
  };

  if (showConnect) {
    return <ConnectForm onBack={() => setShowConnect(false)} />;
  }

  return (
    <div className="min-h-screen bg-terminal-bg flex items-center justify-center p-4">
      <div className="w-full max-w-4xl">
        <div className="flex items-center gap-3 mb-8">
          <Terminal className="text-terminal-accent2" size={40} />
          <div>
            <h1 className="text-3xl font-mono font-bold text-terminal-text">SIEM Terminal</h1>
            <p className="text-terminal-dim text-sm font-mono">Natural Language Query Interface</p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <button
            onClick={handleBuilderMode}
            className="border-2 border-terminal-dim hover:border-terminal-accent3 p-8 text-left transition-all group bg-black"
          >
            <div className="flex items-center gap-3 mb-4">
              <Pencil className="text-terminal-accent3 group-hover:scale-110 transition-transform" size={32} />
              <h2 className="text-xl font-mono font-bold text-terminal-text">Query Builder</h2>
            </div>

            <p className="text-terminal-dim font-mono text-sm mb-4">
              Create and refine Elasticsearch DSL queries using natural language without connecting to a SIEM system.
            </p>

            <div className="space-y-2 text-xs font-mono">
              <div className="flex items-start gap-2">
                <span className="text-terminal-accent3">✓</span>
                <span className="text-terminal-text">No connection required</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-terminal-accent3">✓</span>
                <span className="text-terminal-text">Generate DSL from natural language</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-terminal-accent3">✓</span>
                <span className="text-terminal-text">Export queries for later use</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-terminal-accent3">✓</span>
                <span className="text-terminal-text">Connect to SIEM anytime</span>
              </div>
            </div>

            <div className="mt-6 px-4 py-2 bg-terminal-accent3 text-black font-mono font-bold text-center">
              [START BUILDING]
            </div>
          </button>

          <button
            onClick={() => setShowConnect(true)}
            className="border-2 border-terminal-dim hover:border-terminal-accent2 p-8 text-left transition-all group bg-black"
          >
            <div className="flex items-center gap-3 mb-4">
              <Cable className="text-terminal-accent2 group-hover:scale-110 transition-transform" size={32} />
              <h2 className="text-xl font-mono font-bold text-terminal-text">Connect to SIEM</h2>
            </div>

            <p className="text-terminal-dim font-mono text-sm mb-4">
              Connect directly to your Wazuh/Elasticsearch SIEM system to query, analyze, and export live security data.
            </p>

            <div className="space-y-2 text-xs font-mono">
              <div className="flex items-start gap-2">
                <span className="text-terminal-accent2">✓</span>
                <span className="text-terminal-text">Live data access</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-terminal-accent2">✓</span>
                <span className="text-terminal-text">Execute queries instantly</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-terminal-accent2">✓</span>
                <span className="text-terminal-text">Real-time analytics & charts</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-terminal-accent2">✓</span>
                <span className="text-terminal-text">Export results as CSV/JSON</span>
              </div>
            </div>

            <div className="mt-6 px-4 py-2 bg-terminal-accent2 text-black font-mono font-bold text-center">
              [CONNECT NOW]
            </div>
          </button>
        </div>

        <div className="mt-8 pt-6 border-t border-terminal-dim text-center">
          <p className="text-terminal-dim font-mono text-xs">
            $ Query Builder Mode: Perfect for learning, testing, or building queries offline<br/>
            $ Connect Mode: Full SIEM integration with live data access
          </p>
        </div>
      </div>
    </div>
  );
}
