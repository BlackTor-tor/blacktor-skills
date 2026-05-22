# Timeline时间轴1.6+

来源页面: https://sard.wzt.zone/components/timeline
源码位置: https://github.com/sutras/sard-uniapp/edit/main/packages/docs/components/timeline.md
导航分组: 数据展示
导航文本: Timeline 时间轴 1.6+

抓取时间: 2026年5月21日

## 介绍
垂直展示的时间流信息。
## 引入
```js
import Timeline from 'sard-uniapp/components/timeline/timeline.vue'
import TimelineItem from 'sard-uniapp/components/timeline-item/timeline-item.vue'
```
## 代码演示
### 基础使用
```vue
<template>
  <sar-timeline>
    <sar-timeline-item
      v-for="(item, index) in logistics"
      :key="index"
      :title="item.title"
      :time="item.time"
      icon-family="demo-icons"
      :icon="item.icon"
      :icon-color="item.iconColor"
      :root-style="{
        color: index !== 1 ? 'var(--sar-tertiary-color)' : '',
      }"
    >
      <view v-if="item.tel">
        <template
          v-for="(subStr, i) in item.description.split(/(\${tel})/)"
          :key="i"
        >
          <text v-if="subStr === '${tel}'" style="color: var(--sar-primary)">
            {{ item.tel }}
          </text>
          <text v-else>{{ subStr }}</text>
        </template>
      </view>
      <template v-else>
        {{ item.description }}
      </template>
    </sar-timeline-item>
  </sar-timeline>
</template>
<script setup lang="ts">
const logistics = [
  {
    description: '收货地址：广东广州xxx1号店',
  },
  {
    icon: 'check',
    iconColor: 'var(--sar-primary)',
    title: '已签收',
    description:
      '您的订单已由【xxx（广州xxx1号店）代收。如有疑问您可以联系配送员【xxx，${tel}】确认。感谢您在xxx购物，欢迎再次光临。】',
    tel: '13800138000',
    time: '2024-06-17 09:01:47',
  },
  {
    icon: 'delivery',
    title: '派送中',
    description:
      '您的订单正在配送途中（快递员：xxx，电话${tel}），请你耐心等待。',
    tel: '13800138000',
    time: '2024-06-17 08:01:25',
  },
  {
    icon: 'transport',
    title: '运输中',
    description: '您的订单已送达【广州xx营业部】',
    time: '2024-06-17 06:21:23',
  },
  {
    description: '您的订单已离开广州xx分拣中心，前往广州xx营业务途中',
    time: '2024-06-17 06:21:23',
  },
  {
    description: '您的订单在【广州xx分拣中心】准备送往【广州xx营业部】',
    time: '2024-06-17 04:27:51',
  },
  {
    description: '您的订单在【广州xx接货仓】分拣完成',
    time: '2024-06-16 21:07:28',
  },
  {
    icon: 'warehouse',
    title: '仓库处理中',
    description: '打包完成',
    time: '2024-06-16 20:58:13',
  },
  {
    description: '扫描完成',
    time: '2024-06-16 20:58:13',
  },
  {
    description: '拣货完成',
    time: '2024-06-16 19:18:06',
  },
  {
    description: '您的订单已经打印完成',
    time: '2024-06-16 18:53:15',
  },
  {
    icon: 'order',
    title: '已下单',
    description: '温馨提示：您的订单预计6月17日09:00-15:00送达',
    time: '2024-06-16 18:50:30',
  },
  {
    description: '您的订单已经进入广州仓库准备出库',
    time: '2024-06-16 18:20:49',
  },
  {
    description: '您的订单预计2024-06-16 18:20开始处理，请您耐心等待',
    time: '2024-06-16 18:20:48',
  },
  {
    description: '您提交了订单，请等待系统确认',
    time: '2021-06-16 18:20:30',
  },
]
</script>
```
## API
### TimelineProps
| 属性 | 描述 | 类型 | 默认值 |
| --- | --- | --- | --- |
| root-class | 组件根元素类名 | string | - |
| root-style | 组件根元素样式 | StyleValue | - |
### TimelineSlots
| 插槽 | 描述 | 属性 |
| --- | --- | --- |
| default | 自定义默认内容 | - |
### TimelineItemProps
| 属性 | 描述 | 类型 | 默认值 |
| --- | --- | --- | --- |
| root-class | 组件根元素类名 | string | - |
| root-style | 组件根元素样式 | StyleValue | - |
| title | 标题内容 | string | - |
| time | 时间内容 | string | - |
| icon | 自定义图标 | string | - |
| icon-family | 图标字体 | string | - |
| icon-color | 图标颜色 | string | - |
### TimelineItemSlots
| 插槽 | 描述 | 属性 |
| --- | --- | --- |
| default | 自定义默认内容 | - |
| icon | 自定义图标内容，会覆盖 icon 属性 | - |
| title | 自定义标题内容，会覆盖 title 属性 | - |
| time | 自定义时间内容，会覆盖 time 属性 | - |
## 主题定制
### CSS 变量
```scss
page,
.sar-portal {
  --sar-timeline-item-header-width: 96rpx;
  --sar-timeline-item-line-width: 1px;
  --sar-timeline-item-line-dotted-before-height: 14rpx;
  --sar-timeline-item-line-color: var(--sar-border-color);
  --sar-timeline-item-icon-wrapper-margin-y: 6rpx;
  --sar-timeline-item-icon-font-size: 48rpx;
  --sar-timeline-item-icon-color: var(--sar-fourth-bg);
  --sar-timeline-item-dot-size: 16rpx;
  --sar-timeline-item-dot-bg: var(--sar-tertiary-bg);
  --sar-timeline-item-body-padding-top: 6rpx;
  --sar-timeline-item-body-padding-bottom: 48rpx;
  --sar-timeline-item-title-margin-bottom: 12rpx;
  --sar-timeline-item-title-font-size: var(--sar-text-lg);
  --sar-timeline-item-description-margin-bottom: 12rpx;
  --sar-timeline-item-description-font-size: var(--sar-text-base);
  --sar-timeline-item-time-font-size: var(--sar-text-sm);
  --sar-timeline-item-time-color: var(--sar-tertiary-color);
}
```
