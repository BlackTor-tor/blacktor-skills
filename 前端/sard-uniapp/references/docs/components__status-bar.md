# StatusBar状态栏1.12+

来源页面: https://sard.wzt.zone/components/status-bar
源码位置: https://github.com/sutras/sard-uniapp/edit/main/packages/docs/components/status-bar.md
导航分组: 布局
导航文本: StatusBar 状态栏 1.12+

抓取时间: 2026年5月21日

## 介绍
用于自定义导航栏时的状态栏占位，`Navbar`、`Notify` 等定位在顶部的元素会使用到。
状态栏高度是通过 `uni.getSystemInfoSync().statusBarHeight` 获取的，在 `app`, `h5` 和小程序都可以直接使用，在 `h5` 端状态栏高度为 0，其他两个端为设备的状态栏的高度。
```ts
app
```
:::
## 引入
```js
import StatusBar from 'sard-uniapp/components/status-bar/status-bar.vue'
```
## 代码演示
### 基础使用
```vue
<template>
  <sar-status-bar />
</template>
```
## API
### StatusBarProps
| 属性 | 描述 | 类型 | 默认值 |
| --- | --- | --- | --- |
| root-class | 组件根元素类名 | string | - |
| root-style | 组件根元素样式 | StyleValue | - |
| height | 手动设置状态栏高度， | string | - |
| reverse | 设置宽度而不是高度 | boolean | false |
### StatusBarSlots
| 插槽 | 描述 | 属性 |
| --- | --- | --- |
| default | 自定义默认内容 | - |
