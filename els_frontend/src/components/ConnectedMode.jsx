import { useState, useRef, useEffect, useMemo } from 'react';
import { Send, Copy, Check, Table, Zap, BarChart3 } from 'lucide-react';
import { useStore } from '../store/useStore';
import toast from 'react-hot-toast';
import ConnectionModal from './ConnectionModal';
import DataTable from './DataTable';
import ChartDashboard from './ChartDashboard';

export default function ConnectedMode() {
  const { messages, sendQuery, isLoading, isConnected, fetchSample, chartData } = useStore();
  const [input, setInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [showConnection, setShowConnection] = useState(!isConnected);
  const [showChartPanel, setShowChartPanel] = useState(false);

  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading || !isConnected) return;
    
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

  const handleFetchData = async (dsl) => {
    await fetchSample(dsl);
  };



  const hasCharts = chartData && chartData.length > 0;
  
  // Check if we have any data for visualization (charts or table data)
  const hasVisualizableData = useMemo(() => {
    // Check for chart data
    if (hasCharts) return true;
    
    // Check for recent table data in messages
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].tableData && messages[i].tableData.length > 0) {
        return true;
      }
    }
    
    return false;
  }, [hasCharts, messages]);
  
  // Debug logging
  useEffect(() => {
    console.log('🔍 Data Status:', {
      hasCharts,
      hasVisualizableData,
      messagesCount: messages.length,
      chartDataLength: chartData?.length || 0,
      recentTableData: messages.slice(-3).map(m => ({
        hasTableData: !!m.tableData,
        tableDataLength: m.tableData?.length || 0
      }))
    });
  }, [hasCharts, hasVisualizableData, messages, chartData]);

  return (
    <>
      {showConnection && <ConnectionModal onClose={() => setShowConnection(false)} />}

      <div className="h-[calc(100vh-88px)] flex">
        {/* Main Chat Area */}
        <div className={`${showChartPanel ? 'w-1/2' : 'w-full'} flex flex-col transition-all duration-300`}>
          <div className="max-w-6xl mx-auto px-6 py-8 h-full flex flex-col">
            {/* Chart Panel Toggle - Always Visible */}
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowChartPanel(!showChartPanel)}
                  className={`flex items-center gap-2 px-3 py-2 text-sm font-mono border transition-colors ${
                    showChartPanel 
                      ? 'border-terminal-accent2 text-terminal-accent2' 
                      : 'border-terminal-dim text-terminal-dim hover:text-terminal-text'
                  }`}
                >
                  <BarChart3 className="w-4 h-4" />
                  {showChartPanel ? 'Hide Charts' : 'Show Charts'}
                </button>
                
                {/* Data Status Indicator */}
                <div className="text-xs text-terminal-dim font-mono flex items-center gap-2">
                  {hasVisualizableData ? (
                    <span className="text-green-400">✓ Data Available</span>
                  ) : (
                    <span className="text-gray-500">No Data</span>
                  )}
                  
                  {/* Test Button */}
                  <button
                    onClick={() => {
                      setShowChartPanel(true);
                      console.log('🧪 Test Dashboard Opened');
                    }}
                    className="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded"
                  >
                    Test Dashboard
                  </button>
                </div>
                

              </div>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto mb-6 space-y-4">
          {messages.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                {isConnected ? (
                  <>
                    <Zap className="w-12 h-12 mx-auto mb-4" style={{ color: 'var(--color-accent)' }} />
                    <h3 className="text-lg font-semibold mb-2">Connected to SIEM</h3>
                    <p className="text-sm text-gray-500 max-w-md">
                      Start querying your live security data with natural language
                    </p>
                  </>
                ) : (
                  <>
                    <div className="w-12 h-12 mx-auto mb-4 flex items-center justify-center terminal-surface">
                      <Zap className="w-6 h-6 text-gray-600" />
                    </div>
                    <h3 className="text-lg font-semibold mb-2">Not Connected</h3>
                    <p className="text-sm text-gray-500 mb-4 max-w-md">
                      Connect to your SIEM to start querying live data
                    </p>
                    <button onClick={() => setShowConnection(true)} className="btn-primary">
                      Connect to SIEM
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-3xl ${msg.type === 'user' ? 'ml-12' : 'mr-12'} w-full`}>
                  <div className={`terminal-surface p-4 ${msg.type === 'error' ? 'border-primary' : ''}`}>
                    <p className="text-sm">{msg.content}</p>
                    
                    {msg.estimatedCount !== null && msg.estimatedCount !== undefined && (
                      <div className="mt-3 pt-3 border-t border-gray-800 text-sm">
                        <span className="text-gray-500">Matches: </span>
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
                        
                        {!msg.builderMode && (
                          <button
                            onClick={() => handleFetchData(msg.dsl)}
                            className="btn-secondary text-xs mt-2"
                          >
                            <Table className="w-3 h-3" />
                            Fetch Data
                          </button>
                        )}
                      </div>
                    )}

                    {msg.chartData && (
                      <div className="mt-4 p-3 border border-terminal-accent2/30 rounded bg-terminal-accent2/10">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <BarChart3 className="w-4 h-4 text-terminal-accent2" />
                            <span className="text-terminal-accent2 text-sm font-mono">Charts Generated</span>
                          </div>
                          <div className="text-terminal-accent3 text-xs">
                            {msg.chartData.length} charts
                          </div>
                        </div>
                        <div className="text-terminal-dim text-sm font-mono">
                          Charts available in dashboard panel
                        </div>
                      </div>
                    )}

                    {msg.tableData && (
                      <div className="mt-4">
                        <DataTable data={msg.tableData} total={msg.total} />
                      </div>
                    )}

                    {msg.tables && msg.tables.length > 0 && (
                      <div className="mt-4 space-y-4">
                        {msg.tables.map((table, i) => (
                          <DataTable key={i} data={table.data} title={table.title} />
                        ))}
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
                  <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: 'var(--color-accent)' }} />
                  Processing query...
                </div>
              </div>
            </div>
          )}
        </div>

            {/* Input */}
            <form onSubmit={handleSubmit} className="terminal-surface p-4">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={isConnected ? "Query your SIEM data..." : "Connect to SIEM first"}
                  className="flex-1 bg-transparent border-none outline-none text-sm"
                  disabled={isLoading || !isConnected}
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isLoading || !isConnected}
                  className="btn-primary"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Chart Panel */}
        {showChartPanel && (
          <div className="w-1/2 border-l border-terminal-dim bg-black">
            <ChartDashboard />
          </div>
        )}
      </div>
    </>
  );
}
