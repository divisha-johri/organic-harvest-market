/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FBF8F3',
        linen: '#F3EDE2',
        forest: {
          DEFAULT: '#123524',
          light: '#1E4D37',
          dark: '#0B1310',
        },
        leaf: {
          DEFAULT: '#2D6A4F',
          light: '#40916C',
          soft: '#D8F3DC',
        },
        sage: {
          DEFAULT: '#52B788',
          soft: '#D8F3DC',
        },
        turmeric: {
          DEFAULT: '#E9A825',
          light: '#FEF3C7',
          dark: '#8A5208',
          glow: '#F5BE4B',
        },
        harvest: {
          DEFAULT: '#D97706',
          light: '#FEF3C7',
        },
        terracotta: {
          DEFAULT: '#B2471A',
          brand: '#C85A28',
          dark: '#943812',
          soft: '#F49573',
          glow: '#F7AC8F',
          light: '#FCEAE3',
        },
        bark: '#123524',
        night: {
          bg: '#0B1310',
          surface: '#13201B',
          elevated: '#1B2D25',
          border: '#294035',
          text: '#F4F0E8',
          muted: '#B2C4B8',
          accent: '#52B788',
        },
      },
      fontFamily: {
        serif: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 2px 10px -2px rgba(22, 58, 43, 0.06), 0 1px 3px 0 rgba(44, 34, 30, 0.04)',
        'card-hover':
          '0 14px 28px -8px rgba(22, 58, 43, 0.14), 0 4px 10px -2px rgba(44, 34, 30, 0.06)',
        float: '0 20px 44px -12px rgba(13, 36, 26, 0.22), 0 8px 18px -6px rgba(13, 36, 26, 0.12)',
      },
    },
  },
  plugins: [],
};
