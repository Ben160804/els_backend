import { motion } from 'framer-motion';
import { User, Bot, Code, Table, BarChart3, Download, Copy, Check } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../store/useStore';
import toast from 'react-hot-toast';
import { BarChart3 } from 'lucide-react';
import DataTable from './DataTable';

export default function MessageBubble({ message, index }) {
  const [copied, setCopied] = useState(false);
  const [showDSL, setShowDSL] = useState(false);
  const { fetchSample } = useStore();

  const isUser = message.type === 'user';
  const isError = message.type === 'error';

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFetchData = async () => {
    if (message.dsl) {
      await fetchSample(message.dsl);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: index * 0.05 }}
      className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      {/* Avatar */}
      {!isUser && (
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
          isError 
            ? 'bg-gradient-to-br from-red-500 to-red-600' 
            : 'bg-gradient-to-br from-red-500 to-orange-500'
        }`}>
          <Bot className="w-5 h-5 text-white" />
        </div>
      )}

      {/* Message Content */}
      <div className={`max-w-3xl ${isUser ? 'ml-12' : 'mr-12'}`}>
        <motion.div
          className={`rounded-2xl p-4 ${
            isUser
              ? 'bg-gradient-to-br from-red-500 to-orange-500 text-white'
              : isError
              ? 'glass border-2 border-red-500/30'
              : 'glass'
          }`}
          whileHover={{ scale: 1.01 }}
        >
          <p className={`text-sm leading-relaxed ${
            isUser ? 'text-white' : isError ? 'text-red-400' : 'text-gray-200'
          }`}>
            {message.content}
          </p>

          {/* Estimated Count */}
          {message.estimatedCount !== null && message.estimatedCount !== undefined && (
            <div className="mt-3 pt-3 border-t border-white/10">
              <div className="flex items-center gap-2 text-sm">
                <BarChart3 className="w-4 h-4 text-green-400" />
                <span className="text-gray-300">
                  Estimated matches: 
                  <span className="font-bold text-green-400 ml-2">
                    {message.estimatedCount.toLocaleString()}
                  </span>
                </span>
              </div>
            </div>
          )}

          {/* DSL Query */}
          {message.dsl && (
            <div className="mt-4 space-y-2">
              <button
                onClick={() => setShowDSL(!showDSL)}
                className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
              >
                <Code className="w-4 h-4" />
                {showDSL ? 'Hide' : 'Show'} DSL Query
              </button>

              {showDSL && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  className="code-block relative group"
                >
                  <pre className="text-xs text-gray-300 overflow-x-auto">
                    {JSON.stringify(message.dsl, null, 2)}
                  </pre>
                  <button
                    onClick={() => handleCopy(JSON.stringify(message.dsl, null, 2))}
                    className="absolute top-2 right-2 btn-ghost p-2 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-green-400" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </motion.div>
              )}
            </div>
          )}

          {/* Actions */}
          {message.dsl && !message.builderMode && (
            <div className="mt-4 flex gap-2">
              <motion.button
                onClick={handleFetchData}
                className="btn-secondary text-sm px-4 py-2"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Table className="w-4 h-4" />
                Fetch Sample Data
              </motion.button>
            </div>
          )}

          {/* Suggestions */}
          {message.suggestions && message.suggestions.length > 0 && (
            <div className="mt-4 pt-4 border-t border-white/10">
              <p className="text-xs text-gray-400 mb-2">Suggested refinements:</p>
              <div className="flex flex-wrap gap-2">
                {message.suggestions.map((suggestion, i) => (
                  <span
                    key={i}
                    className="badge bg-white/5 hover:bg-white/10 cursor-pointer transition-colors"
                  >
                    {suggestion}
                  </span>
                ))}
              </div>
            </div>
          )}
        </motion.div>

        {/* Chart Data */}
        {message.chartData && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mt-4 p-3 border border-terminal-dim rounded bg-black"
          >
            <div className="flex items-center gap-2 mb-2">
              <BarChart3 className="w-4 h-4 text-terminal-accent2" />
              <span className="text-terminal-accent2 text-sm font-mono">Charts Generated</span>
            </div>
            <div className="text-terminal-text text-sm">
              {message.chartData.length} chart{message.chartData.length !== 1 ? 's' : ''} available
            </div>
            <div className="text-xs text-terminal-dim mt-1">
              Use dashboard panel for analysis
            </div>
          </motion.div>
        )}

        {/* Table Data */}
        {message.tableData && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mt-4"
          >
            <DataTable data={message.tableData} total={message.total} />
          </motion.div>
        )}

        {/* Multiple Tables */}
        {message.tables && message.tables.length > 0 && (
          <div className="mt-4 space-y-4">
            {message.tables.map((table, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + i * 0.1 }}
              >
                <DataTable 
                  data={table.data} 
                  title={table.title}
                  total={table.data.length}
                />
              </motion.div>
            ))}
          </div>
        )}

        {/* Timestamp */}
        <div className="mt-2 text-xs text-gray-500">
          {new Date(message.timestamp).toLocaleTimeString()}
        </div>
      </div>

      {/* User Avatar */}
      {isUser && (
        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-500 rounded-xl flex items-center justify-center flex-shrink-0">
          <User className="w-5 h-5 text-white" />
        </div>
      )}
    </motion.div>
  );
}
