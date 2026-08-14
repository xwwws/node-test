const path = require("node:path");
const filePath = path.join(__filename);  // /Users/wz/Desktop/wz/code/node-test/nodejs/path.js
const win32FilePath = path.win32.join(__filename); // \Users\wz\Desktop\wz\code\node-test\nodejs\path.js


console.log(__filename);
// /Users/wz/Desktop/wz/code/node-test/nodejs/path.js
console.log(__dirname);
// /Users/wz/Desktop/wz/code/node-test/nodejs
console.log(path.basename(__filename));
// path.js
console.log(path.posix.basename(filePath));
// path.js
console.log(path.posix.basename(win32FilePath));
// \Users\wz\Desktop\wz\code\node-test\nodejs\path.js
console.log(path.win32.basename(win32FilePath));
// path.js


console.log(path.dirname(filePath));
console.log(path.extname(filePath));
console.log(path.join('/a', 'b', 'c', '..'));

console.log(path.resolve('a','index.js'));
console.log(path.resolve('/a','index.js'));
const filePathParse = path.parse(filePath)
console.log(filePathParse);
console.log(path.format(filePathParse));
console.log(path.sep);
console.log(path.win32.sep);
console.log(path.posix.sep);



