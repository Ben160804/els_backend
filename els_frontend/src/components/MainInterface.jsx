import { useState } from 'react';
import { Toaster } from 'react-hot-toast';
import { useStore } from '../store/useStore';
import Header from './Header';
import ModeSelector from './ModeSelector';
import QueryBuilder from './QueryBuilder';
import ConnectedMode from './ConnectedMode';

export default function MainInterface() {
  const { mode } = useStore();

  return (
    <div className="min-h-screen terminal-bg">
      <Header />
      
      <main>
        {!mode && <ModeSelector />}
        {mode === 'builder' && <QueryBuilder />}
        {mode === 'connected' && <ConnectedMode />}
      </main>

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#1a1a1a',
            color: '#e0e0e0',
            border: '1px solid #2a2a2a',
            borderRadius: '6px',
            fontSize: '14px',
          },
          success: {
            iconTheme: {
              primary: '#00ff88',
              secondary: '#1a1a1a',
            },
          },
          error: {
            iconTheme: {
              primary: '#ff4444',
              secondary: '#1a1a1a',
            },
          },
        }}
      />
    </div>
  );
}
