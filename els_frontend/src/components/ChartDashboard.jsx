import { useState, useMemo } from 'react';
import { useStore } from '../store/useStore';
import { 
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { 
  BarChart3, TrendingUp, PieChart as PieIcon, Hash, X, Download
} from 'lucide-react';

const COLORS = ['#dc3545', '#fd7e14', '#ffc107', '#17a2b8', '#28a745', '#6f42c1'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null;
  
  return (
    <div className="bg-black border border-terminal-accent2 p-2 font-mono text-xs">
      <div className="text-terminal-accent2 mb-1">{label}</div>
      {payload.map((entry, index) => (
        <div key={index} className="text-terminal-text">
          {entry.name}: {entry.value}
        </div>
      ))}
    </div>
  );
};

function SimpleChart({ chart, onRemove }) {
  const getIcon = () => {
    switch (chart.type) {
      case 'line': return TrendingUp;
      case 'bar': return BarChart3;
      case 'pie': return PieIcon;
      case 'metric': return Hash;
      default: return BarChart3;
    }
  };

  const Icon = getIcon();

  if (chart.type === 'metric') {
    return (
      <div className="border border-terminal-dim bg-black p-4 h-64">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Icon className="w-4 h-4 text-terminal-accent2" />
            <span className="text-terminal-text font-mono text-sm">{chart.title}</span>
          </div>
          {onRemove && (
            <button onClick={onRemove} className="text-terminal-dim hover:text-red-400">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex items-center justify-center h-40">
          <div className="text-center">
            <div className="text-4xl font-mono text-terminal-accent3 mb-2">
              {typeof chart.value === 'number' ? chart.value.toLocaleString() : chart.value}
            </div>
            {chart.subtitle && (
              <div className="text-xs text-terminal-dim font-mono">{chart.subtitle}</div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="border border-terminal-dim bg-black p-4 h-64">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Icon className="w-4 h-4 text-terminal-accent2" />
          <span className="text-terminal-text font-mono text-sm">{chart.title}</span>
        </div>
        {onRemove && (
          <button onClick={onRemove} className="text-terminal-dim hover:text-red-400">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          {chart.type === 'line' && (
            <LineChart data={chart.data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis dataKey="x" stroke="#666" style={{ fontSize: '10px' }} />
              <YAxis stroke="#666" style={{ fontSize: '10px' }} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="y" stroke="#dc2626" strokeWidth={2} />
            </LineChart>
          )}

          {chart.type === 'bar' && (
            <BarChart data={chart.data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis dataKey="x" stroke="#666" style={{ fontSize: '10px' }} />
              <YAxis stroke="#666" style={{ fontSize: '10px' }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="y" fill="#f97316">
                {chart.data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          )}

          {chart.type === 'area' && (
            <AreaChart data={chart.data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis dataKey="x" stroke="#666" style={{ fontSize: '10px' }} />
              <YAxis stroke="#666" style={{ fontSize: '10px' }} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="y" stroke="#17a2b8" fill="#17a2b8" fillOpacity={0.7} />
            </AreaChart>
          )}

          {chart.type === 'pie' && (
            <PieChart>
              <Pie
                data={chart.data}
                cx="50%"
                cy="50%"
                outerRadius={60}
                fill="#8884d8"
                dataKey="y"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              >
                {chart.data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default function ChartDashboard() {
  const { chartData, messages } = useStore();
  const [removedCharts, setRemovedCharts] = useState(new Set());

  // Get all charts from current data and message history
  const allCharts = useMemo(() => {
    const charts = [];
    
    // Add current chart data
    if (chartData && chartData.length > 0) {
      chartData.forEach((chart, idx) => {
        const chartId = `current-${idx}`;
        if (!removedCharts.has(chartId)) {
          charts.push({
            ...chart,
            id: chartId,
            timestamp: new Date().toISOString(),
            query: 'Current Query'
          });
        }
      });
    }

    // Add charts from message history
    messages.forEach((msg, msgIdx) => {
      if (msg.chartData && msg.chartData.length > 0) {
        msg.chartData.forEach((chart, chartIdx) => {
          const chartId = `msg-${msgIdx}-${chartIdx}`;
          if (!removedCharts.has(chartId)) {
            charts.push({
              ...chart,
              id: chartId,
              timestamp: msg.timestamp || new Date().toISOString(),
              query: msg.content || 'Unknown Query'
            });
          }
        });
      }
    });

    return charts;
  }, [chartData, messages, removedCharts]);

  const removeChart = (chartId) => {
    setRemovedCharts(prev => new Set([...prev, chartId]));
  };

  const exportAllCharts = () => {
    const exportData = {
      timestamp: new Date().toISOString(),
      totalCharts: allCharts.length,
      charts: allCharts
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `charts-export-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (allCharts.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-terminal-dim">
        <div className="text-center">
          <BarChart3 className="w-12 h-12 mx-auto mb-3 text-terminal-accent2" />
          <div className="text-terminal-accent2 mb-2 font-mono">No Charts Available</div>
          <div className="text-xs font-mono">Execute queries to generate charts</div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="border-b border-terminal-dim p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-terminal-accent2" />
            <span className="font-mono text-sm text-terminal-text">Charts</span>
            <span className="text-xs text-terminal-dim">({allCharts.length})</span>
          </div>
          
          <button
            onClick={exportAllCharts}
            className="flex items-center gap-1 px-2 py-1 text-xs font-mono border border-terminal-dim text-terminal-dim hover:text-terminal-accent2 hover:border-terminal-accent2 transition-colors"
          >
            <Download className="w-3 h-3" />
            Export
          </button>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="flex-1 overflow-auto p-4">
        <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
          {allCharts.map((chart) => (
            <div key={chart.id}>
              <SimpleChart 
                chart={chart} 
                onRemove={() => removeChart(chart.id)}
              />
              <div className="text-xs text-terminal-dim font-mono mt-1 px-1 truncate">
                Query: {chart.query}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}