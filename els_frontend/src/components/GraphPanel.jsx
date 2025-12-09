import React, { useState, useMemo, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { 
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { 
  BarChart3, TrendingUp, Clock, Users, Shield, Activity, ChevronLeft, ChevronRight
} from 'lucide-react';

const TERMINAL_COLORS = [
  '#dc2626', '#f97316', '#facc15', '#666666', '#ffffff', 
  '#dc3545', '#fd7e14', '#ffc107', '#17a2b8', '#28a745'
];

const TERMINAL_GRADIENTS = [
  { start: '#dc2626', end: '#7f1d1d' }, // red gradient
  { start: '#f97316', end: '#9a3412' }, // orange gradient  
  { start: '#facc15', end: '#a16207' }, // yellow gradient
  { start: '#666666', end: '#374151' }, // gray gradient
  { start: '#dc3545', end: '#991b1b' }  // critical gradient
];

// Auto-generate charts from log data - Only 3 specific charts (MEMOIZED)
const generateChartsFromLogs = (logs, userPrompt) => {
  // OPTIMIZED: Fast chart generation for any number of logs
  if (!logs || logs.length === 0) {
    return [];
  }
  
  const charts = [];
  const sampleLog = logs[0];
  const fields = Object.keys(sampleLog);
  
  // 1. Events Over Time (Timeline Chart)
  const timeField = fields.find(f => 
    f.includes('time') || f.includes('date') || f === '@timestamp' || f === 'timestamp'
  );
  
  if (timeField && logs.length > 1) {
    // OPTIMIZED: Fast time aggregation using Map
    let minTime = Infinity;
    let maxTime = -Infinity;
    const timeData = new Map();
    
    // Single pass through logs
    for (const log of logs) {
      const timestamp = new Date(log[timeField]).getTime();
      if (timestamp < minTime) minTime = timestamp;
      if (timestamp > maxTime) maxTime = timestamp;
    }
    
    const timeSpanDays = (maxTime - minTime) / (1000 * 60 * 60 * 24);
    const spansMultipleDays = timeSpanDays > 1;
    
    // Aggregate counts
    for (const log of logs) {
      const date = new Date(log[timeField]);
      
      let timeLabel;
      if (spansMultipleDays) {
        timeLabel = date.toLocaleString('en-US', { 
          month: 'short',
          day: 'numeric',
          hour: '2-digit', 
          minute: '2-digit'
        });
      } else {
        timeLabel = date.toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit' 
        });
      }
      
      timeData.set(timeLabel, (timeData.get(timeLabel) || 0) + 1);
    }
    
    // OPTIMIZED: Convert to array and sort (Map preserves insertion order)
    const sortedData = Array.from(timeData.entries())
      .map(([time, count]) => ({ x: time, y: count, time }))
      .sort((a, b) => {
        // Simple string comparison works for formatted dates
        return a.time.localeCompare(b.time);
      });
    
    // Limit data points for performance (max 50 points)
    const limitedData = sortedData.length > 50 
      ? sortedData.filter((_, i) => i % Math.ceil(sortedData.length / 50) === 0)
      : sortedData;
    
    charts.push({
      id: `events-over-time-${Date.now()}`,
      type: 'area',
      title: 'Events Over Time',
      data: limitedData,
      gradient: TERMINAL_GRADIENTS[0]
    });
  }
  
  // 2. Top Items (Rules, Descriptions, or IPs) - Prioritize rule data
  const barField = fields.find(f => 
    f === 'rule.description' || f === 'rule.id' || // Check rules first
    f.includes('ip') || f.includes('addr') || f === 'source_ip' || f === 'src_ip'
  );
  
  console.log('📊 Bar chart field selected:', barField);
  
  if (barField) {
    // OPTIMIZED: Use Map for faster aggregation
    const barData = new Map();
    
    for (const log of logs) {
      let value = log[barField];
      if (value && value !== '-' && value !== 'unknown' && value !== '') {
        if (typeof value === 'string' && value.length > 30) {
          value = value.substring(0, 30) + '...';
        }
        barData.set(value, (barData.get(value) || 0) + 1);
      }
    }
    
    const topItems = Array.from(barData.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([item, count], index) => ({ 
        x: `#${index + 1}`, // Short label for X-axis
        y: count,
        fullLabel: item // Store full label for tooltip
      }));
    
    if (topItems.length > 0) {
      // Determine title based on field
      let chartTitle = 'Top Items';
      if (barField === 'rule.description') {
        chartTitle = 'Top Rule Types';
      } else if (barField === 'rule.id' || barField.includes('rule')) {
        chartTitle = 'Top Rules';
      } else if (barField.includes('ip') || barField.includes('addr')) {
        chartTitle = 'Top Source IPs';
      }
      
      console.log('📊 Bar chart title:', chartTitle);
      
      charts.push({
        id: `top-items-${Date.now()}`,
        type: 'bar',
        title: chartTitle,
        data: topItems,
        gradient: TERMINAL_GRADIENTS[1]
      });
    }
  }
  
  // 3. Event Distribution - Prioritize rule.level for severity
  const statusField = fields.find(f => 
    f === 'rule.level' || // Highest priority - shows severity
    f.includes('level') || 
    f.includes('severity') || 
    f.includes('status') ||
    f.includes('category') || 
    f.includes('type') ||
    f === 'rule.description'
    // Note: agent.name removed - not useful for distribution
  );
  

  
  if (statusField) {
    // OPTIMIZED: Use Map for faster aggregation
    const statusData = new Map();
    
    for (const log of logs) {
      let status = log[statusField];
      
      if (status && status !== '-' && status !== 'unknown' && status !== '') {
        if (typeof status === 'string' && status.length > 20) {
          status = status.substring(0, 20) + '...';
        }
        statusData.set(status, (statusData.get(status) || 0) + 1);
      }
    }
    
    const pieData = Array.from(statusData.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6) // Limit to 6 slices for better readability
      .map(([status, count]) => ({ x: status, y: count }));
    
    if (pieData.length >= 1) { // Allow single slice pie charts
      charts.push({
        id: `severity-levels-${Date.now()}`,
        type: 'pie',
        title: 'Severity Levels',
        data: pieData,
        gradient: TERMINAL_GRADIENTS[2]
      });
    }
  }
  
  // Add user prompt info to all charts
  return charts.map(chart => ({
    ...chart,
    userPrompt: userPrompt,
    timestamp: new Date().toISOString()
  }));
};

