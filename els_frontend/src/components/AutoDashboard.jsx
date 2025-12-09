import { useState, useMemo } from 'react';
import { useStore } from '../store/useStore';
import { 
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { 
  AlertTriangle, Network, XCircle, Shield, Clock, Users, 
  Server, Activity, TrendingUp, Eye, Download, RefreshCw
} from 'lucide-react';

const COLORS = {
  success: '#10b981',
  failure: '#ef4444', 
  unknown: '#6b7280',
  critical: '#dc2626',
  high: '#f97316',
  medium: '#facc15',
  low: '#3b82f6',
  info: '#6b7280'
};

const SEVERITY_COLORS = ['#dc2626', '#f97316', '#facc15', '#3b82f6', '#6b7280'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null;
  
  return (
    <div className="bg-black border border-gray-600 p-3 font-mono text-xs shadow-lg rounded">
      <div className="text-white mb-2 font-bold">{label}</div>
      {payload.map((entry, index) => (
        <div key={index} className="flex items-center justify-between gap-4 mb-1">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: entry.color }} />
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

export default function AutoDashboard() {
  const { currentResults, messages } = useStore();
  const [showRawData, setShowRawData] = useState(false);

  // Get the most recent results from messages if currentResults is empty
  const logData = useMemo(() => {
    if (currentResults && currentResults.length > 0) {
      return currentResults;
    }
    
    // Look for table data in recent messages
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].tableData && messages[i].tableData.length > 0) {
        return messages[i].tableData;
      }
    }
    
    return [];
  }, [currentResults, messages]);

  // Auto-detect available fields and generate metrics
  const dashboardData = useMemo(() => {
    if (!logData || logData.length === 0) return null;

    console.log('🔍 Auto-analyzing log data:', logData.length, 'records');
    console.log('📊 Sample log:', logData[0]);

    const data = {
      totalEvents: logData.length,
      uniqueIPs: 0,
      failedActions: 0,
      criticalAlerts: 0,
      timelineData: [],
      outcomeData: [],
      topIPs: [],
      severityData: [],
      topRules: [],
      recentEvents: [],
      topUsers: []
    };

    // Analyze fields available in the data
    const sampleLog = logData[0] || {};
    const availableFields = Object.keys(sampleLog);
    console.log('📋 Available fields:', availableFields);

    // Count unique IPs
    const ipFields = ['source.ip', 'src_ip', 'source_ip', 'client_ip', 'remote_addr'];
    const ipField = ipFields.find(field => availableFields.includes(field));
    if (ipField) {
      const uniqueIPSet = new Set(logData.map(log => log[ipField]).filter(Boolean));
      data.uniqueIPs = uniqueIPSet.size;
      
      // Top IPs
      const ipCounts = {};
      logData.forEach(log => {
        const ip = log[ipField];
        if (ip) ipCounts[ip] = (ipCounts[ip] || 0) + 1;
      });
      data.topIPs = Object.entries(ipCounts)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 10)
        .map(([ip, count]) => ({ x: ip, y: count }));
    }

    // Count failed actions
    const outcomeFields = ['event.outcome', 'outcome', 'result', 'status', 'action_result'];
    const outcomeField = outcomeFields.find(field => availableFields.includes(field));
    if (outcomeField) {
      const outcomeCounts = {};
      logData.forEach(log => {
        const outcome = log[outcomeField];
        if (outcome) {
          const normalizedOutcome = outcome.toLowerCase();
          if (normalizedOutcome.includes('fail') || normalizedOutcome.includes('error') || normalizedOutcome.includes('deny')) {
            data.failedActions++;
            outcomeCounts['failure'] = (outcomeCounts['failure'] || 0) + 1;
          } else if (normalizedOutcome.includes('success') || normalizedOutcome.includes('allow') || normalizedOutcome.includes('accept')) {
            outcomeCounts['success'] = (outcomeCounts['success'] || 0) + 1;
          } else {
            outcomeCounts['unknown'] = (outcomeCounts['unknown'] || 0) + 1;
          }
        }
      });
      
      data.outcomeData = Object.entries(outcomeCounts)
        .map(([outcome, count]) => ({ x: outcome, y: count }));
    }

    // Count critical alerts
    const severityFields = ['event.severity', 'severity', 'rule.level', 'level', 'priority'];
    const severityField = severityFields.find(field => availableFields.includes(field));
    if (severityField) {
      const severityCounts = {};
      logData.forEach(log => {
        const severity = log[severityField];
        if (severity) {
          const normalizedSeverity = severity.toString().toLowerCase();
          if (normalizedSeverity.includes('critical') || parseInt(severity) >= 10) {
            data.criticalAlerts++;
          }
          
          // Group severities
          let severityGroup = 'info';
          if (normalizedSeverity.includes('critical') || parseInt(severity) >= 12) {
            severityGroup = 'critical';
          } else if (normalizedSeverity.includes('high') || parseInt(severity) >= 8) {
            severityGroup = 'high';
          } else if (normalizedSeverity.includes('medium') || parseInt(severity) >= 5) {
            severityGroup = 'medium';
          } else if (normalizedSeverity.includes('low') || parseInt(severity) >= 3) {
            severityGroup = 'low';
          }
          
          severityCounts[severityGroup] = (severityCounts[severityGroup] || 0) + 1;
        }
      });
      
      data.severityData = Object.entries(severityCounts)
        .map(([severity, count]) => ({ x: severity, y: count }));
    }

    // Timeline data
    const timestampFields = ['@timestamp', 'timestamp', 'time', 'event_time', 'log_time'];
    const timestampField = timestampFields.find(field => availableFields.includes(field));
    if (timestampField) {
      const hourCounts = {};
      logData.forEach(log => {
        const timestamp = log[timestampField];
        if (timestamp) {
          try {
            const date = new Date(timestamp);
            const hour = date.getHours().toString().padStart(2, '0') + ':00';
            hourCounts[hour] = (hourCounts[hour] || 0) + 1;
          } catch (e) {
            console.warn('Invalid timestamp:', timestamp);
          }
        }
      });
      
      data.timelineData = Object.entries(hourCounts)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([hour, count]) => ({ x: hour, y: count }));
    }

    // Top rules
    const ruleFields = ['rule.name', 'rule.description', 'rule_name', 'alert_name', 'signature'];
    const ruleField = ruleFields.find(field => availableFields.includes(field));
    if (ruleField) {
      const ruleCounts = {};
      logData.forEach(log => {
        const rule = log[ruleField];
        if (rule) {
          const truncatedRule = rule.length > 30 ? rule.substring(0, 27) + '...' : rule;
          ruleCounts[truncatedRule] = (ruleCounts[truncatedRule] || 0) + 1;
        }
      });
      
      data.topRules = Object.entries(ruleCounts)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 5)
        .map(([rule, count]) => ({ x: rule, y: count }));
    }

    // Top users
    const userFields = ['user.name', 'username', 'user', 'account', 'principal'];
    const userField = userFields.find(field => availableFields.includes(field));
    if (userField) {
      const userCounts = {};
      logData.forEach(log => {
        const user = log[userField];
        if (user && user !== '-' && user !== 'unknown') {
          userCounts[user] = (userCounts[user] || 0) + 1;
        }
      });
      
      data.topUsers = Object.entries(userCounts)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 5)
        .map(([user, count]) => ({ x: user, y: count }));
    }

    // Recent events for table
    data.recentEvents = logData
      .slice(-10)
      .reverse()
      .map(log => ({
        time: formatTime(log[timestampField]),
        ip: log[ipField] || '-',
        user: log[userField] || '-',
        action: log[outcomeField] || '-',
        severity: log[severityField] || '-'
      }));

    console.log('📊 Generated dashboard data:', data);
    return data;
  }, [logData]);

  const formatTime = (timestamp) => {
    if (!timestamp) return '-';
    try {
      return new Date(timestamp).toLocaleTimeString('en-US', { 
        hour12: false, 
        hour: '2-digit', 
        minute: '2-digit', 
        second: '2-digit' 
      });
    } catch {
      return '-';
    }
  };

  const exportDashboard = () => {
    const exportData = {
      timestamp: new Date().toISOString(),
      totalLogs: logData.length,
      dashboardData,
      rawLogs: logData.slice(0, 100) // First 100 logs for reference
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `auto-dashboard-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!dashboardData) {
    return (
      <div className="h-full flex items-center justify-center bg-black text-white">
        <div className="text-center">
          <Activity className="w-12 h-12 mx-auto mb-4 text-gray-400" />
          <div className="text-xl font-bold mb-2">Auto Dashboard</div>
          <div className="text-gray-400">No log data available for analysis</div>
          <div className="text-sm text-gray-500 mt-2">Execute a query to fetch logs and generate visualizations</div>
          
          {/* Debug Info */}
          <div className="mt-4 p-3 bg-gray-800 rounded text-xs text-left">
            <div className="text-yellow-400 mb-2">Debug Info:</div>
            <div>currentResults: {currentResults?.length || 0} items</div>
            <div>messages: {messages.length} total</div>
            <div>logData: {logData.length} items</div>
            <div>Recent messages with tableData: {
              messages.filter(m => m.tableData && m.tableData.length > 0).length
            }</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-black text-white font-mono overflow-auto">
      {/* Header */}
      <div className="border-b border-gray-700 p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Activity className="w-6 h-6 text-blue-400" />
          <div>
            <h1 className="text-xl font-bold">Auto-Generated Dashboard</h1>
            <div className="text-sm text-gray-400">Analyzing {logData.length} log entries</div>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowRawData(!showRawData)}
            className="px-3 py-1 bg-gray-800 hover:bg-gray-700 border border-gray-600 rounded text-sm transition-colors"
          >
            <Eye className="w-4 h-4 inline mr-1" />
            {showRawData ? 'Hide' : 'Show'} Raw Data
          </button>
          <button
            onClick={exportDashboard}
            className="px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded text-sm transition-colors"
          >
            <Download className="w-4 h-4 inline mr-1" />
            Export
          </button>
        </div>
      </div>

      {/* Raw Data Preview */}
      {showRawData && (
        <div className="border-b border-gray-700 p-4 bg-gray-900">
          <h3 className="text-sm font-bold mb-2">Sample Log Structure:</h3>
          <pre className="text-xs text-gray-300 overflow-x-auto">
            {JSON.stringify(logData[0] || {}, null, 2)}
          </pre>
        </div>
      )}

      {/* Dashboard Grid */}
      <div className="p-6 grid gap-6" style={{
        gridTemplateColumns: '1fr 1fr 1fr 1fr',
        gridTemplateRows: 'auto auto auto auto',
        gridTemplateAreas: `
          "metric1 metric2 metric3 metric4"
          "timeline timeline outcome outcome"
          "topips topips severity severity"
          "rules events users users"
        `
      }}>
        
        {/* Row 1: Top Metrics */}
        <MetricCard
          icon={AlertTriangle}
          title="Total Events"
          value={dashboardData.totalEvents}
          color="border-blue-500"
          gridArea="metric1"
        />
        
        <MetricCard
          icon={Network}
          title="Unique IPs"
          value={dashboardData.uniqueIPs}
          color="border-green-500"
          gridArea="metric2"
        />
        
        <MetricCard
          icon={XCircle}
          title="Failed Actions"
          value={dashboardData.failedActions}
          color="border-red-500"
          gridArea="metric3"
        />
        
        <MetricCard
          icon={Shield}
          title="Critical Alerts"
          value={dashboardData.criticalAlerts}
          color="border-orange-500"
          gridArea="metric4"
        />

        {/* Row 2: Timeline & Outcome */}
        {dashboardData.timelineData.length > 0 && (
          <ChartCard title="Events Over Time" gridArea="timeline">
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={dashboardData.timelineData}>
                <defs>
                  <linearGradient id="timelineGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0.1}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="x" stroke="#9ca3af" style={{ fontSize: '12px' }} />
                <YAxis stroke="#9ca3af" style={{ fontSize: '12px' }} />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="y"
                  stroke="#ef4444"
                  fill="url(#timelineGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>
        )}

        {dashboardData.outcomeData.length > 0 && (
          <ChartCard title="Events by Outcome" gridArea="outcome">
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={dashboardData.outcomeData}
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={80}
                  dataKey="y"
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                >
                  {dashboardData.outcomeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[entry.x] || SEVERITY_COLORS[index]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>
        )}

        {/* Row 3: Top IPs & Severity */}
        {dashboardData.topIPs.length > 0 && (
          <ChartCard title="Top 10 Source IPs" gridArea="topips">
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={dashboardData.topIPs} layout="horizontal">
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis type="number" stroke="#9ca3af" style={{ fontSize: '10px' }} />
                <YAxis type="category" dataKey="x" stroke="#9ca3af" style={{ fontSize: '10px' }} width={100} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="y" fill="#f97316" />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}

        {dashboardData.severityData.length > 0 && (
          <ChartCard title="Events by Severity" gridArea="severity">
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={dashboardData.severityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="x" stroke="#9ca3af" style={{ fontSize: '12px' }} />
                <YAxis stroke="#9ca3af" style={{ fontSize: '12px' }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="y" fill="#facc15">
                  {dashboardData.severityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[entry.x] || SEVERITY_COLORS[index]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}

        {/* Row 4: Rules, Events Table, Users */}
        {dashboardData.topRules.length > 0 && (
          <ChartCard title="Top Alert Rules" gridArea="rules">
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={dashboardData.topRules}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="x" stroke="#9ca3af" style={{ fontSize: '10px' }} angle={-45} textAnchor="end" height={60} />
                <YAxis stroke="#9ca3af" style={{ fontSize: '12px' }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="y" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}

        <ChartCard title="Recent Events" gridArea="events">
          <div className="overflow-auto h-48">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-gray-600">
                  <th className="text-left p-1">Time</th>
                  <th className="text-left p-1">Source IP</th>
                  <th className="text-left p-1">User</th>
                  <th className="text-left p-1">Action</th>
                  <th className="text-left p-1">Severity</th>
                </tr>
              </thead>
              <tbody>
                {dashboardData.recentEvents.map((event, index) => (
                  <tr key={index} className="border-b border-gray-700 hover:bg-gray-800">
                    <td className="p-1">{event.time}</td>
                    <td className="p-1">{event.ip}</td>
                    <td className="p-1">{event.user}</td>
                    <td className="p-1">
                      <span className={`${
                        event.action.toLowerCase().includes('fail') ? 'text-red-400' : 
                        event.action.toLowerCase().includes('success') ? 'text-green-400' : 'text-gray-400'
                      }`}>
                        {event.action}
                      </span>
                    </td>
                    <td className="p-1">
                      <span className={`${
                        event.severity.toLowerCase().includes('critical') ? 'text-red-400' :
                        event.severity.toLowerCase().includes('high') ? 'text-orange-400' :
                        event.severity.toLowerCase().includes('medium') ? 'text-yellow-400' :
                        event.severity.toLowerCase().includes('low') ? 'text-blue-400' : 'text-gray-400'
                      }`}>
                        {event.severity}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartCard>

        {dashboardData.topUsers.length > 0 && (
          <ChartCard title="Events by User" gridArea="users">
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={dashboardData.topUsers}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  dataKey="y"
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                >
                  {dashboardData.topUsers.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={SEVERITY_COLORS[index % SEVERITY_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </div>
    </div>
  );
}

function MetricCard({ icon: Icon, title, value, color, gridArea }) {
  return (
    <div className={`bg-black border-2 ${color} rounded-lg p-4 text-center`} style={{ gridArea }}>
      <Icon className="w-6 h-6 mx-auto mb-2 text-gray-400" />
      <div className="text-3xl font-bold text-white mb-1">
        {typeof value === 'number' ? value.toLocaleString() : value}
      </div>
      <div className="text-xs text-gray-400">{title}</div>
    </div>
  );
}

function ChartCard({ title, children, gridArea }) {
  return (
    <div className="bg-black border border-gray-600 rounded-lg p-4" style={{ gridArea }}>
      <h3 className="text-sm font-bold mb-3 text-white">{title}</h3>
      {children}
    </div>
  );
}