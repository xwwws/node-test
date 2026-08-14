# Node.js fs 模块

本文档对应 [fs.js](./fs.js)，介绍 Node.js 内置 `fs`（file system）模块的常用 API。
当前文件以 ESM 模块规范书写（`import` 而非 `require`），并按功能拆分为 11 个独立 demo 函数。

## 模块引入 & ESM 全局变量兼容

```js
import fs  from "node:fs";          // 同步 / 回调风格 API
import fsp from "node:fs/promises"; // Promise 风格 API（推荐）
import path from "node:path";
import { fileURLToPath } from "node:url";

// ESM 中没有全局 __filename / __dirname，需用 import.meta.url 构造
const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);
```

> 在 CommonJS（`require`）中 `__filename` / `__dirname` 是内置全局变量，
> 切到 ESM 后必须通过 `import.meta.url` 还原。

`fs` 模块提供文件系统的读写、目录管理、文件信息查询等能力。

## API 风格

每类操作通常提供三种形式：

| 风格 | 示例 | 说明 |
| --- | --- | --- |
| 同步 | `fs.readFileSync()` | 阻塞事件循环，简单脚本可用 |
| 回调 | `fs.readFile(path, cb)` | 异步，通过回调返回结果 |
| Promise | `fsp.readFile()` | 异步，返回 Promise，推荐 |

## Demo 函数列表

| 函数 | 说明 |
| --- | --- |
| `demoReadFile()` | 读取文件 `readFileSync` |
| `demoWriteFile()` | 写入文件 `writeFileSync`（覆盖式） |
| `demoAppendFile()` | 追加写入 `appendFileSync` |
| `demoExists()` | 判断文件存在 `existsSync` |
| `demoStat()` | 获取文件信息 `statSync`（类型/大小/时间等） |
| `demoRename()` | 重命名 / 移动 `renameSync` |
| `demoUnlink()` | 删除文件 `unlinkSync` |
| `demoMkdir()` | 创建目录 `mkdirSync`（递归） |
| `demoReaddir()` | 读取目录 `readdirSync` |
| `demoRmDir()` | 删除目录 `rmSync`（递归非空） |
| `demoPromise()` | `fs/promises` Promise 链式示例 |

> 这些 demo 存在依赖顺序：先写再读、先重命名再删除、先创建目录再删除目录；
> JS 文件末尾按顺序依次调用，并在行尾注释标注编号与用途。

## 常用 API

### 文件读取

```js
// 返回 Buffer；传 'utf8' 返回字符串
fs.readFileSync("/path/to/file", "utf8");
```

### 文件写入

```js
// 默认 flag 'w'，覆盖写入；文件不存在时自动创建
fs.writeFileSync("/path/to/file", "content");
```

### 追加写入

```js
fs.appendFileSync("/path/to/file", "append line\n");
```

### 判断存在

```js
fs.existsSync("/path/to/file"); // boolean
```

### 文件信息

```js
const stats = fs.statSync("/path/to/file");
stats.isFile();      // 是否文件
stats.isDirectory(); // 是否目录
stats.size;          // 字节数
stats.mtime;         // 修改时间
```

### 重命名 / 移动

```js
fs.renameSync("/old/path", "/new/path");
```

### 删除文件

```js
fs.unlinkSync("/path/to/file");
```

### 目录操作

```js
// 递归创建（类似 mkdir -p）
fs.mkdirSync("/path/to/dir", { recursive: true });

// 读取目录下文件名数组
fs.readdirSync("/path/to/dir");

// 递归删除目录（非空也能删）
fs.rmSync("/path/to/dir", { recursive: true });
```

### fs/promises 示例

```js
import fsp from "node:fs/promises";

fsp
  .writeFile("/path/to/file", "content")
  .then(() => fsp.readFile("/path/to/file", "utf8"))
  .then((content) => console.log(content))
  .catch((err) => console.error(err));
```

## 注意事项

- 在 Web 服务、HTTP 接口等场景下，**避免使用同步 API**（`xxxSync`），否则会阻塞事件循环，影响并发
- 写入文件默认覆盖，需要追加请使用 `appendFileSync` 或设置 `flag: 'a'`
- 删除目录前无需先清空，直接使用 `rmSync(dir, { recursive: true })` 即可

## 运行方式

```bash
node fs.js
```
