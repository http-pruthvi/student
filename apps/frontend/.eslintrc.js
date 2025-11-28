module.exports = {
  extends: ['../../.eslintrc.js', 'next/core-web-vitals'],
  env: {
    browser: true,
    es2021: true,
  },
  rules: {
    'react/prop-types': 'off', // We're not using PropTypes
    'react/react-in-jsx-scope': 'off', // Not needed in Next.js
  },
};