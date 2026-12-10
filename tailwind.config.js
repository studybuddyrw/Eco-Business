/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f5f0ff',
          100: '#e9dfff',
          200: '#d6c7ff',
          300: '#b8a3ff',
          400: '#9b7bff',
          500: '#8455f7',
          600: '#703de8',
          700: '#5b2ed0',
          800: '#4a26a6',
          900: '#3e2184',
          950: '#261155',
        },
        navy: {
          50: '#f0f4f9',
          100: '#dce4ef',
          200: '#bccddf',
          300: '#8fa5ca',
          400: '#6580ad',
          500: '#466395',
          600: '#3a517d',
          700: '#314264',
          800: '#2b3852',
          900: '#253045',
          950: '#1a2130',
        },
        surface: {
          light: '#ffffff',
          dark: '#1e293b',
        },
        background: {
          light: '#f8fafc',
          dark: '#0f172a',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
        '128': '32rem',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      boxShadow: {
        'soft': '0 2px 15px -3px rgba(0, 0, 0, 0.07), 0 10px 20px -2px rgba(0, 0, 0, 0.04)',
        'card': '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1)',
        'elevated': '0 10px 40px -10px rgba(0, 0, 0, 0.15), 0 2px 10px -2px rgba(0, 0, 0, 0.05)',
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out forwards',
        'slide-up': 'slideUp 0.6s ease-out forwards',
        'stagger-1': 'fadeIn 0.5s ease-out 0.06s forwards',
        'stagger-2': 'fadeIn 0.5s ease-out 0.12s forwards',
        'stagger-3': 'fadeIn 0.5s ease-out 0.18s forwards',
        'stagger-4': 'fadeIn 0.5s ease-out 0.24s forwards',
        'stagger-5': 'fadeIn 0.5s ease-out 0.3s forwards',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}