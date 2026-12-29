/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        emerald: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          200: '#A7F3D0',
          300: '#6EE7B7',
          400: '#34D399',
          500: '#10B981',
          600: '#059669',
          700: '#047857',
          800: '#065F46',
          900: '#064E3B',
        },
        brand: {
          primary: '#059669',
          dark: '#064E3B',
          accent: '#F97316',
          navy: '#111827',
          bg: '#F8FAFC',
          surface: '#FFFFFF',
          tint: '#ECFDF5',
          muted: '#6B7280',
          border: '#E5E7EB',
          danger: '#EF4444',
        },
      },
      fontFamily: {
        heading: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        card: '16px',
        '2xl': '16px',
      },
      boxShadow: {
        card: '0 1px 3px rgba(17, 24, 39, 0.06), 0 1px 2px rgba(17, 24, 39, 0.04)',
        'card-hover': '0 12px 28px -8px rgba(5, 150, 105, 0.14), 0 4px 12px -2px rgba(17, 24, 39, 0.06)',
        nav: '0 1px 0 rgba(229, 231, 235, 0.8)',
      },
    },
  },
  plugins: [],
};
