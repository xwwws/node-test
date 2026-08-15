# Node.js child_process 子进程模块

本文档对应 [child_process.js](./child_process.js)，介绍 Node.js 内置 `child_process` 模块的 4 类核心 API：
`exec*` / `execFile*` / `spawn*` / `fork`。当前文件以 ESM 模块规范书写（`import` 而非 `require`），
并按功能拆分为 6 个独立 demo 函数；Demo 6 会用 `fork` 再次执行**同一个脚本**（通过参数 `--child` 判断进入子进程分支）。

## 模块引入 & ESM 全局变量兼容

```js
// 同步 + 回调风格
import childProcess from "node:child_process";
const { execSync, exec, execFileSync, execFile, spawnSync, spawn, fork } = childProcess;

// Promise 风格（exec / execFile）—— Node 15+
import childProcessPromise from "node:child_process/promises";
const { exec: execP, execFile: execFileP } = childProcessPromise;

import path from "node:path";
import { fileURLToPath } from "node:url";
import process from "node:process";

// ESM 中没有全局 __filename / __dirname，需用 import.meta.url 构造
const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);
```

> 说明：所有示例均已适配跨平台（macOS / Linux vs Windows：shell 命令、列目录命令均走分支）。

## Demo 函数列表

| 函数 | 说明 |
| --- | --- |
| `demoExecSync()` | `execSync` 同步执行 shell：`node -v`、列目录 `ls -la` / `dir /b` |
| `demoExecAsync()` | `exec` 回调风格 + `node:child_process/promises` 的 `execP` Promise 风格 |
| `demoExecFileSync()` | `execFileSync` 直接调用可执行文件（无 shell，更安全）：调用 `node -p`、跨平台 `echo` |
| `demoSpawn()` | `spawn` 流式读 stdout/stderr、`error`/`close` 事件、超时 `kill` |
| `demoSpawnOptions()` | `spawn` 选项组合：`cwd` / `env` / `stdio` / `shell` / `timeout` |
| `demoFork()` | `fork` 派生 Node.js 子进程 + IPC：`process.send` / `on('message')`、`silent` 重定向输出 |

执行区按顺序调用上述 6 个函数，并在行尾注释标注编号与用途。

## 4 类 API 选型

| API | 执行方式 | 返回 | 适用场景 |
| --- | --- | --- | --- |
| `exec` / `execSync` | 先经 shell，再运行命令；整体缓存输出 | stdout（或 Buffer / 字符串） | 短小 shell 命令、一行命令管道、需要变量展开 |
| `execFile` / `execFileSync` | 直接执行可执行文件，默认**不经 shell** | 同上 | 调用已知可执行文件、参数可控、更安全 |
| `spawn` / `spawnSync` | 流式（stdout/stderr 是 Readable 流），输出边产边读 | `ChildProcess` 事件对象 | 大输出、长时间运行、实时日志 |
| `fork` | `spawn` 的特例，只用于派生 Node.js 进程，自动建 IPC | `ChildProcess` + `.send / .on('message')` | Node 子进程集群、计算密集 offload |

> 安全：不要把**用户输入字符串**直接拼到 `exec` / `{ shell: true }` 的命令里，
> 可能造成 shell 注入；这类场景优先 `execFile` / `spawn` + 数组参数。

## 常用 API 速查

### execSync / exec

```js
// 同步：阻塞直到结束，失败（非 0 退出码）直接抛错
const out = childProcess.execSync("node -v", { encoding: "utf8", cwd: "/tmp" });

// 回调：异步
childProcess.exec("ls -la", { encoding: "utf8" }, (err, stdout, stderr) => {
  if (err) { console.error(err); return; }
  console.log(stdout, stderr);
});

// Promise：Node 15+ 推荐
const { stdout, stderr } = await import("node:child_process/promises")
  .then(({ exec }) => exec("ls -la", { encoding: "utf8" }));
```

