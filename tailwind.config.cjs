const colors = require('tailwindcss/colors');

module.exports = {
  content: ['./index.html', './src/**/*.js'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Plus Jakarta Sans Variable', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: { ...colors.indigo, 950: '#141236' },
        accent: colors.amber,
        canvas: '#F4F5FA',
      },
      boxShadow: {
        card: '0 2px 12px -2px rgba(30, 27, 75, 0.04), 0 1px 3px rgba(30, 27, 75, 0.03)',
        float: '0 14px 30px -10px rgba(30, 27, 75, 0.18)',
      },
    },
  },
};
