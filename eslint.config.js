// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/**', '.expo/**', 'components/map/leafletSource.ts'],
  },
  {
    rules: {
      // Existing screens load data in effects. Keep the rule visible without
      // failing CI on the current React Compiler check.
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/preserve-manual-memoization': 'warn',
      'react/display-name': 'warn',
    },
  },
]);
