# SwiperDot轮播图指示点

来源页面: https://sard.wzt.zone/components/swiper-dot
源码位置: https://github.com/sutras/sard-uniapp/edit/main/packages/docs/components/swiper-dot.md
导航分组: 数据展示
导航文本: SwiperDot 轮播图指示点

抓取时间: 2026年5月21日

## 介绍
自定义轮播图指示点。
## 引入
```js
import SwiperDot from 'sard-uniapp/components/swiper-dot/swiper-dot.vue'
```
## 代码演示
### 基础使用
使用一个相对定位的容器包裹轮播图组件和轮播图指示点组件， 使用 `current` 属性设置活动指示点，使用 `type` 属性设置指示点类型，使用 `total` 属性设置指示点总数或者使用 `list` 属性设置指示文本（用于 `title` 类型）。
```vue
<template>
  <view style="position: relative">
    <swiper
      :current="current"
      @change="current = $event.detail.current"
      autoplay
      :interval="3000"
    >
      <swiper-item class="slide slide1">1</swiper-item>
      <swiper-item class="slide slide2">2</swiper-item>
      <swiper-item class="slide slide3">3</swiper-item>
    </swiper>
    <sar-swiper-dot
      :current="current"
      :type="type"
      :list="list"
      field="title"
    />
  </view>
  <sar-radio-group v-model="type" root-style="margin-top: 40rpx">
    <template #custom="{ toggle }">
      <sar-list card>
        <sar-list-item
          v-for="(item, i) in typeList"
          :key="i"
          :title="item"
          hover
          @click="toggle(item)"
        >
          <template #icon>
            <sar-radio readonly :value="item" />
          </template>
        </sar-list-item>
      </sar-list>
    </template>
  </sar-radio-group>
</template>
<script setup lang="ts">
import { ref } from 'vue'
import { type SwiperDotProps } from 'sard-uniapp'
const current = ref(0)
const list = [
  {
    title: '老夫聊发少年狂，左牵黄，右擎苍，锦帽貂裘，千骑卷平冈。',
  },
  {
    title: '为报倾城随太守，亲射虎，看孙郎。',
  },
  {
    title:
      '酒酣胸胆尚开张。鬓微霜，又何妨！持节云中，何日遣冯唐？会挽雕弓如满月，西北望，射天狼。',
  },
]
const type = ref<SwiperDotProps['type']>('dot')
const typeList = ['dot', 'dot-bar', 'index', 'title', 'fraction']
</script>
<style lang="scss" scoped>
.slide {
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 120rpx;
  font-weight: bold;
  color: var(--sar-white);
}
.slide1 {
  background-color: rgba(var(--sar-red-rgb), 0.3);
}
.slide2 {
  background-color: rgba(var(--sar-green-rgb), 0.3);
}
.slide3 {
  background-color: rgba(var(--sar-blue-rgb), 0.3);
}
</style>
```
## API
### SwiperDotProps
| 属性 | 描述 | 类型 | 默认值 |
| --- | --- | --- | --- |
| root-class | 组件根元素类名 | string | - |
| root-style | 组件根元素样式 | StyleValue | - |
| type | 指示点类型 | 'dot' \| 'dot-bar' \| 'index' \| 'title' \| 'fraction' | 'dot' |
| current | 当前指示点索引 | number | 0 |
| total | 指示点总数 | number | 0 |
| list | 用于 title 类型的文本数据 | any[] | - |
| field | type 为 title 时，显示的内容字段 | string | 'title' |
## 主题定制
### CSS 变量
```scss
page,
.sar-portal {
  --sar-swiper-dot-bottom: 20rpx;
  --sar-swiper-dot-gap: 12rpx;
  --sar-swiper-dot-size: 12rpx;
  --sar-swiper-dot-font-size: var(--sar-text-sm);
  --sar-swiper-dot-color: var(--sar-white);
  --sar-swiper-dot-bg: rgba(255, 255, 255, 0.3);
  --sar-swiper-dot-active-bg: rgba(255, 255, 255, 1);
  --sar-swiper-dot-bar-active-size: 36rpx;
  --sar-swiper-dot-bar-duration: var(--sar-duration);
  --sar-swiper-dot-index-size: 32rpx;
  --sar-swiper-dot-index-color: var(--sar-white);
  --sar-swiper-dot-index-bg: rgba(0, 0, 0, 0.3);
  --sar-swiper-dot-index-active-bg: rgba(0, 0, 0, 0.7);
  --sar-swiper-dot-title-padding: 16rpx;
  --sar-swiper-dot-title-font-size: var(--sar-text-sm);
  --sar-swiper-dot-title-color: var(--sar-white);
  --sar-swiper-dot-title-bg: rgba(0, 0, 0, 0.3);
  --sar-swiper-dot-fraction-right: 20rpx;
  --sar-swiper-dot-fraction-bottom: 20rpx;
  --sar-swiper-dot-fraction-padding: 4rpx 16rpx;
  --sar-swiper-dot-fraction-font-size: var(--sar-text-sm);
  --sar-swiper-dot-fraction-color: var(--sar-white);
  --sar-swiper-dot-fraction-bg: rgba(0, 0, 0, 0.3);
}
```
