import { useState } from 'react';
import { Terminal, ArrowLeft } from 'lucide-react';
import { useStore } from '../store/useStore';

export default function ConnectForm({ onBack }) {
  const [url, setUrl] = useState('https://172.16.0.48:9200');
  const [authType, setAuthType] = useState('basic');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [token, setToken] = useState('');

  const { connect, isLoading, error } = useStore();

  const handleSubmit = async (e) => {
    e.preventDefault();

    let credentials = {};
    if (authType === 'basic') {
      credentials = { username, password };
    } else if (authType === 'api_key') {
      credentials = { api_key: apiKey };
    } else if (authType === 'token') {
      credentials = { token };
    }

    const success = await connect(url, authType, credentials);
    
    // Auto-close modal on successful connection with smooth delay
    if (success && onBack) {
      setTimeout(() => {
        onBack();
      }, 800); // 800ms delay for smooth transition
    }
  };

  return (
    <div className="min-h-screen bg-terminal-bg flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <div className="flex items-center gap-3 mb-8">
          {onBack && (
            <button
              onClick={onBack}
              className="text-terminal-dim hover:text-terminal-accent2 transition-colors"
            >
              <ArrowLeft size={24} />
            </button>
          )}
          <Terminal className="text-terminal-accent2" size={32} />
          <div>
            <h1 className="text-2xl font-mono font-bold text-terminal-text">Connect to SIEM</h1>
            <p className="text-terminal-dim text-sm font-mono">Establish secure connection</p>
          </div>
        </div>

        <div className="border border-terminal-dim p-6 bg-terminal-bg">
          <div className="mb-4">
            <div className="text-terminal-accent1 font-mono text-sm mb-2">
              [root@siem-terminal ~]$ connect
            </div>
            <div className="text-terminal-text font-mono text-xs text-terminal-dim">
              Establishing secure connection to SIEM...
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-terminal-text font-mono text-sm mb-2">
                &gt; SIEM URL
              </label>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="w-full bg-black border border-terminal-dim text-terminal-text font-mono px-3 py-2 focus:border-terminal-accent2 focus:outline-none"
                placeholder="https://172.16.0.48:9200"
                required
              />
            </div>

            <div>
              <label className="block text-terminal-text font-mono text-sm mb-2">
                &gt; Authentication Type
              </label>
              <select
                value={authType}
                onChange={(e) => setAuthType(e.target.value)}
                className="w-full bg-black border border-terminal-dim text-terminal-text font-mono px-3 py-2 focus:border-terminal-accent2 focus:outline-none"
              >
                <option value="basic">Basic (Username/Password)</option>
                <option value="api_key">API Key</option>
                <option value="token">Bearer Token</option>
              </select>
            </div>

            {authType === 'basic' && (
              <>
                <div>
                  <label className="block text-terminal-text font-mono text-sm mb-2">
                    &gt; Username
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-black border border-terminal-dim text-terminal-text font-mono px-3 py-2 focus:border-terminal-accent2 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-terminal-text font-mono text-sm mb-2">
                    &gt; Password
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-black border border-terminal-dim text-terminal-text font-mono px-3 py-2 focus:border-terminal-accent2 focus:outline-none"
                    required
                  />
                </div>
              </>
            )}

            {authType === 'api_key' && (
              <div>
                <label className="block text-terminal-text font-mono text-sm mb-2">
                  &gt; API Key
                </label>
                <input
                  type="text"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="w-full bg-black border border-terminal-dim text-terminal-text font-mono px-3 py-2 focus:border-terminal-accent2 focus:outline-none"
                  required
                />
              </div>
            )}

            {authType === 'token' && (
              <div>
                <label className="block text-terminal-text font-mono text-sm mb-2">
                  &gt; Bearer Token
                </label>
                <input
                  type="text"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="w-full bg-black border border-terminal-dim text-terminal-text font-mono px-3 py-2 focus:border-terminal-accent2 focus:outline-none"
                  required
                />
              </div>
            )}

            {error && (
              <div className="text-terminal-accent1 font-mono text-sm border border-terminal-accent1 p-3">
                [ERROR] {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-terminal-accent2 text-black font-mono font-bold py-3 px-4 hover:bg-terminal-accent3 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? '[CONNECTING...]' : '[CONNECT]'}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-terminal-dim">
            <p className="text-terminal-dim font-mono text-xs">
              $ Secure connection over TLS recommended<br/>
              $ Session expires after 2 hours of inactivity
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
