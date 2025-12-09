import { useStore } from '../store/useStore';

export default function StatusBar() {
  const { isConnected, messages, isLoading } = useStore();
  
  const totalQueries = messages.filter(m => m.type === 'user').length;
  const totalResults = messages.filter(m => m.type === 'system' && m.tableData).length;

  return (
    <div className="bg-gray-900 border-t border-green-800 px-4 py-2 text-xs text-green-600 flex items-center justify-between">
      <div className="flex items-center space-x-4">
        <span>Status: {isConnected ? 'Connected' : 'Disconnected'}</span>
        <span>Queries: {totalQueries}</span>
        <span>Results: {totalResults}</span>
      </div>
      
      <div className="flex items-center space-x-4">
        {isLoading && (
          <div className="flex items-center space-x-1">
            <div className="animate-spin w-3 h-3 border border-green-400 border-t-transparent rounded-full"></div>
            <span>Processing...</span>
          </div>
        )}
        <span>SIEM NLP Interface v1.0</span>
      </div>
    </div>
  );
}