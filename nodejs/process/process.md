# Node.js process 全局对象

本文档对应 [process.js](./process.js)，介绍 Node.js 内置**全局** `process` 对象的常用 API。
当前文件以 ESM 模块规范书写（`import` 而非 `require`），并按功能拆分为 6 个独立 demo 函数。

> `process` 是全局对象，脚本中可直接使用 `process.xxx` 而无需引入；
> 为保持与其他模块一致的显式 import 风格，本项目仍写为：
>
> ```js
> import process from "node:process";
> ```

## 模块引入 & ESM 全局变量兼容

```js
import process from "node:process"; // 也可以直接用全局 process
import path from "node:path";
import { fileURLToPath } from "node:url";

// ESM 中没有全局 __filename / __dirname，需用 import.meta.url 构造
const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);
```

## Demo 函数列表

| 函数 | 说明 |
| --- | --- |
| `demoProcessInfo()` | 进程基础信息：pid / ppid / version / versions / platform / arch / title / execPath |
| `demoEnvArgv()` | 环境变量 `process.env`、命令行参数 `argv` / `argv0` / `execArgv` |
| `demoCwdChdir()` | 工作目录：`cwd()` 查看、`chdir()` 切换（演示后会切回，避免影响后续逻辑） |
| `demoMemoryUsage()` | 内存占用 `memoryUsage()`（rss/heap/external/arrayBuffers）、CPU 区间 `cpuUsage()` |
| `demoExitUptime()` | `uptime()`、`hrtime.bigint()` 高精度计时、`exitCode`、`beforeExit` / `exit` 事件 |
| `demoSignalsStdio()` | `stdout` / `stderr` 写入、`stdin` TTY 判断、给自身发信号并监听 |

执行区按顺序调用上述 6 个函数，并在行尾注释标注编号与用途。

## 常用 API

### 进程基础信息

```js
process.pid;        // 当前进程 ID
process.ppid;       // 父进程 ID
process.version;    // Node.js 版本 "v20.x.x"
process.versions;   // { node, v8, uv, openssl, zlib, ... }
process.platform;   // darwin / win32 / linux ...
process.arch;       // arm64 / x64 / ia32 ...
process.title;      // 进程显示名（可读写）
process.execPath;   // Node 可执行文件绝对路径
```

### 环境变量 & 命令行参数

```js
// 环境变量：可读写，只影响当前进程（不会写回到父 shell）
process.env.HOME;
process.env.NODE_ENV = "production";

// 命令行参数数组：
//   [0]  node 路径
//   [1]  脚本路径
//   [2+] 用户参数
process.argv;       // string[]
process.argv0;      // argv[0] 的原始值（和软链场景有关）
process.execArgv;   // Node 自身的启动参数，如 --experimental-vm-modules
```

典型：`node --require ./hook.js script.js --port 3000`
- `execArgv = [ "--require", "./hook.js" ]`
- `argv = [ "/.../node", "/.../script.js", "--port", "3000" ]`

### 工作目录

```js
process.cwd();                  // 获取当前工作目录
process.chdir("/path/to/dir");  // 切换当前工作目录（全局影响）
```

> ⚠️ `chdir` 是**全局副作用**，会影响所有后续相对路径解析；
> 本 demo 中切换到 `__dirname` 后立刻切回原目录。

### 内存占用 & CPU

```js
process.memoryUsage();
// {
//   rss,          // 常驻集大小（进程实际占物理内存）
//   heapTotal,    // V8 堆总大小
//   heapUsed,     // V8 堆已用
//   external,     // V8 托管的 C++ 对象（Buffer 等）
//   arrayBuffers, // ArrayBuffer / SharedArrayBuffer
// }

// 两次调用之差 = 区间 CPU 时间（微秒）
const t0 = process.cpuUsage();
// ... 计算 ...
const diff = process.cpuUsage(t0); // { user, system }
```

### 计时 & 退出相关

```js
process.uptime();                    // 进程已运行秒数
process.hrtime.bigint();             // 高精度计时器（ns，bigint）
process.exitCode = 0;                // 设置退出码（推荐，不强行中断）
// process.exit(1);                   // 不推荐：立刻中断，异步任务全部丢弃
```

#### 生命周期事件

```js
process.on("beforeExit", (code) => { /* 事件循环为空，Node 决定退出；调用异步还会继续循环 */ });
process.on("exit",       (code) => { /* 即将退出，只能做同步操作 */ });
process.on("uncaughtExceptionMonitor", (err) => { /* 未捕获异常上报用，不阻断默认退出 */ });
process.on("unhandledRejection", (reason, promise) => { /* Promise 未 catch，Node 15+ 默认抛错退出 */ });
```

### 标准 IO

```js
process.stdout;  // 可写流（TTY 或管道）
process.stderr;  // 可写流（默认同步刷新到终端）
process.stdin;   // 可读流（读取用户输入）

process.stdout.write("hello\n");           // 写入标准输出
process.stderr.write("something wrong\n"); // 写入标准错误
process.stdin.isTTY;                       // 是否连接到交互式终端
```

### 信号

```js
// 监听 Ctrl+C（SIGINT），默认触发则直接退出
process.on("SIGINT", () => { console.log("收到 Ctrl+C，准备退出"); process.exit(130); });

// 向某个 pid 发送信号
process.kill(process.pid, "SIGINT");
```

> Windows 支持的信号集合较有限（SIGINT / SIGTERM / SIGKILL 等少数几个），
> 其他如 SIGINFO / SIGUSR1 可能抛错。

## 运行方式

```bash
node process.js
# 带参数观察 argv 差异：
node process.js a=1 --debug
```
