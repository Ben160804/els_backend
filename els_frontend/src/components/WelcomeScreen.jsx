import { motion } from 'framer-motion';
import { Shield, Zap, Search, TrendingUp, Lock, Database } from 'lucide-react';

const features = [
  {
    icon: Search,
    title: 'Natural Language Queries',
    description: 'Ask questions in plain English, get instant security insights',
    color: 'from-red-500 to-orange-500',
  },
  {
    icon: TrendingUp,
    title: 'Real-time Analytics',
    description: 'Live data visualization and threat detection',
    color: 'from-orange-500 to-yellow-500',
  },
  {
    icon: Lock,
    title: 'Secure Connection',
    description: 'Enterprise-grade security with role-based access',
    color: 'from-green-500 to-emerald-500',
  },
  {
    icon: Database,
    title: 'Smart Query Builder',
    description: 'AI-powered DSL generation from natural language',
    color: 'from-blue-500 to-cyan-500',
  },
];

const examples = [
  'Show me failed login attempts in the last 24 hours',
  'Find all high severity alerts from agent vbox',
  'Get malware detections with rule.level > 10',
  'Show sudo events from last week',
];

export default function WelcomeScreen({ onConnect }) {
  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      {/* Hero Section */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center mb-16"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
          className="inline-block mb-6"
        >
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-br from-red-500 via-orange-500 to-green-500 rounded-3xl blur-3xl opacity-30 animate-pulse-glow" />
            <div className="relative w-24 h-24 bg-gradient-to-br from-red-500 to-orange-500 rounded-3xl flex items-center justify-center">
              <Shield className="w-12 h-12 text-white" />
            </div>
          </div>
        </motion.div>

        <h1 className="text-6xl font-bold mb-4">
          <span className="gradient-text">Security Intelligence</span>
          <br />
          <span className="text-white">Made Simple</span>
        </h1>
        
        <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-8">
          Query your SIEM with natural language. Get instant insights. 
          No complex syntax required.
        </p>

        <motion.button
          onClick={onConnect}
          className="btn-primary text-lg px-8 py-4"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Zap className="w-5 h-5" />
          Connect to SIEM
        </motion.button>
      </motion.div>

      {/* Features Grid */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16"
      >
        {features.map((feature, index) => (
          <motion.div
            key={feature.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 + index * 0.1 }}
            whileHover={{ y: -8 }}
            className="card-hover"
          >
            <div className={`w-12 h-12 bg-gradient-to-br ${feature.color} rounded-xl flex items-center justify-center mb-4`}>
              <feature.icon className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">
              {feature.title}
            </h3>
            <p className="text-sm text-gray-400">
              {feature.description}
            </p>
          </motion.div>
        ))}
      </motion.div>

      {/* Example Queries */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="card max-w-3xl mx-auto"
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
            <Search className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Try These Queries</h3>
            <p className="text-sm text-gray-400">Example natural language queries</p>
          </div>
        </div>

        <div className="space-y-3">
          {examples.map((example, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 1 + index * 0.1 }}
              className="glass-hover rounded-xl p-4 cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gradient-to-br from-red-500 to-orange-500 rounded-lg flex items-center justify-center text-white text-sm font-bold opacity-50 group-hover:opacity-100 transition-opacity">
                  {index + 1}
                </div>
                <p className="text-gray-300 group-hover:text-white transition-colors">
                  {example}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Stats */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        className="grid grid-cols-3 gap-6 max-w-3xl mx-auto mt-16"
      >
        {[
          { label: 'Query Speed', value: '<100ms', icon: Zap },
          { label: 'Accuracy', value: '99.9%', icon: TrendingUp },
          { label: 'Uptime', value: '99.99%', icon: Shield },
        ].map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 1.3 + index * 0.1 }}
            className="card text-center"
          >
            <stat.icon className="w-8 h-8 mx-auto mb-2 text-red-400" />
            <div className="text-3xl font-bold gradient-text mb-1">
              {stat.value}
            </div>
            <div className="text-sm text-gray-400">{stat.label}</div>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}
