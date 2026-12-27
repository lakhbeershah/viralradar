/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['"Space Grotesk"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      colors: {
        radar: {
          950: '#020617',
          900: '#071120',
          850: '#0c1729',
        },
      },
      animation: {
        'pulse-ring': 'pulseRing 2.6s cubic-bezier(0.215, 0.61, 0.355, 1) infinite',
        'winner-pop': 'winnerPop 0.55s cubic-bezier(0.22, 1, 0.36, 1) both',
        'card-in': 'cardIn 0.35s ease-out both',
      },
      keyframes: {
        pulseRing: {
          '0%': { transform: 'scale(0.85)', opacity: '0.85' },
          '70%': { transform: 'scale(2.1)', opacity: '0' },
          '100%': { transform: 'scale(2.1)', opacity: '0' },
        },
        winnerPop: {
          '0%': { transform: 'scale(0.92) translateY(14px)', opacity: '0' },
          '60%': { transform: 'scale(1.018) translateY(-2px)', opacity: '1' },
          '100%': { transform: 'scale(1) translateY(0)', opacity: '1' },
        },
        cardIn: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
