// 引入 Node.js 内置 util 模块，包含 inspect / promisify / deprecate / format / types 等工具
import util from "node:util";
import process from "node:process";

// Demo 1：util.inspect —— 深度格式化对象（console.log 内部就用到它）
function demoInspect() {
  const nested = {
    level1: {
      level2: {
        level3: {
          level4: { value: "deep", arr: [1, 2, 3] },
        },
      },
    },
    [Symbol("private")]: "符号属性默认不显示",
    date: new Date("2024-01-01"),
    regex: /pattern/gi,
  };

  // 默认深度 2，level3 以下会被 [Object] 折叠
  console.log("[inspect] 默认深度 2：");
  console.log(util.inspect(nested));

  // depth: null  展开全部层级
  // colors: true  终端带颜色（这里写入 stdout 仍会带 ANSI，纯文档场景可关掉）
  // showHidden: true 显示非枚举属性 & Symbol 键
  // compact: false 多行展开，更易读
  console.log("\n[inspect] depth:null + showHidden + compact=false：");
  console.log(
    util.inspect(nested, {
      depth: null,
      colors: false,
      showHidden: true,
      compact: false,
      breakLength: 60,
    })
  );

  // 自定义 inspect：对象上挂 [util.inspect.custom] 可完全接管 inspect 输出
  const custom = {
    name: "my-object",
    [util.inspect.custom](depth, opts) {
      return `<Custom: name=${this.name}>`;
    },
  };
  console.log("\n[inspect] 自定义 [util.inspect.custom]:", util.inspect(custom));
}

// Demo 2：util.promisify —— 把 callback(err, result) 风格函数包装成 Promise
async function demoPromisify() {
  // 2.1 模拟一个典型「最后一参是 callback(err, data)」的旧式函数
  function readMock(path, encoding, callback) {
    // 100ms 后异步回调
    setTimeout(() => {
      if (!path) return callback(new Error("path 为空"));
      callback(null, `[mock 内容] path=${path}, encoding=${encoding}`);
    }, 100);
  }

  // promisify 之后返回的函数：调用返回 Promise，await 即可拿到 data
  const readAsync = util.promisify(readMock);
  const content = await readAsync("/tmp/a.txt", "utf8");
  console.log("[promisify] ok:", content);

  // 错误会变成 reject，可用 try/catch 捕获
  try {
    await readAsync("", "utf8");
  } catch (err) {
    console.log("[promisify] 捕获错误:", err.message);
  }

  // 2.2 util.promisify.custom：老函数如果特殊签名可用它来指定自定义 promisify 实现
  function strangeApi(a, b, onOk, onErr) {
    setTimeout(() => (a > b ? onOk(a - b) : onErr(new Error("a<=b"))), 10);
  }
  strangeApi[util.promisify.custom] = function (a, b) {
    return new Promise((resolve, reject) => {
      strangeApi(a, b, resolve, reject);
    });
  };
  const strangeAsync = util.promisify(strangeApi);
  console.log("[promisify] custom 结果:", await strangeAsync(5, 2));
}

// Demo 3：util.callbackify —— 反向：把 async / Promise 函数变回 callback 风格
function demoCallbackify() {
  async function addAsync(a, b) {
    if (typeof a !== "number" || typeof b !== "number") {
      throw new TypeError("参数必须是数字");
    }
    return a + b;
  }

  const addCb = util.callbackify(addAsync);

  // 成功：callback 第 1 参 null，第 2 参是返回值
  addCb(2, 3, (err, sum) => {
    if (err) return console.error("[callbackify] 失败:", err);
    console.log("[callbackify] ok:", sum);
  });

  // 失败：callback 第 1 参拿到错误（Promise.reject / throw 都会被转成 err）
  addCb("x", 1, (err) => {
    console.log("[callbackify] 捕获 throw:", err?.message);
  });
}

// Demo 4：util.deprecate —— 标记一个函数「已废弃」，首次调用时打印 warning 到 stderr
function demoDeprecate() {
  // process.env.NODE_NO_WARNINGS=1 可全局抑制；这里临时关闭跟踪只影响本 demo
  const oldApi = util.deprecate(
    function legacyDoWork(x) { return x * 2; },
    "legacyDoWork() 已废弃，请使用 doWorkV2()。",
    "MY-DEPRECATION-001"        // 可选 code，warning 会带 DEP[code]
  );

  // 正常调用，首次会打印 DeprecationWarning
  const result = oldApi(21);
  console.log("[deprecate] 返回值:", result);

  // 再调用一次，默认仍会警告（但 stack 只在第一次打印，避免刷屏）
  oldApi(10);
}

