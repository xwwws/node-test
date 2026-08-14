# Node.js os 模块

本文档对应 [os.js](./os.js)，介绍 Node.js 内置 `os` 模块的常用 API。
当前文件以 ESM 模块规范书写（`import` 而非 `require`），并按功能拆分为 6 个独立 demo 函数。

## 模块引入 & ESM 全局变量兼容

```js
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

// ESM 中没有全局 __filename / __dirname，需用 import.meta.url 构造
const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);
```

> 在 CommonJS（`require`）中 `__filename` / `__dirname` 是内置全局变量，
> 切到 ESM 后必须通过 `fileURLToPath(import.meta.url)` 还原。

## Demo 函数列表

| 函数 | 说明 |
| --- | --- |
| `demoPlatform()` | 平台与内核版本（arch / platform / type / release / version / machine） |
| `demoMemory()` | 内存（totalmem / freemem / 使用率，附 B→KB→MB→GB 格式化） |
| `demoHostUser()` | 主机名 / 当前用户 / 主目录 / 临时目录 |
| `demoCpu()` | CPU 信息（核数 / 型号 / 主频 / times 累计） |
| `demoNetwork()` | 网络接口（网卡名 / 地址 / 家族 / loopback 标识） |
| `demoRuntime()` | uptime / loadavg / EOL / constants（信号量、错误码等） |

执行区按顺序调用上述 6 个函数，并在行尾注释标注编号与用途。

## 常用 API

### 平台与内核

```js
os.arch();      // CPU 架构：arm64 / x64 / ia32 等
os.platform();  // 目标平台：darwin / win32 / linux / aix 等
os.type();      // 系统类型：Darwin（macOS）/ Windows_NT / Linux
os.release();   // 内核版本号
os.version();   // 系统版本（更友好，Node 18+）
os.machine();   // 硬件架构（Node 18+）
```

### 内存

返回单位均为字节，一般需自行换算：

```js
os.totalmem();  // 总内存
os.freemem();   // 可用内存
```

### 主机与用户

```js
os.hostname();           // 主机名字符串
os.userInfo();           // 对象 { uid, gid, username, homedir, shell }
os.homedir();            // 当前用户主目录
os.tmpdir();             // 系统临时目录
```

### CPU

`os.cpus()` 返回逻辑核数组，每个元素结构：

```js
{
  model: "Apple M1 Pro",
  speed: 2400,           // MHz
  times: {               // 累计占用时长（毫秒）
    user, nice, sys, idle, irq
  }
}
```

> 注意 `speed` 并非实时频率，而是内核报告的标称值（部分环境下为 `0`）。

### 网络接口

`os.networkInterfaces()` 返回对象，键是网卡名，值是地址数组：

```js
{
  "en0": [
    {
      address:  "192.168.1.10",
      netmask:  "255.255.255.0",
      family:   "IPv4",
      mac:      "aa:bb:cc:dd:ee:ff",
      internal: false,
      cidr:     "192.168.1.10/24"
    }
  ]
}
```

- `family`：`IPv4` 或 `IPv6`
- `internal`：是否是 loopback / 隧道等内部接口（过滤真实网卡常用）

### 运行时常量

```js
os.uptime();                    // 系统已运行秒数
os.loadavg();                   // [1min, 5min, 15min] 负载，Windows 恒为 [0,0,0]
os.EOL;                         // 换行符，POSIX="\n"，Windows="\r\n"
os.constants.errno.ENOENT;      // 错误码：无此文件/目录
os.constants.signals.SIGINT;    // 信号量：Ctrl+C
os.constants.priority.PROCESS_PRIORITY_HIGH; // 进程优先级常量
```

## 跨平台差异

| API | macOS (darwin) | Linux | Windows (win32) |
| --- | --- | --- | --- |
| `os.platform()` | `darwin` | `linux` | `win32` |
| `os.type()` | `Darwin` | `Linux` | `Windows_NT` |
| `os.loadavg()` | 有意义 | 有意义 | 恒 `[0,0,0]` |
| `os.userInfo().shell` | `/bin/zsh` … | `/bin/bash` … | `null` 或 PowerShell 路径 |
| `os.networkInterfaces()` | 常见 `en0`/`lo0` | 常见 `eth0`/`lo` | 常见 `Ethernet`/`Loopback` |

## 运行方式

```bash
node os.js
```
