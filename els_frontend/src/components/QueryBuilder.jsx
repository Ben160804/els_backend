import { useState, useRef, useEffect } from 'react';
import { Send, Code, Copy, Check } from 'lucide-react';
import { useStore } from '../store/useStore';
import toast from 'react-hot-toast';

export default function QueryBuilder() {
  const { messages, sendQuery, isLoading, useContext, contextSummary, toggleContext, clearContext } = useStore();
  const [input, setInput] = useState('');
  const [copied, setCopied] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    
    const query = input.trim();
    setInput('');
    await sendQuery(query);
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 h-[calc(100vh-88px)] flex flex-col">
      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto mb-6 space-y-4">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <Code className="w-12 h-12 mx-auto mb-4" style={{ color: 'var(--color-secondary)' }} />
              <h3 className="text-lg font-semibold mb-2">Query Builder Mode</h3>
              <p className="text-sm text-gray-500 max-w-md">
                Enter natural language queries to generate DSL. No SIEM connection required.
              </p>
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-2xl ${msg.type === 'user' ? 'ml-12' : 'mr-12'}`}>
                <div className={`terminal-surface p-4 ${msg.type === 'error' ? 'border-primary' : ''}`}>
                  {msg.contextApplied && (
                    <div className="mb-2 pb-2 border-b border-gray-800">
                      <span className="text-xs" style={{ color: 'var(--color-accent)' }}>
                        🔗 Context applied
                      </span>
                    </div>
                  )}
                  <p className="text-sm">{msg.content}</p>
                  
                  {msg.estimatedCount !== null && msg.estimatedCount !== undefined && (
                    <div className="mt-3 pt-3 border-t border-gray-800 text-sm">
                      <span className="text-gray-500">Estimated matches: </span>
                      <span className="font-mono" style={{ color: 'var(--color-accent)' }}>
                        {msg.estimatedCount.toLocaleString()}
                      </span>
                    </div>
                  )}

                  {msg.dsl && (
                    <div className="mt-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs text-gray-500 font-mono">DSL Query</span>
                        <button
                          onClick={() => handleCopy(JSON.stringify(msg.dsl, null, 2))}
                          className="btn-ghost p-1 text-xs"
                        >
                          {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        </button>
                      </div>
                      <pre className="code-block text-xs overflow-x-auto">
                        {JSON.stringify(msg.dsl, null, 2)}
                      </pre>
                    </div>
                  )}

                  {msg.suggestions && msg.suggestions.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-800">
                      <p className="text-xs text-gray-500 mb-2">Suggestions:</p>
                      <div className="flex flex-wrap gap-2">
                        {msg.suggestions.map((s, i) => (
                          <button
                            key={i}
                            onClick={() => setInput(s)}
                            className="text-xs px-2 py-1 terminal-surface hover:border-gray-700"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <div className="text-xs text-gray-600 mt-1">
                  {new Date(msg.timestamp).toLocaleTimeString()}
                </div>
              </div>
            </div>
          ))
        )}

        {isLoading && (
          <div className="flex justify-start">
            <div className="terminal-surface p-4">
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: 'var(--color-secondary)' }} />
                Processing query...
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="terminal-surface">
        {/* Context indicator */}
        {contextSummary && useContext && (
          <div className="px-4 pt-3 pb-2 border-b border-gray-800">
            <div className="flex items-center justify-between text-xs">
              <span style={{ color: 'var(--color-accent)' }}>
                🔗 {contextSummary}
              </span>
              <button
                type="button"
                onClick={clearContext}
                className="text-gray-500 hover:text-gray-300 transition-colors"
                title="Clear context"
              >
                ✕ Clear
              </button>
            </div>
          </div>
        )}
        
        <form onSubmit={handleSubmit} className="p-4">
          <div className="flex gap-3 items-center">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={useContext ? "Continue conversation or start new query..." : "Enter your query in natural language..."}
              className="flex-1 bg-transparent border-none outline-none text-sm"
              disabled={isLoading}
            />
            
            {/* Context toggle button */}
            <button
              type="button"
              onClick={toggleContext}
              className={`text-xs px-2 py-1 rounded transition-colors ${
                useContext 
                  ? 'bg-opacity-20 hover:bg-opacity-30' 
                  : 'bg-gray-800 hover:bg-gray-700'
              }`}
              style={useContext ? { 
                backgroundColor: 'var(--color-accent)', 
                color: 'var(--color-accent)' 
              } : {}}
              title={useContext ? "Context enabled" : "Context disabled"}
            >
              {useContext ? '🔗' : '○'}
            </button>
            
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="btn-primary"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
