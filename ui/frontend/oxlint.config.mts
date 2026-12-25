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

    // Handled by `noImplicitReturns` in tsconfig.json
    'typescript/consistent-return': 'off',

    // I like shadowing. Too bad there's no "ensure that the shadowing
    // variable comes from the shadowed variable" setting.
    'no-shadow': 'off',

    // Found during the transition to oxlint; should likely be addressed
    'no-await-in-loop': 'off',
    'typescript/no-floating-promises': 'off',
    'typescript/no-unnecessary-type-parameters': 'off',
    'typescript/no-unsafe-type-assertion': 'off',
  },
});
