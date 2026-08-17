# Node.js util 模块

本文档对应 [util.js](./util.js)，介绍 Node.js 内置 `util` 工具箱中的常用 API：
`inspect` / `promisify` / `callbackify` / `deprecate` / `format` / `debuglog` / `types` / `aborted`。
当前文件以 ESM 模块规范书写（`import` 而非 `require`），并按功能拆分为 6 个独立 demo 函数。

## 模块引入

```js
import util from "node:util";
import process from "node:process";
```

> 其中 `util.promisify` / `util.callbackify` / `util.deprecate` / `util.format`
> 也可以单独具名 `import { promisify, format } from "node:util"`，默认导入 + `util.xxx` 是最常见写法。

## Demo 函数列表

| 函数 | 说明 |
| --- | --- |
| `demoInspect()` | `util.inspect` 格式化对象：深度 / 颜色 / 隐藏属性 / 自定义 `[util.inspect.custom]` |
| `demoPromisify()` | `util.promisify` 把 `cb(err, data)` 旧式 → Promise，含 `[util.promisify.custom]` 特殊签名 |
| `demoCallbackify()` | `util.callbackify` 反向：async/Promise → `cb(err, result)` 风格 |
| `demoDeprecate()` | `util.deprecate` 标记废弃 API，首次调用打印 DeprecationWarning + 跟踪 |
| `demoFormatDebuglog()` | `util.format` 占位符（%s/%d/%j/%O/%%）+ `util.debuglog(section)` 按 `NODE_DEBUG` 开关日志 |
| `demoTypesAborted()` | `util.types` 精准类型判断（跨 realm 可用）+ `util.aborted` 监听 `AbortSignal` |

执行区按顺序调用上述 6 个函数，并在行尾注释标注编号与用途。

## 常用 API 速查

### util.inspect(object[, options])

把任意值格式化成**可读字符串**，`console.log` / `console.dir` 内部用的就是它。

```js
util.inspect(obj, {
  depth: 2,              // 默认展开 2 层嵌套；null = 全部展开
  colors: false,         // 是否带 ANSI 颜色
  showHidden: false,     // 显示非枚举属性、Symbol 键
  compact: true,         // 紧凑一行（false 则多行缩进）
  breakLength: 80,       // 超出多少字符开始换行
  sorted: false,         // 对象键按字母排序（可传 (a,b)=>-1 自定义）
  maxArrayLength: 100,   // 数组最多显示多少项（Infinity 显示全部）
  maxStringLength: null, // 字符串最多显示多少字符
});
```

**自定义 inspect**：让对象自己决定 inspect 输出：
```js
const x = {
  [util.inspect.custom](depth, opts) {
    return `<MyObj>`;
  }
};
```

### util.promisify(original)

把 `fn(...args, callback(err, result))` 风格的旧式函数，包装成返回 Promise 的版本。

```js
const readAsync = util.promisify(fs.readFile);
const buf = await readAsync("./a.txt", "utf8");
```

当函数不符合标准签名（比如成功回调在第 3 参、或者有 onOk/onErr 两个回调），
可挂 `[util.promisify.custom]` 手动写 Promise 转换：

```js
weird[util.promisify.custom] = function (...args) {
  return new Promise((resolve, reject) => weird(...args, resolve, reject));
};
const weirdAsync = util.promisify(weird);
```

### util.callbackify(original)

反向操作：把一个 async / 返回 Promise 的函数，转换成 `cb(err, result)` 风格。

```js
const readCb = util.callbackify(fs.promises.readFile);
readCb("./a.txt", "utf8", (err, buf) => {});
```

> 注意：当 async throw / reject 时，会把错误作为 callback 第一个参数传入。

### util.deprecate(fn, message[, code])

包一层函数，**首次调用**会把 `DeprecationWarning: message` 写入 stderr。
之后仍会继续调用原函数，不影响业务返回值。

