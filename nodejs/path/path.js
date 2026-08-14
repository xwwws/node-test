// 引入 Node.js 内置 path 模块，用于处理和转换文件路径
import path from "node:path";
// 引入 fileURLToPath，用于把 import.meta.url 转换为本地文件路径
import { fileURLToPath } from "node:url";

// ESM 中不存在全局变量 __filename，通过 import.meta.url 还原
const __filename = fileURLToPath(import.meta.url);
// ESM 中不存在全局变量 __dirname，基于 __filename 计算
const __dirname = path.dirname(__filename);

// 使用默认（当前系统）的 path.join 拼接路径，等同于 __filename
const filePath = path.join(__filename);  // /Users/wz/Desktop/wz/code/node-test/nodejs/path/path.js

// 强制使用 win32（Windows）规范拼接路径，即使当前系统非 Windows
const win32FilePath = path.win32.join(__filename); // \Users\wz\Desktop\wz\code\node-test\nodejs\path\path.js


// 输出当前文件的绝对路径（ESM 下需自行构造 __filename）
console.log(__filename);
// /Users/wz/Desktop/wz/code/node-test/nodejs/path/path.js

// 输出当前文件所在目录的绝对路径（ESM 下需自行构造 __dirname）
console.log(__dirname);
// /Users/wz/Desktop/wz/code/node-test/nodejs/path

// path.basename：返回路径中的最后一部分（文件名）
console.log(path.basename(__filename));
// path.js

// path.posix.basename：以 POSIX（Linux/mac）规范解析，正斜杠作为分隔符
console.log(path.posix.basename(filePath));
// path.js

// 传入 win32 风格的路径，但用 posix 规范解析，反斜杠被当作文件名的一部分
console.log(path.posix.basename(win32FilePath));
// \Users\wz\Desktop\wz\code\node-test\nodejs\path\path.js

// path.win32.basename：以 win32 规范解析，反斜杠作为分隔符，正确返回文件名
console.log(path.win32.basename(win32FilePath));
// path.js


// path.dirname：返回路径的目录部分
console.log(path.dirname(filePath));
// path.extname：返回路径的扩展名（含点），如 .js
console.log(path.extname(filePath));
// path.join：使用平台特定分隔符拼接路径片段，并规范化 .. 与 .
// 由于存在 ..，最终结果为 /a/b
console.log(path.join('/a', 'b', 'c', '..'));

// path.resolve：将路径片段解析为绝对路径（基于当前工作目录）
// 相对路径 a 会拼接到 cwd 后面
console.log(path.resolve('a','index.js'));
// 绝对路径 /a 作为根，直接拼接后续片段
console.log(path.resolve('/a','index.js'));

// path.parse：将路径字符串解析为对象，包含 root / dir / base / name / ext 等字段
const filePathParse = path.parse(filePath)
console.log(filePathParse);
// path.format：与 parse 相反，将路径对象重新组合成路径字符串
console.log(path.format(filePathParse));

// path.sep：平台特定的路径片段分隔符（POSIX 上为 /，Windows 上为 \）
console.log(path.sep);
console.log(path.win32.sep);
console.log(path.posix.sep);