const BeautifulChart = React.memo(({ chart, isActive, onClick }) => {
  const getGradientId = (chart) => `gradient-${chart.id}`;
  
  // OPTIMIZATION: Only render chart if it's active (visible)
  if (!isActive) {
    return (
      <div 
        onClick={onClick}
        className="h-full flex items-center justify-center text-terminal-dim text-sm font-mono cursor-pointer hover:bg-terminal-dim hover:bg-opacity-5"
      >
        Click to load chart...
      </div>
    );
  }
  
  const renderChart = () => {
    const gradientId = getGradientId(chart);
    
    if (chart.type === 'area') {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chart.data}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={chart.gradient?.start || TERMINAL_COLORS[0]} stopOpacity={0.8}/>
                <stop offset="95%" stopColor={chart.gradient?.end || TERMINAL_COLORS[1]} stopOpacity={0.1}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#666666" opacity={0.3} />
            <XAxis 
              dataKey="x" 
              stroke="#666666" 
              style={{ fontSize: '11px', fontFamily: 'monospace' }}
              tick={{ fill: '#666666' }}
            />
            <YAxis 
              stroke="#666666" 
              style={{ fontSize: '11px', fontFamily: 'monospace' }}
              tick={{ fill: '#666666' }}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: '#000000', 
                border: '1px solid #666666',
                borderRadius: '4px',
                fontFamily: 'monospace',
                fontSize: '12px',
                color: '#ffffff'
              }}
            />
            <Area
              type="monotone"
              dataKey="y"
              stroke={chart.gradient?.start || TERMINAL_COLORS[0]}
              fillOpacity={1}
              fill={`url(#${gradientId})`}
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      );
    }
    
    if (chart.type === 'bar') {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chart.data}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={chart.gradient?.start || TERMINAL_COLORS[0]} stopOpacity={0.9}/>
                <stop offset="95%" stopColor={chart.gradient?.end || TERMINAL_COLORS[1]} stopOpacity={0.6}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#666666" opacity={0.3} />
            <XAxis 
              dataKey="x" 
              stroke="#666666" 
              style={{ fontSize: '11px', fontFamily: 'monospace' }}
              tick={{ fill: '#666666' }}
              height={40}
            />
            <YAxis 
              stroke="#666666" 
              style={{ fontSize: '11px', fontFamily: 'monospace' }}
              tick={{ fill: '#666666' }}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: '#1a1a1a', 
                border: '1px solid #f97316',
                borderRadius: '4px',
                fontFamily: 'monospace',
                fontSize: '11px',
                color: '#ffffff',
                maxWidth: '300px'
              }}
              itemStyle={{
                color: '#ffffff'
              }}
              formatter={(value, name, props) => {
                const fullLabel = props.payload.fullLabel || props.payload.x;
                return [value, fullLabel];
              }}
              labelFormatter={(label) => `Item: ${label}`}
            />
            <Bar dataKey="y" fill={`url(#${gradientId})`} radius={[2, 2, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      );
    }
    
    if (chart.type === 'pie') {
      // Ensure data is properly formatted and handle edge cases
      const pieData = chart.data?.filter(item => item && item.y > 0) || [];
      
      if (pieData.length === 0) {
        return (
          <div className="h-full flex items-center justify-center text-terminal-dim">
            <div className="text-center font-mono text-sm">No data available</div>
          </div>
        );
      }
      
      // Sort by value
      const sortedData = pieData.sort((a, b) => b.y - a.y);
      const total = sortedData.reduce((sum, item) => sum + item.y, 0);
      
      // Group small slices (< 2% of total) into "Others"
      const threshold = total * 0.02; // 2% threshold
      const significantData = [];
      let othersCount = 0;
      
      sortedData.forEach(item => {
        if (item.y >= threshold && significantData.length < 7) {
          significantData.push(item);
        } else {
          othersCount += item.y;
        }
      });
      
      // Add "Others" category if there are small slices
      if (othersCount > 0) {
        significantData.push({ x: 'Others', y: othersCount });
      }
      
      const limitedData = significantData;
      
      return (
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={limitedData}
              cx="50%"
              cy="50%"
              innerRadius={45}
              outerRadius={95}
              paddingAngle={2}
              dataKey="y"
              nameKey="x"
              label={false} // Remove labels to avoid overlap
              labelLine={false}
            >
              {limitedData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={TERMINAL_COLORS[index % TERMINAL_COLORS.length]}
                  stroke="#000000"
                  strokeWidth={2}
                />
              ))}
            </Pie>
            <Tooltip 
              contentStyle={{ 
                backgroundColor: '#1a1a1a', 
                border: '1px solid #f97316',
                borderRadius: '4px',
                fontFamily: 'monospace',
                fontSize: '12px',
                color: '#ffffff'
              }}
              itemStyle={{
                color: '#ffffff'
              }}
              formatter={(value, name) => {
                const percentage = ((value / total) * 100).toFixed(1);
                return [`${value} events (${percentage}%)`, `Level ${name}`];
              }}
            />
            <Legend 
              verticalAlign="bottom" 
              height={40}
              wrapperStyle={{ 
                fontSize: '11px', 
                fontFamily: 'monospace',
                color: '#ffffff'
              }}
              formatter={(value) => `Level ${value}`}
            />
          </PieChart>
        </ResponsiveContainer>
      );
    }
    
    return null;
  };

  return (
    <div 
      className="border border-terminal-dim bg-black transition-all duration-300"
      onClick={onClick}
    >
      <div className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-3 h-3 rounded-full bg-terminal-dim" />
          <span className="text-terminal-text font-mono text-sm font-bold">{chart.title}</span>
        </div>
        
        <div className="h-64">
          {renderChart()}
        </div>
      </div>
    </div>
  );
});