```js
const legacy = util.deprecate(
  (x) => 2 * x,
  "use newFn() instead",
  "DEP0001"
);
```

**控制 warning**：
- `NODE_NO_WARNINGS=1`：关掉全部 warning
- `--throw-deprecation`：把 deprecation warning 变成直接抛错（开发期尽早发现）
- `--no-deprecation`：静默所有 deprecation
- `--trace-deprecation`：每次 deprecation 都打印完整栈（方便定位调用方）

### util.format(format[, ...args])

`printf` 风格的字符串模板：

| 占位符 | 含义 |
| --- | --- |
| `%s` | `String()` 转换（字符串、数字都行） |
| `%d` | `Number()` 转换（数字，含浮点） |
| `%i` | `parseInt()`，整数 |
| `%f` | `parseFloat()` |
| `%j` | `JSON.stringify`（循环引用时会被替换为 `'[Circular]'`） |
| `%o` | 对象（像 `util.inspect` 带 showHidden，包含非枚举） |
| `%O` | 对象（普通 util.inspect，不含非枚举） |
| `%%` | 输出字面 `%`，不消耗参数 |

格式字符串不够用时，多余的参数用空格追加到后面；没有任何 `%x` 占位符就等价于 `args.join(' ')`。

### util.debuglog(section)

创建一个**按环境变量门控**的 stderr 日志函数：
仅当 `NODE_DEBUG=section1,section2,...`（不区分大小写、逗号分隔）包含 section 时才真正写日志。

```js
const debug = util.debuglog("http");
debug("request %s %s", method, url); // NODE_DEBUG=http 才会输出到 stderr
```

开发期看内部日志很好用，生产不设置 `NODE_DEBUG` 时零开销（函数变成空函数）。

### util.types 精准类型判断

`typeof` 只能区分基本类型，`instanceof` 在跨 realm（iframe/vm）时会失效；
`util.types` 用内部槽判断，结果最稳定。

最常用：

```js
util.types.isAsyncFunction(async () => {});      // true
util.types.isGeneratorFunction(function*(){});   // true
util.types.isPromise(Promise.resolve(1));        // true
util.types.isDate(new Date());
util.types.isRegExp(/x/);
util.types.isMap / isSet / isWeakMap / isWeakSet
util.types.isArrayBuffer / isSharedArrayBuffer
util.types.isUint8Array / isUint8ClampedArray / isInt32Array / isBigUint64Array ...
util.types.isDataView(new DataView(new ArrayBuffer(1)))
util.types.isNaN(NaN);          // true；比全局 isNaN 严格（全局会把字符串误判）
util.types.isNativeError(new TypeError("x"));   // true（含 SyntaxError/RangeError 等）
```

### util.aborted(signal[, resource])

把 `AbortSignal` 转成 Promise：当 signal aborted 时，Promise **reject** 为 signal.reason；
如果传入 `resource` 还能自动清理关联资源。

```js
const ctrl = new AbortController();
setTimeout(() => ctrl.abort(new Error("timeout")), 500);
try {
  await util.aborted(ctrl.signal);
} catch (e) {
  console.log("reason:", e.message); // "timeout"
}
```

常用于「长请求 + 超时控制」这类多信号监听。

## 其他值得了解（未在 demo 中覆盖）

- `util.isDeepStrictEqual(a, b)`：对象/数组/Buffer 等的深度严格相等（Node 9.0+），断言库的基础
- `util.stylizeWithColor(str, colorType)`：内部用的 ANSI 着色（inspect 的 colors 基于它）
- `util.parseArgs`：命令行参数解析（Node 18+ 稳定），替代老旧的 `minimist`
- `util.styleText(color, str)`：显式给一段字符串加 ANSI 颜色，输出彩色 CLI 提示

## 运行方式

```bash
node util.js
# 想看 debuglog 输出就加：
NODE_DEBUG=util,net node util.js
# 想看 deprecation 完整栈：
node --trace-deprecation util.js
```
