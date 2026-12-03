/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './src/**/*.{js,jsx,ts,tsx}',
    './src/index.html',
  ],
  theme: {
    extend: {
      colors: {
        limbus: {
          bg: '#0a0a0a',
          surface: '#141414',
          card: '#1a1a1a',
          border: '#2a2a2a',
          accent: '#c9a84c',
          'accent-dim': '#8a7030',
          gold: '#fbbf24',
          muted: '#737373',
          text: '#e5e5e5',
        },
        sin: {
          wrath: '#dc2626',
          lust: '#ea580c',
          sloth: '#ca8a04',
          gluttony: '#16a34a',
          gloom: '#0ea5e9',
          pride: '#4f46e5',
          envy: '#9333ea',
        },
        keyword: {
          burn: '#ef4444',
          bleed: '#dc2626',
          tremor: '#d97706',
          rupture: '#22c55e',
          sinking: '#3b82f6',
          poise: '#06b6d4',
          charge: '#8b5cf6',
        },
        rarity: {
          o: '#9ca3af',
          oo: '#60a5fa',
          ooo: '#fbbf24',
        }
      },
      fontFamily: {
        limbus: ['Brutall', 'ReflowSans', 'sans-serif'],
        sans: ['ReflowSans', 'Segoe UI', '-apple-system', 'sans-serif'],
      },
      animation: {
        'fadeIn': 'fadeIn 0.18s ease-out',
      },
      keyframes: {
        'fadeIn': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
