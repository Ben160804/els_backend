import { useState } from 'react';
import DataTable from './DataTable';
import { BarChart3, FileText, AlertTriangle } from 'lucide-react';
import { useStore } from '../store/useStore';

export default function ResultsDisplay({ messages }) {
  const [expandedDSL, setExpandedDSL] = useState(null);

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { 
      hour12: false, 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit' 
    });
  };

  const toggleDSL = (index) => {
    setExpandedDSL(expandedDSL === index ? null : index);
  };

  return (
    <div className="space-y-6">
      {messages.map((message, idx) => (
        <div key={idx} className="space-y-3">
          {/* User Query */}
          {message.type === 'user' && (
            <div className="flex items-start space-x-3 p-3 bg-gray-900 rounded border-l-4 border-blue-500">
              <span className="text-blue-400 text-sm shrink-0">
                [{formatTimestamp(message.timestamp)}]
              </span>
              <span className="text-blue-300 shrink-0">❯</span>
              <span className="text-blue-100 text-lg">{message.content}</span>
            </div>
          )}

          {/* Report Display */}
          {message.type === 'report' && message.report && (
            <div className="space-y-4 p-4 bg-purple-900 bg-opacity-20 border border-purple-600 rounded">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-purple-400" />
                <h3 className="text-purple-300 font-bold text-lg">{message.report.title}</h3>
              </div>
              
              {/* Summary */}
              <div className="bg-purple-950 p-4 rounded border border-purple-700">
                <p className="text-purple-200">{message.report.summary}</p>
              </div>
              
              {/* Key Findings */}
              {message.report.key_findings && message.report.key_findings.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-purple-300 font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" />
                    Key Findings
                  </h4>
                  <ul className="space-y-1">
                    {message.report.key_findings.map((finding, i) => (
                      <li key={i} className="text-purple-200 text-sm pl-4">• {finding}</li>
                    ))}
                  </ul>
                </div>
              )}
              
              {/* Report Sections */}
              {message.report.sections && message.report.sections.map((section, i) => (
                <div key={i} className="space-y-2">
                  <h4 className="text-purple-300 font-semibold">{section.title}</h4>
                  {section.type === 'table' && section.data && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-purple-700">
                            {Object.keys(section.data[0] || {}).map((key) => (
                              <th key={key} className="text-left p-2 text-purple-300">{key}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {section.data.map((row, j) => (
                            <tr key={j} className="border-b border-purple-800">
                              {Object.values(row).map((val, k) => (
                                <td key={k} className="p-2 text-purple-100">{val}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ))}
              
              {/* Charts */}
              {message.report.charts && message.report.charts.length > 0 && (
                <div className="p-3 border border-purple-700 rounded">
                  <div className="flex items-center gap-2 mb-2">
                    <BarChart3 className="w-4 h-4 text-purple-400" />
                    <span className="text-purple-300 text-sm font-semibold">Report Visualizations</span>
                  </div>
                  <div className="text-purple-200 text-sm">
                    {message.report.charts.length} chart{message.report.charts.length !== 1 ? 's' : ''} generated
                  </div>
                </div>
              )}
            </div>
          )}

          {/* System Response */}
          {message.type === 'system' && (
            <div className="space-y-4">
              <div className="flex items-start space-x-3 p-3 bg-gray-800 rounded">
                <span className="text-green-600 text-sm shrink-0">
                  [{formatTimestamp(message.timestamp)}]
                </span>
                <span className="text-green-400 shrink-0">→</span>
                <div className="flex-1 space-y-2">
                  <div className="text-green-200 text-lg">{message.content}</div>
                  
                  {message.estimatedCount !== undefined && message.estimatedCount !== null && (
                    <div className="text-green-400 text-sm">
                      📊 Estimated results: {message.estimatedCount.toLocaleString()}
                    </div>
                  )}

                  {message.builderMode && (
                    <div className="bg-yellow-900 border border-yellow-600 p-3 rounded text-yellow-200 text-sm">
                      ⚠️ Builder Mode - Query generated but not executed. Connect to SIEM to fetch data.
                    </div>
                  )}
                </div>
              </div>

              {/* DSL Query */}
              {message.dsl && (
                <div className="ml-6 space-y-2">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => toggleDSL(idx)}
                      className="text-green-500 hover:text-green-300 text-sm flex items-center space-x-1"
                    >
                      <span>{expandedDSL === idx ? '▼' : '▶'}</span>
                      <span>View Generated Query</span>
                    </button>
                    
                    {!message.builderMode && (
                      <button
                        onClick={() => {
                          const generateReport = useStore.getState().generateReport;
                          generateReport(message.dsl, message.content);
                        }}
                        className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded flex items-center gap-2"
                      >
                        <FileText className="w-4 h-4" />
                        Generate Report
                      </button>
                    )}
                  </div>
                  
                  {expandedDSL === idx && (
                    <div className="bg-black border border-green-800 p-4 rounded text-xs overflow-x-auto">
                      <pre className="text-green-300">
                        {JSON.stringify(message.dsl, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              )}

              {/* Data Table */}
              {message.tableData && message.tableData.length > 0 && (
                <div className="ml-6 space-y-3">
                  <DataTable data={message.tableData} total={message.total} />
                  
                  {/* Generate Report Button */}
                  {message.dsl && !message.builderMode && (
                    <div className="flex justify-center">
                      <button
                        onClick={() => {
                          const generateReport = useStore.getState().generateReport;
                          generateReport(message.dsl, message.content);
                        }}
                        className="px-6 py-3 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white font-semibold rounded-lg shadow-lg flex items-center gap-3 transition-all transform hover:scale-105"
                      >
                        <FileText className="w-5 h-5" />
                        <span>Generate Security Report</span>
                        <span className="text-xs bg-purple-900 px-2 py-1 rounded">Analyze {message.tableData.length} logs</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Multiple Tables */}
              {message.tables && message.tables.length > 0 && (
                <div className="ml-6 space-y-4">
                  {message.tables.map((table, i) => (
                    <DataTable 
                      key={i} 
                      data={table.rows} 
                      total={table.total} 
                      title={table.title} 
                    />
                  ))}
                </div>
              )}

              {/* Charts */}
              {message.chartData && (
                <div className="ml-6 p-3 border border-gray-700 rounded bg-gray-900">
                  <div className="flex items-center gap-2 mb-2">
                    <BarChart3 className="w-4 h-4 text-green-400" />
                    <span className="text-green-400 text-sm font-mono">Charts Generated</span>
                  </div>
                  <div className="text-gray-300 text-sm">
                    {message.chartData.length} visualization{message.chartData.length !== 1 ? 's' : ''} available
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    Use dashboard panel for interactive analysis
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              {message.dsl && !message.clarification && !message.builderMode && (
                <ActionButtons dsl={message.dsl} />
              )}
            </div>
          )}

          {/* Error Messages */}
          {message.type === 'error' && (
            <div className="flex items-start space-x-3 p-3 bg-red-900 rounded border-l-4 border-red-500">
              <span className="text-red-400 text-sm shrink-0">
                [{formatTimestamp(message.timestamp)}]
              </span>
              <span className="text-red-300 shrink-0">✗</span>
              <span className="text-red-200">{message.content}</span>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function ActionButtons({ dsl }) {
  const { fetchSample, fetchLogs, isLoading, mode } = useStore();

  if (mode === 'builder') {
    return (
      <div className="ml-6 flex gap-2 flex-wrap">
        <button
          onClick={() => {
            navigator.clipboard.writeText(JSON.stringify(dsl, null, 2));
          }}
          className="px-3 py-1 border border-green-600 text-green-300 hover:bg-green-900 transition-colors text-sm rounded"
        >
          📋 Copy Query
        </button>
      </div>
    );
  }

  return (
    <div className="ml-6 flex gap-2 flex-wrap">
      <button
        onClick={() => fetchSample(dsl, 100)}
        disabled={isLoading}
        className="px-3 py-1 border border-green-600 text-green-300 hover:bg-green-900 transition-colors disabled:opacity-50 text-sm rounded"
      >
        📊 Sample Data
      </button>
      <button
        onClick={() => fetchLogs(dsl, 1000, 'paginated')}
        disabled={isLoading}
        className="px-3 py-1 border border-blue-600 text-blue-300 hover:bg-blue-900 transition-colors disabled:opacity-50 text-sm rounded"
      >
        📄 Full Logs
      </button>
    </div>
  );
}