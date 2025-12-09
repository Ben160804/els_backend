/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
      },
      colors: {
        terminal: {
          bg: '#000000',
          text: '#ffffff',
          accent1: '#dc2626', // red
          accent2: '#f97316', // orange
          accent3: '#facc15', // yellow
          dim: '#666666',
        },
        severity: {
          critical: '#dc3545',
          high: '#fd7e14',
          medium: '#ffc107',
          low: '#17a2b8',
        }
      }
    },
  },
  plugins: [],
}
