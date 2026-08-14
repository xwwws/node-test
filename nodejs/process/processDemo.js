// 操作平台
import path from "node:path";
import { fileURLToPath } from "node:url";

console.log(process.platform);
// cpu 架构
console.log(process.arch);
// 环境变量
console.log(process.env);
// 当前工作目录
console.log(process.cwd());
console.log(process.argv);

console.log( path.resolve(fileURLToPath(import.meta.url)));
console.log(import.meta);


 // 性能优化


console.log(process.memoryUsage());
/**
 * {
 *   rss: 30224384, 常主集大小 物理内存
 *   heapTotal: 5541888,  // v8
 *   heapUsed: 4098456,
 *   external: 1431252,
 *   arrayBuffers: 11573
 * }
 */
console.log(process.pid)

setTimeout(() => {
  console.log(5);
}, 5000)
setTimeout(() => {
  process.exit('123123123')
  // 等价于  下面
  process.kill(process.pid)
}, 2000)
process.on('exit', (...args) => {
  console.log(args);
})
