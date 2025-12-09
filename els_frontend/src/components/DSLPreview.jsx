import { useState } from 'react';
import { ChevronDown, ChevronRight, Copy, Check } from 'lucide-react';

export default function DSLPreview({ dsl }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  
  const handleCopy = () => {
    navigator.clipboard.writeText(JSON.stringify(dsl, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  
  return (
    <div className="ml-16 border border-terminal-dim bg-black">
      <div className="flex items-center justify-between px-3 py-2 border-b border-terminal-dim">
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center gap-2 text-terminal-accent2 hover:bg-terminal-dim hover:bg-opacity-10 transition-colors px-2 py-1 rounded"
        >
          {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          <span className="font-mono text-sm">[DSL Query]</span>
        </button>
        
        <button
          onClick={handleCopy}
          className="flex items-center gap-2 px-3 py-1 text-xs font-mono text-terminal-accent3 hover:bg-terminal-accent3 hover:bg-opacity-10 border border-terminal-accent3 rounded transition-colors"
          title="Copy DSL to clipboard"
        >
          {copied ? (
            <>
              <Check size={14} />
              <span>Copied!</span>
            </>
          ) : (
            <>
              <Copy size={14} />
              <span>Copy DSL</span>
            </>
          )}
        </button>
      </div>
      
      {isExpanded && (
        <div className="p-3 overflow-x-auto">
          <pre className="text-terminal-text text-xs font-mono whitespace-pre">
            {JSON.stringify(dsl, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
