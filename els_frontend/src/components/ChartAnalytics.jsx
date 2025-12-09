import { useMemo } from 'react';
import { 
  TrendingUp, TrendingDown, Minus, BarChart3, PieChart, 
  Hash, Clock, Target, Zap, AlertTriangle 
} from 'lucide-react';

export default function ChartAnalytics({ charts = [] }) {
  const analytics = useMemo(() => {
    if (!charts || charts.length === 0) return null;

    const typeDistribution = {};
    let totalDataPoints = 0;
    let totalMetrics = 0;
    const trends = [];
    const timeSeriesCharts = [];

    charts.forEach(chart => {
      // Count chart types
      typeDistribution[chart.type] = (typeDistribution[chart.type] || 0) + 1;

      // Count data points
      if (chart.data && Array.isArray(chart.data)) {
        totalDataPoints += chart.data.length;
        
        // Analyze trends for time series data
        if (chart.type === 'line' || chart.type === 'area') {
          timeSeriesCharts.push(chart);
          const values = chart.data.map(d => d.y || 0);
          if (values.length >= 2) {
            const firstHalf = values.slice(0, Math.floor(values.length / 2));
            const secondHalf = values.slice(Math.floor(values.length / 2));
            const firstAvg = firstHalf.reduce((sum, val) => sum + val, 0) / firstHalf.length;
            const secondAvg = secondHalf.reduce((sum, val) => sum + val, 0) / secondHalf.length;
            const trendPercent = ((secondAvg - firstAvg) / firstAvg) * 100;
            
            trends.push({
              title: chart.title,
              trend: trendPercent,
              direction: trendPercent > 5 ? 'up' : trendPercent < -5 ? 'down' : 'stable'
            });
          }
        }
      }

      // Count metrics
      if (chart.type === 'metric') {
        totalMetrics++;
      }
    });

    // Find most common chart type
    const mostCommonType = Object.entries(typeDistribution)
      .sort(([,a], [,b]) => b - a)[0]?.[0];

    // Calculate insights
    const insights = [];
    
    if (trends.length > 0) {
      const upTrends = trends.filter(t => t.direction === 'up').length;
      const downTrends = trends.filter(t => t.direction === 'down').length;
      
      if (upTrends > downTrends) {
        insights.push({
          type: 'positive',
          icon: TrendingUp,
          message: `${upTrends} metrics showing upward trends`
        });
      } else if (downTrends > upTrends) {
        insights.push({
          type: 'warning',
          icon: TrendingDown,
          message: `${downTrends} metrics showing downward trends`
        });
      }
    }

    if (totalDataPoints > 1000) {
      insights.push({
        type: 'info',
        icon: Target,
        message: `High data density: ${totalDataPoints.toLocaleString()} data points`
      });
    }

    if (typeDistribution.pie && typeDistribution.pie > 2) {
      insights.push({
        type: 'info',
        icon: PieChart,
        message: `Multiple distribution analyses available`
      });
    }

    return {
      totalCharts: charts.length,
      typeDistribution,
      totalDataPoints,
      totalMetrics,
      mostCommonType,
      trends,
      timeSeriesCharts: timeSeriesCharts.length,
      insights
    };
  }, [charts]);

  if (!analytics) {
    return (
      <div className="p-4 text-center text-terminal-dim font-mono text-sm">
        <BarChart3 className="w-8 h-8 mx-auto mb-2" />
        <div>No chart data to analyze</div>
      </div>
    );
  }

  const getTypeIcon = (type) => {
    switch (type) {
      case 'line': return TrendingUp;
      case 'bar': return BarChart3;
      case 'pie': return PieChart;
      case 'metric': return Hash;
      default: return BarChart3;
    }
  };

  const getTrendIcon = (direction) => {
    switch (direction) {
      case 'up': return TrendingUp;
      case 'down': return TrendingDown;
      default: return Minus;
    }
  };

  const getTrendColor = (direction) => {
    switch (direction) {
      case 'up': return 'text-green-400';
      case 'down': return 'text-red-400';
      default: return 'text-terminal-dim';
    }
  };

  return (
    <div className="p-4 space-y-4">
      {/* Overview Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="border border-terminal-dim p-3 text-center">
          <div className="text-terminal-accent3 text-lg font-mono font-bold">
            {analytics.totalCharts}
          </div>
          <div className="text-terminal-dim text-xs font-mono">Total Charts</div>
        </div>
        
        <div className="border border-terminal-dim p-3 text-center">
          <div className="text-terminal-accent3 text-lg font-mono font-bold">
            {analytics.totalDataPoints.toLocaleString()}
          </div>
          <div className="text-terminal-dim text-xs font-mono">Data Points</div>
        </div>
        
        <div className="border border-terminal-dim p-3 text-center">
          <div className="text-terminal-accent3 text-lg font-mono font-bold">
            {analytics.timeSeriesCharts}
          </div>
          <div className="text-terminal-dim text-xs font-mono">Time Series</div>
        </div>
        
        <div className="border border-terminal-dim p-3 text-center">
          <div className="text-terminal-accent3 text-lg font-mono font-bold">
            {analytics.totalMetrics}
          </div>
          <div className="text-terminal-dim text-xs font-mono">Metrics</div>
        </div>
      </div>

      {/* Chart Type Distribution */}
      <div className="border border-terminal-dim p-4">
        <h3 className="text-terminal-accent2 font-mono text-sm mb-3 flex items-center gap-2">
          <BarChart3 className="w-4 h-4" />
          Chart Type Distribution
        </h3>
        <div className="space-y-2">
          {Object.entries(analytics.typeDistribution).map(([type, count]) => {
            const TypeIcon = getTypeIcon(type);
            const percentage = (count / analytics.totalCharts) * 100;
            
            return (
              <div key={type} className="flex items-center gap-3">
                <TypeIcon className="w-4 h-4 text-terminal-accent2" />
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-terminal-text font-mono text-xs capitalize">{type}</span>
                    <span className="text-terminal-accent3 font-mono text-xs">{count}</span>
                  </div>
                  <div className="w-full bg-terminal-dim h-1 rounded">
                    <div 
                      className="bg-terminal-accent2 h-1 rounded transition-all duration-300"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Trend Analysis */}
      {analytics.trends.length > 0 && (
        <div className="border border-terminal-dim p-4">
          <h3 className="text-terminal-accent2 font-mono text-sm mb-3 flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            Trend Analysis
          </h3>
          <div className="space-y-2">
            {analytics.trends.slice(0, 5).map((trend, index) => {
              const TrendIcon = getTrendIcon(trend.direction);
              const trendColor = getTrendColor(trend.direction);
              
              return (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <TrendIcon className={`w-3 h-3 ${trendColor}`} />
                    <span className="text-terminal-text font-mono text-xs">{trend.title}</span>
                  </div>
                  <div className={`font-mono text-xs ${trendColor}`}>
                    {trend.trend > 0 ? '+' : ''}{trend.trend.toFixed(1)}%
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Insights */}
      {analytics.insights.length > 0 && (
        <div className="border border-terminal-dim p-4">
          <h3 className="text-terminal-accent2 font-mono text-sm mb-3 flex items-center gap-2">
            <Zap className="w-4 h-4" />
            Insights
          </h3>
          <div className="space-y-2">
            {analytics.insights.map((insight, index) => {
              const InsightIcon = insight.icon;
              const iconColor = insight.type === 'positive' ? 'text-green-400' : 
                               insight.type === 'warning' ? 'text-yellow-400' : 'text-terminal-accent2';
              
              return (
                <div key={index} className="flex items-center gap-2">
                  <InsightIcon className={`w-3 h-3 ${iconColor}`} />
                  <span className="text-terminal-text font-mono text-xs">{insight.message}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Performance Metrics */}
      <div className="border border-terminal-dim p-4">
        <h3 className="text-terminal-accent2 font-mono text-sm mb-3 flex items-center gap-2">
          <Target className="w-4 h-4" />
          Performance Metrics
        </h3>
        <div className="grid grid-cols-2 gap-4 text-xs font-mono">
          <div>
            <div className="text-terminal-dim mb-1">Avg Data Points/Chart</div>
            <div className="text-terminal-accent3">
              {analytics.totalCharts > 0 ? Math.round(analytics.totalDataPoints / analytics.totalCharts) : 0}
            </div>
          </div>
          <div>
            <div className="text-terminal-dim mb-1">Most Common Type</div>
            <div className="text-terminal-accent3 capitalize">
              {analytics.mostCommonType || 'N/A'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}