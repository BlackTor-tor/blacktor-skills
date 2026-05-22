# Loading加载

来源页面: https://sard.wzt.zone/components/loading
源码位置: https://github.com/sutras/sard-uniapp/edit/main/packages/docs/components/loading.md
导航分组: 反馈组件
导航文本: Loading 加载

抓取时间: 2026年5月21日

## 介绍
表示处理中的状态。
## 引入
```js
import Button from 'sard-uniapp/components/loading/loading.vue'
```
## 代码演示
### 基础使用
```vue
<template>
  <sar-loading />
</template>
```
### 加载类型
使用`type`属性设置不同类型。
```vue
<template>
  <sar-loading type="circular" />
  <sar-loading type="clock" />
</template>
```
### 加载文案
通过`text`属性或者默认插槽展示文字。
```vue
<template>
  <sar-loading text="text..."></sar-loading>
  <sar-loading>slot text...</sar-loading>
</template>
```
### 垂直排布
通过`vertical`属性设置图标和文字垂直排布。
```vue
<template>
  <sar-loading vertical>加载中...</sar-loading>
</template>
```
### 加载尺寸
`size`属性设置图标大小，`textSize`属性设置文字大小。
```vue
<template>
  <sar-loading size="48rpx" text-size="36rpx" text="加载中" />
</template>
```
### 自定义颜色
`color`属性设置图标颜色，`textColor`属性设置文字颜色。
```vue
<template>
  <sar-loading
    color="var(--sar-primary)"
    text-color="var(--sar-primary)"
    text="加载中"
  />
</template>
```
### 自定义图标
通过 `circular` 插槽可以自定义加载图标。
```vue
<template>
  <sar-loading size="48rpx">
    <template #circular>
      <sar-icon family="demo-icons" name="arrow-clockwise"></sar-icon>
    </template>
  </sar-loading>
</template>
```
## API
### LoadingProps
| 属性 | 描述 | 类型 | 默认值 |
| --- | --- | --- | --- |
| root-class | 组件根元素类名 | string | - |
| root-style | 组件根元素样式 | StyleValue | - |
| type | 加载类型 | 'clock' \| 'circular' | 'circular' |
| color | 加载颜色 | string | - |
| size | 图标尺寸 | string | - |
| text | 图标文字 | string | - |
| text-color | 文字颜色 | string | - |
| text-size | 文字尺寸 | string | - |
| vertical | 是否垂直排列图标和文案 | boolean | false |
| animated | 是否开启加载动画 | boolean | true |
| progress | 当前加载的进度 | number | 1 |
### LoadingSlots
| 插槽 | 描述 | 属性 |
| --- | --- | --- |
| default | 自定义加载文字内容 | - |
| circular | 自定义 circular 类型的图标 | - |
## 主题定制
### CSS 变量
```scss
page,
.sar-portal {
  --sar-loading-icon-animation-duration: 0.8s;
  --sar-loading-scale-width: 9.38%;
  --sar-loading-scale-min-width: 2px;
  --sar-loading-scale-scale-x: 0.75;
  --sar-loading-scale-height: 28%;
  --sar-loading-scale-border-radius: 40%;
  --sar-loading-text-margin-left: 16rpx;
  --sar-loading-text-vertical-margin-top: 16rpx;
}
```
