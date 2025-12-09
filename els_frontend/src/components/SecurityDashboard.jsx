import { useState, useMemo } from 'react';
import { useStore } from '../store/useStore';
import ChartInsights from './ChartInsights';
import { 
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  ScatterChart, Scatter, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  TreemapChart, Treemap
} from 'recharts';
import { 
  Shield, TrendingUp, BarChart3, PieChart as PieIcon, Hash, 
  Globe, Users, Server, AlertTriangle, Activity, Target,
  ChevronLeft, ChevronRight, Download, RefreshCw, Maximize2,
  Eye, EyeOff, Filter, Settings, Zap, Layout
} from 'lucide-react';

const COLORS = ['#dc3545', '#fd7e14', '#ffc107', '#17a2b8', '#28a745', '#6f42c1', '#e83e8c', '#20c997'];
const SEVERITY_COLORS = {
  'Critical': '#dc3545',
  'High': '#fd7e14', 
  'Medium': '#ffc107',
  'Low': '#17a2b8',
  'Info': '#28a745'
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null;
  
  return (
    <div className="bg-black border border-terminal-accent2 p-3 font-mono text-xs shadow-lg rounded">
      <div className="text-terminal-accent2 mb-2 font-bold">{label}</div>
      {payload.map((entry, index) => (
        <div key={index} className="flex items-center justify-between gap-4 mb-1">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: entry.color }} />
            <span className="text-terminal-text">{entry.name || entry.dataKey}</span>
          </div>
          <span className="text-terminal-accent3 font-bold">
            {typeof entry.value === 'number' ? entry.value.toLocaleString() : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
};

export default function SecurityDashboard() {
  const { chartData, messages } = useStore();
  const [currentHistoryIndex, setCurrentHistoryIndex] = useState(0);
  const [hiddenCharts, setHiddenCharts] = useState(new Set());
  const [expandedChart, setExpandedChart] = useState(null);
  const [showInsights, setShowInsights] = useState(false);

  // Get all messages with chart data for history
  const chartHistory = messages.filter(msg => msg.chartData && msg.chartData.length > 0);
  const currentCharts = chartHistory[currentHistoryIndex]?.chartData || chartData || [];
  const currentQuery = chartHistory[currentHistoryIndex]?.content || "Current Query";

  // Filter out hidden charts and ensure we have exactly 5 charts
  const visibleCharts = currentCharts.filter((_, idx) => !hiddenCharts.has(idx));
  const displayCharts = visibleCharts.slice(0, 5);

  // Fill empty slots if we have less than 5 charts
  while (displayCharts.length < 5) {
    displayCharts.push({
      type: 'empty',
      title: 'No Data Available',
      data: []
    });
  }

  const getChartIcon = (type) => {
    switch (type) {
      case 'line': return TrendingUp;
      case 'bar': return BarChart3;
      case 'pie': return PieIcon;
      case 'donut': return PieIcon;
      case 'area': return Activity;
      case 'stacked_area': return Activity;
      case 'horizontal_bar': return BarChart3;
      case 'treemap': return Server;
      case 'scatter': return Target;
      case 'metric': return Hash;
      case 'radar': return Shield;
      default: return BarChart3;
    }
  };

  const getChartCategory = (title) => {
    const titleLower = title.toLowerCase();
    if (titleLower.includes('security') || titleLower.includes('alert') || titleLower.includes('threat')) {
      return { icon: Shield, color: 'text-red-400' };
    } else if (titleLower.includes('geo') || titleLower.includes('country') || titleLower.includes('location')) {
      return { icon: Globe, color: 'text-blue-400' };
    } else if (titleLower.includes('user') || titleLower.includes('account')) {
      return { icon: Users, color: 'text-green-400' };
    } else if (titleLower.includes('host') || titleLower.includes('agent') || titleLower.includes('system')) {
      return { icon: Server, color: 'text-purple-400' };
    } else if (titleLower.includes('time') || titleLower.includes('timeline')) {
      return { icon: Activity, color: 'text-yellow-400' };
    }
    return { icon: BarChart3, color: 'text-terminal-accent2' };
  };

  const exportCharts = () => {
    const exportData = {
      timestamp: new Date().toISOString(),
      query: currentQuery,
      charts: displayCharts.filter(c => c.type !== 'empty').map(chart => ({
        title: chart.title,
        type: chart.type,
        data: chart.data,
        value: chart.value
      }))
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `security-dashboard-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const toggleChartVisibility = (index) => {
    setHiddenCharts(prev => {
      const newSet = new Set(prev);
      if (newSet.has(index)) {
        newSet.delete(index);
      } else {
        newSet.add(index);
      }
      return newSet;
    });
  };

  if (!currentCharts || currentCharts.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-terminal-dim font-mono text-sm">
        <div className="text-center">
          <Shield className="w-12 h-12 mx-auto mb-3 text-terminal-accent2" />
          <div className="text-terminal-accent2 mb-2">[SECURITY DASHBOARD]</div>
          <div className="text-xs">Execute security queries to generate insights</div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-black">
      {/* Header */}
      <div className="border-b border-terminal-dim p-3">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-terminal-accent2" />
            <span className="font-mono text-sm text-terminal-text">Security Dashboard</span>
            <span className="text-xs text-terminal-dim">({visibleCharts.length}/{currentCharts.length})</span>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Chart visibility toggles */}
            {currentCharts.length > 4 && (
              <div className="flex items-center gap-1 mr-2">
                {currentCharts.map((chart, idx) => (
                  <button
                    key={idx}
                    onClick={() => toggleChartVisibility(idx)}
                    className={`p-1 text-xs transition-colors ${
                      hiddenCharts.has(idx) 
                        ? 'text-terminal-dim hover:text-terminal-text' 
                        : 'text-terminal-accent2'
                    }`}
                    title={`Toggle ${chart.title}`}
                  >
                    {hiddenCharts.has(idx) ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  </button>
                ))}
              </div>
            )}
            
            <button
              onClick={() => setShowInsights(!showInsights)}
              className={`p-1 transition-colors ${
                showInsights ? 'text-terminal-accent2' : 'text-terminal-dim hover:text-terminal-accent2'
              }`}
              title="Toggle Insights"
            >
              <Zap className="w-4 h-4" />
            </button>
            
            <button
              onClick={exportCharts}
              className="p-1 text-terminal-dim hover:text-terminal-accent2 transition-colors"
              title="Export Dashboard"
            >
              <Download className="w-4 h-4" />
            </button>
            
            <button
              onClick={() => window.location.reload()}
              className="p-1 text-terminal-dim hover:text-terminal-accent2 transition-colors"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            
            {/* History Navigation */}
            {chartHistory.length > 1 && (
              <>
                <div className="w-px h-4 bg-terminal-dim mx-1" />
                <button
                  onClick={() => setCurrentHistoryIndex(Math.max(0, currentHistoryIndex - 1))}
                  disabled={currentHistoryIndex === 0}
                  className="p-1 text-terminal-dim hover:text-terminal-accent2 disabled:opacity-30 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs text-terminal-dim font-mono">
                  {currentHistoryIndex + 1} / {chartHistory.length}
                </span>
                <button
                  onClick={() => setCurrentHistoryIndex(Math.min(chartHistory.length - 1, currentHistoryIndex + 1))}
                  disabled={currentHistoryIndex === chartHistory.length - 1}
                  className="p-1 text-terminal-dim hover:text-terminal-accent2 disabled:opacity-30 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Query Context */}
        <div className="bg-terminal-dim/20 p-2 rounded">
          <div className="text-terminal-accent3 font-mono text-xs mb-1">[QUERY CONTEXT]</div>
          <div className="text-terminal-text font-mono text-xs">{currentQuery}</div>
        </div>
      </div>

      {/* Dashboard Content */}
      <div className="flex-1 flex">
        {/* Charts Grid - 5 Chart Layout */}
        <div className={`${showInsights ? 'w-2/3' : 'w-full'} p-4 transition-all duration-300`}>
          <div className="grid gap-4 h-full" style={{
            gridTemplateColumns: '1fr 1fr 1fr',
            gridTemplateRows: '1fr 1fr',
            gridTemplateAreas: `
              "chart1 chart2 chart3"
              "chart4 chart5 chart5"
            `
          }}>
            {displayCharts.map((chart, idx) => (
              <div 
                key={idx} 
                className="border border-terminal-dim bg-black relative"
                style={{
                  gridArea: `chart${idx + 1}`
                }}
              >
                <ChartRenderer 
                  chart={chart} 
                  index={idx}
                  isExpanded={expandedChart === idx}
                  onToggleExpand={() => setExpandedChart(expandedChart === idx ? null : idx)}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Insights Panel */}
        {showInsights && (
          <div className="w-1/3 border-l border-terminal-dim bg-black">
            <div className="border-b border-terminal-dim p-3">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-terminal-accent2" />
                <span className="font-mono text-sm text-terminal-text">Security Insights</span>
              </div>
            </div>
            <div className="h-full overflow-y-auto">
              <ChartInsights charts={visibleCharts} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ChartRenderer({ chart, index, isExpanded, onToggleExpand }) {
  const category = chart.title ? getChartCategory(chart.title) : { icon: BarChart3, color: 'text-terminal-dim' };
  const CategoryIcon = category.icon;

  if (chart.type === 'empty') {
    return (
      <div className="h-full flex items-center justify-center text-terminal-dim">
        <div className="text-center">
          <BarChart3 className="w-8 h-8 mx-auto mb-2 opacity-30" />
          <div className="font-mono text-xs">No Data</div>
        </div>
      </div>
    );
  }

  if (chart.type === 'metric') {
    return (
      <div className="p-4 h-full flex flex-col justify-center">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <CategoryIcon className={`w-4 h-4 ${category.color}`} />
            <div className="text-terminal-accent2 text-xs font-mono">[{chart.title}]</div>
          </div>
          <button
            onClick={onToggleExpand}
            className="p-1 text-terminal-dim hover:text-terminal-accent2 transition-colors"
          >
            <Maximize2 className="w-3 h-3" />
          </button>
        </div>
        
        <div className="text-center">
          <div className="text-terminal-accent3 text-2xl font-mono font-bold">
            {typeof chart.value === 'number' ? chart.value.toLocaleString() : chart.value}
          </div>
          {chart.subtitle && (
            <div className="text-terminal-dim text-xs font-mono mt-1">
              {chart.subtitle}
            </div>
          )}
          {chart.trend && (
            <div className={`text-xs font-mono mt-1 ${
              chart.trend > 0 ? 'text-green-400' : chart.trend < 0 ? 'text-red-400' : 'text-terminal-dim'
            }`}>
              {chart.trend > 0 ? '↗' : chart.trend < 0 ? '↘' : '→'} {Math.abs(chart.trend).toFixed(1)}%
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 h-full flex flex-col">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <CategoryIcon className={`w-3 h-3 ${category.color}`} />
          <div className="text-terminal-accent2 text-xs font-mono">[{chart.title}]</div>
        </div>
        <button
          onClick={onToggleExpand}
          className="p-1 text-terminal-dim hover:text-terminal-accent2 transition-colors"
        >
          <Maximize2 className="w-3 h-3" />
        </button>
      </div>
      
      <div className="flex-1 min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          {chart.type === 'line' && (
            <LineChart data={chart.data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis 
                dataKey="x" 
                stroke="#666" 
                style={{ fontSize: '9px', fontFamily: 'monospace' }}
                tick={{ fill: '#666' }}
                angle={-45}
                textAnchor="end"
                height={40}
              />
              <YAxis 
                stroke="#666" 
                style={{ fontSize: '9px', fontFamily: 'monospace' }}
                tick={{ fill: '#666' }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Line 
                type="monotone" 
                dataKey="y" 
                stroke="#dc2626" 
                strokeWidth={2}
                dot={{ fill: '#dc2626', r: 2 }}
                activeDot={{ r: 4, fill: '#f97316' }}
              />
            </LineChart>
          )}

          {chart.type === 'bar' && (
            <BarChart data={chart.data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis 
                dataKey="x" 
                stroke="#666" 
                style={{ fontSize: '9px', fontFamily: 'monospace' }}
                tick={{ fill: '#666' }}
                angle={-45}
                textAnchor="end"
                height={40}
              />
              <YAxis 
                stroke="#666" 
                style={{ fontSize: '9px', fontFamily: 'monospace' }}
                tick={{ fill: '#666' }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="y" fill="#f97316">
                {chart.data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          )}

          {(chart.type === 'pie' || chart.type === 'donut') && (
            <PieChart>
              <Pie
                data={chart.data}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={chart.type === 'donut' ? 45 : 50}
                innerRadius={chart.type === 'donut' ? 25 : 0}
                fill="#8884d8"
                dataKey="y"
              >
                {chart.data.map((entry, index) => {
                  // Use severity colors if available
                  const color = SEVERITY_COLORS[entry.x] || COLORS[index % COLORS.length];
                  return <Cell key={`cell-${index}`} fill={color} />;
                })}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          )}

          {chart.type === 'horizontal_bar' && (
            <BarChart data={chart.data} layout="horizontal">
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis 
                type="number"
                stroke="#666" 
                style={{ fontSize: '9px', fontFamily: 'monospace' }}
                tick={{ fill: '#666' }}
              />
              <YAxis 
                type="category"
                dataKey="x" 
                stroke="#666" 
                style={{ fontSize: '8px', fontFamily: 'monospace' }}
                tick={{ fill: '#666' }}
                width={80}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="y" fill="#f97316">
                {chart.data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          )}

          {(chart.type === 'stacked_area' || chart.type === 'treemap') && (
            <BarChart data={chart.data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis 
                dataKey="x" 
                stroke="#666" 
                style={{ fontSize: '8px', fontFamily: 'monospace' }}
                tick={{ fill: '#666' }}
                angle={-45}
                textAnchor="end"
                height={50}
              />
              <YAxis 
                stroke="#666" 
                style={{ fontSize: '9px', fontFamily: 'monospace' }}
                tick={{ fill: '#666' }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="y" fill="#17a2b8">
                {chart.data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          )}

          {chart.type === 'area' && (
            <AreaChart data={chart.data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis 
                dataKey="x" 
                stroke="#666" 
                style={{ fontSize: '9px', fontFamily: 'monospace' }}
                tick={{ fill: '#666' }}
              />
              <YAxis 
                stroke="#666" 
                style={{ fontSize: '9px', fontFamily: 'monospace' }}
                tick={{ fill: '#666' }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="y"
                stroke="#17a2b8"
                fill="#17a2b8"
                fillOpacity={0.6}
              />
            </AreaChart>
          )}

          {chart.type === 'scatter' && (
            <ScatterChart data={chart.data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis 
                dataKey="x" 
                stroke="#666" 
                style={{ fontSize: '9px', fontFamily: 'monospace' }}
                tick={{ fill: '#666' }}
              />
              <YAxis 
                stroke="#666" 
                style={{ fontSize: '9px', fontFamily: 'monospace' }}
                tick={{ fill: '#666' }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Scatter dataKey="y" fill="#f97316" />
            </ScatterChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function getChartCategory(title) {
  const titleLower = title.toLowerCase();
  if (titleLower.includes('security') || titleLower.includes('alert') || titleLower.includes('threat')) {
    return { icon: Shield, color: 'text-red-400' };
  } else if (titleLower.includes('geo') || titleLower.includes('country') || titleLower.includes('location')) {
    return { icon: Globe, color: 'text-blue-400' };
  } else if (titleLower.includes('user') || titleLower.includes('account')) {
    return { icon: Users, color: 'text-green-400' };
  } else if (titleLower.includes('host') || titleLower.includes('agent') || titleLower.includes('system')) {
    return { icon: Server, color: 'text-purple-400' };
  } else if (titleLower.includes('time') || titleLower.includes('timeline')) {
    return { icon: Activity, color: 'text-yellow-400' };
  }
  return { icon: BarChart3, color: 'text-terminal-accent2' };
}