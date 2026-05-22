# CropImage裁剪图片1.12+

来源页面: https://sard.wzt.zone/components/crop-image
源码位置: https://github.com/sutras/sard-uniapp/edit/main/packages/docs/components/crop-image.md
导航分组: 工具组件
导航文本: CropImage 裁剪图片 1.12+

抓取时间: 2026年5月21日

## 介绍
对图片进行裁剪。
## 引入
```js
import CropImage from 'sard-uniapp/components/crop-image/crop-image.vue'
import CropImageAgent from 'sard-uniapp/components/crop-image-agent/crop-image-agent.vue'
import { cropImage } from 'sard-uniapp'
```
## 代码演示
### 基础使用
先在页面放置代理组件。
接着便可以使用 `cropImage` 方法对图片进行裁剪。
```tsx
<sar-crop-image-agent />
```
```vue
<template>
  <sar-button @click="onClick">选择图片</sar-button>
  <image
    :src="url"
    mode="aspectFit"
    style="width: 320rpx; height: 320rpx; margin-top: 20rpx"
  />
</template>
<script setup lang="ts">
import { ref } from 'vue'
import { cropImage } from 'sard-uniapp'
const url = ref('')
const onClick = () => {
  uni.chooseImage({
    count: 1,
    sizeType: ['original', 'compressed'],
    sourceType: ['album', 'camera'],
    success(res) {
      cropImage({
        src: res.tempFilePaths[0],
        success(filePath) {
          url.value = filePath
        },
      })
    },
  })
}
</script>
```
### 裁剪比例
可以通过 `cropScale` 属性设置任意比例。
```vue
<template>
  <sar-button @click="onClick">选择图片</sar-button>
  <image
    :src="url"
    mode="aspectFit"
    style="width: 320rpx; height: 320rpx; margin-top: 20rpx"
  />
</template>
<script setup lang="ts">
import { ref } from 'vue'
import { cropImage } from 'sard-uniapp'
const url = ref('')
const onClick = () => {
  uni.chooseImage({
    count: 1,
    sizeType: ['original', 'compressed'],
    sourceType: ['album', 'camera'],
    success(res) {
      cropImage({
        src: res.tempFilePaths[0],
        cropScale: '16:9',
        success(filePath) {
          url.value = filePath
        },
      })
    },
  })
}
</script>
```
### 修改裁剪尺寸
可以通过 `beforeCrop` 方法修改裁剪尺寸，接收实际宽高，通过返回缩放比例来修改裁剪大小。
```vue
<template>
  <sar-button @click="onClick">选择图片</sar-button>
  <image
    :src="url"
    mode="aspectFit"
    :style="{
      width: width + 'px',
      height: height + 'px',
      marginTop: '20rpx',
    }"
  />
</template>
<script setup lang="ts">
import { ref } from 'vue'
import { cropImage } from 'sard-uniapp'
const url = ref('')
const width = ref(0)
const height = ref(0)
const onClick = () => {
  uni.chooseImage({
    count: 1,
    sizeType: ['original', 'compressed'],
    sourceType: ['album', 'camera'],
    success(res) {
      cropImage({
        src: res.tempFilePaths[0],
        beforeCrop() {
          return 0.3
        },
        success(filePath, info) {
          url.value = filePath
          width.value = info.width
          height.value = info.height
        },
      })
    },
  })
}
</script>
```
## API
### CropImageProps
| 属性 | 描述 | 类型 | 默认值 |
| --- | --- | --- | --- |
| root-class | 组件根元素类名 | string | - |
| root-style | 组件根元素样式 | StyleValue | - |
| visible | 是否显示裁剪弹框 | boolean | false |
| src | 要裁剪的图片 | string | false |
| crop-scale | 裁剪的比例 | string | '1:1' |
| type | 导出图片类型 | 'png' \| 'jpg' | 'png' |
| quality | 导出图片的质量 | number | 0.92 |
| duration | 弹窗显隐过渡时间（单位 ms） | number | 150 |
| success | 裁剪成功回调 | (filePath: string) => void | - |
| fail | 裁剪失败回调 | (err: any) => void | - |
| complete | 裁剪成功或失败回调 | () => void | - |
| cancel 1.23+ | 点击取消按钮时触发 | () => void | - |
| before-crop | 裁剪前回调，可以修改裁剪的尺寸；接收宽高，返回缩放比例 | (width: number, height: number) => number | - |
### CropImageEmits
| 事件 | 描述 | 类型 |
| --- | --- | --- |
| update:visible | 弹出框显隐时触发 | (visible: boolean) => void |
| visible-hook 1.22.1+ | 入场/退场动画状态改变时触发 | (name: TransitionHookName) => void |
| before-enter 1.22.1+ | 入场动画开始前触发 | () => void |
| enter 1.22.1+ | 入场动画开始时触发 | () => void |
| after-enter 1.22.1+ | 入场动画结束时触发 | () => void |
| enter-cancelled 1.22.1+ | 入场动画取消时触发 | () => void |
| before-leave 1.22.1+ | 退场动画开始前触发 | () => void |
| leave 1.22.1+ | 退场动画开始时触发 | () => void |
| after-leave 1.22.1+ | 退场动画结束时触发 | () => void |
| leave-cancelled 1.22.1+ | 退场动画取消时触发 | () => void |
### CropImageAgentProps / CropImageOptions
继承 [`CropImageProps`](https://sard.wzt.zone/#cropimageprops) 并有以下额外属性。
| 属性 | 描述 | 类型 | 默认值 |
| --- | --- | --- | --- |
| id | 裁剪组件的 id | string | 'cropImage' |
### 命令式方法
| 名称 | 描述 | 类型 |
| --- | --- | --- |
| cropImage | 裁剪图片 | (options: CropImageOptions) => void |
