# Node.js path 模块（path 子目录版本）

本文档对应 [path.js](./path.js)，介绍 Node.js 内置 `path` 模块的常用 API。
当前文件以 ESM 模块规范书写（`import` 而非 `require`）。

## 模块引入 & ESM 全局变量兼容

```js
import path from "node:path";
import { fileURLToPath } from "node:url";

// ESM 中没有全局 __filename / __dirname，需用 import.meta.url 构造
const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);
```

> 在 CommonJS（`require`）中 `__filename` / `__dirname` 是内置全局变量，
> 切到 ESM 后必须通过 `import.meta.url` 还原。

`path` 模块用于处理和转换文件路径，默认根据运行平台（POSIX 或 win32）选择分隔符。

## 平台差异

`path` 模块提供三种 API 形式：

| API | 说明 | 分隔符 |
| --- | --- | --- |
| `path` | 根据当前系统自动选择 | POSIX: `/` / Windows: `\` |
| `path.posix` | 强制使用 POSIX 规范 | `/` |
| `path.win32` | 强制使用 Windows 规范 | `\` |

## 常用全局变量（ESM 下自行构造）

| 变量 | 说明 | 示例 |
| --- | --- | --- |
| `__filename` | 当前文件的绝对路径 | `/Users/wz/.../nodejs/path/path.js` |
| `__dirname` | 当前文件所在目录的绝对路径 | `/Users/wz/.../nodejs/path` |

## 常用 API

### path.basename(path)
返回路径中的最后一部分（文件名）。

```js
path.basename('/foo/bar/baz.txt'); // 'baz.txt'
```

### path.dirname(path)
返回路径的目录部分。

```js
path.dirname('/foo/bar/baz.txt'); // '/foo/bar'
```

### path.extname(path)
返回路径的扩展名（含 `.`）。

```js
path.extname('/foo/bar/baz.txt'); // '.txt'
```

### path.join([...paths])
使用平台特定分隔符拼接路径片段，并规范化 `..` 与 `.`。

```js
path.join('/a', 'b', 'c', '..'); // '/a/b'
```

### path.resolve([...paths])
将路径片段解析为**绝对路径**，等价于从左到右依次 `cd`，直到遇到绝对路径片段作为根。

```js
path.resolve('a', 'index.js');      // /<cwd>/a/index.js
path.resolve('/a', 'index.js');     // /a/index.js
```

### path.parse(path) / path.format(pathObject)

`parse` 把路径字符串解析为对象；`format` 是逆操作，把对象重新组合成字符串。

```js
const obj = path.parse('/foo/bar/baz.txt');
// {
//   root: '/',
//   dir: '/foo/bar',
//   base: 'baz.txt',
//   name: 'baz',
//   ext: '.txt'
// }
path.format(obj); // '/foo/bar/baz.txt'
```

### path.sep
平台特定的路径片段分隔符。

```js
path.sep         // POSIX: '/' / Windows: '\'
path.win32.sep   // '\'
path.posix.sep   // '/'
```

## posix vs win32 解析差异示例

同样一段 Windows 风格路径 `\Users\wz\...\path.js`：

```js
path.posix.basename(win32FilePath);  // 把反斜杠当文件名 → 整串当作文件名
path.win32.basename(win32FilePath);  // 把反斜杠当分隔符 → 正确拿到 path.js
```

## 运行方式

```bash
node path.js
```
