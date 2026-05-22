# 数字

来源页面: https://sard.wzt.zone/utilities/number
源码位置: https://github.com/sutras/sard-uniapp/edit/main/packages/docs/utilities/number.md
导航分组: 工具
导航文本: 数字

抓取时间: 2026年5月21日

## 介绍
提供数字相关工具函数。
## 使用
```ts
import { random } from 'sard-uniapp'
random(0, 10)
```
## 接口
### clamp 1.20+
```ts
function clamp(n: number, min: number, max: number): number
```
限定数值范围。
### random
```ts
function random(min: number, max: number): number
```
生成两数间的一个随机整数
### inRange 1.20+
```ts
function inRange(n: number, min: number, max: number): boolean
```
判断一个数是否在指定范围内。
### round
```ts
function round(n: number, precision?: number): number
```
把一个数四舍五入到指定位数小数。
### getDecimalsLength
```ts
function getDecimalsLength(n: number | string): number
```
获取小数位数。
### mround
```ts
function mround(n: number, m: number): number
```
把一个数舍入到指定数的倍数。
