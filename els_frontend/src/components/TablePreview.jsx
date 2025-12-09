import { useState } from 'react';

export default function TablePreview({ data, total, title }) {
  const [showAll, setShowAll] = useState(false);
  
  if (!data || data.length === 0) return null;
  
  const displayData = showAll ? data : data.slice(0, 5);
  const columns = Object.keys(data[0]).filter(k => !k.startsWith('_')).slice(0, 6);
  
  return (
    <div className="ml-16 border border-terminal-dim bg-black">
      {title && (
        <div className="px-3 py-2 border-b border-terminal-dim text-terminal-accent2 font-mono text-sm">
          [{title}]
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-xs font-mono">
          <thead>
            <tr className="border-b border-terminal-dim">
              {columns.map((col, idx) => (
                <th key={idx} className="px-3 py-2 text-left text-terminal-accent3">
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {displayData.map((row, idx) => (
              <tr key={idx} className="border-b border-terminal-dim border-opacity-30">
                {columns.map((col, cidx) => (
                  <td key={cidx} className="px-3 py-2 text-terminal-text">
                    {String(row[col] || '-').substring(0, 50)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="px-3 py-2 border-t border-terminal-dim flex items-center justify-between text-terminal-dim">
        <span>
          Showing {displayData.length} of {data.length} rows
          {total && total > data.length && ` (${total} total matches)`}
        </span>
        {data.length > 5 && (
          <button
            onClick={() => setShowAll(!showAll)}
            className="text-terminal-accent2 hover:text-terminal-accent3"
          >
            [{showAll ? 'Show Less' : 'Show All'}]
          </button>
        )}
      </div>
    </div>
  );
}
