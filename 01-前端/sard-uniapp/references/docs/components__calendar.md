# Calendar日历

来源页面: https://sard.wzt.zone/components/calendar
源码位置: https://github.com/sutras/sard-uniapp/edit/main/packages/docs/components/calendar.md
导航分组: 表单组件
导航文本: Calendar 日历

抓取时间: 2026年5月21日

## 介绍
以日历的方式展示日期，可以进行单选、多选、范围选择等操作。
## 引入
```js
import Calendar from 'sard-uniapp/components/calendar/calendar.vue'
```
## 代码演示
### 基础使用
使用 `v-model` 绑定当前值。
```vue
<template>
  <sar-list card>
    <sar-list-item>
      <sar-calendar v-model="value" @change="onChange" />
    </sar-list-item>
    <sar-list-item
      title="当前值："
      :value="JSON.stringify(value) ?? 'undefined'"
    />
    <sar-list-item title="设置为今天" arrow hover @click="value = new Date()" />
    <sar-list-item title="清空" arrow hover @click="value = undefined" />
  </sar-list>
</template>
<script setup lang="ts">
import { ref } from 'vue'
const value = ref<Date | undefined>(new Date())
const onChange = (value: any) => {
  console.log('change', value)
}
</script>
```
更多案例，请参考 [CalendarPopout 组件](https://sard.wzt.zone/calendar-popout)。
## API
### CalendarProps
| 属性 | 描述 | 类型 | 默认值 |
| --- | --- | --- | --- |
| root-class | 组件根元素类名 | string | - |
| root-style | 组件根元素样式 | StyleValue | - |
| type | 日历类型 | CalendarType | 'single' |
| model-value | 选中的日期，单选时为当个日期，多选时为日期数组，范围时为两个日期数组 | Date \| Date[] \| string \| string[] | - |
| min | 可选择的最小日期 | Date | 前十年，或者当前月（设置了 several-months） |
| max | 可选择的最大日期 | Date | 后十年，或者三个月后（设置了 several-months） |
| current-date | 当前展示月份的日期 | Date | - |
| disabled-date | 指定禁选日期，返回 true 表示禁选 | (date: Date) => boolean | - |
| max-days | 最多可选天数，用于多选和范围 | number | Number.MAX_SAFE_INTEGER |
| over-max-days | 超出最多可选天数时触发 | () => void | - |
| week-starts-on | 指定一周以周几开始，0 表示周日，1-6 分别表示周一至周六 | number | 0 |
| formatter | 通过修改 CalendarDay 对象属性值，来自定义日期的文案和样式 | (day: CalendarDay) => void | - |
| allow-same-day | 范围选择中，是否允许起始和结束为同一天 | boolean | false |
| several-months | 是否显示多个月 | boolean | false |
| value-format 1.10+ | 绑定值的格式，不指定则绑定值为 Date 对象 | string 详见特殊符号 | - |
| start-date-text 1.19.4+ | 开始日期文字 | string | '开始' |
| end-date-text 1.19.4+ | 结束日期文字 | string | '结束' |
| same-date-text 1.19.4+ | 选择同一天日期文字 | string | '开始/结束' |
### CalendarEmits
| 事件 | 描述 | 类型 |
| --- | --- | --- |
| update:model-value | 点击并选中任意日期时触发 | (value: Date \| Date[] \| string \| string[]) => void |
| change 1.9.2+ | 点击并选中任意日期时触发 | (value: Date \| Date[] \| string \| string[]) => void |
### CalendarType
```ts
type CalendarType = 'single' | 'multiple' | 'range'
```
### CalendarDay
| 属性 | 描述 | 类型 |
| --- | --- | --- |
| date | 当前月份中每日对应的日期对象 | Date |
| disabled | 是否禁用 | boolean |
| type | 日期类型，每个类型对应的含义如下 | 'same' \| 'start' \| 'middle' \| 'end' \| 'selected' \| 'normal' |
| today | 是否为当天 | boolean |
| top | 额外的上方信息 | string |
| text | 中间显示的文字 | string \| number |
| bottom | 额外的下方信息 | string |
| className | 类名 | string |
| style | 样式 | StyleValue |
### CalendarDay['type']
| 类型 | 描述 |
| --- | --- |
| same | 表示起始和结束日期位于同一天 |
| start | 表示起始日期 |
| middle | 表示位于起始和结束日期之间 |
| end | 表示结束日期 |
| disabled | 被禁用的日期 |
| selected | 单选或多选时选中的日期 |
| normal | 正常状态日期 |
## 主题定制
### CSS 变量
```scss
page,
.sar-portal {
  --sar-calendar-current-month-font-size: var(--sar-text-lg);
  --sar-calendar-week-item-height: 64rpx;
  --sar-calendar-week-item-font-size: var(--sar-text-base);
  --sar-calendar-month-padding: 8rpx;
  --sar-calendar-month-title-height: 88rpx;
  --sar-calendar-month-title-font-size: var(--sar-text-base);
  --sar-calendar-days-row-gap: 8rpx;
  --sar-calendar-day-height: 100rpx;
  --sar-calendar-day-font-size: var(--sar-text-base);
  --sar-calendar-day-border-radius: var(--sar-rounded);
  --sar-calendar-day-selected-color: var(--sar-white);
  --sar-calendar-day-selected-bg: var(--sar-primary);
  --sar-calendar-day-middle-color: var(--sar-primary);
  --sar-calendar-day-middle-bg: rgba(var(--sar-blue-rgb), 0.1);
  --sar-calendar-day-disabled-color: var(--sar-disabled-color);
  --sar-calendar-info-font-size: var(--sar-text-xs);
  --sar-calendar-info-line-height: var(--sar-leading-tight);
  --sar-calendar-top-gap: 8rpx;
  --sar-calendar-bottom-gap: 8rpx;
  --sar-calendar-mark-font-size: 320rpx;
  --sar-calendar-mark-color: var(--sar-emphasis-color);
  --sar-calendar-mark-opacity: 0.05;
}
```