export default function GraphPanel() {
  const { messages } = useStore();
  const [currentChartIndex, setCurrentChartIndex] = useState(0);
  const [cachedResults, setCachedResults] = useState([]);
  const [lastProcessedCount, setLastProcessedCount] = useState(0);

  // Only process NEW messages with tableData (OPTIMIZED - no recalculation)
  useEffect(() => {
    const messagesWithData = messages.filter(msg => msg.tableData && msg.tableData.length > 0);
    
    // Only process if we have NEW data
    if (messagesWithData.length > lastProcessedCount) {
      const newMessages = messagesWithData.slice(lastProcessedCount);
      const newResults = [];
      
      newMessages.forEach((msg) => {
        const msgIdx = messages.indexOf(msg);
        
        // Find the original user prompt
        let userPrompt = 'Unknown Query';
        for (let i = msgIdx - 1; i >= 0; i--) {
          if (messages[i].type === 'user') {
            userPrompt = messages[i].content;
            break;
          }
        }
        
        const charts = generateChartsFromLogs(msg.tableData, userPrompt);
        if (charts.length > 0) {
          newResults.push({
            id: `logs-${msgIdx}-${Date.now()}`,
            userPrompt: userPrompt,
            timestamp: msg.timestamp,
            charts: charts,
            logCount: msg.tableData.length
          });
        }
      });
      
      // Add new results to cache (newest first)
      if (newResults.length > 0) {
        setCachedResults(prev => [...newResults.reverse(), ...prev]);
        setCurrentChartIndex(0); // Show newest
      }
      
      setLastProcessedCount(messagesWithData.length);
    }
  }, [messages]); // Run on message changes, but only process NEW data

  const currentResult = cachedResults[currentChartIndex];
  const hasMultipleResults = cachedResults.length > 1;

  if (cachedResults.length === 0) {
    return (
      <div className="h-full flex items-center justify-center bg-black">
        <div className="text-center p-8 border border-terminal-dim">
          <Activity className="w-16 h-16 mx-auto mb-4 text-terminal-accent2" />
          <div className="text-terminal-accent2 mb-2 font-mono text-lg">[NO CHARTS AVAILABLE]</div>
          <div className="text-sm font-mono text-terminal-dim max-w-md">
            Execute a query and click "Fetch Logs" to generate charts
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-black">
      {/* Header with Query Switcher */}
      <div className="border-b border-terminal-dim p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-terminal-accent2" />
            <span className="font-mono text-lg text-terminal-text">Analytics Dashboard</span>
          </div>
          
          {hasMultipleResults && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentChartIndex(Math.max(0, currentChartIndex - 1))}
                disabled={currentChartIndex === 0}
                className="p-1 text-terminal-dim hover:text-terminal-accent2 disabled:opacity-30"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              
              <span className="text-xs text-terminal-dim font-mono">
                {currentChartIndex + 1} / {cachedResults.length}
              </span>
              
              <button
                onClick={() => setCurrentChartIndex(Math.min(cachedResults.length - 1, currentChartIndex + 1))}
                disabled={currentChartIndex === cachedResults.length - 1}
                className="p-1 text-terminal-dim hover:text-terminal-accent2 disabled:opacity-30"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
        
        {/* Current Query Info */}
        {currentResult && (
          <div className="bg-terminal-dim/10 border border-terminal-dim p-3 rounded">
            <div className="text-terminal-accent2 font-mono text-sm mb-1">
              Prompt: {currentResult.userPrompt}
            </div>
            <div className="flex items-center gap-4 text-xs text-terminal-dim font-mono">
              <div className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {new Date(currentResult.timestamp).toLocaleString()}
              </div>
              {currentResult.logCount > 0 && (
                <div className="flex items-center gap-1">
                  <Shield className="w-3 h-3" />
                  {currentResult.logCount} logs analyzed
                </div>
              )}
              <div className="flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                {currentResult.charts.length} visualizations
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Charts - Vertical Stack */}
      {currentResult && (
        <div className="flex-1 overflow-y-auto overflow-x-hidden">
          <div className="p-4 space-y-6">
            {currentResult.charts.map((chart, index) => (
              <BeautifulChart
                key={chart.id}
                chart={chart}
                isActive={true}
                onClick={() => {}}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}