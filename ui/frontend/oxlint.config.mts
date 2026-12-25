import { defineConfig } from 'oxlint';

export default defineConfig({
  options: {
    typeAware: true,
    typeCheck: true,
  },

  plugins: ['typescript', 'react'],

  jsPlugins: [
    {
      name: 'eslint-js',
      specifier: 'oxlint-plugin-eslint',
    },
  ],

  categories: {
    correctness: 'error',
    suspicious: 'warn',
    perf: 'warn',
  },

  rules: {
    'eslint-js/no-restricted-syntax': [
      'error',
      {
        message: 'Use `useAppDispatch` instead',
        selector: 'CallExpression[callee.name="useDispatch"]',
      },
      {
        message: 'Use `useAppSelector` instead',
        selector: 'CallExpression[callee.name="useSelector"]',
      },
    ],

    'no-use-before-define': [
      'error',
      {
        functions: false,
        variables: false,
      },
    ],

    'react/jsx-boolean-value': ['error', 'never'],

    // Found during the transition to oxlint; should likely be addressed
    'no-await-in-loop': 'off',
    'no-shadow': 'off',
    'no-underscore-dangle': 'off',
    'no-unused-vars': 'off',
    'no-useless-concat': 'off',
    'react/exhaustive-effect-dependencies': 'off',
    'react/no-unstable-nested-components': 'off',
    'typescript/consistent-return': 'off',
    'typescript/no-floating-promises': 'off',
    'typescript/no-redundant-type-constituents': 'off',
    'typescript/no-unnecessary-template-expression': 'off',
    'typescript/no-unnecessary-type-arguments': 'off',
    'typescript/no-unnecessary-type-parameters': 'off',
    'typescript/no-unsafe-enum-comparison': 'off',
    'typescript/no-unsafe-type-assertion': 'off',
  },
});
