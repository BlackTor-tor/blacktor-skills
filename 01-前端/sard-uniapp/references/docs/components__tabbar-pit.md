# TabbarPit标签栏占位1.16+

来源页面: https://sard.wzt.zone/components/tabbar-pit
源码位置: https://github.com/sutras/sard-uniapp/edit/main/packages/docs/components/tabbar-pit.md
导航分组: 导航组件
导航文本: TabbarPit 标签栏占位 1.16+

抓取时间: 2026年5月21日

## 介绍
配合Tabbar组件使用，用于占位。
## 引入
```js
import TabbarPit from 'sard-uniapp/components/tabbar-pit/tabbar-pit.vue'
```
## 代码演示
### 基础使用
在页面放置，即可占据一个和 `Tabbar` 组件高度一致的坑。
```vue
<template>
  <sar-tabbar-pit />
</template>
```
### 底部安全距离
如果要撑开一个 `Tabbar` 高度 + `env(safe-area-inset-bottom)`，可以设置 `safe-area-inset-bottom` 属性。
```vue
<template>
  <sar-tabbar-pit safe-area-inset-bottom />
</template>
```
## API
### TabbarPitProps
| 属性 | 描述 | 类型 | 默认值 |
| --- | --- | --- | --- |
| root-class | 组件根元素类名 | string | - |
| root-style | 组件根元素样式 | StyleValue | - |
| safe-area-inset-bottom | 是否开启底部安全区适配 | boolean | false |
