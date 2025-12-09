import { useMemo } from 'react';
import { 
  TrendingUp, TrendingDown, AlertTriangle, Shield, Globe, 
  Users, Server, Clock, Target, Zap, Eye, Activity 
} from 'lucide-react';

export default function ChartInsights({ charts = [] }) {
  const insights = useMemo(() => {
    if (!charts || charts.length === 0) return [];

    const analysisResults = [];

    // Security Analysis
    const securityInsights = analyzeSecurityPatterns(charts);
    analysisResults.push(...securityInsights);

    // Geographic Analysis
    const geoInsights = analyzeGeographicPatterns(charts);
    analysisResults.push(...geoInsights);

    // Temporal Analysis
    const timeInsights = analyzeTemporalPatterns(charts);
    analysisResults.push(...timeInsights);

    // Threat Analysis
    const threatInsights = analyzeThreatPatterns(charts);
    analysisResults.push(...threatInsights);

    // System Health Analysis
    const systemInsights = analyzeSystemHealth(charts);
    analysisResults.push(...systemInsights);

    return analysisResults.slice(0, 8); // Limit to top 8 insights
  }, [charts]);

  if (insights.length === 0) {
    return (
      <div className="p-4 text-center text-terminal-dim font-mono text-sm">
        <Eye className="w-8 h-8 mx-auto mb-2" />
        <div>No insights available</div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center gap-2 mb-4">
        <Zap className="w-4 h-4 text-terminal-accent2" />
        <span className="font-mono text-sm text-terminal-text">Security Insights</span>
      </div>

      <div className="space-y-2">
        {insights.map((insight, index) => (
          <InsightCard key={index} insight={insight} />
        ))}
      </div>
    </div>
  );
}

function InsightCard({ insight }) {
  const { type, severity, icon: IconComponent, title, description, value, recommendation } = insight;

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical': return 'text-red-400 border-red-400/30 bg-red-400/5';
      case 'high': return 'text-orange-400 border-orange-400/30 bg-orange-400/5';
      case 'medium': return 'text-yellow-400 border-yellow-400/30 bg-yellow-400/5';
      case 'low': return 'text-blue-400 border-blue-400/30 bg-blue-400/5';
      case 'info': return 'text-green-400 border-green-400/30 bg-green-400/5';
      default: return 'text-terminal-accent2 border-terminal-accent2/30 bg-terminal-accent2/5';
    }
  };

  const severityColor = getSeverityColor(severity);

  return (
    <div className={`border rounded p-3 ${severityColor}`}>
      <div className="flex items-start gap-3">
        <IconComponent className="w-4 h-4 mt-0.5 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1">
            <h4 className="font-mono text-xs font-bold">{title}</h4>
            {value && (
              <span className="font-mono text-xs font-bold">{value}</span>
            )}
          </div>
          <p className="font-mono text-xs opacity-90 mb-2">{description}</p>
          {recommendation && (
            <div className="font-mono text-xs opacity-75 italic">
              💡 {recommendation}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Analysis Functions
function analyzeSecurityPatterns(charts) {
  const insights = [];

  // Look for severity distribution
  const severityChart = charts.find(c => 
    c.title?.toLowerCase().includes('severity') || 
    c.title?.toLowerCase().includes('alert')
  );

  if (severityChart && severityChart.data) {
    const criticalEvents = severityChart.data.find(d => 
      d.x?.toLowerCase().includes('critical') || d.x?.toLowerCase().includes('high')
    );

    if (criticalEvents && criticalEvents.y > 0) {
      const totalEvents = severityChart.data.reduce((sum, d) => sum + (d.y || 0), 0);
      const criticalPercentage = (criticalEvents.y / totalEvents) * 100;

      if (criticalPercentage > 20) {
        insights.push({
          type: 'security',
          severity: 'critical',
          icon: AlertTriangle,
          title: 'High Critical Alert Volume',
          description: `${criticalPercentage.toFixed(1)}% of alerts are critical severity`,
          value: `${criticalEvents.y} critical`,
          recommendation: 'Investigate critical alerts immediately and review security policies'
        });
      } else if (criticalPercentage > 5) {
        insights.push({
          type: 'security',
          severity: 'medium',
          icon: Shield,
          title: 'Moderate Critical Activity',
          description: `${criticalPercentage.toFixed(1)}% of alerts are critical severity`,
          value: `${criticalEvents.y} critical`,
          recommendation: 'Monitor critical alerts and ensure proper response procedures'
        });
      }
    }
  }

  // Look for authentication patterns
  const authChart = charts.find(c => 
    c.title?.toLowerCase().includes('user') || 
    c.title?.toLowerCase().includes('auth')
  );

  if (authChart && authChart.data) {
    const topUser = authChart.data[0];
    if (topUser && topUser.y > 100) {
      insights.push({
        type: 'security',
        severity: 'medium',
        icon: Users,
        title: 'High User Activity Detected',
        description: `User "${topUser.x}" has ${topUser.y} events`,
        value: `${topUser.y} events`,
        recommendation: 'Review user activity patterns for potential anomalies'
      });
    }
  }

  return insights;
}

function analyzeGeographicPatterns(charts) {
  const insights = [];

  const geoChart = charts.find(c => 
    c.title?.toLowerCase().includes('country') || 
    c.title?.toLowerCase().includes('geo')
  );

  if (geoChart && geoChart.data) {
    const highRiskCountries = ['China', 'Russia', 'North Korea', 'Iran'];
    const riskEvents = geoChart.data.filter(d => 
      highRiskCountries.some(country => 
        d.x?.toLowerCase().includes(country.toLowerCase())
      )
    );

    if (riskEvents.length > 0) {
      const totalRiskEvents = riskEvents.reduce((sum, d) => sum + (d.y || 0), 0);
      const totalEvents = geoChart.data.reduce((sum, d) => sum + (d.y || 0), 0);
      const riskPercentage = (totalRiskEvents / totalEvents) * 100;

      if (riskPercentage > 30) {
        insights.push({
          type: 'geographic',
          severity: 'high',
          icon: Globe,
          title: 'High-Risk Geographic Activity',
          description: `${riskPercentage.toFixed(1)}% of events from high-risk countries`,
          value: `${totalRiskEvents} events`,
          recommendation: 'Implement additional monitoring for high-risk geographic regions'
        });
      } else if (riskPercentage > 10) {
        insights.push({
          type: 'geographic',
          severity: 'medium',
          icon: Globe,
          title: 'Moderate Risk Geographic Activity',
          description: `${riskPercentage.toFixed(1)}% of events from high-risk countries`,
          value: `${totalRiskEvents} events`,
          recommendation: 'Monitor geographic patterns for potential threats'
        });
      }
    }

    // Check for geographic concentration
    if (geoChart.data.length > 0) {
      const topCountry = geoChart.data[0];
      const totalEvents = geoChart.data.reduce((sum, d) => sum + (d.y || 0), 0);
      const concentration = (topCountry.y / totalEvents) * 100;

      if (concentration > 70) {
        insights.push({
          type: 'geographic',
          severity: 'info',
          icon: Globe,
          title: 'Geographic Concentration',
          description: `${concentration.toFixed(1)}% of events from ${topCountry.x}`,
          value: `${topCountry.y} events`,
          recommendation: 'Consider geographic diversity in security monitoring'
        });
      }
    }
  }

  return insights;
}

function analyzeTemporalPatterns(charts) {
  const insights = [];

  const timeChart = charts.find(c => 
    c.title?.toLowerCase().includes('time') || 
    c.title?.toLowerCase().includes('timeline')
  );

  if (timeChart && timeChart.data && timeChart.data.length > 1) {
    const values = timeChart.data.map(d => d.y || 0);
    const maxValue = Math.max(...values);
    const avgValue = values.reduce((sum, val) => sum + val, 0) / values.length;
    const minValue = Math.min(...values);

    // Check for spikes
    if (maxValue > avgValue * 3) {
      const spikeIndex = values.indexOf(maxValue);
      const spikeTime = timeChart.data[spikeIndex]?.x;

      insights.push({
        type: 'temporal',
        severity: 'high',
        icon: TrendingUp,
        title: 'Activity Spike Detected',
        description: `Peak activity of ${maxValue} events at ${spikeTime}`,
        value: `${((maxValue - avgValue) / avgValue * 100).toFixed(0)}% above average`,
        recommendation: 'Investigate the cause of the activity spike'
      });
    }

    // Check for trends
    const firstHalf = values.slice(0, Math.floor(values.length / 2));
    const secondHalf = values.slice(Math.floor(values.length / 2));
    const firstAvg = firstHalf.reduce((sum, val) => sum + val, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((sum, val) => sum + val, 0) / secondHalf.length;
    const trendPercentage = ((secondAvg - firstAvg) / firstAvg) * 100;

    if (Math.abs(trendPercentage) > 20) {
      insights.push({
        type: 'temporal',
        severity: trendPercentage > 0 ? 'medium' : 'low',
        icon: trendPercentage > 0 ? TrendingUp : TrendingDown,
        title: `${trendPercentage > 0 ? 'Increasing' : 'Decreasing'} Activity Trend`,
        description: `Activity ${trendPercentage > 0 ? 'increased' : 'decreased'} by ${Math.abs(trendPercentage).toFixed(1)}%`,
        value: `${trendPercentage > 0 ? '+' : ''}${trendPercentage.toFixed(1)}%`,
        recommendation: `Monitor the ${trendPercentage > 0 ? 'increasing' : 'decreasing'} trend and investigate causes`
      });
    }
  }

  return insights;
}

function analyzeThreatPatterns(charts) {
  const insights = [];

  // Look for MITRE ATT&CK or threat-related charts
  const threatChart = charts.find(c => 
    c.title?.toLowerCase().includes('mitre') || 
    c.title?.toLowerCase().includes('attack') ||
    c.title?.toLowerCase().includes('threat')
  );

  if (threatChart && threatChart.data) {
    const totalTechniques = threatChart.data.length;
    const totalEvents = threatChart.data.reduce((sum, d) => sum + (d.y || 0), 0);

    if (totalTechniques > 5) {
      insights.push({
        type: 'threat',
        severity: 'high',
        icon: Target,
        title: 'Multiple Attack Techniques',
        description: `${totalTechniques} different attack techniques detected`,
        value: `${totalEvents} total events`,
        recommendation: 'Review attack patterns and strengthen defenses against common techniques'
      });
    }

    // Check for advanced persistent threat indicators
    const aptIndicators = threatChart.data.filter(d => 
      d.x?.toLowerCase().includes('persistence') ||
      d.x?.toLowerCase().includes('lateral') ||
      d.x?.toLowerCase().includes('exfiltration')
    );

    if (aptIndicators.length > 0) {
      const aptEvents = aptIndicators.reduce((sum, d) => sum + (d.y || 0), 0);
      insights.push({
        type: 'threat',
        severity: 'critical',
        icon: AlertTriangle,
        title: 'APT Indicators Detected',
        description: `${aptIndicators.length} APT-related techniques observed`,
        value: `${aptEvents} events`,
        recommendation: 'Immediate investigation required for potential advanced persistent threat'
      });
    }
  }

  return insights;
}

function analyzeSystemHealth(charts) {
  const insights = [];

  // Look for system/host related charts
  const systemChart = charts.find(c => 
    c.title?.toLowerCase().includes('host') || 
    c.title?.toLowerCase().includes('agent') ||
    c.title?.toLowerCase().includes('system')
  );

  if (systemChart && systemChart.data) {
    const totalHosts = systemChart.data.length;
    const totalEvents = systemChart.data.reduce((sum, d) => sum + (d.y || 0), 0);
    const avgEventsPerHost = totalEvents / totalHosts;

    // Check for uneven distribution
    const maxEvents = Math.max(...systemChart.data.map(d => d.y || 0));
    if (maxEvents > avgEventsPerHost * 5) {
      const noisyHost = systemChart.data.find(d => d.y === maxEvents);
      insights.push({
        type: 'system',
        severity: 'medium',
        icon: Server,
        title: 'Noisy Host Detected',
        description: `Host "${noisyHost.x}" generating ${maxEvents} events`,
        value: `${(maxEvents / avgEventsPerHost).toFixed(1)}x average`,
        recommendation: 'Investigate high-volume host for potential issues or misconfigurations'
      });
    }

    // System coverage analysis
    if (totalHosts < 10) {
      insights.push({
        type: 'system',
        severity: 'low',
        icon: Activity,
        title: 'Limited System Coverage',
        description: `Only ${totalHosts} hosts reporting security events`,
        value: `${totalHosts} hosts`,
        recommendation: 'Consider expanding security monitoring coverage to more systems'
      });
    } else {
      insights.push({
        type: 'system',
        severity: 'info',
        icon: Activity,
        title: 'Good System Coverage',
        description: `${totalHosts} hosts actively monitored`,
        value: `${totalHosts} hosts`,
        recommendation: 'Maintain current monitoring coverage and review host health regularly'
      });
    }
  }

  return insights;
}