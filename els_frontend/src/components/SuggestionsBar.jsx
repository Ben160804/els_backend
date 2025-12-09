import { useStore } from '../store/useStore';

export default function SuggestionsBar({ suggestions }) {
  const sendQuery = useStore((state) => state.sendQuery);
  
  const handleSuggestionClick = (suggestion) => {
    sendQuery(suggestion);
  };
  
  return (
    <div className="ml-16 space-y-2">
      <div className="text-terminal-dim text-xs">
        [SUGGESTIONS]
      </div>
      <div className="flex flex-wrap gap-2">
        {suggestions.map((suggestion, idx) => (
          <button
            key={idx}
            onClick={() => handleSuggestionClick(suggestion)}
            className="px-2 py-1 text-xs border border-terminal-accent3 text-terminal-accent3 hover:bg-terminal-accent3 hover:text-black transition-colors"
          >
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
}
