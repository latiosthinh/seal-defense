// Lint the game (browser ES modules) and the Node tools: `npm run lint`.
import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['www/vendor/**', 'android/**', 'node_modules/**'] },
  js.configs.recommended,
  {
    files: ['www/js/**/*.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: { ...globals.browser } },
    rules: { 'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }] }
  },
  {
    files: ['tools/**/*.mjs', 'eslint.config.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: { ...globals.node } },
    rules: { 'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }] }
  }
];
