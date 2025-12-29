/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cyber: {
          bg: '#05060a',
          panel: 'rgba(10, 14, 24, 0.72)',
          line: 'rgba(120, 240, 255, 0.16)',
          neon: '#7AF0FF',
          magenta: '#FF4FD8',
          lime: '#53FFB0',
          warn: '#FFB86B'
        }
      },
      boxShadow: {
        neon: '0 0 24px rgba(122,240,255,0.35), 0 0 60px rgba(255,79,216,0.12)'
      }
    },
  },
  plugins: [],
}
