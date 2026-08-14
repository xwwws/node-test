// 引入 Node.js 内置 fs 模块，用于文件系统读写操作
import fs from "node:fs";
// 引入 path 模块，用于拼接路径
import path from "node:path";
// 引入 fileURLToPath，用于把 import.meta.url 转换为本地文件路径
import { fileURLToPath } from "node:url";

// ESM 中不存在全局变量 __filename，通过 import.meta.url 还原
const __filename = fileURLToPath(import.meta.url);
// ESM 中不存在全局变量 __dirname，基于 __filename 计算
const __dirname = path.dirname(__filename);

// 当前文件所在目录地址   将后面的操作都放在当前文件夹下进行
// path.resolve() 无参数时等价于 process.cwd()
const curDir = path.resolve();
/**
 * 创建文件
 * @param fileName {string} 文件名
 * @param content {string} 写入文件的内容
 */
const createFile = (fileName, content) => {
  fs.writeFile(
    path.join(curDir, fileName),
    content,
    () => {}
  );
  console.log(`${fileName} 创建成功`);
};


const deleteFile = (filePath) => {

};
createFile('index.txt',  '');
console.log(123);
