import { useState, useMemo } from 'react';
import { 
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, Legend, ResponsiveContainer, ComposedChart, Area, AreaChart
} from 'recharts';
import { 
  GitCompare, Plus, X, TrendingUp, BarChart3, 
  Download, Settings, Maximize2, ArrowUpDown 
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

export default function ChartComparison({ availableCharts = [], onClose }) {
  const [selectedCharts, setSelectedCharts] = useState([]);
  const [comparisonMode, setComparisonMode] = useState('overlay'); // 'overlay' | 'sideBySide' | 'combined'
  const [showSettings, setShowSettings] = useState(false);

  // Combine data from selected charts for comparison
  const combinedData = useMemo(() => {
    if (selectedCharts.length === 0) return [];

    // Find all unique x-axis values
    const allXValues = new Set();
    selectedCharts.forEach(chart => {
      if (chart.data) {
        chart.data.forEach(item => allXValues.add(item.x));
      }
    });

    const sortedXValues = Array.from(allXValues).sort();

    // Create combined dataset
    return sortedXValues.map(xValue => {
      const dataPoint = { x: xValue };
      
      selectedCharts.forEach((chart, index) => {
        const chartDataPoint = chart.data?.find(item => item.x === xValue);
        dataPoint[`chart_${index}`] = chartDataPoint?.y || 0;
        dataPoint[`chart_${index}_name`] = chart.title;
      });

      return dataPoint;
    });
  }, [selectedCharts]);

  const addChart = (chart) => {
    if (selectedCharts.length < 4 && !selectedCharts.find(c => c.id === chart.id)) {
      setSelectedCharts(prev => [...prev, chart]);
    }
  };

  const removeChart = (chartId) => {
    setSelectedCharts(prev => prev.filter(c => c.id !== chartId));
  };

  const exportComparison = () => {
    const exportData = {
      timestamp: new Date().toISOString(),
      comparisonMode,
      charts: selectedCharts.map(chart => ({
        id: chart.id,
        title: chart.title,
        type: chart.type,
        data: chart.data
      })),
      combinedData
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chart-comparison-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const renderOverlayChart = () => {
    if (selectedCharts.length === 0 || !combinedData.length) return null;

    return (
      <ResponsiveContainer width="100%" height={400}>
        <LineChart data={combinedData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#333" />
          <XAxis 
            dataKey="x" 
            stroke="#666" 
            style={{ fontSize: '12px', fontFamily: 'monospace' }}
          />
          <YAxis 
            stroke="#666" 
            style={{ fontSize: '12px', fontFamily: 'monospace' }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend />
          {selectedCharts.map((chart, index) => (
            <Line
              key={chart.id}
              type="monotone"
              dataKey={`chart_${index}`}
              stroke={COLORS[index % COLORS.length]}
              strokeWidth={2}
              name={chart.title}
              dot={{ r: 3 }}
              activeDot={{ r: 5 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    );
  };

  const renderCombinedChart = () => {
    if (selectedCharts.length === 0 || !combinedData.length) return null;

    return (
      <ResponsiveContainer width="100%" height={400}>
        <ComposedChart data={combinedData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#333" />
          <XAxis 
            dataKey="x" 
            stroke="#666" 
            style={{ fontSize: '12px', fontFamily: 'monospace' }}
          />
          <YAxis 
            stroke="#666" 
            style={{ fontSize: '12px', fontFamily: 'monospace' }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend />
          {selectedCharts.map((chart, index) => {
            if (chart.type === 'bar') {
              return (
                <Bar
                  key={chart.id}
                  dataKey={`chart_${index}`}
                  fill={COLORS[index % COLORS.length]}
                  name={chart.title}
                />
              );
            } else if (chart.type === 'area') {
              return (
                <Area
                  key={chart.id}
                  type="monotone"
                  dataKey={`chart_${index}`}
                  stroke={COLORS[index % COLORS.length]}
                  fill={COLORS[index % COLORS.length]}
                  fillOpacity={0.3}
                  name={chart.title}
                />
              );
            } else {
              return (
                <Line
                  key={chart.id}
                  type="monotone"
                  dataKey={`chart_${index}`}
                  stroke={COLORS[index % COLORS.length]}
                  strokeWidth={2}
                  name={chart.title}
                />
              );
            }
          })}
        </ComposedChart>
      </ResponsiveContainer>
    );
  };

  const renderSideBySideCharts = () => {
    if (selectedCharts.length === 0) return null;

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {selectedCharts.map((chart, index) => (
          <div key={chart.id} className="border border-terminal-dim p-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-terminal-accent2 font-mono text-sm">{chart.title}</h4>
              <button
                onClick={() => removeChart(chart.id)}
                className="text-terminal-dim hover:text-red-400 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              {chart.type === 'bar' ? (
                <BarChart data={chart.data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                  <XAxis dataKey="x" stroke="#666" style={{ fontSize: '10px' }} />
                  <YAxis stroke="#666" style={{ fontSize: '10px' }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="y" fill={COLORS[index % COLORS.length]} />
                </BarChart>
              ) : (
                <LineChart data={chart.data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                  <XAxis dataKey="x" stroke="#666" style={{ fontSize: '10px' }} />
                  <YAxis stroke="#666" style={{ fontSize: '10px' }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line 
                    type="monotone" 
                    dataKey="y" 
                    stroke={COLORS[index % COLORS.length]} 
                    strokeWidth={2}
                  />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col bg-black">
      {/* Header */}
      <div className="border-b border-terminal-dim p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <GitCompare className="w-5 h-5 text-terminal-accent2" />
            <h2 className="text-terminal-text font-mono text-lg">Chart Comparison</h2>
            <span className="text-xs text-terminal-dim">({selectedCharts.length}/4)</span>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-2 text-terminal-dim hover:text-terminal-accent2 transition-colors"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              onClick={exportComparison}
              disabled={selectedCharts.length === 0}
              className="p-2 text-terminal-dim hover:text-terminal-accent2 disabled:opacity-30 transition-colors"
            >
              <Download className="w-4 h-4" />
            </button>
            {onClose && (
              <button
                onClick={onClose}
                className="p-2 text-terminal-dim hover:text-red-400 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Settings Panel */}
        {showSettings && (
          <div className="border border-terminal-dim p-3 mb-4">
            <div className="flex items-center gap-4">
              <span className="text-terminal-text font-mono text-sm">Comparison Mode:</span>
              <div className="flex gap-2">
                {[
                  { value: 'overlay', label: 'Overlay' },
                  { value: 'sideBySide', label: 'Side by Side' },
                  { value: 'combined', label: 'Combined' }
                ].map(mode => (
                  <button
                    key={mode.value}
                    onClick={() => setComparisonMode(mode.value)}
                    className={`px-3 py-1 text-xs font-mono border transition-colors ${
                      comparisonMode === mode.value
                        ? 'border-terminal-accent2 text-terminal-accent2'
                        : 'border-terminal-dim text-terminal-dim hover:text-terminal-text'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Selected Charts */}
        <div className="flex flex-wrap gap-2 mb-4">
          {selectedCharts.map((chart, index) => (
            <div
              key={chart.id}
              className="flex items-center gap-2 px-3 py-1 bg-terminal-dim/20 border border-terminal-dim rounded"
            >
              <div 
                className="w-3 h-3 rounded-full" 
                style={{ backgroundColor: COLORS[index % COLORS.length] }}
              />
              <span className="text-terminal-text font-mono text-xs">{chart.title}</span>
              <button
                onClick={() => removeChart(chart.id)}
                className="text-terminal-dim hover:text-red-400 transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>

        {/* Available Charts */}
        <div>
          <h3 className="text-terminal-accent2 font-mono text-sm mb-2">Available Charts:</h3>
          <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
            {availableCharts
              .filter(chart => !selectedCharts.find(c => c.id === chart.id))
              .map(chart => (
                <button
                  key={chart.id}
                  onClick={() => addChart(chart)}
                  disabled={selectedCharts.length >= 4}
                  className="flex items-center gap-2 px-3 py-1 border border-terminal-dim text-terminal-text hover:border-terminal-accent2 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  <Plus className="w-3 h-3" />
                  <span className="font-mono text-xs">{chart.title}</span>
                </button>
              ))}
          </div>
        </div>
      </div>

      {/* Comparison View */}
      <div className="flex-1 p-4 overflow-auto">
        {selectedCharts.length === 0 ? (
          <div className="h-full flex items-center justify-center text-terminal-dim">
            <div className="text-center">
              <GitCompare className="w-12 h-12 mx-auto mb-3" />
              <div className="font-mono text-sm mb-2">No charts selected</div>
              <div className="font-mono text-xs">Select charts above to start comparing</div>
            </div>
          </div>
        ) : (
          <div>
            {comparisonMode === 'overlay' && renderOverlayChart()}
            {comparisonMode === 'combined' && renderCombinedChart()}
            {comparisonMode === 'sideBySide' && renderSideBySideCharts()}
            
            {/* Comparison Stats */}
            {selectedCharts.length > 1 && comparisonMode !== 'sideBySide' && (
              <div className="mt-6 border-t border-terminal-dim pt-4">
                <h4 className="text-terminal-accent2 font-mono text-sm mb-3">Comparison Statistics</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {selectedCharts.map((chart, index) => {
                    const values = chart.data?.map(d => d.y) || [];
                    const total = values.reduce((sum, val) => sum + val, 0);
                    const avg = values.length > 0 ? total / values.length : 0;
                    const max = Math.max(...values);
                    
                    return (
                      <div key={chart.id} className="border border-terminal-dim p-3">
                        <div className="flex items-center gap-2 mb-2">
                          <div 
                            className="w-3 h-3 rounded-full" 
                            style={{ backgroundColor: COLORS[index % COLORS.length] }}
                          />
                          <span className="text-terminal-text font-mono text-xs">{chart.title}</span>
                        </div>
                        <div className="space-y-1 text-xs font-mono">
                          <div className="flex justify-between">
                            <span className="text-terminal-dim">Total:</span>
                            <span className="text-terminal-accent3">{total.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-terminal-dim">Avg:</span>
                            <span className="text-terminal-accent3">{avg.toFixed(1)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-terminal-dim">Max:</span>
                            <span className="text-terminal-accent3">{max.toLocaleString()}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}