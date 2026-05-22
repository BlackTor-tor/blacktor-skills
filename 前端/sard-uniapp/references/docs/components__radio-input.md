# RadioInput单选输入框1.3+

来源页面: https://sard.wzt.zone/components/radio-input
源码位置: https://github.com/sutras/sard-uniapp/edit/main/packages/docs/components/radio-input.md
导航分组: 表单组件
导航文本: RadioInput 单选输入框 1.3+

抓取时间: 2026年5月21日

## 介绍
组合了单选弹出框、列表、输入框组件，实现了在弹出框中单选的功能。
## 引入
```js
import RadioInput from 'sard-uniapp/components/radio-input/radio-input.vue'
```
## 代码演示
### 基础使用
通过 `title` 和 `placeholder` 属性设置弹出框标题和输入框占位文本， 通过 `options` 属性设置可选项。
```vue
<template>
  <sar-list card>
    <sar-list-item>
      <sar-radio-input
        v-model="value"
        title="请选择"
        placeholder="请选择"
        clearable
        :options="options"
        @change="onChange"
      />
    </sar-list-item>
    <sar-list-item
      title="当前值："
      :value="JSON.stringify(value) ?? 'undefined'"
    />
    <sar-list-item
      title="设置为：'option3'"
      arrow
      hover
      @click="value = 'option3'"
    />
    <sar-list-item title="清空" arrow hover @click="value = undefined" />
  </sar-list>
</template>
<script setup lang="ts">
import { ref } from 'vue'
const value = ref<string>()
const options = Array(10)
  .fill(0)
  .map((_, i) => {
    return {
      value: `option${i + 1}`,
      label: `选项${i + 1}`,
    }
  })
const onChange = (value: any) => {
  console.log('change', value)
}
</script>
```
## API
### RadioInputProps
继承 [`RadioPopoutProps`](https://sard.wzt.zone/radio-popout#radiopopoutprops) 并有以下额外属性：
| 属性 | 描述 | 类型 | 默认值 |
| --- | --- | --- | --- |
| root-class | 弹出式输入框根元素类名 | string | - |
| root-style | 弹出式输入框根元素样式 | StyleValue | - |
| clearable | 是否显示清空按钮 | boolean | false |
| placeholder | 输入框占位符内容 | string | - |
| value-on-clear 1.19.2+ | 设置点击清除按钮后的值 | () => any | () => undefined |
| arrow 1.22+ | 自定义箭头图标名 | string | 'caret-right' |
| arrow-family 1.22+ | 自定义箭头图标字体 | string | 'sari' |
| input-props 1.22+ | 自定义输入框组件属性 | InputProps | - |
### RadioInputSlots
继承 [`PopoutInputSlots`](https://sard.wzt.zone/popout-input#popoutinputslots)
### RadioInputEmits
继承 [`RadioPopoutEmits`](https://sard.wzt.zone/radio-popout#radiopopoutemits)
