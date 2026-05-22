# Cascader级联选择

来源页面: https://sard.wzt.zone/components/cascader
源码位置: https://github.com/sutras/sard-uniapp/edit/main/packages/docs/components/cascader.md
导航分组: 表单组件
导航文本: Cascader 级联选择

抓取时间: 2026年5月21日

## 介绍
用于在多层级数据中进行选择，常用于省市区、组织架构选择。
## 引入
```js
import Cascader from 'sard-uniapp/components/cascader/cascader.vue'
```
## 代码演示
### 基础使用
通过 `v-model` 绑定当前值，通过 `options` 配置选项数据。
```vue
<template>
  <sar-list card>
    <sar-list-item>
      <sar-cascader
        v-model="value"
        :options="regionData"
        :field-keys="{ label: 'name', value: 'code' }"
        @change="onChange"
      />
    </sar-list-item>
    <sar-list-item
      title="当前值："
      :value="JSON.stringify(value) ?? 'undefined'"
    />
    <sar-list-item
      title="设置为：440111 (广东省/广州市/白云区)"
      arrow
      hover
      @click="value = 440111"
    />
    <sar-list-item title="清空" arrow hover @click="value = undefined" />
  </sar-list>
</template>
<script setup lang="ts">
import { ref } from 'vue'
import { getRegionData } from 'region-data'
import { type CascaderOption } from 'sard-uniapp'
const regionData = getRegionData()
const value = ref<number | undefined>(150102)
const onChange = (value: any, selectedOptions: CascaderOption[]) => {
  console.log('change', value, selectedOptions)
}
</script>
```
### 选择即改变
设置 `change-on-select` 属性，允许只选中父级选项。
```vue
<template>
  <sar-list card>
    <sar-list-item>
      <sar-cascader
        v-model="value"
        :options="regionData"
        :field-keys="{ label: 'name', value: 'code' }"
        change-on-select
        @change="onChange"
      />
    </sar-list-item>
    <sar-list-item
      title="当前值："
      :value="JSON.stringify(value) ?? 'undefined'"
    />
    <sar-list-item
      title="设置为：440111 (广东省/广州市/白云区)"
      arrow
      hover
      @click="value = 440111"
    />
    <sar-list-item title="清空" arrow hover @click="value = undefined" />
  </sar-list>
</template>
<script setup lang="ts">
import { ref } from 'vue'
import { getRegionData } from 'region-data'
import { type CascaderOption } from 'sard-uniapp'
const regionData = getRegionData()
const value = ref<number | undefined>(150102)
const onChange = (value: any, selectedOptions: CascaderOption[]) => {
  console.log('change', value, selectedOptions)
}
</script>
```
### 异步加载（已废弃，建议使用“懒加载”）
通过监听 `@select` 事件，获取当前选中的选项，将异步获取的数据作为 `children` 属性值， 再把组件的 `options` 更新一下，使组件重新渲染。如果选项的 `children` 是需要用户点击时再通过接口获取的， 此选项的 `children` 需初始化为**空数组**。
```vue
<template>
  <sar-list card>
    <sar-list-item>
      <sar-cascader
        :options="options"
        :option-keys="{ children: 'nodeList' }"
        @select="onSelect"
        @change="onChange"
      />
    </sar-list-item>
  </sar-list>
</template>
<script setup lang="ts">
import { ref } from 'vue'
import { toast } from 'sard-uniapp'
interface Option {
  label: string
  value: number | string
  nodeList?: Option[]
}
const options = ref<Option[]>(
  Array(10)
    .fill(0)
    .map((_, i) => {
      return {
        label: 'label' + i,
        value: i,
        nodeList: [],
      }
    }),
)
const onSelect = (option: Option, columnIndex: number) => {
  if (columnIndex < 2 && option.nodeList?.length === 0) {
    setTimeout(() => {
      option.nodeList = Array(10)
        .fill(0)
        .map((_, i) => {
          return {
            label: option.label + '-label' + i,
            value: option.value + '-' + i,
            nodeList: columnIndex < 1 ? [] : undefined,
          }
        })
      options.value = options.value.slice()
    }, 1000)
  }
}
const onChange = (_: any, selectedOptions: Option[]) => {
  toast(selectedOptions.map((option) => option.label).join('/'))
}
</script>
```
### 懒加载 1.25.5+
设置 `lazy` 属性标识为懒加载，设置 `load` 属性用于获取数据，会在点击节点时调用，当获取的数据为空时，会将点击的节点标识为叶子节点。当然，你也可以提前设置节点是否为叶子节点，以避免为叶子节点时还要请求一次接口。
首次加载失败可点击提示重新加载，“无数据”状态也可点击重新加载；点击节点加载失败回退到 `idle` 状态，可再次点击进行加载。
```vue
<template>
  <sar-list card>
    <sar-list-item>
      <sar-cascader
        lazy
        :load="loadNode"
        :field-keys="{ label: 'name', value: 'code', isLeaf: 'isLeaf' }"
        @change="onChange"
      />
    </sar-list-item>
  </sar-list>
</template>
<script setup lang="ts">
import { mapProvinces, mapCities, mapCounties } from 'region-data'
import { type CascaderOption, type CascaderStateNode } from 'sard-uniapp'
let requestTime = 0
const doGetTreeData = (parentId?: number) => {
  requestTime++
  if (requestTime === 1) throw new Error()
  if (requestTime === 2) return []
  if (!parentId) {
    return Object.entries(mapProvinces).map(([code, name]) => ({
      code: +code,
      name,
      isLeaf: false,
    }))
  } else {
    const isProvince = /^\d{2}0{4}/.test(String(parentId))
    const isCity = !isProvince && /^\d{4}0{2}/.test(String(parentId))
    const prefixCode = isProvince
      ? String(parentId).slice(0, 2)
      : isCity
        ? String(parentId).slice(0, 4)
        : ''
    const map = isProvince ? mapCities : isCity ? mapCounties : {}
    return Object.entries(map)
      .filter(([code]) => String(code).startsWith(prefixCode))
      .map(([code, name]) => ({
        code: +code,
        name,
        isLeaf: isCity,
      }))
  }
}
const getTreeData = (parentId?: number) => {
  return new Promise<ReturnType<typeof doGetTreeData>>((resolve, reject) => {
    setTimeout(() => {
      try {
        const treeData = doGetTreeData(parentId)
        resolve(treeData)
      } catch {
        reject()
      }
    }, 500)
  })
}
const loadNode = async (node?: CascaderStateNode) => {
  return await getTreeData(node?.key as number)
}
const onChange = (value: any, selectedOptions: CascaderOption[]) => {
  console.log('change', value, selectedOptions)
}
</script>
```
### 自定义面板上方内容
使用 `top` 插槽可以在面板顶部展示当前面板的一些信息。
```vue
<template>
  <sar-list card>
    <sar-list-item>
      <sar-cascader
        :options="regionData"
        :field-keys="{ label: 'name', value: 'code' }"
        @update:model-value="onChange"
      >
        <template #top="{ tabIndex }">
          <view
            :style="{
              padding: '16rpx 32rpx',
              backgroundColor: 'rgba(var(--sar-primary-rgb), 0.1)',
              color: 'var(--sar-primary)',
            }"
          >
            当前为第{{ tabIndex + 1 }}级
          </view>
        </template>
      </sar-cascader>
    </sar-list-item>
  </sar-list>
</template>
<script setup lang="ts">
import { getRegionData, type Node } from 'region-data'
import { toast } from 'sard-uniapp'
const regionData = getRegionData()
const onChange = (_: any, selectedOptions: Node[]) => {
  toast(selectedOptions.map((option) => option.name).join('/'))
}
</script>
```
### 禁选选项
禁用的选项不可点击。
```vue
<template>
  <sar-list card>
    <sar-list-item>
      <sar-cascader :options="options" @update:model-value="onChange" />
    </sar-list-item>
  </sar-list>
</template>
<script setup lang="ts">
import { toast } from 'sard-uniapp'
interface Option {
  label: string
  value: string
  disabled: boolean
  children?: Option[]
}
const options: Option[] = Array(10)
  .fill(0)
  .map((_, i) => {
    return {
      label: `label${i}`,
      value: `${i}`,
      disabled: i < 3,
      children: Array(10)
        .fill(0)
        .map((_, j) => {
          return {
            label: `label${i}-label${j}`,
            value: `${i}-${j}`,
            disabled: j < 3,
          }
        }),
    }
  })
const onChange = (_: any, selectedOptions: Option[]) => {
  toast(selectedOptions.map((option) => option.label).join('/'))
}
</script>
```
### 绑定所有级别的值 1.23+
如果要绑定所有级别的值，即绑定数组值，而不单单是最后一级，可以使用 `all-levels` 属性。
```vue
<template>
  <sar-list card>
    <sar-list-item>
      <sar-cascader
        v-model="value"
        :options="regionData"
        :field-keys="{ label: 'name', value: 'code' }"
        all-levels
        @change="onChange"
      />
    </sar-list-item>
    <sar-list-item
      title="当前值："
      :value="JSON.stringify(value) ?? 'undefined'"
    />
    <sar-list-item
      title="设置为：440111 (广东省/广州市/白云区)"
      arrow
      hover
      @click="value = [440000, 440100, 440111]"
    />
    <sar-list-item title="清空" arrow hover @click="value = undefined" />
  </sar-list>
</template>
<script setup lang="ts">
import { ref } from 'vue'
import { getRegionData } from 'region-data'
import { type CascaderOption } from 'sard-uniapp'
const regionData = getRegionData()
const value = ref<number[] | undefined>([440000, 440100, 440111])
const onChange = (value: any, selectedOptions: CascaderOption[]) => {
  console.log('change', value, selectedOptions)
}
</script>
```
### 多选 1.25.5+
设置 `multiple` 属性可在每个选项前面显示复选框，点击复选框可选择多个；如果是最后一级，点击选项也可以选中复选框。
```vue
<template>
  <sar-list card>
    <sar-list-item>
      <sar-cascader
        v-model="value"
        :options="regionData"
        :field-keys="{ label: 'name', value: 'code' }"
        multiple
        @change="onChange"
      />
    </sar-list-item>
    <sar-list-item title="当前值：">
      <template #value>
        <view class="line-clamp-3">
          {{ JSON.stringify(value) ?? 'undefined' }}
        </view>
      </template>
    </sar-list-item>
    <sar-list-item
      title="设置为：[440106, 440111] ([天河区, 白云区])"
      arrow
      hover
      @click="value = [440106, 440111]"
    />
    <sar-list-item title="清空" arrow hover @click="value = undefined" />
  </sar-list>
</template>
<script setup lang="ts">
import { ref } from 'vue'
import { getRegionData } from 'region-data'
import { type CascaderOption, type CascaderValue } from 'sard-uniapp'
const regionData = getRegionData()
const value = ref<CascaderValue | undefined>([440106, 440111])
const onChange = (value: any, selectedOptions: CascaderOption[]) => {
  console.log('change', value, selectedOptions)
}
</script>
```
### 多选-绑定所有级别的值 1.25.5+
`all-levels` 属性也可以作用于多选，当设置此属性，绑定的值会是一个二维数组。
```vue
<template>
  <sar-list card>
    <sar-list-item>
      <sar-cascader
        v-model="value"
        :options="regionData"
        :field-keys="{ label: 'name', value: 'code' }"
        multiple
        all-levels
        @change="onChange"
      />
    </sar-list-item>
    <sar-list-item title="当前值：">
      <template #value>
        <view class="line-clamp-3">
          {{ JSON.stringify(value) ?? 'undefined' }}
        </view>
      </template>
    </sar-list-item>
    <sar-list-item
      title="设置为：[[440000, 440100, 440106], [440000, 440100, 440111]] ([天河区, 白云区])"
      arrow
      hover
      @click="
        value = [
          [440000, 440100, 440106],
          [440000, 440100, 440111],
        ]
      "
    />
    <sar-list-item title="清空" arrow hover @click="value = undefined" />
  </sar-list>
</template>
<script setup lang="ts">
import { ref } from 'vue'
import { getRegionData } from 'region-data'
import { type CascaderOption, type CascaderValue } from 'sard-uniapp'
const regionData = getRegionData()
const value = ref<CascaderValue | undefined>([
  [440000, 440100, 440106],
  [440000, 440100, 440111],
])
const onChange = (value: any, selectedOptions: CascaderOption[]) => {
  console.log('change', value, selectedOptions)
}
</script>
```
### 多选-选择任意级别 1.25.5+
在单选模式下，你只能选择叶子节点；而在多选模式下，勾选父节点真正选中的都是叶子节点。 启用该功能后，可让父子节点取消关联，选择任意一级选项。
可通过设置 `check-strictly` 来取消父子节点选中关联，从而达到选择任意一级选项的目的。
```vue
<template>
  <sar-list card>
    <sar-list-item>
      <sar-cascader
        v-model="value"
        :options="regionData"
        :field-keys="{ label: 'name', value: 'code' }"
        multiple
        check-strictly
        @change="onChange"
      />
    </sar-list-item>
    <sar-list-item title="当前值：">
      <template #value>
        <view class="line-clamp-3">
          {{ JSON.stringify(value) ?? 'undefined' }}
        </view>
      </template>
    </sar-list-item>
    <sar-list-item
      title="设置为：[440106, 440111] ([天河区, 白云区])"
      arrow
      hover
      @click="value = [440106, 440111]"
    />
    <sar-list-item title="清空" arrow hover @click="value = undefined" />
  </sar-list>
</template>
<script setup lang="ts">
import { ref } from 'vue'
import { getRegionData } from 'region-data'
import { type CascaderOption, type CascaderValue } from 'sard-uniapp'
const regionData = getRegionData()
const value = ref<CascaderValue | undefined>([440106, 440111])
const onChange = (value: any, selectedOptions: CascaderOption[]) => {
  console.log('change', value, selectedOptions)
}
</script>
```
### 多选-选择任意级别-绑定所有级别 1.25.5+
下面综合演示多选的使用。
```vue
<template>
  <sar-list card>
    <sar-list-item>
      <sar-cascader
        v-model="value"
        :options="regionData"
        :field-keys="{ label: 'name', value: 'code' }"
        multiple
        all-levels
        check-strictly
        @change="onChange"
      />
    </sar-list-item>
    <sar-list-item title="当前值：">
      <template #value>
        <view class="line-clamp-3">
          {{ JSON.stringify(value) ?? 'undefined' }}
        </view>
      </template>
    </sar-list-item>
    <sar-list-item
      title="设置为：[[440000, 440100, 440106], [440000, 440100, 440111]] ([天河区, 白云区])"
      arrow
      hover
      @click="
        value = [
          [440000, 440100, 440106],
          [440000, 440100, 440111],
        ]
      "
    />
    <sar-list-item title="清空" arrow hover @click="value = undefined" />
  </sar-list>
</template>
<script setup lang="ts">
import { ref } from 'vue'
import { getRegionData } from 'region-data'
import { type CascaderOption, type CascaderValue } from 'sard-uniapp'
const regionData = getRegionData()
const value = ref<CascaderValue | undefined>([
  [440000, 440100, 440106],
  [440000, 440100, 440111],
])
const onChange = (value: any, selectedOptions: CascaderOption[]) => {
  console.log('change', value, selectedOptions)
}
</script>
```
## API
### CascaderProps
| 属性 | 描述 | 类型 | 默认值 |
| --- | --- | --- | --- |
| root-class | 组件根元素类名 | string | - |
| root-style | 组件根元素样式 | StyleValue | - |
| model-value (v-model) | 选中项的值 | CascaderValue | - |
| options | 可选项数据源 | CascaderOption[] | [] |
| field-keys | 自定义 options 中的字段 | OptionKeys | defaultOptonKeys |
| option-keys 1.27+ | 自定义 options 中的字段，同 field-keys | OptionKeys | defaultOptonKeys |
| hint-text | 未选中时的提示文案 | string | '请选择' |
| label-render | 自定义可选项渲染 | (option: CascaderOption) => string | - |
| change-on-select 1.14+ | 点击每级选项都会触发变化 | boolean | false |
| all-levels 1.23+ | 是否绑定所有级别的值，而不单单是最后一级 | boolean | false |
| multiple 1.25.5+ | 是否多选 | boolean | false |
| check-strictly 1.25.5+ | 是否严格的遵守父子节点不互相关联（用于多选） | boolean | false |
| lazy 1.25.5+ | 是否懒加载子节点，需与 load 方法结合使用 | boolean | false |
| load 1.25.5+ | 加载子节点的方法，仅当 lazy 属性为true 时生效 | (node?: CascaderStateNode) => Promise<CascaderOption[]> \| CascaderOption[] | - |
### CascaderSlots
| 插槽 | 描述 | 属性 |
| --- | --- | --- |
| top | 自定义面板上方内容 | { tabIndex: number } |
### CascaderEmits
| 事件 | 描述 | 类型 |
| --- | --- | --- |
| update:model-value | 全部选项选择完成后触发 | (value: CascaderValue, selectedOptions: CascaderOption[]) => void |
| change 1.9.2+ | 全部选项选择完成后触发 | (value: CascaderValue, selectedOptions: CascaderOption[]) => void |
| select | 选中某一项时触发 | (option: CascaderOption, tabIndex: number) => void |
### CascaderValue
```ts
type CascaderValue =
  | string
  | number
  | (string | number)[]
  | (string | number)[][]
```
### CascaderOption
```ts
interface CascaderOption {
  label?: string
  value?: string | number
  disabled?: boolean
  children?: CascaderOption[]
  isLeaf?: boolean
  [key: PropertyKey]: any
}
```
### OptionKeys
```ts
interface OptionKeys {
  label?: string
  value?: string
  disabled?: string
  children?: string
  isLeaf?: string
}
```
### defaultOptonKeys
```ts
const defaultOptonKeys: OptionKeys = {
  label: 'label',
  value: 'value',
  disabled: 'disabled',
  children: 'children',
  isLeaf: 'isLeaf',
}
```
### CascaderStateNode
```ts
interface CascaderStateNode {
  label: string
  value: string | number
  key: string | number
  disabled: boolean
  children?: CascaderStateNode[]
  parent: CascaderStateNode | null
  isLeaf: boolean
  loadStatus: 'idle' | 'loading' | 'loaded'
  depth: number
  indeterminate: boolean
  checked: boolean
  selected: boolean
  option: CascaderOption
}
```
## 主题定制
### CSS 变量
```scss
page,
.sar-portal {
  --sar-cascader-wrapper-duration: var(--sar-duration);
  --sar-cascader-load-status-wrapper-duration: var(--sar-duration);
  --sar-cascader-selected-color: var(--sar-primary);
  --sar-cascader-selection-padding-x: 24rpx;
  --sar-cascader-options-height: 640rpx;
  --sar-cascader-option-padding-y: 16rpx;
  --sar-cascader-option-padding-x: 32rpx;
  --sar-cascader-option-font-size: var(--sar-text-base);
  --sar-cascader-option-line-height: 48rpx;
  --sar-cascader-option-active-bg: var(--sar-active-bg);
  --sar-cascader-option-loading-size: var(--sar-text-base);
  --sar-cascader-option-loading-color: var(--sar-fourth-color);
  --sar-cascader-option-loading-margin-right: 16rpx;
  --sar-cascader-load-status-size: var(--sar-text-base);
  --sar-cascader-load-status-color: var(--sar-fourth-color);
  --sar-cascader-loading-size: var(--sar-text-xl);
}
```