// Demo 5：util.format 模板 + util.debuglog 按环境变量开关的 debug 日志
function demoFormatDebuglog() {
  // 5.1 util.format(formatStr, ...args)
  // 占位符：%s 字符串  %d 数字  %i 整数  %f 浮点  %j JSON  %o 对象(含不可枚举)  %O 对象(不含)  %% 字面 %
  console.log("[format] 字符串:", util.format("hi %s, you are %d years old", "Tom", 7));
  console.log("[format] JSON    :", util.format("payload=%j", { ok: true, n: 1 }));
  console.log("[format] 对象    :", util.format("cfg=%O", { a: 1, b: { c: 2 } }));
  console.log("[format] 字面 %%  :", util.format("progress=%d%%", 99));
  // 没有占位符时，直接空格拼接所有参数
  console.log("[format] 多参拼接:", util.format(1, "abc", true, { x: 1 }));

  // 5.2 util.debuglog(section)
  // 仅当 NODE_DEBUG 环境变量包含 section（不区分大小写，逗号分隔）时才真正输出到 stderr
  // 例如：NODE_DEBUG=util,http node util.js
  const logUtil = util.debuglog("util");
  logUtil("这条日志需要 NODE_DEBUG=util 才会出现");

  // 可以同时建多个 section；debuglog 返回的函数支持 util.format 相同的占位符
  const logNet = util.debuglog("net");
  logNet("peer=%s port=%d", "127.0.0.1", 8080);

  // 演示：如果当前环境确实打开了 NODE_DEBUG=util 会额外打印
  console.log("[debuglog] 当前 NODE_DEBUG:", process.env.NODE_DEBUG ?? "(空)");
}

// Demo 6：util.types 精准类型判断 + util.aborted
async function demoTypesAborted() {
  // util.types 解决「跨 realm / iframe / vm 下 instanceof 失效」的问题
  const checks = [
    ["isAsyncFunction",  async function () {}],
    ["isGeneratorFunction",function* () { yield 1; }],
    ["isPromise",         Promise.resolve(1)],
    ["isDate",            new Date()],
    ["isRegExp",          /foo/i],
    ["isMap",             new Map([[1,2]])],
    ["isSet",             new Set([1,2,3])],
    ["isWeakMap",         new WeakMap()],
    ["isWeakSet",         new WeakSet()],
    ["isArrayBuffer",     new ArrayBuffer(8)],
    ["isUint8Array",      new Uint8Array(4)],
    ["isBigInt64Array",   new BigInt64Array(2)],
    ["isDataView",        new DataView(new ArrayBuffer(4))],
    ["isNaN",             NaN],       // 比全局 isNaN 严格：只对真正的 NaN 返回 true
    ["isNaN",             "abc"],     // → false（而全局 isNaN('abc') 会误判 true）
    ["isNativeError",     new SyntaxError("boom")],
  ];
  console.log("[types] 类型判定:");
  for (const [name, value] of checks) {
    const fn = util.types[name];
    if (typeof fn === "function") {
      console.log(`   ${String(name).padEnd(20)}:`, fn(value));
    }
  }

  // util.aborted(signal, resource?)：当 AbortSignal aborted 时 resolve 的 Promise
  // 典型用：把 AbortController 变成 await 形式
  const controller = new AbortController();
  const signal = controller.signal;
  setTimeout(() => controller.abort(new Error("timeout")), 50);

  try {
    await util.aborted(signal);
    console.log("[aborted] signal 已 abort（无 reason）");
  } catch (err) {
    console.log("[aborted] 捕获 reason:", err.message); // timeout
  }
}


// 依次执行所有 demo（异步 demo 都用 catch 以防影响退出码）
// demoInspect();                         // Demo 1：util.inspect 深度/颜色/hidden/自定义 inspect
// demoPromisify()                        // Demo 2：util.promisify 把 cb(err,data) 变 Promise + custom 特殊签名
//   .catch((err) => { console.error("[demo2] 失败:", err); process.exitCode = 1; });
// demoCallbackify();                     // Demo 3：util.callbackify 反向 async→cb 风格
// demoDeprecate();                       // Demo 4：util.deprecate 标记废弃 + 自定义 code
// demoFormatDebuglog();                  // Demo 5：util.format 占位符 + util.debuglog 条件日志
demoTypesAborted()                     // Demo 6：util.types 精准类型判断 + util.aborted 监听 AbortSignal
  .catch((err) => { console.error("[demo6] 失败:", err); process.exitCode = 1; });
