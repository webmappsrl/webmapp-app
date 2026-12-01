// @ts-check
// Configurazione flat di ESLint 10 (oc:9073). Sostituisce `.eslintrc.json`, che estendeva le
// config `ng-cli-compat` non più esistenti in `@angular-eslint`: al loro posto ci sono le config
// consigliate di `angular-eslint` e `typescript-eslint`. Le regole del team sono riportate
// invariate.
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');
const jsdoc = require('eslint-plugin-jsdoc');

module.exports = tseslint.config(
  {
    // I submodule hanno convenzioni proprie (wm-types senza prefisso `I`, selettori `wm-`): le
    // regole di questo prodotto li segnalerebbero nella direzione sbagliata (oc:9073).
    ignores: ['projects/**/*', 'src/app/shared/**/*'],
  },
  {
    files: ['**/*.ts'],
    extends: [
      ...tseslint.configs.recommended,
      ...angular.configs.tsRecommended,
      jsdoc.configs['flat/recommended'],
    ],
    processor: angular.processInlineTemplates,
    settings: {
      jsdoc: {
        tagNamePreference: {
          param: 'param',
          returns: 'returns',
          throws: 'throws',
        },
      },
    },
    rules: {
      '@angular-eslint/component-class-suffix': ['error', {suffixes: ['Page', 'Component']}],
      '@angular-eslint/component-selector': [
        'error',
        {type: 'element', prefix: 'webmapp', style: 'kebab-case'},
      ],
      '@angular-eslint/directive-selector': [
        'error',
        {type: 'attribute', prefix: 'webmapp', style: 'camelCase'},
      ],
      'no-underscore-dangle': 'off',
      curly: 'off',
      'one-var': 'off',
      'arrow-body-style': 'off',
      '@typescript-eslint/no-inferrable-types': 'off',
      '@angular-eslint/no-input-rename': 'off',
      '@angular-eslint/no-output-rename': 'off',
      '@typescript-eslint/naming-convention': [
        'error',
        {
          selector: 'default',
          format: ['camelCase'],
          leadingUnderscore: 'allow',
          trailingUnderscore: 'forbid',
        },
        {
          selector: 'variable',
          format: ['camelCase'],
          leadingUnderscore: 'allow',
          trailingUnderscore: 'forbid',
        },
        {
          selector: 'variable',
          format: ['camelCase'],
          modifiers: ['const', 'exported'],
          leadingUnderscore: 'allow',
          trailingUnderscore: 'forbid',
        },
        {
          selector: 'interface',
          format: ['PascalCase'],
          leadingUnderscore: 'forbid',
          prefix: ['I'],
        },
        {
          selector: 'enum',
          format: ['PascalCase'],
          leadingUnderscore: 'forbid',
          prefix: ['E'],
        },
        {
          selector: 'enumMember',
          format: ['UPPER_CASE'],
          leadingUnderscore: 'forbid',
          trailingUnderscore: 'forbid',
        },
        {
          selector: 'memberLike',
          modifiers: ['private'],
          format: ['camelCase'],
          leadingUnderscore: 'require',
        },
        {
          selector: 'typeLike',
          format: ['PascalCase'],
          leadingUnderscore: 'forbid',
          trailingUnderscore: 'forbid',
        },
      ],
      'jsdoc/require-param-description': 'off',
      'jsdoc/require-returns-description': 'off',
      'jsdoc/require-throws': 'warn',
      'jsdoc/require-jsdoc': [
        'warn',
        {
          require: {
            ArrowFunctionExpression: false,
            ClassDeclaration: false,
            ClassExpression: false,
            FunctionDeclaration: true,
            MethodDefinition: true,
          },
          checkConstructors: false,
          checkGetters: false,
          checkSetters: false,
        },
      ],
    },
  },
  {
    files: ['**/*.html'],
    extends: [...angular.configs.templateRecommended],
    rules: {},
  },
);
