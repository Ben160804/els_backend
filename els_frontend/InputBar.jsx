import { useState, useRef, useEffect } from 'react';
import { useStore } from '../store/useStore';

export default function InputBar() {
  const [input, setInput] = useState('');
  const inputRef = useRef(null);
  const { sendQuery, isLoading, mode, useContext, contextSummary, toggleContext, clearContext } = useStore();

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    sendQuery(input.trim());
    setInput('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      handleSubmit(e);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="border-t border-terminal-dim bg-black">
      {/* Context indicator */}
      {contextSummary && useContext && (
        <div className="px-4 pt-3 pb-2 border-b border-terminal-dim/50">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-terminal-accent3">
              🔗 {contextSummary}
            </span>
            <button
              type="button"
              onClick={clearContext}
              className="text-terminal-dim hover:text-terminal-accent2 transition-colors"
              title="Clear context"
            >
              ✕ Clear
            </button>
          </div>
        </div>
      )}
      
      <div className="p-4">
        <div className="flex items-center gap-3 font-mono">
          <span className="text-terminal-accent2 shrink-0 text-sm">$</span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={useContext ? "Continue conversation or start new query..." : "Enter your query here..."}
            disabled={isLoading}
            className="flex-1 bg-transparent text-terminal-text text-sm focus:outline-none placeholder-terminal-dim disabled:opacity-50 py-1"
            autoComplete="off"
            autoFocus
          />
          
          {/* Context toggle button */}
          <button
            type="button"
            onClick={toggleContext}
            className={`text-xs px-2 py-1 rounded transition-colors ${
              useContext 
                ? 'bg-terminal-accent3/20 text-terminal-accent3 hover:bg-terminal-accent3/30' 
                : 'bg-terminal-dim/20 text-terminal-dim hover:bg-terminal-dim/30'
            }`}
            title={useContext ? "Context enabled" : "Context disabled"}
          >
            {useContext ? '🔗' : '○'}
          </button>
          
          {isLoading && (
            <span className="text-terminal-accent3 text-xs animate-pulse">Processing...</span>
          )}
        </div>
      </div>
      <div className="px-4 pb-3 text-xs text-terminal-dim font-mono">
        {mode === 'builder' ? (
          <span>[OFFLINE] Query builder mode - DSL generation only</span>
        ) : (
          <span>[LIVE] Press Enter to execute query</span>
        )}
      </div>
    </form>
  );
}
