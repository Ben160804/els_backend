import { useEffect, useRef } from 'react';
import { useStore } from '../store/useStore';
import DSLPreview from './DSLPreview';
import TablePreview from './TablePreview';

export default function ChatWindow() {
  const { messages, mode } = useStore();
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 font-mono text-sm">
      {messages.length === 0 && (
        <div className="text-terminal-dim text-center py-8">
          <div className="mb-4">
            {mode === 'builder' && 'Query Builder Mode - Create DSL queries without connecting'}
            {mode === 'connected' && 'Connected to SIEM - Start querying live data'}
          </div>
          <div className="text-xs space-y-1">
            <div>Example queries:</div>
            <div className="text-terminal-accent3">• show failed logins last 24 hours</div>
            <div className="text-terminal-accent3">• top 10 users by alerts</div>
            <div className="text-terminal-accent3">• authentication failures from 192.168.1.100</div>
            <div className="text-terminal-accent3">• show alerts trend by hour</div>
          </div>
        </div>
      )}

      {messages.map((message, idx) => (
        <div key={idx} className="space-y-2">
          {message.type === 'user' && (
            <div className="flex items-start gap-2">
              <span className="text-terminal-accent2 shrink-0">
                [{formatTimestamp(message.timestamp)}]
              </span>
              <span className="text-terminal-accent3">$</span>
              <span className="text-terminal-text">{message.content}</span>
            </div>
          )}

          {message.type === 'system' && (
            <div className="space-y-3">
              <div className="flex items-start gap-2">
                <span className="text-terminal-dim shrink-0">
                  [{formatTimestamp(message.timestamp)}]
                </span>
                <span className="text-terminal-accent1">&gt;</span>
                <span className="text-terminal-text">{message.content}</span>
              </div>

              {message.estimatedCount !== undefined && message.estimatedCount !== null && (
                <div className="ml-16 text-terminal-dim">
                  Estimated results: {message.estimatedCount.toLocaleString()}
                </div>
              )}

              {message.builderMode && (
                <div className="ml-16 border border-terminal-accent3 p-3 bg-black">
                  <div className="text-terminal-accent3 font-bold mb-1 text-xs">
                    [BUILDER MODE - NOT EXECUTED]
                  </div>
                  <div className="text-terminal-text text-xs">
                    DSL generated successfully. Connect to SIEM to execute this query and fetch data.
                  </div>
                </div>
              )}

              {message.clarification && (
                <div className="ml-16 border border-terminal-accent3 p-3 bg-black">
                  <div className="text-terminal-accent3 font-bold mb-1">
                    [CLARIFICATION NEEDED]
                  </div>
                  <div className="text-terminal-text">{message.clarification}</div>
                </div>
              )}

              {message.dsl && <DSLPreview dsl={message.dsl} />}



              {message.tableData && <TablePreview data={message.tableData} total={message.total} />}

              {message.tables && message.tables.length > 0 && (
                <div className="ml-16 space-y-4">
                  {message.tables.map((table, i) => (
                    <TablePreview key={i} data={table.rows} total={table.total} title={table.title} />
                  ))}
                </div>
              )}

              {message.chartData && message.chartData.length > 0 && (
                <div className="ml-16 border border-terminal-accent2 p-3 bg-black">
                  <div className="text-terminal-accent2 font-bold mb-1 text-xs">
                    [CHARTS GENERATED]
                  </div>
                  <div className="text-terminal-text text-xs">
                    {message.chartData.length} chart(s) generated. Click "Show Graphs" to view visualizations.
                  </div>
                </div>
              )}

              {message.dsl && !message.clarification && !message.builderMode && (
                <ActionButtons dsl={message.dsl} messageIndex={idx} />
              )}
            </div>
          )}

          {message.type === 'error' && (
            <div className="flex items-start gap-2">
              <span className="text-terminal-dim shrink-0">
                [{formatTimestamp(message.timestamp)}]
              </span>
              <span className="text-terminal-accent1 font-bold">[ERROR]</span>
              <span className="text-terminal-accent1">{message.content}</span>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function ActionButtons({ dsl, messageIndex }) {
  const { fetchLogs, isLoading, mode, messages } = useStore();
  
  // Check if logs have been fetched after this query
  const hasLogsFetched = messages.slice(messageIndex + 1).some(msg => 
    msg.tableData && msg.tableData.length > 0
  );

  if (mode === 'builder') {
    return (
      <div className="ml-16 flex gap-2 flex-wrap">
        <button
          onClick={() => {
            navigator.clipboard.writeText(JSON.stringify(dsl, null, 2));
            useStore.getState().addMessage({
              type: 'system',
              content: 'DSL copied to clipboard'
            });
          }}
          className="px-3 py-1 border border-terminal-accent3 text-terminal-accent3 hover:bg-terminal-accent3 hover:text-black transition-colors text-xs"
        >
          [Copy DSL]
        </button>
        <button
          onClick={() => {
            const blob = new Blob([JSON.stringify(dsl, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `query-${Date.now()}.json`;
            a.click();
            URL.revokeObjectURL(url);
          }}
          className="px-3 py-1 border border-terminal-accent3 text-terminal-accent3 hover:bg-terminal-accent3 hover:text-black transition-colors text-xs"
        >
          [Download DSL]
        </button>
      </div>
    );
  }



  const handleFetchLogs = async () => {
    // fetchLogs already adds a message to the store, so we don't need to add another one
    await fetchLogs(dsl, 1000, 'paginated');
  };

  const handleExportCSV = async () => {
    const data = await fetchLogs(dsl, 5000, 'download');
    if (data && data.data) {
      const blob = new Blob([data.data], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `siem-export-${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleExportJSON = async () => {
    const data = await fetchLogs(dsl, 5000, 'paginated');
    if (data && data.data) {
      const blob = new Blob([JSON.stringify(data.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `siem-export-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleCopyDSL = () => {
    navigator.clipboard.writeText(JSON.stringify(dsl, null, 2));
    useStore.getState().addMessage({
      type: 'system',
      content: 'DSL copied to clipboard'
    });
  };

  const handleDownloadLogs = async () => {
    const data = await fetchLogs(dsl, 10000, 'download');
    if (data && data.data) {
      const blob = new Blob([data.data], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `logs-download-${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div className="ml-16 flex gap-2 flex-wrap">
      <button
        onClick={handleFetchLogs}
        disabled={isLoading}
        className="px-3 py-1 border border-terminal-accent2 text-terminal-accent2 hover:bg-terminal-accent2 hover:text-black transition-colors disabled:opacity-50 text-xs"
      >
        [Fetch Logs]
      </button>
      
      {hasLogsFetched && (
        <button
          onClick={handleDownloadLogs}
          disabled={isLoading}
          className="px-3 py-1 border border-terminal-accent2 text-terminal-accent2 hover:bg-terminal-accent2 hover:text-black transition-colors disabled:opacity-50 text-xs"
        >
          [Download Logs]
        </button>
      )}
      
      <button
        onClick={handleExportCSV}
        disabled={isLoading}
        className="px-3 py-1 border border-terminal-accent3 text-terminal-accent3 hover:bg-terminal-accent3 hover:text-black transition-colors disabled:opacity-50 text-xs"
      >
        [Export CSV]
      </button>
      <button
        onClick={handleExportJSON}
        disabled={isLoading}
        className="px-3 py-1 border border-terminal-accent3 text-terminal-accent3 hover:bg-terminal-accent3 hover:text-black transition-colors disabled:opacity-50 text-xs"
      >
        [Export JSON]
      </button>
      <button
        onClick={handleCopyDSL}
        className="px-3 py-1 border border-terminal-dim text-terminal-dim hover:border-terminal-text hover:text-terminal-text transition-colors text-xs"
      >
        [Copy DSL]
      </button>
    </div>
  );
}
