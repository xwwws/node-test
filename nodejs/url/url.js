// 引入 Node.js 内置 url 模块，用于处理和转换 URL 字符串
// 注：全局作用域中已内置 URL / URLSearchParams，可不引入直接使用；
// 这里显式从 node:url 引入 pathToFileURL / fileURLToPath / format 等工具函数
import { pathToFileURL, fileURLToPath, format } from "node:url";
// 引入 path 模块，用于拼接路径
import path from "node:path";
// 引入 fileURLToPath 对应的 fileURLToPath 已在上面引入

// ESM 中不存在全局变量 __filename，通过 import.meta.url 还原
const __filename = fileURLToPath(import.meta.url);
// ESM 中不存在全局变量 __dirname，基于 __filename 计算
const __dirname = path.dirname(__filename);


// Demo 1：URL 构造（new URL，含 base 形式处理相对路径）
function demoConstructURL() {
  // 绝对 URL：直接解析
  const u1 = new URL("https://user:pass@example.com:8080/p/a/t/h?query=string#hash");
  console.log("u1.href:", u1.href);

  // 相对 URL + base：等价于浏览器中 <a href="..." href="base"> 的解析
  const u2 = new URL("/foo/bar", "https://example.com");
  console.log("u2.href:", u2.href); // https://example.com/foo/bar

  // base 也可以是 URL 对象
  const base = new URL("https://example.com/a/b/c");
  const u3 = new URL("../d", base);
  console.log("u3.href:", u3.href); // https://example.com/a/d
}

// Demo 2：URL 各属性访问（href / origin / pathname / search / hash 等）
function demoProperties() {
  const u = new URL("https://user:pass@example.com:8080/p/a/t/h?foo=1&bar=2#top");

  console.log("href       ", u.href);        // 完整 URL 字符串
  console.log("protocol   ", u.protocol);    // 协议，含末尾冒号 https:
  console.log("username   ", u.username);    // 用户名 user
  console.log("password   ", u.password);    // 密码 pass
  console.log("host       ", u.host);        // 主机 + 端口 example.com:8080
  console.log("hostname   ", u.hostname);    // 主机名 example.com
  console.log("port       ", u.port);        // 端口 8080
  console.log("origin     ", u.origin);      // 只读：协议 + 主机 + 端口 https://example.com:8080
  console.log("pathname   ", u.pathname);    // 路径 /p/a/t/h
  console.log("search     ", u.search);      // 查询串（含 ?）?foo=1&bar=2
  console.log("hash       ", u.hash);        // 哈希（含 #）#top
}
// Demo 3：URLSearchParams —— 查询串的增删改查
function demoSearchParams() {
  const u = new URL("https://example.com/list?page=1&size=10&tag=1&tag=2");
  const sp = u.searchParams; // URLSearchParams 实例，与 u.search 双向同步
  console.log(sp.getAll("tag"));
  // 读
  console.log("get page :", sp.get("page"));            // "1"
  console.log("getAll   :", sp.getAll("tag"));          // [ '1', '2' ]
  console.log("has size :", sp.has("size"));            // true

  // 写（会同步回 u.search）
  sp.set("page", "2");
  sp.append("tag", "js");
  sp.append("tag", "node");
  console.log("after set:", u.search);                  // ?page=2&size=10&tag=js&tag=node

  // 遍历
  console.log("entries:");
  for (const [k, v] of sp.entries()) console.log("  ", k, v);

  // 删
  sp.delete("tag");
  console.log("after del tag:", u.search);              // ?page=2&size=10

  // 直接构造 URLSearchParams：支持字符串 / 二维数组 / 对象
  const sp2 = new URLSearchParams({ a: "1", b: "你好" });
  console.log("sp2:", sp2.toString());                  // a=1&b=%E4%BD%A0%E5%A5%BD（自动编码）
}

// Demo 4：修改 URL 属性（各属性可赋值，会同步回 href）
function demoModifyURL() {
  const u = new URL("https://example.com/foo");

  u.protocol = "http:";
  u.hostname = "sub.example.com";
  u.port = "3000";
  u.pathname = "/api/v1/users";
  u.search = "?id=42";
  u.hash = "#profile";

  console.log("modified:", u.href);
  // http://sub.example.com:3000/api/v1/users?id=42#profile
}

// Demo 5：pathToFileURL / fileURLToPath —— 本地路径 ↔ file:// URL 互转
function demoPathFileURL() {
  const localPath = path.join(__dirname, "data.json");

  // 路径 → file:// URL（注意会自动编码非 ASCII 字符与特殊字符）
  const fileUrl = pathToFileURL(localPath);
  console.log("pathToFileURL:", fileUrl.href); // file:///.../url/data.json

  // file:// URL → 本地路径（ESM 中还原 __filename 用的就是这个）
  const back = fileURLToPath(fileUrl);
  console.log("fileURLToPath:", back);         // /.../url/data.json

  // import.meta.url 本身就是一个 file:// URL 字符串
  console.log("import.meta.url:", import.meta.url);

  // url.format(URL 对象)：等价于读取 .href，但可接受 WHATWG URL 对象
  console.log("format:", format(fileUrl));     // 等价于 fileUrl.href
}

// Demo 6：URL.canParse —— 不抛错地判断是否能合法解析（Node 18+）
function demoCanParse() {
  // 合法
  console.log("canParse https://example.com   :", URL.canParse("https://example.com"));     // true
  console.log("canParse /foo base=..          :", URL.canParse("/foo", "https://a.b"));     // true

  // 非法
  console.log("canParse 'not a url'           :", URL.canParse("not a url"));               // false
  console.log("canParse '/foo' (no base)      :", URL.canParse("/foo"));                    // false

  // 相比 try/catch new URL()：canParse 不抛异常，做参数校验更轻量
  const input = "hello world";
  if (!URL.canParse(input)) {
    console.log("input 不是合法 URL，跳过解析");
  }
}


// 依次执行所有 demo
// demoConstructURL();     // Demo 1：URL 构造（绝对 / 相对 + base）
// demoProperties();       // Demo 2：URL 各属性访问
// demoSearchParams();     // Demo 3：URLSearchParams 增删改查 / 遍历 / 编码
// demoModifyURL();        // Demo 4：修改 URL 属性并同步回 href
// demoPathFileURL();      // Demo 5：pathToFileURL ↔ fileURLToPath 互转
// demoCanParse();         // Demo 6：URL.canParse 不抛错合法性判断
console.log(import.meta.url);
