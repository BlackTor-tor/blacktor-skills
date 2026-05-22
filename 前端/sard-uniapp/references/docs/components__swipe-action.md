# SwipeAction滑动操作1.19+

来源页面: https://sard.wzt.zone/components/swipe-action
源码位置: https://github.com/sutras/sard-uniapp/edit/main/packages/docs/components/swipe-action.md
导航分组: 反馈组件
导航文本: SwipeAction 滑动操作 1.19+

抓取时间: 2026年5月21日

## 介绍
可以左右滑动来展示操作按钮。
## 引入
```js
import SwipeAction from 'sard-uniapp/components/swipe-action/swipe-action.vue'
import SwipeActionGroup from 'sard-uniapp/components/swipe-action-group/swipe-action-group.vue'
```
## 代码演示
### 基础使用
使用 `left`、`right` 插槽向左右两边添加操作按钮。
插槽接收 `hide` 方法来隐藏操作按钮。
```vue
<template>
  <sar-list card>
    <sar-list-item style="padding: 1px 0 0 0">
      <sar-swipe-action>
        <sar-list-item title="右边插槽" value="内容" />
        <template #right="{ hide }">
          <sar-button
            theme="danger"
            square
            inline
            style="height: 100%"
            @click="onClick('删除', hide)"
          >
            删除
          </sar-button>
          <sar-button
            theme="primary"
            square
            inline
            style="height: 100%"
            @click="onClick('取消', hide)"
          >
            取消
          </sar-button>
        </template>
      </sar-swipe-action>
    </sar-list-item>
    <sar-list-item style="padding: 1px 0 0">
      <sar-swipe-action>
        <sar-list-item title="左边插槽" value="内容" />
        <template #left="{ hide }">
          <sar-button
            theme="danger"
            square
            inline
            style="height: 100%"
            @click="onClick('点赞', hide)"
          >
            点赞
          </sar-button>
          <sar-button
            theme="primary"
            square
            inline
            style="height: 100%"
            @click="onClick('分享', hide)"
          >
            分享
          </sar-button>
          <sar-button
            theme="warning"
            square
            inline
            style="height: 100%"
            @click="onClick('收藏', hide)"
          >
            收藏
          </sar-button>
        </template>
      </sar-swipe-action>
    </sar-list-item>
    <sar-list-item style="padding: 1px 0 0">
      <sar-swipe-action>
        <sar-list-item title="两边插槽" value="内容" />
        <template #left="{ hide }">
          <sar-button
            theme="danger"
            square
            inline
            style="height: 100%"
            @click="onClick('点赞', hide)"
          >
            点赞
          </sar-button>
          <sar-button
            theme="primary"
            square
            inline
            style="height: 100%"
            @click="onClick('分享', hide)"
          >
            分享
          </sar-button>
          <sar-button
            theme="warning"
            square
            inline
            style="height: 100%"
            @click="onClick('收藏', hide)"
          >
            收藏
          </sar-button>
        </template>
        <template #right="{ hide }">
          <sar-button
            theme="danger"
            square
            inline
            style="height: 100%"
            @click="onClick('删除', hide)"
          >
            删除
          </sar-button>
          <sar-button
            theme="primary"
            square
            inline
            style="height: 100%"
            @click="onClick('取消', hide)"
          >
            取消
          </sar-button>
        </template>
      </sar-swipe-action>
    </sar-list-item>
  </sar-list>
</template>
<script setup lang="ts">
import { toast } from 'sard-uniapp'
const onClick = (content: string, hide: () => void) => {
  toast(`点击了${content}`)
  hide()
}
</script>
```
### 控制显隐
使用 `v-model:visible` 属性控制显隐。
```vue
<template>
  <sar-list card>
    <sar-list-item>
      <sar-segmented v-model="visible" :options="options" />
    </sar-list-item>
    <sar-list-item style="padding: 1px 0 0 0">
      <sar-swipe-action v-model:visible="visible">
        <sar-list-item title="两边插槽" value="内容" />
        <template #left="{ hide }">
          <sar-button
            theme="danger"
            square
            inline
            style="height: 100%"
            @click="onClick('点赞', hide)"
          >
            点赞
          </sar-button>
          <sar-button
            theme="primary"
            square
            inline
            style="height: 100%"
            @click="onClick('分享', hide)"
          >
            分享
          </sar-button>
          <sar-button
            theme="warning"
            square
            inline
            style="height: 100%"
            @click="onClick('收藏', hide)"
          >
            收藏
          </sar-button>
        </template>
        <template #right="{ hide }">
          <sar-button
            theme="danger"
            square
            inline
            style="height: 100%"
            @click="onClick('删除', hide)"
          >
            删除
          </sar-button>
          <sar-button
            theme="primary"
            square
            inline
            style="height: 100%"
            @click="onClick('取消', hide)"
          >
            取消
          </sar-button>
        </template>
      </sar-swipe-action>
    </sar-list-item>
  </sar-list>
</template>
<script setup lang="ts">
import { type SwipeActionVisible, toast } from 'sard-uniapp'
import { ref } from 'vue'
const visible = ref<SwipeActionVisible>(false)
const options = [
  { label: 'left', value: 'left' },
  { label: 'false', value: false },
  { label: 'right', value: 'right' },
]
const onClick = (content: string, hide: () => void) => {
  toast(`点击了${content}`)
  hide()
}
</script>
```
### 手风琴 1.30+
使用 `SwipeActionGroup` 管理一组 `SwipeAction`。默认只允许同时展示一个组件的操作按钮，也可以通过 `closeAll` 方法关闭全部操作按钮。
```vue
<template>
  <sar-swipe-action-group ref="groupRef">
    <sar-list card>
      <sar-list-item>
        <sar-button size="small" @click="groupRef?.closeAll()">
          关闭全部
        </sar-button>
      </sar-list-item>
      <sar-list-item style="padding: 1px 0 0 0">
        <sar-swipe-action>
          <sar-list-item title="消息提醒" value="向左滑动" />
          <template #right="{ hide }">
            <sar-button
              theme="danger"
              square
              inline
              style="height: 100%"
              @click="onClick('删除', hide)"
            >
              删除
            </sar-button>
          </template>
        </sar-swipe-action>
      </sar-list-item>
      <sar-list-item style="padding: 1px 0 0 0">
        <sar-swipe-action>
          <sar-list-item title="订单通知" value="只会展开一个" />
          <template #right="{ hide }">
            <sar-button
              theme="warning"
              square
              inline
              style="height: 100%"
              @click="onClick('标记已读', hide)"
            >
              已读
            </sar-button>
            <sar-button
              theme="danger"
              square
              inline
              style="height: 100%"
              @click="onClick('删除', hide)"
            >
              删除
            </sar-button>
          </template>
        </sar-swipe-action>
      </sar-list-item>
      <sar-list-item style="padding: 1px 0 0 0">
        <sar-swipe-action>
          <sar-list-item title="系统公告" value="打开其他项会自动关闭当前项" />
          <template #right="{ hide }">
            <sar-button
              theme="primary"
              square
              inline
              style="height: 100%"
              @click="onClick('查看', hide)"
            >
              查看
            </sar-button>
          </template>
        </sar-swipe-action>
      </sar-list-item>
    </sar-list>
  </sar-swipe-action-group>
</template>
<script setup lang="ts">
import { ref } from 'vue'
import { toast } from 'sard-uniapp'
import type SwipeActionGroup from 'sard-uniapp/components/swipe-action-group/swipe-action-group.vue'
const groupRef = ref<InstanceType<typeof SwipeActionGroup>>()
const onClick = (content: string, hide: () => void) => {
  toast(`点击了${content}`)
  hide()
}
</script>
```
### 禁止滑动
使用 `disabled` 属性来禁用滑动，同时也会禁用点击内容区域隐藏。
```vue
<template>
  <sar-list card>
    <sar-list-item>
      <sar-segmented v-model="visible" :options="options" />
    </sar-list-item>
    <sar-list-item style="padding: 1px 0 0 0">
      <sar-swipe-action v-model:visible="visible">
        <sar-list-item title="两边插槽" value="内容" />
        <template #left="{ hide }">
          <sar-button
            theme="danger"
            square
            inline
            style="height: 100%"
            @click="onClick('点赞', hide)"
          >
            点赞
          </sar-button>
          <sar-button
            theme="primary"
            square
            inline
            style="height: 100%"
            @click="onClick('分享', hide)"
          >
            分享
          </sar-button>
          <sar-button
            theme="warning"
            square
            inline
            style="height: 100%"
            @click="onClick('收藏', hide)"
          >
            收藏
          </sar-button>
        </template>
        <template #right="{ hide }">
          <sar-button
            theme="danger"
            square
            inline
            style="height: 100%"
            @click="onClick('删除', hide)"
          >
            删除
          </sar-button>
          <sar-button
            theme="primary"
            square
            inline
            style="height: 100%"
            @click="onClick('取消', hide)"
          >
            取消
          </sar-button>
        </template>
      </sar-swipe-action>
    </sar-list-item>
  </sar-list>
</template>
<script setup lang="ts">
import { type SwipeActionVisible, toast } from 'sard-uniapp'
import { ref } from 'vue'
const visible = ref<SwipeActionVisible>(false)
const options = [
  { label: 'left', value: 'left' },
  { label: 'false', value: false },
  { label: 'right', value: 'right' },
]
const onClick = (content: string, hide: () => void) => {
  toast(`点击了${content}`)
  hide()
}
</script>
```
### 异步关闭
插槽按钮可任意定制；利用好 `hide` 方法和 `disabled` 属性，可实现复杂的效果。
```vue
<template>
  <sar-list card>
    <sar-list-item style="padding: 0">
      <sar-swipe-action :disabled="loading">
        <sar-list-item title="右边插槽" value="内容" />
        <template #right="{ hide }">
          <sar-button
            theme="danger"
            square
            inline
            :loading="loading"
            style="height: 100%"
            @click="onDelete(hide)"
          >
            删除
          </sar-button>
          <sar-button
            theme="primary"
            square
            inline
            style="height: 100%"
            @click="hide"
          >
            取消
          </sar-button>
        </template>
      </sar-swipe-action>
    </sar-list-item>
  </sar-list>
</template>
<script setup lang="ts">
import { dialog } from 'sard-uniapp'
import { ref } from 'vue'
const asyncFetch = () => {
  return new Promise((resolve) => {
    setTimeout(resolve, 1000)
  })
}
const loading = ref(false)
const onDelete = (hide: () => void) => {
  dialog.confirm('确定删除？', {
    onConfirm() {
      loading.value = true
      asyncFetch()
        .then(() => {
          hide()
        })
        .finally(() => {
          loading.value = false
        })
    },
  })
}
</script>
```
### 结合表单使用
下面演示了滑动操作组件如何与表单组件一起使用。
```vue
<template>
  <sar-form ref="formRef" :model="dynamicValidateForm" card>
    <sar-swipe-action-group>
      <sar-form-item
        v-for="(user, index) in dynamicValidateForm.users"
        :key="user.id"
        style="padding: 1px 0 0"
      >
        <sar-swipe-action>
          <sar-form-item>
            <sar-space align="center">
              <sar-form-item
                :name="['users', index, 'first']"
                :rules="{
                  required: true,
                  message: 'Missing first name',
                }"
                inlaid
              >
                <sar-input
                  inlaid
                  v-model="user.first"
                  placeholder="First Name"
                />
              </sar-form-item>
              <sar-form-item
                :name="['users', index, 'last']"
                :rules="{
                  required: true,
                  message: 'Missing last name',
                }"
                inlaid
              >
                <sar-input inlaid v-model="user.last" placeholder="Last Name" />
              </sar-form-item>
            </sar-space>
          </sar-form-item>
          <template #right>
            <sar-button
              theme="danger"
              square
              inline
              style="height: 100%"
              @click="removeUser(user)"
            >
              删除
            </sar-button>
          </template>
        </sar-swipe-action>
      </sar-form-item>
    </sar-swipe-action-group>
    <sar-form-item>
      <sar-button type="outline" icon="plus" @click="addUser()">
        Add user
      </sar-button>
    </sar-form-item>
    <sar-form-item>
      <sar-button @click="onSubmit">Submit</sar-button>
    </sar-form-item>
  </sar-form>
</template>
<script setup lang="ts">
import { toRaw, reactive, ref } from 'vue'
import { toast, type FormExpose } from 'sard-uniapp'
interface User {
  first: string
  last: string
  id: number
}
const formRef = ref<FormExpose>()
const dynamicValidateForm = reactive<{ users: User[] }>({
  users: [
    {
      first: '',
      last: '',
      id: 1,
    },
  ],
})
const removeUser = (item: User) => {
  const index = dynamicValidateForm.users.indexOf(item)
  if (index !== -1) {
    dynamicValidateForm.users.splice(index, 1)
  }
}
const addUser = () => {
  dynamicValidateForm.users.push({
    first: '',
    last: '',
    id: Date.now(),
  })
}
const onSubmit = () => {
  formRef.value
    ?.validate()
    .then(() => {
      toast('Success')
      console.log('Received values of form:', toRaw(dynamicValidateForm))
    })
    .catch(() => {
      console.log('fail')
    })
}
</script>
```
## API
### SwipeActionProps
| 属性 | 描述 | 类型 | 默认值 |
| --- | --- | --- | --- |
| root-class | 组件根元素类名 | string | - |
| root-style | 组件根元素样式 | StyleValue | - |
| disabled | 是否禁用滑动 | boolean | false |
| visible (v-model) | 控制显隐 | 'left' \| 'right' \| false | false |
### SwipeActionSlots
| 插槽 | 描述 | 属性 |
| --- | --- | --- |
| default | 自定义默认内容 | - |
| left | 自定义左边操作按钮 | { hide: () => void } |
| right | 自定义右边操作按钮 | { hide: () => void } |
### SwipeActionEmits
| 事件 | 描述 | 类型 |
| --- | --- | --- |
| update:visible | 操作按钮显隐时触发 | (visible: 'left' \| 'right' \| false) => void |
### SwipeActionExpose
| 属性 | 描述 | 类型 |
| --- | --- | --- |
| hide | 隐藏操作按钮 | () => void |
### SwipeActionGroupProps 1.30+
| 属性 | 描述 | 类型 | 默认值 |
| --- | --- | --- | --- |
| root-class | 组件根元素类名 | string | - |
| root-style | 组件根元素样式 | StyleValue | - |
| multiple | 是否允许同时展示多个操作按钮 | boolean | false |
### SwipeActionGroupSlots 1.30+
| 插槽 | 描述 | 属性 |
| --- | --- | --- |
| default | 放置默认内容 | - |
### SwipeActionGroupExpose 1.30+
| 属性 | 描述 | 类型 |
| --- | --- | --- |
| closeAll | 关闭所有操作按钮 | () => void |
