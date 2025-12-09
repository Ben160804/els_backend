import { useState } from 'react';
import { X, Lock, Key, User, Server } from 'lucide-react';
import { useStore } from '../store/useStore';
import toast from 'react-hot-toast';

export default function ConnectionModal({ onClose }) {
  const { connect, isLoading } = useStore();
  const [authType, setAuthType] = useState('basic');
  const [formData, setFormData] = useState({
    url: 'https://localhost:55000',
    username: '',
    password: '',
    token: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const credentials = authType === 'basic'
      ? { username: formData.username, password: formData.password }
      : { token: formData.token };

    const success = await connect(formData.url, authType, credentials);
    
    if (success) {
      toast.success('Connected to SIEM');
      onClose();
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-800">
          <div>
            <h2 className="text-lg font-semibold">Connect to SIEM</h2>
            <p className="text-sm text-gray-500">Configure your Wazuh connection</p>
          </div>
          <button onClick={onClose} className="btn-ghost p-2">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* URL */}
          <div>
            <label className="block text-sm font-medium mb-2">SIEM URL</label>
            <div className="relative">
              <Server className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type="text"
                value={formData.url}
                onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                placeholder="https://localhost:55000"
                className="input pl-10"
                required
              />
            </div>
          </div>

          {/* Auth Type */}
          <div>
            <label className="block text-sm font-medium mb-2">Authentication</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setAuthType('basic')}
                className={`p-3 terminal-surface text-sm ${authType === 'basic' ? 'border-secondary' : ''}`}
                style={{ borderColor: authType === 'basic' ? 'var(--color-secondary)' : 'var(--color-border)' }}
              >
                <User className="w-4 h-4 mx-auto mb-1" />
                Basic Auth
              </button>
              <button
                type="button"
                onClick={() => setAuthType('token')}
                className={`p-3 terminal-surface text-sm ${authType === 'token' ? 'border-secondary' : ''}`}
                style={{ borderColor: authType === 'token' ? 'var(--color-secondary)' : 'var(--color-border)' }}
              >
                <Key className="w-4 h-4 mx-auto mb-1" />
                Token Auth
              </button>
            </div>
          </div>

          {/* Credentials */}
          {authType === 'basic' ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Username</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <input
                    type="text"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    placeholder="wazuh-wui"
                    className="input pl-10"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="••••••••"
                    className="input pl-10"
                    required
                  />
                </div>
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium mb-2">API Token</label>
              <div className="relative">
                <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  type="password"
                  value={formData.token}
                  onChange={(e) => setFormData({ ...formData, token: e.target.value })}
                  placeholder="Enter your API token"
                  className="input pl-10"
                  required
                />
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" className="btn-primary flex-1" disabled={isLoading}>
              {isLoading ? 'Connecting...' : 'Connect'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
