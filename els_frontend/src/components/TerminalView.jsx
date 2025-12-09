import { useState } from 'react';
import { Terminal, LogOut, BarChart3, MessageSquare, Cable } from 'lucide-react';
import { useStore } from '../store/useStore';
import ChatWindow from './ChatWindow';
import InputBar from './InputBar';
import GraphPanel from './GraphPanel';

import ConnectForm from './ConnectForm';

export default function TerminalView() {
  const [showGraphs, setShowGraphs] = useState(false);
  const [showConnectModal, setShowConnectModal] = useState(false);
  const { disconnect, indexWhitelist, mode, isConnected } = useStore();

  const handleDisconnect = () => {
    if (confirm('Disconnect from SIEM? (You can reconnect later)')) {
      disconnect();
      setShowGraphs(false);
    }
  };

  return (
    <div className="h-screen bg-terminal-bg flex flex-col">
      {/* Header */}
      <div className="border-b border-terminal-dim p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Terminal className="text-terminal-accent2" size={24} />
          <div>
            <h1 className="text-lg font-mono font-bold text-terminal-text">SIEM Terminal</h1>
            <p className="text-terminal-dim text-xs font-mono">
              {mode === 'builder' && 'Query Builder Mode - Offline'}
              {mode === 'connected' && `Connected - ${indexWhitelist.length} indices available`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {mode === 'builder' && (
            <button
              onClick={() => setShowConnectModal(true)}
              className="px-3 py-1 border border-terminal-accent2 text-terminal-accent2 hover:bg-terminal-accent2 hover:text-black transition-colors font-mono text-sm flex items-center gap-2"
            >
              <Cable size={16} />
              Connect to SIEM
            </button>
          )}

          {isConnected && (
            <button
              onClick={() => setShowGraphs(!showGraphs)}
              className="px-3 py-1 border border-terminal-dim text-terminal-text hover:border-terminal-accent2 hover:text-terminal-accent2 transition-colors font-mono text-sm flex items-center gap-2"
            >
              {showGraphs ? <MessageSquare size={16} /> : <BarChart3 size={16} />}
              {showGraphs ? 'Chat Only' : 'Show Graphs'}
            </button>
          )}

          {isConnected && (
            <button
              onClick={handleDisconnect}
              className="px-3 py-1 border border-terminal-accent1 text-terminal-accent1 hover:bg-terminal-accent1 hover:text-black transition-colors font-mono text-sm flex items-center gap-2"
            >
              <LogOut size={16} />
              Disconnect
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Chat Panel */}
        <div className={`flex flex-col ${showGraphs && isConnected ? 'w-1/2' : 'w-full'} ${showGraphs && isConnected ? 'border-r border-terminal-dim' : ''}`}>
          <div className="px-4 py-2 border-b border-terminal-dim">
            <div className="text-terminal-accent2 font-mono text-sm">
              {mode === 'connected' && '[QUERY INTERFACE - LIVE MODE]'}
              {mode === 'builder' && '[QUERY BUILDER - OFFLINE MODE]'}
              <span className="ml-2 animate-pulse">_</span>
            </div>
          </div>
          <ChatWindow />
          <InputBar />
        </div>

        {/* Graph Panel */}
        {showGraphs && isConnected && (
          <div className="w-1/2 flex flex-col">
            <div className="px-4 py-2 border-b border-terminal-dim">
              <div className="text-terminal-accent2 font-mono text-sm">
                [ANALYTICS PANEL]
              </div>
            </div>
            <GraphPanel />
          </div>
        )}
      </div>

      {/* Footer Status Bar */}
      <div className="border-t border-terminal-dim px-4 py-2 flex items-center justify-between text-xs font-mono text-terminal-dim">
        <div className="flex items-center gap-4">
          {mode === 'connected' && <span className="text-terminal-accent3">● CONNECTED</span>}
          {mode === 'builder' && <span className="text-terminal-accent3">● BUILDER MODE (OFFLINE)</span>}
          <span>Session active</span>
        </div>
        <div>
          Ready for queries
        </div>
      </div>

      {/* Connect Modal */}
      {showConnectModal && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-2xl">
            <ConnectForm onBack={() => setShowConnectModal(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
