// 引入 Node.js 内置 fs 模块（同步 API），用于文件系统读写操作
import fs from "node:fs";
// 引入 fs 的 Promise 风格 API
import fsp from "node:fs/promises";
// 引入 path 模块，用于拼接路径
import path from "node:path";
// 引入 fileURLToPath，用于把 import.meta.url 转换为本地文件路径
import { fileURLToPath } from "node:url";

// ESM 中不存在全局变量 __filename，通过 import.meta.url 还原
const __filename = fileURLToPath(import.meta.url);
// ESM 中不存在全局变量 __dirname，基于 __filename 计算
const __dirname = path.dirname(__filename);


// Demo 1：读取文件 readFileSync
function demoReadFile() {
  // fs.readFileSync(path[, encoding])
  // 第二个参数传 'utf8' 直接返回字符串，否则返回 Buffer
  const data = fs.readFileSync(__filename, "utf8");
  console.log(data.slice(0, 20)); // 打印当前文件前 20 个字符
}

// Demo 2：写入文件 writeFileSync
function demoWriteFile() {
  // fs.writeFileSync(path, data[, options])
  // 默认 flag 为 'w'，会覆盖原文件；目标文件不存在时自动创建
  fs.writeFileSync(path.join(__dirname, "output.txt"), "hello fs\n");
}

// Demo 3：追加写入 appendFileSync
function demoAppendFile() {
  // fs.appendFileSync(path, data[, options])
  // 使用 flag: 'a' 在文件末尾追加内容
  fs.appendFileSync(path.join(__dirname, "output.txt"), "append line\n");
}

// Demo 4：判断存在 existsSync
function demoExists() {
  // fs.existsSync(path) 返回 boolean
  const exists = fs.existsSync(path.join(__dirname, "output.txt"));
  console.log("output.txt exists:", exists);
}

// Demo 5：获取文件信息 statSync
function demoStat() {
  // fs.statSync(path) 返回 Stats 对象，可判断类型、大小、修改时间等
  const stats = fs.statSync(path.join(__dirname, "output.txt"));
  console.log("isFile:", stats.isFile());       // true
  console.log("isDirectory:", stats.isDirectory()); // false
  console.log("size:", stats.size);             // 字节数
}

// Demo 6：重命名 / 移动文件 renameSync
function demoRename() {
  // fs.renameSync(oldPath, newPath)
  const renamedPath = path.join(__dirname, "output_renamed.txt");
  fs.renameSync(path.join(__dirname, "output.txt"), renamedPath);
  console.log("renamed to:", renamedPath);
  return renamedPath;
}

// Demo 7：删除文件 unlinkSync
function demoUnlink() {
  // fs.unlinkSync(path)
  const renamedPath = path.join(__dirname, "output_renamed.txt");
  fs.unlinkSync(renamedPath);
  console.log("file deleted");
}

// Demo 8：创建目录 mkdirSync
function demoMkdir() {
  // fs.mkdirSync(path[, options])
  // recursive: true 表示递归创建（类似 mkdir -p）
  const newDir = path.join(__dirname, "test_dir", "sub_dir");
  fs.mkdirSync(newDir, { recursive: true });
  return newDir;
}

// Demo 9：读取目录 readdirSync
function demoReaddir() {
  // fs.readdirSync(path[, options])
  // 返回目录下文件名数组（不含 . 与 ..）
  const files = fs.readdirSync(__dirname);
  console.log("files in dir:", files);
}

// Demo 10：删除目录 rmSync（递归）
function demoRmDir() {
  // fs.rmSync(path[, options])
  // recursive: true 可递归删除非空目录
  fs.rmSync(path.join(__dirname, "test_dir"), { recursive: true });
  console.log("test_dir removed");
}

// Demo 11：Promise 风格 fs/promises
function demoPromise() {
  // 推荐在异步场景中使用 fs/promises
  // 避免 readFileSync 等同步方法阻塞事件循环
  fsp
    .writeFile(path.join(__dirname, "promise.txt"), "written by fs/promises\n")
    .then(() => fsp.readFile(path.join(__dirname, "promise.txt"), "utf8"))
    .then((content) => {
      console.log("promise.txt:", content.trim());
      return fsp.unlink(path.join(__dirname, "promise.txt"));
    })
    .then(() => console.log("promise.txt cleaned up"))
    .catch((err) => console.error(err));
}


// 依次执行所有 demo
demoReadFile();    // Demo 1：读取文件 readFileSync
demoWriteFile();   // Demo 2：写入文件 writeFileSync
demoAppendFile();  // Demo 3：追加写入 appendFileSync
demoExists();      // Demo 4：判断存在 existsSync
demoStat();        // Demo 5：获取文件信息 statSync
demoRename();      // Demo 6：重命名 / 移动文件 renameSync
demoUnlink();      // Demo 7：删除文件 unlinkSync
demoMkdir();       // Demo 8：创建目录 mkdirSync
demoReaddir();     // Demo 9：读取目录 readdirSync
demoRmDir();       // Demo 10：删除目录 rmSync（递归）
demoPromise();     // Demo 11：Promise 风格 fs/promises
