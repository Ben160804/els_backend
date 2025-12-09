import { useState } from 'react';
import { useStore } from '../store/useStore';

export default function ConnectionPanel({ onClose }) {
  const [url, setUrl] = useState('https://angle-feat-content-prev.trycloudflare.com');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin');
  const { connect, isLoading } = useStore();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const success = await connect(url, 'basic', { username, password });
    if (success) {
      onClose();
    }
  };

  return (
    <div className="bg-gray-800 border-b border-green-800 p-4">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-green-300">Connect to SIEM</h2>
          <button
            onClick={onClose}
            className="text-green-500 hover:text-green-300 text-xl"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-green-400 text-sm mb-1">SIEM URL</label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full bg-gray-700 border border-green-600 text-green-300 px-3 py-2 rounded focus:outline-none focus:border-green-400"
              placeholder="https://your-siem-instance.com"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-green-400 text-sm mb-1">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-gray-700 border border-green-600 text-green-300 px-3 py-2 rounded focus:outline-none focus:border-green-400"
                required
              />
            </div>

            <div>
              <label className="block text-green-400 text-sm mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-gray-700 border border-green-600 text-green-300 px-3 py-2 rounded focus:outline-none focus:border-green-400"
                required
              />
            </div>
          </div>

          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-600 text-gray-400 hover:bg-gray-700 transition-colors rounded"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-4 py-2 bg-green-700 text-white hover:bg-green-600 disabled:opacity-50 transition-colors rounded flex items-center space-x-2"
            >
              {isLoading && (
                <div className="animate-spin w-4 h-4 border border-white border-t-transparent rounded-full"></div>
              )}
              <span>{isLoading ? 'Connecting...' : 'Connect'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}