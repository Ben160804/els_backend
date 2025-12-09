import { useState, useMemo } from 'react';
import { useStore } from '../store/useStore';
import ChartInsights from './ChartInsights';
import { 
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  ScatterChart, Scatter
} from 'recharts';
import { 
  Shield, TrendingUp, BarChart3, PieChart as PieIcon, Hash, 
  Globe, Users, Server, AlertTriangle, Activity, Target,
  ChevronLeft, ChevronRight, Download, RefreshCw, Maximize2,
  Eye, EyeOff, Zap, Clock, Network, Lock
} from 'lucide-react';

const COLORS = ['#1f77b4', '#ff7f0e', '#2ca02c', '#d62728', '#9467bd', '#8c564b', '#e377c2', '#7f7f7f'];
const SEVERITY_COLORS = {
  'Critical': '#d62728',
  'High': '#ff7f0e', 
  'Medium': '#ffbb33',
  'Low': '#2ca02c',
  'Info': '#1f77b4'
};

const WAZUH_GRADIENT = {
  primary: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  secondary: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  success: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  warning: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
  danger: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)'
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null;
  
  return (
    <div className="bg-gray-900 border border-blue-500/30 p-3 font-mono text-xs shadow-xl rounded-lg backdrop-blur-sm">
      <div className="text-blue-400 mb-2 font-bold">{label}</div>
      {payload.map((entry, index) => (
        <div key={index} className="flex items-center justify-between gap-4 mb-1">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
            <span className="text-gray-300">{entry.name || entry.dataKey}</span>
          </div>
          <span className="text-white font-bold">
            {typeof entry.value === 'number' ? entry.value.toLocaleString() : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
};

export default function WazuhStyleDashboard() {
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
      default: return BarChart3;
    }
  };

  const getChartGradient = (index) => {
    const gradients = [WAZUH_GRADIENT.primary, WAZUH_GRADIENT.secondary, WAZUH_GRADIENT.success, WAZUH_GRADIENT.warning, WAZUH_GRADIENT.danger];
    return gradients[index % gradients.length];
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
    a.download = `wazuh-dashboard-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!currentCharts || currentCharts.length === 0) {
    return (
      <div className="h-full flex items-center justify-center bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
        <div className="text-center">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center">
            <Shield className="w-10 h-10 text-white" />
          </div>
          <div className="text-white text-xl font-bold mb-2">Wazuh Security Dashboard</div>
          <div className="text-gray-400 text-sm">Execute security queries to generate insights</div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
      {/* Header */}
      <div className="border-b border-white/10 p-4 bg-black/20 backdrop-blur-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-bold text-white text-lg">Security Operations Center</span>
              <div className="text-blue-400 text-sm">Real-time Threat Intelligence</div>
            </div>
            <span className="text-xs text-gray-400 bg-white/10 px-2 py-1 rounded">
              {visibleCharts.length} Active Widgets
            </span>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowInsights(!showInsights)}
              className={`p-2 rounded-lg transition-all ${
                showInsights 
                  ? 'bg-blue-500 text-white shadow-lg' 
                  : 'bg-white/10 text-gray-400 hover:bg-white/20 hover:text-white'
              }`}
              title="Toggle AI Insights"
            >
              <Zap className="w-4 h-4" />
            </button>
            
            <button
              onClick={exportCharts}
              className="p-2 rounded-lg bg-white/10 text-gray-400 hover:bg-white/20 hover:text-white transition-all"
              title="Export Dashboard"
            >
              <Download className="w-4 h-4" />
            </button>
            
            <button
              onClick={() => window.location.reload()}
              className="p-2 rounded-lg bg-white/10 text-gray-400 hover:bg-white/20 hover:text-white transition-all"
              title="Refresh Dashboard"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Query Context */}
        <div className="bg-white/5 p-3 rounded-lg border border-white/10">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="w-3 h-3 text-blue-400" />
            <span className="text-blue-400 font-mono text-xs">ACTIVE QUERY</span>
          </div>
          <div className="text-white font-mono text-sm">{currentQuery}</div>
        </div>
      </div>

      {/* Dashboard Content */}
      <div className="flex-1 flex">
        {/* Charts Grid - Beautiful 5-Widget Layout */}
        <div className={`${showInsights ? 'w-2/3' : 'w-full'} p-6 transition-all duration-300`}>
          <div className="grid gap-6 h-full" style={{
            gridTemplateColumns: '1fr 1fr 1fr',
            gridTemplateRows: '1fr 1fr',
            gridTemplateAreas: `
              "widget1 widget2 widget3"
              "widget4 widget5 widget5"
            `
          }}>
            {displayCharts.map((chart, idx) => (
              <div 
                key={idx} 
                className="relative group"
                style={{ gridArea: `widget${idx + 1}` }}
              >
                <WazuhChartWidget 
                  chart={chart} 
                  index={idx}
                  gradient={getChartGradient(idx)}
                  isExpanded={expandedChart === idx}
                  onToggleExpand={() => setExpandedChart(expandedChart === idx ? null : idx)}
                />
              </div>
            ))}
          </div>
        </div>

        {/* AI Insights Panel */}
        {showInsights && (
          <div className="w-1/3 border-l border-white/10 bg-black/20 backdrop-blur-sm">
            <div className="border-b border-white/10 p-4">
              <div className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-yellow-400" />
                <span className="font-bold text-white">AI Security Insights</span>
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

function WazuhChartWidget({ chart, index, gradient, isExpanded, onToggleExpand }) {
  const ChartIcon = chart.title ? getChartIcon(chart.type) : BarChart3;

  if (chart.type === 'empty') {
    return (
      <div className="h-full rounded-xl bg-white/5 border border-white/10 flex items-center justify-center backdrop-blur-sm">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-white/10 flex items-center justify-center">
            <BarChart3 className="w-6 h-6 text-gray-400" />
          </div>
          <div className="text-gray-400 font-mono text-sm">No Data Available</div>
        </div>
      </div>
    );
  }

  if (chart.type === 'metric') {
    return (
      <div className="h-full rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm overflow-hidden group hover:border-white/20 transition-all">
        <div className="h-2 w-full" style={{ background: gradient }} />
        <div className="p-6 h-full flex flex-col justify-center">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ChartIcon className="w-5 h-5 text-blue-400" />
              <div className="text-blue-400 text-sm font-bold">{chart.title}</div>
            </div>
            <button
              onClick={onToggleExpand}
              className="p-1 text-gray-400 hover:text-white transition-colors opacity-0 group-hover:opacity-100"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
          
          <div className="text-center">
            <div className="text-white text-4xl font-bold mb-2">
              {typeof chart.value === 'number' ? chart.value.toLocaleString() : chart.value}
            </div>
            {chart.subtitle && (
              <div className="text-gray-400 text-sm">
                {chart.subtitle}
              </div>
            )}
            {chart.trend && (
              <div className={`text-sm mt-2 flex items-center justify-center gap-1 ${
                chart.trend > 0 ? 'text-green-400' : chart.trend < 0 ? 'text-red-400' : 'text-gray-400'
              }`}>
                {chart.trend > 0 ? '↗' : chart.trend < 0 ? '↘' : '→'} 
                <span>{Math.abs(chart.trend).toFixed(1)}%</span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm overflow-hidden group hover:border-white/20 transition-all">
      <div className="h-2 w-full" style={{ background: gradient }} />
      <div className="p-4 h-full flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <ChartIcon className="w-4 h-4 text-blue-400" />
            <div className="text-blue-400 text-sm font-bold">{chart.title}</div>
          </div>
          <button
            onClick={onToggleExpand}
            className="p-1 text-gray-400 hover:text-white transition-colors opacity-0 group-hover:opacity-100"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
        
        <div className="flex-1 min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            {chart.type === 'line' && (
              <LineChart data={chart.data}>
                <defs>
                  <linearGradient id={`lineGradient${index}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis 
                  dataKey="x" 
                  stroke="#9ca3af" 
                  style={{ fontSize: '10px' }}
                  tick={{ fill: '#9ca3af' }}
                />
                <YAxis 
                  stroke="#9ca3af" 
                  style={{ fontSize: '10px' }}
                  tick={{ fill: '#9ca3af' }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Line 
                  type="monotone" 
                  dataKey="y" 
                  stroke="#3b82f6" 
                  strokeWidth={3}
                  dot={{ fill: '#3b82f6', r: 4 }}
                  activeDot={{ r: 6, fill: '#60a5fa' }}
                />
              </LineChart>
            )}

            {(chart.type === 'area' || chart.type === 'stacked_area') && (
              <AreaChart data={chart.data}>
                <defs>
                  <linearGradient id={`areaGradient${index}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.1}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis 
                  dataKey="x" 
                  stroke="#9ca3af" 
                  style={{ fontSize: '10px' }}
                  tick={{ fill: '#9ca3af' }}
                />
                <YAxis 
                  stroke="#9ca3af" 
                  style={{ fontSize: '10px' }}
                  tick={{ fill: '#9ca3af' }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="y"
                  stroke="#8b5cf6"
                  fill={`url(#areaGradient${index})`}
                />
              </AreaChart>
            )}

            {(chart.type === 'bar' || chart.type === 'horizontal_bar' || chart.type === 'treemap') && (
              <BarChart data={chart.data} layout={chart.type === 'horizontal_bar' ? 'horizontal' : 'vertical'}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis 
                  type={chart.type === 'horizontal_bar' ? 'number' : 'category'}
                  dataKey={chart.type === 'horizontal_bar' ? undefined : 'x'}
                  stroke="#9ca3af" 
                  style={{ fontSize: '10px' }}
                  tick={{ fill: '#9ca3af' }}
                />
                <YAxis 
                  type={chart.type === 'horizontal_bar' ? 'category' : 'number'}
                  dataKey={chart.type === 'horizontal_bar' ? 'x' : undefined}
                  stroke="#9ca3af" 
                  style={{ fontSize: '10px' }}
                  tick={{ fill: '#9ca3af' }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="y" fill="#10b981" radius={[4, 4, 0, 0]}>
                  {chart.data.map((entry, idx) => (
                    <Cell key={`cell-${idx}`} fill={COLORS[idx % COLORS.length]} />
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
                  outerRadius={chart.type === 'donut' ? 60 : 70}
                  innerRadius={chart.type === 'donut' ? 35 : 0}
                  fill="#8884d8"
                  dataKey="y"
                >
                  {chart.data.map((entry, idx) => {
                    const color = SEVERITY_COLORS[entry.x] || COLORS[idx % COLORS.length];
                    return <Cell key={`cell-${idx}`} fill={color} />;
                  })}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function getChartIcon(type) {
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
    default: return BarChart3;
  }
}