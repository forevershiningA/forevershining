/* eslint-disable @typescript-eslint/no-require-imports */

const nextCoreWebVitals = require('eslint-config-next/core-web-vitals');
const nextTypeScript = require('eslint-config-next/typescript');

module.exports = [
  {
    ignores: [
      'legacy/**',
      'old-dyo/**',
      'docs/**',
      'src/**',
      'archive/**',
      'scripts/**',
      'public/**',
      'test-results/**',
      'playwright-report/**',
      '.next/**',
      '.next*/**',
      '.tmp/**',
      'tmp/**',
      'private/dwg/**',
      'output/**',
      'database-exports/**',
      'logs/**',
      'm3d/**',
      'gsc/**',
      'next-env.d.ts',
      'node_modules/**',
    ],
  },
  ...nextCoreWebVitals,
  ...nextTypeScript,
  {
    files: ['**/*.{js,jsx,mjs,ts,tsx,mts,cts}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'react-hooks/exhaustive-deps': 'warn',
      'react-hooks/error-boundaries': 'off',
      'react-hooks/immutability': 'off',
      'react-hooks/preserve-manual-memoization': 'off',
      'react-hooks/purity': 'off',
      'react-hooks/refs': 'off',
      'react-hooks/set-state-in-effect': 'off',
      'react/no-unescaped-entities': 'off',
    },
  },
];
