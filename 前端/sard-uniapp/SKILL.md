---
name: sard-uniapp
description: "Use when building, debugging, or documenting Sard Uniapp in uni-app + Vue 3 projects: component usage, API props/slots/events, theme CSS variables, easycom setup, dark mode, i18n, request/router/store utilities, or migration from the Sard Uniapp docs."
---

# Sard Uniapp

Use this skill for Sard Uniapp UI work in `uni-app + Vue 3` projects. It bundles a local snapshot of the Sard Uniapp documentation: 117 component pages, 8 guide pages, and 13 utility pages.

## Workflow

1. Identify whether the request is about setup, a component, theming, or a utility.
2. Search the bundled docs before answering or editing code:
   ```bash
   node C:\Users\Administrator\.codex\skills\sard-uniapp\scripts\find-docs.mjs <query> [--section guide|components|utilities] [--limit 10] [--show]
   ```
3. Read only the relevant reference pages from `references/docs/`.
4. Apply the docs to the user's project, matching existing `uni-app`, Vue, TypeScript, Sass, and `easycom` conventions.
5. For code edits, verify imports, component names, `v-model` event names, CSS variable scope, and platform-specific notes.

## Reference Map

- `references/page-index.md`: first stop for all pages, groups, API section names, and source URLs.
- `references/search-index.json`: machine-readable index used by `scripts/find-docs.mjs`.
- `references/docs/guide__quickstart.md`: install, `sass`, `vite.optimizeDeps.exclude`, `easycom`, global types, global styles.
- `references/docs/guide__theme.md`: common CSS variables and component CSS variable customization.
- `references/docs/guide__dark-mode.md`: dark mode enablement and dynamic dark mode.
- `references/docs/guide__i18n.md`: language packs, `useLocaleProvide`, `useLocale`, `useTranslate`.
- `references/docs/guide__config.md`: global default config with `setConfig`, `setConfigs`, `defaultConfig`.
- `references/docs/utilities__request.md`: request wrapper, interceptors, retry, upload, download, abort.
- `references/docs/utilities__router.md`: router wrapper and route guards.
- `references/docs/utilities__store.md`: global state.
- `references/docs/utilities__persist.md`: storage persistence.
- `references/docs/components__<name>.md`: component examples, `Props`, `Slots`, `Emits`, command APIs, CSS variables.

## Search Patterns

Use these targeted queries:

```bash
node scripts/find-docs.mjs button --section components
node scripts/find-docs.mjs model-value --section components --show
node scripts/find-docs.mjs update:model-value --section components
node scripts/find-docs.mjs css variables button --section components
node scripts/find-docs.mjs easycom --section guide --show
node scripts/find-docs.mjs request retry --section utilities --show
```

If the query is an attribute or event name, search exact kebab-case first (`model-value`, `root-class`, `update:model-value`). The search script also scans document bodies, so it can find props and code examples that are not in page titles.

## Project Setup Checks

When adding Sard Uniapp to a project, confirm these items from `guide__quickstart.md`:

- Install `sass` and `sard-uniapp`.
- For Vite, exclude `sard-uniapp` from dependency pre-bundling.
- Configure `pages.json` `easycom.custom` for `^sar-(.*)`.
- Add global component types for editor/type support.
- Import global styles from `sard-uniapp/index.scss` or the HBuilderX `uni_modules` path.
- For `mp-alipay`, set style isolation to `shared`.

## Component Implementation Rules

- Prefer `easycom` usage like `<sar-button>` over manual local registration unless the project already imports components explicitly.
- Use the component page's API table for prop names and types. Do not infer event names; read the `Emits` section.
- For two-way binding, check whether the doc uses default `v-model`, argument form such as `v-model:visible`, or event names like `update:model-value`.
- For popout/input variants, check both the base component and the `Input`/`Popout` page because props and events often differ.
- For command-style APIs such as Dialog, Toast, Notify, or ActionSheet agents, read the component page's command or agent API section before writing code.
- For styling, prefer documented CSS variables under `page, .sar-portal` and component-specific `--sar-*` variables over brittle deep selectors.

## Platform Notes

- Sard Uniapp targets `uni-app + vue3` and web-style capabilities.
- The docs state support for `vue3`, `chrome`, `safari`, WeChat, Alipay, and `app-vue`.
- The docs state no support for `vue2`, `app-nvue`, `app-android`, `app-ios`, `app-harmony`, `uni-app-x`, or Skyline.

## Maintenance

If the bundled docs are refreshed, run:

```bash
node scripts/build-index.mjs
node scripts/validate-skill.mjs
```

Then run the system validator:

```bash
python C:\Users\Administrator\.codex\skills\.system\skill-creator\scripts\quick_validate.py C:\Users\Administrator\.codex\skills\sard-uniapp
```
