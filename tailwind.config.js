/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        oled: {
          pitch: '#05070a',
          surface: '#0a0d14',
          subtle: '#0e121b',
        },
        titanium: {
          hairline: 'rgba(255, 255, 255, 0.06)',
          border: 'rgba(255, 255, 255, 0.09)',
          highlight: 'rgba(255, 255, 255, 0.14)',
        },
        functional: {
          emerald: '#10b981',
          amber: '#f59e0b',
          danger: '#ef4444',
        },
      },
      fontFamily: {
        sans: ['"SF Pro Display"', '"SF Pro Text"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['"SF Mono"', 'SFMono-Regular', 'ui-monospace', 'Menlo', 'monospace'],
      },
      boxShadow: {
        'chamfer-card': 'inset 0 1px 0 0 rgba(255, 255, 255, 0.12), inset 0 -1px 0 0 rgba(0, 0, 0, 0.5)',
        'chamfer-control': 'inset 0 1px 0 0 rgba(255, 255, 255, 0.16), inset 0 1px 2px 0 rgba(0, 0, 0, 0.4)',
        'titanium': 'inset 0 1px 0 0 rgba(255, 255, 255, 0.12), 0 12px 36px -8px rgba(0, 0, 0, 0.8)',
      },
    },
  },
  plugins: [],
}
