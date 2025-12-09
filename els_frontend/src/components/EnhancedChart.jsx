import { useState, useMemo } from 'react';
import { 
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  ScatterChart, Scatter, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from 'recharts';
import { 
  TrendingUp, BarChart3, PieChart as PieIcon, Hash, Download, 
  Maximize2, Minimize2, Filter, Settings, Eye, EyeOff 
} from 'lucide-react';

const COLORS = ['#dc3545', '#fd7e14', '#ffc107', '#17a2b8', '#28a745', '#6f42c1', '#e83e8c', '#20c997'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null;
  
  return (
    <div className="bg-black border border-terminal-accent2 p-3 font-mono text-xs shadow-lg rounded">
      <div className="text-terminal-accent2 mb-2 font-bold">{label}</div>
      {payload.map((entry, index) => (
        <div key={index} className="flex items-center justify-between gap-4 mb-1">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: entry.color }} />
            <span className="text-terminal-text">{entry.name}</span>
          </div>
          <span className="text-terminal-accent3 font-bold">{entry.value}</span>
        </div>
      ))}
    </div>
  );
};

export default function EnhancedChart({ chart, onExport, className = "" }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [chartSettings, setChartSettings] = useState({
    showGrid: true,
    showLegend: true,
    showTooltip: true,
    animationDuration: 300
  });

  const chartStats = useMemo(() => {
    if (!chart.data || chart.type === 'metric') return null;
    
    const values = chart.data.map(d => d.y || d.value || 0);
    return {
      total: values.reduce((sum, val) => sum + val, 0),
      average: values.length > 0 ? values.reduce((sum, val) => sum + val, 0) / values.length : 0,
      max: Math.max(...values),
      min: Math.min(...values),
      count: values.length
    };
  }, [chart.data, chart.type]);

  const getChartIcon = () => {
    switch (chart.type) {
      case 'line': return TrendingUp;
      case 'bar': return BarChart3;
      case 'pie': return PieIcon;
      case 'area': return TrendingUp;
      case 'scatter': return TrendingUp;
      case 'radar': return TrendingUp;
      case 'metric': return Hash;
      default: return BarChart3;
    }
  };

  const ChartIcon = getChartIcon();

  const exportChart = () => {
    const exportData = {
      title: chart.title,
      type: chart.type,
      data: chart.data,
      value: chart.value,
      timestamp: new Date().toISOString(),
      stats: chartStats
    };
    
    if (onExport) {
      onExport(exportData);
    } else {
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `chart-${chart.title.replace(/\s+/g, '-').toLowerCase()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  if (chart.type === 'metric') {
    return (
      <div className={`p-4 h-full flex flex-col justify-center bg-black border border-terminal-dim ${className}`}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <ChartIcon className="w-4 h-4 text-terminal-accent2" />
            <div className="text-terminal-accent2 text-xs font-mono">[{chart.title}]</div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={exportChart}
              className="p-1 text-terminal-dim hover:text-terminal-accent2 transition-colors"
              title="Export Chart"
            >
              <Download className="w-3 h-3" />
            </button>
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1 text-terminal-dim hover:text-terminal-accent2 transition-colors"
            >
              {isExpanded ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
            </button>
          </div>
        </div>
        
        <div className="text-terminal-accent3 text-3xl font-mono font-bold text-center">
          {typeof chart.value === 'number' ? chart.value.toLocaleString() : chart.value}
        </div>
        
        {chart.subtitle && (
          <div className="text-terminal-dim text-xs font-mono text-center mt-2">
            {chart.subtitle}
          </div>
        )}
        
        {chart.trend && (
          <div className={`text-xs font-mono text-center mt-1 ${
            chart.trend > 0 ? 'text-green-400' : chart.trend < 0 ? 'text-red-400' : 'text-terminal-dim'
          }`}>
            {chart.trend > 0 ? '↗' : chart.trend < 0 ? '↘' : '→'} {Math.abs(chart.trend)}%
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`p-4 h-full flex flex-col bg-black border border-terminal-dim ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <ChartIcon className="w-4 h-4 text-terminal-accent2" />
          <div className="text-terminal-accent2 text-xs font-mono">[{chart.title}]</div>
          {chartStats && (
            <div className="text-terminal-dim text-xs font-mono">
              ({chartStats.count} pts)
            </div>
          )}
        </div>
        
        <div className="flex items-center gap-1">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="p-1 text-terminal-dim hover:text-terminal-accent2 transition-colors"
            title="Chart Settings"
          >
            <Settings className="w-3 h-3" />
          </button>
          <button
            onClick={exportChart}
            className="p-1 text-terminal-dim hover:text-terminal-accent2 transition-colors"
            title="Export Chart"
          >
            <Download className="w-3 h-3" />
          </button>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 text-terminal-dim hover:text-terminal-accent2 transition-colors"
          >
            {isExpanded ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {/* Settings Panel */}
      {showSettings && (
        <div className="border border-terminal-dim p-2 mb-3 text-xs font-mono">
          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center gap-1">
              <input
                type="checkbox"
                checked={chartSettings.showGrid}
                onChange={(e) => setChartSettings(prev => ({ ...prev, showGrid: e.target.checked }))}
                className="w-3 h-3"
              />
              Grid
            </label>
            <label className="flex items-center gap-1">
              <input
                type="checkbox"
                checked={chartSettings.showLegend}
                onChange={(e) => setChartSettings(prev => ({ ...prev, showLegend: e.target.checked }))}
                className="w-3 h-3"
              />
              Legend
            </label>
          </div>
        </div>
      )}

      {/* Chart */}
      <div className="flex-1 min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          {chart.type === 'line' && (
            <LineChart data={chart.data}>
              {chartSettings.showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#333" />}
              <XAxis 
                dataKey="x" 
                stroke="#666" 
                style={{ fontSize: '10px', fontFamily: 'monospace' }}
                tick={{ fill: '#666' }}
              />
              <YAxis 
                stroke="#666" 
                style={{ fontSize: '10px', fontFamily: 'monospace' }}
                tick={{ fill: '#666' }}
              />
              {chartSettings.showTooltip && <Tooltip content={<CustomTooltip />} />}
              {chartSettings.showLegend && <Legend />}
              <Line 
                type="monotone" 
                dataKey="y" 
                stroke="#dc2626" 
                strokeWidth={2}
                dot={{ fill: '#dc2626', r: 3 }}
                activeDot={{ r: 5, fill: '#f97316' }}
                animationDuration={chartSettings.animationDuration}
              />
            </LineChart>
          )}

          {chart.type === 'bar' && (
            <BarChart data={chart.data}>
              {chartSettings.showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#333" />}
              <XAxis 
                dataKey="x" 
                stroke="#666" 
                style={{ fontSize: '10px', fontFamily: 'monospace' }}
                tick={{ fill: '#666' }}
                angle={-45}
                textAnchor="end"
                height={60}
              />
              <YAxis 
                stroke="#666" 
                style={{ fontSize: '10px', fontFamily: 'monospace' }}
                tick={{ fill: '#666' }}
              />
              {chartSettings.showTooltip && <Tooltip content={<CustomTooltip />} />}
              {chartSettings.showLegend && <Legend />}
              <Bar dataKey="y" fill="#f97316" animationDuration={chartSettings.animationDuration}>
                {chart.data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          )}

          {chart.type === 'area' && (
            <AreaChart data={chart.data}>
              {chartSettings.showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#333" />}
              <XAxis 
                dataKey="x" 
                stroke="#666" 
                style={{ fontSize: '10px', fontFamily: 'monospace' }}
                tick={{ fill: '#666' }}
              />
              <YAxis 
                stroke="#666" 
                style={{ fontSize: '10px', fontFamily: 'monospace' }}
                tick={{ fill: '#666' }}
              />
              {chartSettings.showTooltip && <Tooltip content={<CustomTooltip />} />}
              {chartSettings.showLegend && <Legend />}
              <Area
                type="monotone"
                dataKey="y"
                stroke="#17a2b8"
                fill="#17a2b8"
                fillOpacity={0.7}
                animationDuration={chartSettings.animationDuration}
              />
            </AreaChart>
          )}

          {chart.type === 'pie' && (
            <PieChart>
              <Pie
                data={chart.data}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, value, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={60}
                fill="#8884d8"
                dataKey="y"
                animationDuration={chartSettings.animationDuration}
              >
                {chart.data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              {chartSettings.showTooltip && <Tooltip content={<CustomTooltip />} />}
              {chartSettings.showLegend && <Legend />}
            </PieChart>
          )}

          {chart.type === 'scatter' && (
            <ScatterChart data={chart.data}>
              {chartSettings.showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#333" />}
              <XAxis 
                dataKey="x" 
                stroke="#666" 
                style={{ fontSize: '10px', fontFamily: 'monospace' }}
                tick={{ fill: '#666' }}
              />
              <YAxis 
                stroke="#666" 
                style={{ fontSize: '10px', fontFamily: 'monospace' }}
                tick={{ fill: '#666' }}
              />
              {chartSettings.showTooltip && <Tooltip content={<CustomTooltip />} />}
              {chartSettings.showLegend && <Legend />}
              <Scatter 
                dataKey="y" 
                fill="#f97316"
                animationDuration={chartSettings.animationDuration}
              />
            </ScatterChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* Stats Footer */}
      {chartStats && (
        <div className="border-t border-terminal-dim pt-2 mt-2">
          <div className="grid grid-cols-4 gap-2 text-xs font-mono">
            <div className="text-center">
              <div className="text-terminal-dim">Total</div>
              <div className="text-terminal-accent3">{chartStats.total.toLocaleString()}</div>
            </div>
            <div className="text-center">
              <div className="text-terminal-dim">Avg</div>
              <div className="text-terminal-accent3">{chartStats.average.toFixed(1)}</div>
            </div>
            <div className="text-center">
              <div className="text-terminal-dim">Max</div>
              <div className="text-terminal-accent3">{chartStats.max.toLocaleString()}</div>
            </div>
            <div className="text-center">
              <div className="text-terminal-dim">Min</div>
              <div className="text-terminal-accent3">{chartStats.min.toLocaleString()}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}