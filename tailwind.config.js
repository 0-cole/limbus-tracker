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
          bg: '#131312',
          surface: '#1a1a18',
          card: '#21211f',
          border: '#383834',
          accent: '#c9c6bc',
          'accent-dim': '#858279',
          gold: '#c9c6bc',
          muted: '#8c8a82',
          text: '#dfddd6',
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
        limbus: ['"IBM Plex Mono"', 'Consolas', 'ui-monospace', 'monospace'],
        sans: ['"IBM Plex Sans"', 'Inter', '"Segoe UI"', '-apple-system', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'Consolas', 'ui-monospace', 'monospace'],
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