常用 options：
- `cwd` 工作目录
- `env` 环境变量（默认继承 `process.env`）
- `encoding` 指定输出编码，返回字符串而非 Buffer
- `timeout` 毫秒超时，强制 kill
- `maxBuffer` 输出最大缓存（默认 1MB，超出报错）
- `shell` 仅 exec/execSync 有默认值（sh 或 cmd），一般不改

### execFile

```js
childProcess.execFileSync(
  process.execPath,                         // node 路径
  ["-e", "console.log(process.argv)"],       // 参数数组
  { encoding: "utf8" }
);
```

> 与 `exec` 最大区别：默认 `shell:false`，直接 `fork+execve`，不会展开 shell 语法（`$VAR`、`|`、`&&` 等不生效）。

### spawn

返回 `ChildProcess`（EventEmitter），三大流 + 两大事件：

```js
const child = childProcess.spawn("ls", ["-la"], { encoding: "utf8" });

// 流
child.stdout.on("data", (chunk) => { /* stdout 片段 */ });
child.stderr.on("data", (chunk) => { /* stderr 片段 */ });
child.stdin.write("给子进程输入\n");  // 若子进程需要输入

// 事件
child.on("error", (err) => { /* 启动失败 / kill 失败等 */ });
child.on("close", (code, signal) => { /* 结束：退出码 / 终止信号 */ });

// 控制
child.kill("SIGTERM");   // 发送信号
child.pid;               // 子进程 PID
```

关键 options：
- `cwd`、`env`、`timeout`、`uid`/`gid`（降权）
- `shell: true`：把 command 当成 shell 命令执行（等同 exec 语义）
- `stdio`：`[stdin, stdout, stderr]` 各自管道配置，常用：
  - `"pipe"`（默认）→ 暴露为 child.stdio 流
  - `"inherit"` → 直接继承父进程对应 fd（打印到父进程控制台）
  - `"ignore"` → 丢弃
  - `"ipc"`（fork 内部使用）→ 建立 `.send / message` 通道

### fork

`fork(modulePath, args?, options?)` 派生出一个 Node.js 子进程，
并自动启用 IPC：父子两端都可用 `process.send(msg)` 与 `process.on('message', cb)` 通信。

```js
// 父进程
const child = childProcess.fork("./worker.js", [], {
  silent: true,           // 等价于 stdio=['pipe','pipe','pipe','ipc']，子进程输出不走父进程控制台
  cwd: "/...",
  env: process.env,
});
child.send({ jobId: 1 });
child.on("message", (msg) => console.log("父收到:", msg));
child.on("exit", (code) => {});

// worker.js（子进程）
process.on("message", (task) => {
  process.send({ result: heavy(task) });
  process.disconnect(); // 关闭 IPC，让子进程可自然退出
});
```

> **本 demo 技巧**：`fork` 直接跑 `__filename` 自身，第二个参数传 `--child`，
> 脚本顶端判断 `process.argv[2] === "--child"` 进入子进程分支，
> 一个文件即可演示主-子双方通信，无需额外 worker.js。

## 跨平台差异速查

| 差异点 | macOS / Linux | Windows (win32) |
| --- | --- | --- |
| 默认 shell | `/bin/sh` | `cmd.exe`（或 PowerShell 可配） |
| 列出目录 | `ls -la` | `dir` / `dir /b` |
| echo 变量 | `echo $HOME` | `echo %USERPROFILE%` |
| 信号支持 | SIGINT / SIGTERM / SIGKILL / SIGUSR1 / SIGINFO … | 仅少数（SIGINT / SIGTERM / SIGKILL 等），SIGTERM 等同终止 |
| 进程树 | 正常继承 | 需要 `{ windowsHide: true }` 隐藏新控制台；`kill()` 默认只杀顶层 |
| PATH / .exe | 无扩展名 | 自动尝试 `.exe`/`.cmd`/`.bat`，但建议写全路径 |

## 运行方式

```bash
node child_process.js
```
运行流程：主进程依次执行 1–6 demo；Demo 6 `fork` 出子进程（参数 `--child`），
父/子通过 IPC 收发消息，最终统一退出。
