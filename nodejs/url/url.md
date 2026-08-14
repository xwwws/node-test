# Node.js url 模块

本文档对应 [url.js](./url.js)，介绍 Node.js 内置 `url` 模块以及 WHATWG 标准
`URL` / `URLSearchParams` 的常用 API。当前文件以 ESM 模块规范书写（`import` 而非 `require`），
并按功能拆分为 6 个独立 demo 函数。

## 模块引入 & ESM 全局变量兼容

```js
// URL / URLSearchParams 是全局对象，可直接使用，无需引入
// 需要使用路径 ↔ file:// 转换、url.format 等工具函数时，从 node:url 引入
import { pathToFileURL, fileURLToPath, format } from "node:url";
import path from "node:path";

// ESM 中没有全局 __filename / __dirname，需用 import.meta.url 构造
const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);
```

> 在 CommonJS（`require`）中 `__filename` / `__dirname` 是内置全局变量，
> 切到 ESM 后必须通过 `fileURLToPath(import.meta.url)` 还原。

## Demo 函数列表

| 函数 | 说明 |
| --- | --- |
| `demoConstructURL()` | `new URL(input[, base])`：绝对 URL、相对 URL + base 两种构造方式 |
| `demoProperties()` | 访问 URL 各属性（href / origin / protocol / pathname / search / hash 等） |
| `demoSearchParams()` | `URLSearchParams`：查询串的增删改查、遍历、自动编码 |
| `demoModifyURL()` | 修改 URL 各属性，会实时同步回 `href` |
| `demoPathFileURL()` | `pathToFileURL` / `fileURLToPath`：本地路径 ↔ file:// URL 互转 |
| `demoCanParse()` | `URL.canParse`：不抛错地判断 URL 合法性（Node 18+） |

执行区按顺序调用上述 6 个函数，并在行尾注释标注编号与用途。

## URL 属性速查

以下以 `https://user:pass@example.com:8080/p/a/t/h?foo=1#top` 为例：

| 属性 | 示例值 | 说明 |
| --- | --- | --- |
| `href` | 完整 URL 字符串 | 赋值时等价于重新解析一个新 URL |
| `protocol` | `https:` | 含末尾冒号，可赋值 |
| `username` | `user` | 可赋值 |
| `password` | `pass` | 可赋值 |
| `host` | `example.com:8080` | hostname + port |
| `hostname` | `example.com` | 不含端口 |
| `port` | `8080` | 字符串形式 |
| `origin` | `https://example.com:8080` | **只读**，protocol + hostname + port |
| `pathname` | `/p/a/t/h` | 以 `/` 开头 |
| `search` | `?foo=1` | 查询串，含 `?` |
| `hash` | `#top` | 锚点，含 `#` |
| `searchParams` | `URLSearchParams` 实例 | **只读对象引用**，但其内部可 `set` / `append` / `delete`，会同步回 `search` |

## URLSearchParams 常用方法

```js
const sp = new URLSearchParams("?a=1&b=2");

sp.get("a");           // 取值        → "1"
sp.getAll("tag");      // 取同名全部  → []
sp.has("a");           // 是否存在    → true

sp.set("a", "99");     // 设值（覆盖同 key）
sp.append("tag", "x"); // 追加（同 key 保留多个）
sp.delete("tag");      // 删除

sp.toString();         // 序列化成字符串，无前置 ?
for (const [k, v] of sp) { /* entries 遍历 */ }
```

> 对 `url.searchParams` 的任何修改都会**实时同步**回 `url.search` / `url.href`。

## 路径 ↔ file:// URL 互转

这是 ESM 里还原 `__filename` / `__dirname` 的关键：

```js
import { pathToFileURL, fileURLToPath } from "node:url";
import path from "node:path";

const p = "/Users/abc/project/data.json";

// 本地路径 → file:// URL（自动编码非 ASCII 与特殊字符）
const u = pathToFileURL(p);
u.href; // "file:///Users/abc/project/data.json"

// file:// URL → 本地路径
const back = fileURLToPath(u); // "/Users/abc/project/data.json"
```

`import.meta.url` 在本地文件中就是一个 `file://...` URL 字符串，所以：

```js
const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);
```

## URL.canParse（Node 18+）

不抛异常地判断 URL 合法性，比 `try/catch new URL()` 更轻量：

```js
URL.canParse("https://example.com");        // true
URL.canParse("/foo", "https://a.b");        // true (相对路径需要 base)
URL.canParse("hello world");                // false
URL.canParse("/foo");                       // false (无 base，相对路径无法解析)
```

## 运行方式

```bash
node url.js
```
