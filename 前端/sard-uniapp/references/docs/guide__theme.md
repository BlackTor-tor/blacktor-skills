# 定制主题

来源页面: https://sard.wzt.zone/guide/theme
源码位置: https://github.com/sutras/sard-uniapp/edit/main/packages/docs/guide/theme.md
导航分组: 进阶
导航文本: 定制主题

抓取时间: 2026年5月21日

## 介绍
`sard-uniapp` 把组件可定制的 css 声明值通过 css 变量表示，并将通用 css 变量和组件 css 变量声明在 `page` 和 `.sar-portal` 选择器下，并保存在 `sard-uniapp/index.scss` 文件（暗黑主题声明保存在 `sard-uniapp/dark.scss` 文件）。
`.sar-portal` 节点的内容是通过 `root-portal` 或 `teleport` 传送到当前页面外的弹出框内容，包括 `popup` 、基于 `popup` 的 `action-sheet、dialog、notify、popout、share-sheet、toast` 和基于 `popout` 的 `*-input` 等组件。
自定义主题的方式是覆盖 `page` 和 `.sar-portal` 的样式声明：
```html
<!-- App.vue -->
<style lang="scss">
  @import 'sard-uniapp/index.scss';
  @import 'sard-uniapp/dark.scss';
  page,
  .sar-portal {
    --sar-primary: red;
  }
</style>
```
局部自定义主题：
```html
<sar-button>button</sar-button>
<view style="--sar-primary: green;">
  <sar-button>button</sar-button>
</view>
```
## 通用 CSS 变量
```scss
page,
.sar-portal {
  // # 灰度值
  --sar-white: #{$sar-white};
  --sar-gray-100: #{$sar-gray-100};
  --sar-gray-200: #{$sar-gray-200};
  --sar-gray-300: #{$sar-gray-300};
  --sar-gray-400: #{$sar-gray-400};
  --sar-gray-500: #{$sar-gray-500};
  --sar-gray-600: #{$sar-gray-600};
  --sar-gray-700: #{$sar-gray-700};
  --sar-gray-800: #{$sar-gray-800};
  --sar-gray-900: #{$sar-gray-900};
  --sar-black: #{$sar-black};
  // # 灰度值 rgb
  --sar-white-rgb: #{hex-to-rgb($sar-white)};
  --sar-gray-100-rgb: #{hex-to-rgb($sar-gray-100)};
  --sar-gray-200-rgb: #{hex-to-rgb($sar-gray-200)};
  --sar-gray-300-rgb: #{hex-to-rgb($sar-gray-300)};
  --sar-gray-400-rgb: #{hex-to-rgb($sar-gray-400)};
  --sar-gray-500-rgb: #{hex-to-rgb($sar-gray-500)};
  --sar-gray-600-rgb: #{hex-to-rgb($sar-gray-600)};
  --sar-gray-700-rgb: #{hex-to-rgb($sar-gray-700)};
  --sar-gray-800-rgb: #{hex-to-rgb($sar-gray-800)};
  --sar-gray-900-rgb: #{hex-to-rgb($sar-gray-900)};
  --sar-black-rgb: #{hex-to-rgb($sar-black)};
  // # 基础颜色
  --sar-blue: #{$sar-blue};
  --sar-indigo: #{$sar-indigo};
  --sar-purple: #{$sar-purple};
  --sar-pink: #{$sar-pink};
  --sar-red: #{$sar-red};
  --sar-orange: #{$sar-orange};
  --sar-yellow: #{$sar-yellow};
  --sar-green: #{$sar-green};
  --sar-teal: #{$sar-teal};
  --sar-cyan: #{$sar-cyan};
  // # 基础颜色 rgb
  --sar-blue-rgb: #{hex-to-rgb($sar-blue)};
  --sar-indigo-rgb: #{hex-to-rgb($sar-indigo)};
  --sar-purple-rgb: #{hex-to-rgb($sar-purple)};
  --sar-pink-rgb: #{hex-to-rgb($sar-pink)};
  --sar-red-rgb: #{hex-to-rgb($sar-red)};
  --sar-orange-rgb: #{hex-to-rgb($sar-orange)};
  --sar-yellow-rgb: #{hex-to-rgb($sar-yellow)};
  --sar-green-rgb: #{hex-to-rgb($sar-green)};
  --sar-teal-rgb: #{hex-to-rgb($sar-teal)};
  --sar-cyan-rgb: #{hex-to-rgb($sar-cyan)};
  // # 主题色
  --sar-primary: var(--sar-blue);
  --sar-secondary: var(--sar-gray-600);
  --sar-success: var(--sar-green);
  --sar-info: var(--sar-cyan);
  --sar-warning: var(--sar-yellow);
  --sar-danger: var(--sar-red);
  --sar-neutral: var(--sar-gray-700);
  // # 主题色 rgb
  --sar-primary-rgb: var(--sar-blue-rgb);
  --sar-secondary-rgb: var(--sar-gray-600-rgb);
  --sar-success-rgb: var(--sar-green-rgb);
  --sar-info-rgb: var(--sar-cyan-rgb);
  --sar-warning-rgb: var(--sar-yellow-rgb);
  --sar-danger-rgb: var(--sar-red-rgb);
  --sar-neutral-rgb: var(--sar-gray-700-rgb);
  // # 主题色 深文本
  --sar-primary-text: #{color.scale($sar-blue, $blackness: 20%)};
  --sar-secondary-text: #{color.scale($sar-gray-600, $blackness: 20%)};
  --sar-success-text: #{color.scale($sar-green, $blackness: 10%)};
  --sar-info-text: #{color.scale($sar-cyan, $blackness: 20%)};
  --sar-warning-text: #{color.scale($sar-yellow, $blackness: 20%)};
  --sar-danger-text: #{color.scale($sar-red, $blackness: 20%)};
  // # 灰度场景色
  --sar-body-color: var(--sar-gray-900);
  --sar-body-bg: var(--sar-gray-100);
  --sar-secondary-color: var(--sar-gray-700);
  --sar-secondary-bg: var(--sar-gray-200);
  --sar-tertiary-color: var(--sar-gray-600);
  --sar-tertiary-bg: var(--sar-gray-300);
  // deprecated 1.20+
  --sar-quaternary-color: var(--sar-gray-500);
  // deprecated 1.20+
  --sar-quaternary-bg: var(--sar-gray-400);
  --sar-fourth-color: var(--sar-gray-500);
  --sar-fourth-bg: var(--sar-gray-400);
  --sar-emphasis-color: var(--sar-black);
  --sar-emphasis-bg: var(--sar-white);
  --sar-border-color: var(--sar-gray-300);
  --sar-active-bg: var(--sar-gray-200);
  --sar-active-deep-bg: var(--sar-gray-300);
  // # 灰度场景色 rgb
  --sar-body-color-rgb: var(--sar-gray-900-rgb);
  --sar-body-bg-rgb: var(--sar-gray-100-rgb);
  --sar-secondary-color-rgb: var(--sar-gray-700-rgb);
  --sar-secondary-bg-rgb: var(--sar-gray-200-rgb);
  --sar-tertiary-color-rgb: var(--sar-gray-600-rgb);
  --sar-tertiary-bg-rgb: var(--sar-gray-300-rgb);
  // deprecated 1.20+
  --sar-quaternary-color-rgb: var(--sar-gray-500-rgb);
  // deprecated 1.20+
  --sar-quaternary-bg-rgb: var(--sar-gray-400-rgb);
  --sar-fourth-color-rgb: var(--sar-gray-500-rgb);
  --sar-fourth-bg-rgb: var(--sar-gray-400-rgb);
  --sar-emphasis-color-rgb: var(--sar-black-rgb);
  --sar-emphasis-bg-rgb: var(--sar-white-rgb);
  --sar-border-color-rgb: var(--sar-gray-300-rgb);
  --sar-active-bg-rgb: var(--sar-gray-200-rgb);
  // # 边框 1.20+
  --sar-border-style: solid;
  --sar-border-width: 1px;
  // # 圆角
  --sar-rounded-xs: 4rpx;
  --sar-rounded-sm: 8rpx;
  --sar-rounded: 12rpx;
  --sar-rounded-lg: 20rpx;
  --sar-rounded-xl: 28rpx;
  --sar-rounded-full: 9999px;
  // # 字体
  --sar-font-sans:
    system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial,
    'Noto Sans', 'Liberation Sans', sans-serif, 'Apple Color Emoji',
    'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji';
  --sar-font-serif: ui-serif, Georgia, Cambria, 'Times New Roman', Times, serif;
  --sar-font-mono:
    SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
    monospace;
  // # 字号
  --sar-text-xs: 20rpx;
  --sar-text-sm: 24rpx;
  --sar-text-base: 28rpx;
  --sar-text-lg: 32rpx;
  --sar-text-xl: 48rpx;
  --sar-text-2xl: 64rpx;
  // # 字重
  --sar-font-bold: 700;
  --sar-font-normal: 400;
  --sar-font-light: 300;
  // # 行高
  --sar-leading-none: 1;
  --sar-leading-tight: 1.25;
  --sar-leading-snug: 1.375;
  --sar-leading-normal: 1.5;
  --sar-leading-relaxed: 1.625;
  --sar-leading-loose: 2;
  // # 阴影
  --sar-shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  --sar-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
  --sar-shadow-md:
    0 2px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
  --sar-shadow-lg:
    0 3px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
  --sar-shadow-xl:
    0 5px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1);
  --sar-shadow-2xl: 0 10px 50px -12px rgb(0 0 0 / 0.25);
  --sar-shadow-inner: inset 0 2px 4px 0 rgb(0 0 0 / 0.05);
  --sar-shadow-dragging:
    0 0 2px 0 rgb(0 0 0 / 0.1), 0 2px 12px rgb(0 0 0 / 0.2);
  --sar-scroll-shadow-start: inset 0 10px 10px -10px rgba(0, 0, 0, 0.1);
  --sar-scroll-shadow-end: inset 0 -10px 10px -10px rgba(0, 0, 0, 0.1);
  // # 黑色遮罩
  --sar-mask-legible: rgba(0, 0, 0, 0.1);
  --sar-mask: rgba(0, 0, 0, 0.5);
  --sar-mask-illegible: rgba(0, 0, 0, 0.7);
  // # 白色遮罩
  --sar-mask-white-legible: rgba(255, 255, 255, 0.3);
  --sar-mask-white: rgba(255, 255, 255, 0.5);
  --sar-mask-white-illegible: rgba(255, 255, 255, 0.7);
  // # 禁用状态
  --sar-disabled-pointer-events: none;
  --sar-disabled-opacity: 0.6;
  --sar-disabled-cursor: not-allowed;
  --sar-disabled-filter: grayscale(100%);
  --sar-disabled-color: var(--sar-gray-500);
  --sar-disabled-bg: var(--sar-gray-400);
  --sar-disabled-shallow-bg: var(--sar-gray-200);
  --sar-disabled-deep-bg: var(--sar-gray-500);
  --sar-disabled-border-color: var(--sar-gray-400);
  // # 按下状态
  --sar-active-opacity: 0.5;
  // # 加载状态
  --sar-loading-pointer-events: none;
  --sar-loading-opacity: 0.6;
  --sar-loading-cursor: wait;
  // # 过渡时间
  --sar-duration-slow: 500ms;
  --sar-duration: 300ms;
  --sar-duration-fast: 150ms;
}
```
## 通用 CSS 变量 - 暗黑模式
```scss
@include theme-dark {
  --sar-neutral: var(--sar-gray-400);
  // # 灰度场景色
  --sar-body-color: var(--sar-gray-100);
  --sar-body-bg: var(--sar-black);
  --sar-secondary-color: var(--sar-gray-300);
  --sar-secondary-bg: var(--sar-gray-700);
  --sar-tertiary-color: var(--sar-gray-500);
  --sar-tertiary-bg: var(--sar-gray-600);
  --sar-fourth-color: var(--sar-gray-600);
  --sar-fourth-bg: var(--sar-gray-500);
  // deprecated 1.20+
  --sar-quaternary-color: var(--sar-gray-600);
  // deprecated 1.20+
  --sar-quaternary-bg: var(--sar-gray-500);
  --sar-emphasis-color: var(--sar-white);
  --sar-emphasis-bg: var(--sar-gray-900);
  --sar-border-color: var(--sar-gray-700);
  --sar-active-bg: var(--sar-gray-700);
  --sar-active-deep-bg: var(--sar-gray-600);
  // # 灰度场景色 rgb
  --sar-body-color-rgb: var(--sar-gray-300-rgb);
  --sar-body-bg-rgb: var(--sar-gray-900-rgb);
  --sar-secondary-color-rgb: var(--sar-gray-400-rgb);
  --sar-secondary-bg-rgb: var(--sar-gray-700-rgb);
  --sar-tertiary-color-rgb: var(--sar-gray-500-rgb);
  --sar-tertiary-bg-rgb: var(--sar-gray-700-rgb);
  --sar-fourth-color-rgb: var(--sar-gray-600-rgb);
  --sar-fourth-bg-rgb: var(--sar-gray-700-rgb);
  // deprecated 1.20+
  --sar-quaternary-color-rgb: var(--sar-gray-600-rgb);
  // deprecated 1.20+
  --sar-quaternary-bg-rgb: var(--sar-gray-700-rgb);
  --sar-emphasis-color-rgb: var(--sar-white-rgb);
  --sar-emphasis-bg-rgb: var(--sar-gray-900-rgb);
  --sar-border-color-rgb: var(--sar-gray-600-rgb);
  --sar-active-bg-rgb: var(--sar-gray-700-rgb);
  // # 阴影
  --sar-shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.1);
  --sar-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.2), 0 1px 2px -1px rgb(0 0 0 / 0.2);
  --sar-shadow-md:
    0 2px 6px -1px rgb(0 0 0 / 0.2), 0 2px 4px -2px rgb(0 0 0 / 0.1);
  --sar-shadow-lg:
    0 5px 15px -3px rgb(0 0 0 / 0.2), 0 4px 6px -4px rgb(0 0 0 / 0.1);
  --sar-shadow-xl:
    0 10px 25px -5px rgb(0 0 0 / 0.25), 0 8px 10px -6px rgb(0 0 0 / 0.1);
  --sar-shadow-2xl: 0 15px 50px -12px rgb(0 0 0 / 0.5);
  --sar-shadow-inner: inset 0 2px 4px 0 rgb(0 0 0 / 0.1);
  // # 禁用状态
  --sar-disabled-pointer-events: none;
  --sar-disabled-opacity: 0.6;
  --sar-disabled-cursor: not-allowed;
  --sar-disabled-filter: grayscale(100%);
  --sar-disabled-color: var(--sar-gray-600);
  --sar-disabled-bg: var(--sar-gray-400);
  --sar-disabled-shallow-bg: var(--sar-gray-700);
  --sar-disabled-deep-bg: var(--sar-gray-500);
  --sar-disabled-border-color: var(--sar-gray-600);
}
```
## 组件 CSS 变量
组件介绍页面底部都会展示对应组件的 css 变量，例如：跳转到 [按钮组件介绍页](https://sard.wzt.zone/components/button#css%E5%8F%98%E9%87%8F)
