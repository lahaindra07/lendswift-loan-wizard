/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      screens: {
        xs: '320px',
      },
      colors: {
        brand: {
          primary: '#1F4E79',
          primaryDark: '#163A5A',
          primaryLight: '#EBF3FA',
          accent: '#27AE60',
          accentDark: '#1E874B',
          accentLight: '#EAFAF1',
          error: '#E74C3C',
          errorDark: '#C0392B',
          errorLight: '#FDEDEC',
          warning: '#F39C12',
          warningDark: '#D68910',
          warningLight: '#FEF9E7',
        },
        primary: '#1F4E79',
        accent: '#27AE60',
        error: '#E74C3C',
        warning: '#F39C12',
      },
      minHeight: {
        touch: '44px',
      },
      minWidth: {
        touch: '44px',
      },
      fontFamily: {
        sans: [
          'Inter',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};
