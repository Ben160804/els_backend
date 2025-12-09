import { useState } from 'react';
import { Download, Search, ChevronLeft, ChevronRight } from 'lucide-react';

export default function DataTable({ data, title, total }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  if (!data || data.length === 0) return null;

  // Priority columns to show first (based on actual Wazuh schema)
  const priorityColumns = [
    'timestamp',
    'rule.level',
    'rule.description',
    'agent.name',
    'agent.ip',
    'rule.id',
    'rule.groups',
    'location',
    'full_log',
    'data.srcip',
    'data.dstip',
    'data.srcuser',
    'data.dstuser',
    'source.ip',
    'destination.ip',
    'GeoLocation.country_name'
  ];

  // Get all columns from data
  const allColumns = Array.from(new Set(data.flatMap(row => Object.keys(row))));
  
  // Filter out internal fields and sort by priority
  const visibleColumns = allColumns.filter(col => !col.startsWith('_'));
  const columns = [
    ...priorityColumns.filter(col => visibleColumns.includes(col)),
    ...visibleColumns.filter(col => !priorityColumns.includes(col))
  ];

  const filteredData = data.filter(row =>
    Object.values(row).some(value =>
      String(value).toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedData = filteredData.slice(startIndex, startIndex + itemsPerPage);

  const handleExport = () => {
    const csv = [
      columns.join(','),
      ...data.map(row => columns.map(col => JSON.stringify(row[col] || '')).join(','))
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `export-${Date.now()}.csv`;
    a.click();
  };

  return (
    <div className="table-container">
      <div className="p-4 border-b" style={{ borderColor: 'var(--color-border)' }}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-semibold">{title || 'Results'}</h3>
            <p className="text-xs text-gray-500">{filteredData.length} of {total || data.length} rows</p>
          </div>
          <button onClick={handleExport} className="btn-secondary text-xs">
            <Download className="w-3 h-3" />
            Export
          </button>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            placeholder="Search..."
            className="input pl-10 text-sm"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              {columns.map((col) => {
                // Format column headers to be more readable
                let header = col;
                if (col === 'rule.level') header = 'Severity';
                else if (col === 'rule.description') header = 'Alert Description';
                else if (col === 'rule.id') header = 'Rule ID';
                else if (col === 'rule.groups') header = 'Categories';
                else if (col === 'agent.name') header = 'Agent/Host';
                else if (col === 'agent.ip') header = 'Agent IP';
                else if (col === 'location') header = 'Log Source';
                else if (col === 'full_log') header = 'Full Log Message';
                else if (col === 'source.ip' || col === 'data.srcip') header = 'Source IP';
                else if (col === 'destination.ip' || col === 'data.dstip') header = 'Dest IP';
                else if (col === 'GeoLocation.country_name') header = 'Country';
                else if (col === 'GeoLocation.city_name') header = 'City';
                else if (col === 'user.name' || col === 'data.srcuser') header = 'User';
                else if (col === 'data.dstuser') header = 'Dest User';
                else if (col === 'timestamp') header = 'Time';
                else if (col === 'manager.name') header = 'Manager';
                else if (col === 'predecoder.hostname') header = 'Hostname';
                
                return <th key={col}>{header}</th>;
              })}
            </tr>
          </thead>
          <tbody>
            {paginatedData.map((row, i) => (
              <tr key={i}>
                {columns.map((col) => {
                  const value = row[col];
                  let displayValue = '-';
                  let className = '';

                  if (value !== null && value !== undefined && value !== '') {
                    // Format based on field type
                    if (col === 'timestamp') {
                      displayValue = new Date(value).toLocaleString();
                    } else if (col === 'rule.level') {
                      displayValue = value;
                      // Color code severity
                      if (value >= 12) className = 'text-red-600 font-bold';
                      else if (value >= 8) className = 'text-orange-600 font-semibold';
                      else if (value >= 5) className = 'text-yellow-600';
                      else className = 'text-blue-600';
                    } else if (col === 'rule.description' || col === 'full_log') {
                      // Truncate long text
                      const maxLen = col === 'full_log' ? 100 : 80;
                      displayValue = String(value).length > maxLen 
                        ? String(value).substring(0, maxLen) + '...' 
                        : String(value);
                      if (col === 'full_log') className = 'text-xs text-gray-600';
                    } else if (col.includes('.ip') || col === 'source.ip' || col === 'destination.ip') {
                      displayValue = value;
                      className = 'font-mono text-sm text-blue-600';
                    } else if (col === 'rule.groups') {
                      displayValue = String(value).replace(/,/g, ', ');
                      className = 'text-xs text-purple-600';
                    } else if (col === 'location') {
                      displayValue = value;
                      className = 'text-xs text-gray-500 font-mono';
                    } else if (col.includes('country') || col.includes('city')) {
                      displayValue = value;
                      className = 'text-purple-600';
                    } else if (typeof value === 'object') {
                      displayValue = JSON.stringify(value);
                    } else {
                      displayValue = String(value);
                    }
                  }

                  return (
                    <td key={col} className={className} title={String(value || '')}>
                      {displayValue}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="p-4 border-t flex items-center justify-between text-sm" style={{ borderColor: 'var(--color-border)' }}>
          <span className="text-gray-500">
            {startIndex + 1}-{Math.min(startIndex + itemsPerPage, filteredData.length)} of {filteredData.length}
          </span>
          <div className="flex gap-2">
            <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="btn-ghost p-2">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 py-2">{currentPage} / {totalPages}</span>
            <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="btn-ghost p-2">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
