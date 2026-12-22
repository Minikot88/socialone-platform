import vue from 'eslint-plugin-vue'
import ts from 'typescript-eslint'

export default [
  { ignores: ['dist/**', 'node_modules/**'] },
  ...ts.configs.recommended,
  ...vue.configs['flat/essential'],
  {
    files: ['**/*.vue'],
    languageOptions: { parserOptions: { parser: ts.parser } },
    rules: {
      // Single-word route page names are an existing project convention.
      'vue/multi-word-component-names': ['error', { ignores: ['Account', 'Content', 'Games', 'Help', 'Portal', 'Shop', 'Storefront', 'Button', 'Badge', 'Dialog', 'Skeleton', 'Sonner'] }],
    },
  },
  {
    // Nuxt derives route and layout names from their filenames.
    files: ['app/pages/**/*.vue', 'app/layouts/**/*.vue'],
    rules: { 'vue/multi-word-component-names': 'off' },
  },
]
