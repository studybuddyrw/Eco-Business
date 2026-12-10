import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist', 'dist-check', 'src/components/reactbits'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx,jsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
      // Third-party and generated code is ignored above; in first-party code
      // unused values are reported as warnings so lint stays usable.
      '@typescript-eslint/no-unused-vars': 'warn',
      'no-unused-vars': 'off',
    },
  },
  {
    // Vendored third-party components (React Bits / community sources) keep
    // their own @ts-nocheck; everything else in them is still linted.
    files: [
      'src/components/text/SplitText.tsx',
      'src/components/backgrounds/MicroSlats.tsx',
      'src/components/backgrounds/GhostFibers.tsx',
    ],
    rules: {
      '@typescript-eslint/ban-ts-comment': 'off',
    },
  },
)
