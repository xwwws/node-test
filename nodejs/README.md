# Node.js 学习笔记目录

本目录用于记录 Node.js 学习笔记，按模块整理。所有 JS 示例均采用 ESM 规范（`import` 而非 `require`）。

## 目录

| 文件 | 说明 | 链接 |
| --- | --- | --- |
| path/path.js / path/path.md | Node.js 内置 `path` 模块，处理和转换文件路径 | [path/path.md](./path/path.md) |
| fs/fs.js / fs/fs.md | Node.js 内置 `fs` 模块（11 个 demo 函数版），文件系统读写与目录管理 | [fs/fs.md](./fs/fs.md) |
| url/url.js / url/url.md | Node.js `url` 模块 + WHATWG URL / URLSearchParams，含 pathToFileURL / canParse | [url/url.md](./url/url.md) |
| os/os.js / os/os.md | Node.js `os` 模块，平台/内存/CPU/网卡/用户信息等系统查询 | [os/os.md](./os/os.md) |
| process/process.js / process/process.md | Node.js 全局 `process` 对象（PID/env/argv/memoryUsage/事件/stdio 等） | [process/process.md](./process/process.md) |
| child_process/child_process.js / child_process/child_process.md | Node.js `child_process`（exec / execFile / spawn / fork），含跨平台与 IPC 通信 | [child_process/child_process.md](./child_process/child_process.md) |
| ffmpeg/ffmpeg.js / ffmpeg/ffmpeg.md | 通过 child_process 调用系统 ffmpeg：版本检查/转码/截图/ffprobe/进度/管道（纯内置，无 npm 依赖） | [ffmpeg/ffmpeg.md](./ffmpeg/ffmpeg.md) |
| events/events.js / events/events.md | Node.js `events` 核心类 EventEmitter：on/emit/once/error/maxListeners/once Promise/异步迭代 | [events/events.md](./events/events.md) |
| util/util.js / util/util.md | Node.js `util` 工具箱：inspect/promisify/callbackify/deprecate/format/debuglog/types/aborted | [util/util.md](./util/util.md) |
| crypto/crypto.js / crypto/crypto.md | Node.js `crypto`：Hash/HMAC/AES-256(CBC+GCM)/RSA-PSS 签名/scrypt 派生密钥/安全随机数&恒时比较 | [crypto/crypto.md](./crypto/crypto.md) |

## 结构约定

每个 JS 示例都配有**同名 Markdown**：

- JS 文件：带中文注释的可运行代码，按 demo 函数拆分
- MD 文件：对应 JS 的模块引入、API 表格、运行方式等说明
- 模块引入统一为 ESM：`import ... from "node:xxx"`，并通过 `fileURLToPath(import.meta.url)` 构造 `__filename` / `__dirname`

## 持续更新中

后续新增的模块笔记会同步维护到本目录。
