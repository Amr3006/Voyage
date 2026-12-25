import tseslint from 'typescript-eslint';

export default [
  { ignores: ['apps/mobile/android/**', 'apps/mobile/ios/**', 'apps/mobile/.expo/**', '**/dist/**', '**/.next/**', '**/next-env.d.ts'] },
  ...tseslint.configs.recommended,
  { files: ['**/*.cjs'], rules: { '@typescript-eslint/no-require-imports': 'off' } },
];
