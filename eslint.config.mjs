import tseslint from 'typescript-eslint';

export default [
  { ignores: ['**/dist/**'] },
  ...tseslint.configs.recommended,
  { files: ['**/*.cjs'], rules: { '@typescript-eslint/no-require-imports': 'off' } },
];
