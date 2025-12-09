# SIEM NLP Frontend

Modern React frontend for the SIEM NLP Query Interface. Features a terminal-style UI with real-time analytics and natural language query processing.

## 🚀 Vercel Deployment

### One-Click Deploy
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/your-username/siem-nlp-frontend)

### Manual Deployment

1. **Fork this repository**
2. **Connect to Vercel**:
   - Go to [Vercel](https://vercel.com)
   - Import your forked repository
   - Vercel auto-detects Vite configuration

3. **Environment Variables**:
   ```
   VITE_API_URL=https://halficecream-nlp-els.hf.space
   ```

4. **Deploy**: Vercel automatically builds and deploys

## 🛠️ Local Development

### Prerequisites
- Node.js 16+
- npm or yarn

### Setup
```bash
# Clone repository
git clone <your-frontend-repo>
cd siem-nlp-frontend

# Install dependencies
npm install

# Create environment file
echo "VITE_API_URL=http://localhost:8000" > .env.local

# Start development server
npm run dev
```

## 📁 Project Structure

```
frontend/
├── src/
│   ├── components/          # React components
│   │   ├── TerminalView.jsx    # Main terminal interface
│   │   ├── GraphPanel.jsx      # Analytics dashboard
│   │   ├── ChatWindow.jsx      # Query interface
│   │   ├── ConnectForm.jsx     # SIEM connection
│   │   └── ...
│   ├── store/
│   │   └── useStore.js         # Zustand state management
│   ├── index.css              # Global styles
│   └── main.jsx               # App entry point
├── index.html                 # HTML template
├── package.json              # Dependencies
├── tailwind.config.js        # Tailwind configuration
├── vite.config.js            # Vite configuration
└── README.md                 # This file
```

## 🎨 Features

### Terminal Interface
- **Professional Design**: Hacker-style terminal UI
- **Real-time Updates**: Live query processing
- **Responsive Layout**: Works on all screen sizes
- **Dark Theme**: Easy on the eyes for long sessions

### Analytics Dashboard
- **Auto-Generated Charts**: Charts from log data
- **Multiple Views**: Timeline, bar charts, pie charts
- **Interactive**: Hover for detailed information
- **Exportable**: Download charts and data

### Query Interface
- **Natural Language**: Type queries in plain English
- **Smart Suggestions**: Auto-complete and examples
- **Query History**: Previous queries saved
- **Error Handling**: Clear error messages

## 🔧 Configuration

### Environment Variables
```bash
# Required
VITE_API_URL=https://halficecream-nlp-els.hf.space

# Optional
VITE_APP_TITLE="SIEM Terminal"
VITE_DEFAULT_SIEM_URL="http://localhost:9200"
```

### API Integration
Update the API URL in your environment:
```javascript
// src/store/useStore.js
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
```

## 🎯 Components Overview

### Core Components
- **TerminalView**: Main application shell
- **ChatWindow**: Query input and results
- **GraphPanel**: Analytics and visualizations
- **ConnectForm**: SIEM connection modal

### Chart Components
- **AutoDashboard**: Smart chart generation
- **SecurityDashboard**: Security-focused analytics
- **WazuhStyleDashboard**: Professional SOC interface

### Utility Components
- **DataTable**: Log data display
- **DSLPreview**: Query preview
- **InputBar**: Command input interface

## 🚀 Build & Deploy

### Development
```bash
npm run dev          # Start dev server
npm run build        # Build for production
npm run preview      # Preview production build
```

### Vercel Deployment
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set environment variables
vercel env add VITE_API_URL
```

## 🎨 Styling

### Tailwind CSS
- **Terminal Theme**: Custom color palette
- **Responsive Design**: Mobile-first approach
- **Dark Mode**: Built-in dark theme
- **Animations**: Smooth transitions

### Custom Colors
```javascript
// tailwind.config.js
colors: {
  terminal: {
    bg: '#000000',
    text: '#ffffff',
    accent1: '#dc2626',  // red
    accent2: '#f97316',  // orange
    accent3: '#facc15',  // yellow
    dim: '#666666'
  }
}
```

## 📊 State Management

### Zustand Store
```javascript
// Key state
- messages: Chat history
- isConnected: SIEM connection status
- chartData: Analytics data
- isLoading: Loading states
- error: Error handling
```

### API Methods
- `connect()`: Connect to SIEM
- `sendQuery()`: Process natural language
- `fetchLogs()`: Get log data
- `disconnect()`: Close connection

## 🔒 Security

### Best Practices
- **Environment Variables**: Sensitive data in env vars
- **HTTPS Only**: Secure connections in production
- **Input Validation**: Client-side validation
- **Error Handling**: No sensitive data in errors

## 📱 Responsive Design

### Breakpoints
- **Mobile**: < 768px (stacked layout)
- **Tablet**: 768px - 1024px (adaptive)
- **Desktop**: > 1024px (full layout)

## 🐛 Troubleshooting

### Common Issues

1. **API Connection Failed**
   ```bash
   # Check environment variable
   echo $VITE_API_URL
   
   # Update in Vercel dashboard
   vercel env add VITE_API_URL
   ```

2. **Build Errors**
   ```bash
   # Clear cache
   rm -rf node_modules dist
   npm install
   npm run build
   ```

3. **CORS Issues**
   - Update backend CORS settings
   - Add Vercel domain to allowed origins

## 📈 Performance

### Optimization
- **Code Splitting**: Lazy loading components
- **Tree Shaking**: Remove unused code
- **Asset Optimization**: Compressed images/fonts
- **Caching**: Browser and CDN caching

### Vercel Features
- **Edge Network**: Global CDN
- **Automatic Compression**: Gzip/Brotli
- **Image Optimization**: Next-gen formats
- **Analytics**: Performance monitoring

## 🆘 Support

- **Vercel Docs**: [vercel.com/docs](https://vercel.com/docs)
- **Vite Docs**: [vitejs.dev](https://vitejs.dev)
- **React Docs**: [react.dev](https://react.dev)
- **Issues**: Create GitHub issue

---

**Production Ready** ⚡