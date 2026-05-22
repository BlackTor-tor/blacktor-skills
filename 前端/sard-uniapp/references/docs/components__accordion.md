# Accordion手风琴

来源页面: https://sard.wzt.zone/components/accordion
源码位置: https://github.com/sutras/sard-uniapp/edit/main/packages/docs/components/accordion.md
导航分组: 数据展示
导航文本: Accordion 手风琴

抓取时间: 2026年5月21日

## 介绍
通过折叠收纳内容，允许同时展开一个或多个。
## 引入
```js
import Accordion from 'sard-uniapp/components/accordion/accordion.vue'
import AccordionItem from 'sard-uniapp/components/accordion-item/accordion-item.vue'
```
## 代码演示
### 基础使用
为手风琴每一个面板添加一个 `name` 属性，使用 `v-model` 绑定展开的面板。
```vue
<template>
  <sar-accordion v-model="value">
    <sar-accordion-item title="标题1" name="1" extra="额外内容">
      内容1
    </sar-accordion-item>
    <sar-accordion-item title="标题2" name="2">内容2</sar-accordion-item>
    <sar-accordion-item title="标题3" name="3">内容3</sar-accordion-item>
  </sar-accordion>
</template>
<script setup lang="ts">
import { ref } from 'vue'
const value = ref('1')
</script>
```
### 展开多个
设置 `multiple` 属性可以同时展开多个面板，此时 `v-model` 要绑定一个数组。
```vue
<template>
  <sar-accordion v-model="value" multiple>
    <sar-accordion-item title="标题1" name="1">内容1</sar-accordion-item>
    <sar-accordion-item title="标题2" name="2">内容2</sar-accordion-item>
    <sar-accordion-item title="标题3" name="3">内容3</sar-accordion-item>
  </sar-accordion>
</template>
<script setup lang="ts">
import { ref } from 'vue'
const value = ref(['1'])
</script>
```
### 禁用
使用 `disabled` 属性可以禁用指定单个面板。
```vue
<template>
  <sar-accordion v-model="value">
    <sar-accordion-item title="标题1" name="1">内容1</sar-accordion-item>
    <sar-accordion-item title="标题2" name="2" disabled>
      内容2
    </sar-accordion-item>
    <sar-accordion-item title="标题3" name="3">内容3</sar-accordion-item>
  </sar-accordion>
</template>
<script setup lang="ts">
import { ref } from 'vue'
const value = ref('1')
</script>
```
### 隐藏边框 1.22+
可以使用 `hide-border` 属性隐藏边框。
```vue
<template>
  <sar-accordion v-model="value" hide-border>
    <sar-accordion-item title="标题1" name="1">内容1</sar-accordion-item>
    <sar-accordion-item title="标题2" name="2">内容2</sar-accordion-item>
    <sar-accordion-item title="标题3" name="3">内容3</sar-accordion-item>
  </sar-accordion>
</template>
<script setup lang="ts">
import { ref } from 'vue'
const value = ref('1')
</script>
```
### 插槽 1.28+
可以使用 `title`, `extra`, `arrow` 插槽来自定义内容。
```vue
<template>
  <sar-accordion v-model="value">
    <sar-accordion-item name="1" extra="额外内容">
      <template #title>
        <view style="color: var(--sar-primary)">
          <sar-icon name="pencil-square" />
          <text class="ml-10">标题1</text>
        </view>
      </template>
      内容1
    </sar-accordion-item>
    <sar-accordion-item title="标题2" name="2">
      <template #extra>
        <view style="color: var(--sar-primary)">
          <text class="mr-10">额外内容</text>
          <sar-icon name="question-circle-fill" />
        </view>
      </template>
      内容2
    </sar-accordion-item>
    <sar-accordion-item title="标题3" name="3">
      <template #arrow="{ visible }">
        <sar-icon :name="visible ? 'double-up' : 'double-down'" />
      </template>
      内容3
    </sar-accordion-item>
  </sar-accordion>
</template>
<script setup lang="ts">
import { ref } from 'vue'
const value = ref('1')
</script>
```
## API
### AccordionProps
| 属性 | 描述 | 类型 | 默认值 |
| --- | --- | --- | --- |
| root-class | 组件根元素类名 | string | - |
| root-style | 组件根元素样式 | StyleValue | - |
| model-value | 当前展开面板的 name | string \| number \| (string \| number)[] | - |
| multiple | 是否可同时展开多个面板 | boolean | false |
| hide-border 1.22+ | 是否隐藏边框 | boolean | false |
### AccordionSlots
| 插槽 | 描述 | 属性 |
| --- | --- | --- |
| default | 自定义默认内容 | - |
### AccordionEmits
| 事件 | 描述 | 类型 |
| --- | --- | --- |
| update:model-value | 切换面板时触发 | (value: string \| number \| (string \| number)[]) => void |
### AccordionItemProps
| 属性 | 描述 | 类型 | 默认值 |
| --- | --- | --- | --- |
| root-class | 组件根元素类名 | string | - |
| root-style | 组件根元素样式 | StyleValue | - |
| title | 面板标题 | string | - |
| extra 1.28+ | 面板右边的内容 | string | - |
| value (同extra，建议使用 extra) | 面板右边的内容 | string | - |
| name | 面板的唯一标识 | string \| number | - |
| disabled | 禁用面板 | boolean | false |
### AccordionItemSlots
| 插槽 | 描述 | 属性 |
| --- | --- | --- |
| default | 自定义默认内容 | - |
| title 1.28+ | 自定义标题内容 | - |
| extra 1.28+ | 自定义值内容内容 | - |
| arrow 1.28+ | 自定义箭头 | { visible: boolean } |
### AccordionItemEmits
| 事件 | 描述 | 类型 |
| --- | --- | --- |
| click | 点击面板头部时触发 | (event: any) => void |
## 主题定制
### CSS 变量
```scss
page,
.sar-portal {
  --sar-accordion-bg: var(--sar-emphasis-bg);
  --sar-accordion-active-bg: var(--sar-active-bg);
  --sar-accordion-border-color: var(--sar-border-color);
  --sar-accordion-item-header-padding-x: 32rpx;
  --sar-accordion-item-header-padding-y: 20rpx;
  --sar-accordion-item-title-font-size: var(--sar-text-base);
  --sar-accordion-item-title-line-height: var(--sar-leading-snug);
  --sar-accordion-item-arrow-margin-left: 16rpx;
  --sar-accordion-item-arrow-font-size: var(--sar-text-base);
  --sar-accordion-item-arrow-color: var(--sar-tertiary-color);
  --sar-accordion-item-body-padding-x: 32rpx;
  --sar-accordion-item-body-padding-y: 32rpx;
}
```
