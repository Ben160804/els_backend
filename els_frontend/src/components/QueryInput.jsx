import { useState, useRef, useEffect } from 'react';
import { useStore } from '../store/useStore';

export default function QueryInput() {
  const [input, setInput] = useState('');
  const inputRef = useRef(null);
  const { sendQuery, isLoading, isConnected } = useStore();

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
    <div className="border-t border-green-800 bg-gray-900">
      <form onSubmit={handleSubmit} className="p-4">
        <div className="flex items-center space-x-3">
          <span className="text-green-300 text-lg shrink-0">❯</span>
          <div className="flex-1 relative">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={isConnected ? "Enter your security query..." : "Connect to SIEM first"}
              disabled={isLoading || !isConnected}
              className="w-full bg-transparent text-green-300 text-lg focus:outline-none placeholder-green-700 disabled:opacity-50 caret-green-400"
              autoComplete="off"
              autoFocus
            />
            {!isLoading && isConnected && (
              <span 
                className="absolute top-0 text-green-400 cursor-blink pointer-events-none text-lg"
                style={{
                  left: `${input.length * 0.6}em`
                }}
              >
                █
              </span>
            )}
          </div>
          
          {isLoading && (
            <div className="flex items-center space-x-2 text-green-400">
              <div className="animate-spin w-4 h-4 border border-green-400 border-t-transparent rounded-full"></div>
              <span className="text-sm">Processing...</span>
            </div>
          )}
        </div>
        
        {isConnected && (
          <div className="mt-2 text-xs text-green-600">
            Press Enter to execute • Try: "show failed logins last 24h" or "find sudo events"
          </div>
        )}
      </form>
    </div>
  );
}