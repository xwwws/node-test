# Node.js events 模块（EventEmitter）

本文档对应 [events.js](./events.js)，介绍 Node.js 内置 `events` 模块的核心类 `EventEmitter`。
Node 中大量内置模块（`stream` / `net` / `http` / `child_process` / `fs` 等）都继承自 EventEmitter。

当前文件以 ESM 模块规范书写（`import` 而非 `require`），并按功能拆分为 6 个独立 demo 函数。

## 模块引入

```js
import { EventEmitter, once, on } from "node:events";
```

> Node 18+：`once` / `on` 可直接从 `node:events` 具名引入；
> 此外 EventEmitter 也支持直接 `default import EventEmitter from "node:events"`，两者等价。

## Demo 函数列表

| 函数 | 说明 |
| --- | --- |
| `demoBasics()` | 基本四件套：`on` / `emit` / `once` 单次 / `removeListener` + `off` 别名 |
| `demoArgumentsThis()` | `emit` 多参数、普通函数 vs 箭头函数的 `this`、监听器注册顺序即执行顺序 |
| `demoErrorEvent()` | 特殊事件 `'error'`：无监听器会**同步抛错**；正确先监听再 emit |
| `demoNewListenerRemoveListener()` | 两个内置钩子：`newListener` 注册前触发、`removeListener` 解绑后触发 |
| `demoMaxListeners()` | 单事件默认 10 监听器警告、`setMaxListeners` / `listenerCount` / `eventNames` / `removeAllListeners` |
| `demoOnceOffPrependAsyncIter()` | `once()` Promise 化、`prependListener` / `prependOnceListener` 插队、`for await...of` 异步迭代消费事件流 |

执行区按顺序调用上述 6 个函数，并在行尾注释标注编号与用途。

## 常用 API 速查

### 订阅与解绑

```js
const bus = new EventEmitter();

bus.on("evt", fn);               // 订阅（每次 emit 触发）
bus.addListener("evt", fn);      // on 的别名

bus.prependListener("evt", fn);  // 同 on，但插到监听器队列**最前面**

bus.once("evt", fn);             // 只在下一次 emit 触发一次，之后自动解绑
bus.prependOnceListener(...)     // once + prepend 的组合

bus.off("evt", fn);              // 解绑（必须是同一个函数引用）
bus.removeListener("evt", fn);   // off 的别名

bus.removeAllListeners("evt");   // 清空 evt 的所有监听器（不传参清空全部）
```

### 触发与查询

```js
bus.emit("evt", arg1, arg2, ...);   // 触发事件，参数依次透传给监听器

bus.listenerCount("evt");           // 该事件当前监听器数量
bus.eventNames();                   // 已注册监听器的事件名数组 string[]
bus.listeners("evt");               // 返回监听器函数数组（拷贝）
bus.rawListeners("evt");            // 同 listeners，但 once() 包装后能拿到「原始包装函数」
```

### 最大监听器数

```js
bus.getMaxListeners();              // 默认 10
bus.setMaxListeners(20);            // 调高（0 / Infinity 表示无上限，但通常不建议）
EventEmitter.defaultMaxListeners;   // 静态：全局默认 10，可修改影响后续所有新实例
```

> 超过最大数量后，Node 只会**打印警告**到 stderr，并不会阻止注册；
> 目的是提前暴露「内存泄漏」信号（很多时候是忘记 off 导致监听器累计）。

### 特殊事件 `'error'`

```js
// ❌ 没有监听 error 就 emit，会同步抛错，外层没 catch 直接打挂进程
new EventEmitter().emit("error", new Error("oops"));

// ✅ 任何会 emit error 的 emitter，先注册 error 监听器
const e = new EventEmitter();
e.on("error", (err) => { /* 日志/上报 */ });
e.emit("error", new Error("oops")); // 被接住
```

`http` / `net` / `stream` 等内置对象务必监听 `'error'`，否则一次网络异常就会让进程崩。

### 内置钩子：`newListener` / `removeListener`

```js
const bus = new EventEmitter();
bus.on("newListener",      (evt, fn) => { /* on/prepend 等操作**之前**触发一次 */ });
bus.on("removeListener",   (evt, fn) => { /* off / removeAllListeners 完成后触发 */ });
```

> 典型用途：统计事件监听次数、埋点、懒加载某个 handler。

### this 绑定

```js
bus.on("evt", function () { this === bus; }); // ✅ 普通函数：this 指向 emitter
bus.on("evt",   () =>      { this === bus; }); // ❌ 箭头函数：this 指向外层作用域
```

如果用 TS 或 ESLint 风格规范，推荐不依赖 `this`，直接闭包引用 `bus` 更清晰。

### Promise 化 & 异步迭代（Node 15+）

```js
import { once, on } from "node:events";

// ① 把一次性事件变成 Promise：resolve 时拿到 [arg1, arg2, ...]
const [v1, v2] = await once(bus, "done");

// ② 把同事件的多次触发变成 AsyncIterator：for await...of
for await (const [chunk] of on(stream, "data")) {
  // stream 每次 data 进来都会被消费
  if (chunk === "EOF") break; // 循环 break 后会自动解绑监听器
}
```

> `once` 在 emitter 触发 `'error'` 时会 reject，记得 `try/catch`。

## 最佳实践与常见坑

1. **一定监听 error**：凡是可能 `emit('error', err)` 的 emitter（`http`、`net`、`stream`、`child_process`、自定义类），
   第一时间加上 `on('error', ...)`。
2. **记得 off**：`on` / `once` 会长期持有 `fn` 引用；如果 emitter 生命周期比组件长，容易产生闭包内存泄漏。
   推荐把 handler 定义成具名函数，方便后续用同一个引用 `off`。
3. **不要 overuse**：`EventEmitter` 是**进程内同步广播**，跨进程/跨机器需要真正的 MQ（Redis Pub/Sub、Kafka 等）。
4. **事件不要当 Promise 用**：一次 `emit` 期望一次 response 的场景，直接用 Promise/回调更简单；
   EventEmitter 适合「持续多次触发 + 多个订阅者」。
5. **maxListeners 警告不要静默忽略**：它多半意味着业务某处循环内重复 `on` 没解绑，或 `once` 没触发条件。
6. **错误冒泡链**：自定义类推荐继承 EventEmitter，在关键 catch 里 `this.emit('error', err)`，让上层能统一兜底。

## 自定义类继承 EventEmitter

这是 Node 生态最常见用法：

```js
import { EventEmitter } from "node:events";

class Job extends EventEmitter {
  constructor(data) {
    super(); // 必须先调 super() 初始化 EventEmitter 内部状态
    this.data = data;
  }
  async run() {
    try {
      this.emit("start");
      const res = await this.doWork(this.data);
      this.emit("success", res);
    } catch (err) {
      this.emit("error", err);
    } finally {
      this.emit("end");
    }
  }
}

const job = new Job({ id: 1 });
job
  .on("start",   ()      => console.log("开始"))
  .on("success", (res)   => console.log("结果", res))
  .on("error",   (err)   => console.error("失败", err))
  .on("end",     ()      => console.log("结束"));
job.run();
```

## 运行方式

```bash
node events.js
```
