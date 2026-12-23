import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

// File size limit of .claude/rules/clean-code.md: 300 lines without blanks or
// comments. The exempt files below are the ones that rule names.
const MAX_FILE_LINES = 300;

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/lib/**',
      '**/build/**',
      '**/.expo/**',
      '**/android/**',
      '**/ios/**',
      'practice/**',
      '**/*.config.js',
      '**/metro.config.js',
      '**/babel.config.js',
      '**/index.js',
      // Node scripts and test stubs, outside the app code.
      '.claude/**',
      '**/*.cjs',
      '**/testing/**/*.js',
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    // Only the two classic hooks rules: the React Compiler rules that v7 adds
    // to its preset flag the usual `Animated` patterns of this app.
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
  {
    files: ['scripts/**/*.mjs'],
    languageOptions: {
      globals: {
        process: 'readonly',
        console: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        URL: 'readonly',
      },
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      // `tsc` does not report an unused import, this does.
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      // `require('./logo.png')` is how React Native loads an image.
      '@typescript-eslint/no-require-imports': [
        'error',
        { allow: ['\\.(png|jpe?g|gif|webp)$'] },
      ],
      'max-lines': [
        'error',
        { max: MAX_FILE_LINES, skipBlankLines: true, skipComments: true },
      ],
    },
  },
  {
    files: [
      '**/__tests__/**',
      '**/testing/**',
      '**/strings.ts',
      '**/theme/**',
      '**/iconShapes.ts',
    ],
    rules: { 'max-lines': 'off' },
  }
);
