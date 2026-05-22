# Segmented分段控制器1.24+

来源页面: https://sard.wzt.zone/components/segmented
源码位置: https://github.com/sutras/sard-uniapp/edit/main/packages/docs/components/segmented.md
导航分组: 表单组件
导航文本: Segmented 分段控制器 1.24+

抓取时间: 2026年5月21日

## 介绍
用于展示多个选项并允许用户选择其中单个选项。
## 引入
```js
import Segmented from 'sard-uniapp/components/segmented/segmented.vue'
```
## 代码演示
### 基础使用
使用 `v-model` 双向绑定当前值，使用 `options` 定义选项内容。
```vue
<template>
  <sar-segmented v-model="value" :options="options" />
</template>
<script setup lang="ts">
import { ref } from 'vue'
const options = ['Daily', 'Weekly', 'Monthly']
const value = ref('Daily')
</script>
```
### 尺寸
通过 `size` 属性来定义尺寸大小。
```vue
<template>
  <sar-segmented v-model="value" :options="options" :size="value" />
</template>
<script setup lang="ts">
import { type SegmentedSize } from 'sard-uniapp'
import { ref } from 'vue'
const options: SegmentedSize[] = ['small', 'middle', 'large']
const value = ref<SegmentedSize>('middle')
</script>
```
### 胶囊形状
使用 `shape="round"` 属性可定义胶囊形状。
```vue
<template>
  <sar-segmented v-model="value" :options="options" shape="round" />
</template>
<script setup lang="ts">
import { ref } from 'vue'
const options = ['Daily', 'Weekly', 'Monthly']
const value = ref('Daily')
</script>
```
### 设置图标
选项的 `icon` 属性可定义放置在 `label` 左边的图标。
```vue
<template>
  <sar-segmented v-model="value" :options="options" />
</template>
<script setup lang="ts">
import { ref } from 'vue'
const options = [
  {
    label: '首页',
    value: 'home',
    icon: 'house-door-fill',
    iconFamily: 'demo-icons',
  },
  {
    label: '购物车',
    value: 'card',
    icon: 'cart-fill',
    iconFamily: 'demo-icons',
  },
  {
    label: '消息',
    value: 'message',
    icon: 'chat-dots-fill',
    iconFamily: 'demo-icons',
  },
]
const value = ref('home')
</script>
```
### 只设置图标
可以不配置 `label` 而只配置 `icon`。
```vue
<template>
  <sar-segmented v-model="value" :options="options" />
  <view class="flex mt-20">
    <sar-segmented v-model="value" :options="options" />
  </view>
</template>
<script setup lang="ts">
import { ref } from 'vue'
const options = [
  {
    value: 'home',
    icon: 'house-door-fill',
    iconFamily: 'demo-icons',
  },
  {
    value: 'card',
    icon: 'cart-fill',
    iconFamily: 'demo-icons',
  },
  {
    value: 'message',
    icon: 'chat-dots-fill',
    iconFamily: 'demo-icons',
  },
]
const value = ref('home')
</script>
```
### 垂直方向
设置 `direction="vertical"` 属性可垂直排列分段器。
```vue
<template>
  <sar-space>
    <sar-segmented v-model="value" :options="options1" direction="vertical" />
    <sar-segmented v-model="value" :options="options2" direction="vertical" />
  </sar-space>
</template>
<script setup lang="ts">
import { ref } from 'vue'
const options1 = ['home', 'card', 'message']
const options2 = [
  {
    value: 'home',
    icon: 'house-door-fill',
    iconFamily: 'demo-icons',
  },
  {
    value: 'card',
    icon: 'cart-fill',
    iconFamily: 'demo-icons',
  },
  {
    value: 'message',
    icon: 'chat-dots-fill',
    iconFamily: 'demo-icons',
  },
]
const value = ref('home')
</script>
```
### 禁用
可在 `segmented` 上设置 `disabled` 禁用所有选项，或者在选项上设置 `disabled` 禁用单个选项。
如果置于表单组件中，也受表单组件 `disabled` 属性的影响。
```vue
<template>
  <sar-space direction="vertical">
    <sar-segmented v-model="value" :options="options" disabled />
    <sar-segmented v-model="value" :options="options" />
  </sar-space>
</template>
<script setup lang="ts">
import { ref } from 'vue'
const options = [
  { label: 'Daily', value: 'Daily' },
  { label: 'Weekly', value: 'Weekly', disabled: true },
  { label: 'Monthly', value: 'Monthly' },
]
const value = ref('Daily')
</script>
```
### 自定义内容
如果需要自定义内容，可使用 `segmented-item` 组件，需自定义循环和传递 `value` 属性。`options` 属性也需要传递，以便获取当前值的下标。
```vue
<template>
  <sar-segmented v-model="value" :options="options">
    <sar-segmented-item
      v-for="(option, index) in options"
      :key="index"
      :value="option.value"
    >
      <view class="flex flex-col items-center">
        <view>
          <sar-icon :name="option.icon" :family="option.iconFamily" />
        </view>
        <view>{{ option.label }}</view>
      </view>
    </sar-segmented-item>
  </sar-segmented>
</template>
<script setup lang="ts">
import { ref } from 'vue'
const options = [
  {
    label: '首页',
    value: 'home',
    icon: 'house-door-fill',
    iconFamily: 'demo-icons',
  },
  {
    label: '购物车',
    value: 'card',
    icon: 'cart-fill',
    iconFamily: 'demo-icons',
  },
  {
    label: '消息',
    value: 'message',
    icon: 'chat-dots-fill',
    iconFamily: 'demo-icons',
  },
]
const value = ref('home')
</script>
```
## API
### SegmentedProps
| 属性 | 描述 | 类型 | 默认值 |
| --- | --- | --- | --- |
| root-class | 组件根元素类名 | string | - |
| root-style | 组件根元素样式 | StyleValue | - |
| model-value | 绑定值 | any | - |
| disabled | 是否禁用 | boolean | false |
| readonly | 是否只读 | boolean | false |
| size | 组件大小 | 'small' \| 'middle' \| 'large' | 'middle' |
| direction | 展示的方向 | 'horizontal' \| 'vertical' | 'horizontal' |
| shape | 形状 | 'square' \| 'round' | 'square' |
| options | 选项的数据 | SegmentedOption[] | - |
| option-keys | 自定义 options 的 label、value 的字段 | OptionKeys | {label: 'label', value: 'value'} |
| validate-event | 是否触发表单验证 | boolean | true |
### SegmentedOption
```ts
type SegmentedOption =
  | {
      [key: PropertyKey]: any
    }
  | string
  | number
  | boolean
```
### OptionKeys
```ts
export interface OptionKeys {
  label?: string
  value?: string
}
```
### SegmentedSlots
| 插槽 | 描述 | 属性 |
| --- | --- | --- |
| default | 自定义默认内容 | - |
### SegmentedEmits
| 事件 | 描述 | 类型 |
| --- | --- | --- |
| update:model-value | 当所选值更改时触发 | (value: any) => void |
| change | 当所选值更改时触发 | (value: any) => void |
### SegmentedItemProps
| 属性 | 描述 | 类型 | 默认值 |
| --- | --- | --- | --- |
| root-class | 组件根元素类名 | string | - |
| root-style | 组件根元素样式 | StyleValue | - |
| label | 展示文本 | string \| number | - |
| value | 用于绑定的值 | string \| number \| boolean | - |
| icon | 图标 | string | - |
| icon-family | 图标字体 | string | - |
| icon-size | 图标大小 | string | - |
| disabled | 禁用状态 | boolean | false |
| readonly | 只读状态 | boolean | false |
### SegmentedItemSlots
| 插槽 | 描述 | 属性 |
| --- | --- | --- |
| default | 自定义默认内容 | - |
## 主题定制
### CSS 变量
```scss
page,
.sar-portal {
  --sar-segmented-min-height: 64rpx;
  --sar-segmented-large-min-height: 80rpx;
  --sar-segmented-small-min-height: 48rpx;
  --sar-segmented-padding: 2px;
  --sar-segmented-font-size: var(--sar-text-base);
  --sar-segmented-bg: var(--sar-secondary-bg);
  --sar-segmented-border-radius: var(--sar-rounded);
  --sar-segmented-pointer-bg: var(--sar-emphasis-bg);
  --sar-segmented-pointer-duration: var(--sar-duration);
  --sar-segmented-pointer-box-shadow: var(--sar-shadow-sm);
  --sar-segmented-item-padding: 24rpx;
  --sar-segmented-item-small-padding: 16rpx;
  --sar-segmented-item-color: var(--sar-secondary-color);
  --sar-segmented-item-active-bg: var(--sar-active-deep-bg);
  --sar-segmented-item-active-color: var(--sar-emphasis-color);
  --sar-segmented-item-label-margin-left: 12rpx;
}
```
