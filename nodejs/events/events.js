// 引入 Node.js 内置 events 模块，核心类 EventEmitter 是 Node 事件机制的基础
// 大量内置模块（stream / net / http / child_process 等）都继承自它
import { EventEmitter, once } from "node:events";
import process from "node:process";


// Demo 1：基础用法 —— 创建实例、on 订阅、emit 发布、once 单次、removeListener 取消
function demoBasics() {
  const bus = new EventEmitter();

  // on(eventName, listener)：长期订阅一个事件
  const onGreet = (name) => console.log("[basics] 收到 greet:", name);
  bus.on("greet", onGreet);

  // emit(eventName, ...args)：触发事件，把剩余参数透传
  bus.emit("greet", "Alice");
  bus.emit("greet", "Bob");

  // once(eventName, listener)：只在下次触发时执行一次，之后自动解绑
  let onceCounter = 0;
  bus.once("ping", () => { onceCounter++; console.log("[basics] ping once 次数=", onceCounter); });
  bus.emit("ping"); // → 1
  bus.emit("ping"); // 不会再触发，onceCounter 仍为 1

  // removeListener(eventName, listener)：解绑指定监听器（必须传同一个函数引用）
  bus.removeListener("greet", onGreet);
  bus.emit("greet", "Carol"); // 已解绑，无输出

  // off 是 removeListener 的别名，语义完全一样
  const l = () => console.log("[basics] will be off");
  bus.on("x", l);
  bus.off("x", l);
  bus.emit("x"); // 无输出
}

// Demo 2：传递参数 & this 绑定 & 监听器顺序
function demoArgumentsThis() {
  const bus = new EventEmitter();

  // 普通 function：this 指向 emitter 实例本身（不绑定 this 的情况下）
  bus.on("demo-this", function (a, b) {
    console.log("[args this] 普通函数 this===bus:", this === bus, " args:", a, b);
  });

  // 箭头函数：this 继承外层作用域（不会指向 emitter）
  bus.on("demo-this", (a, b) => {
    console.log("[args this] 箭头函数 this===bus:", this === bus, " args:", a, b); // → false
  });

  bus.emit("demo-this", 100, 200);

  // 监听器按注册顺序同步执行
  const order = [];
  bus.on("seq", () => order.push("1"));
  bus.on("seq", () => order.push("2"));
  bus.on("seq", () => order.push("3"));
  bus.emit("seq");
  console.log("[args this] 执行顺序:", order); // [ '1', '2', '3' ]
}

// Demo 3：特殊事件 'error' —— 不监听会直接抛错并进程退出
function demoErrorEvent() {
  const bus = new EventEmitter();

  // ✅ 正确：先监听 error，再 emit
  bus.on("error", (err) => {
    console.log("[error] 被 error 监听器接住:", err.message);
  });
  bus.emit("error", new Error("boom! handled"));

  // ⚠️ 没有 error 监听器时，emit error 会同步抛错；
  // 这里用 try/catch 包住做演示，真实项目请务必提前监听 error
  const bad = new EventEmitter();
  try {
    bad.emit("error", new Error("unhandled error"));
  } catch (err) {
    console.log("[error] 未监听 error 导致同步抛出:", err.message);
  }
}

// Demo 4：内置钩子 newListener / removeListener
function demoNewListenerRemoveListener() {
  const bus = new EventEmitter();
  const log = [];

  // 'newListener' 在任何 on/addListener/prependListener 新增监听器之前触发
  // 回调参数：(eventName, listenerFunction)
  bus.on("newListener", (evt, fn) => {
    log.push(`+ 即将注册：${evt} / ${fn.name || "(匿名)"}`);
  });

  // 'removeListener' 在解绑完成后触发
  bus.on("removeListener", (evt, fn) => {
    log.push(`- 已解绑：${evt} / ${fn.name || "(匿名)"}`);
  });

  const handler = function myHandler() {};
  bus.on("hello", handler);                 // 会先触发 newListener
  bus.prependListener("hello", () => {});   // 同样触发 newListener
  bus.off("hello", handler);                // 触发 removeListener

  console.log("[hooks] new/remove 日志:");
  for (const line of log) console.log("       ", line);
}

// Demo 5：默认 10 个监听器告警、setMaxListeners / listenerCount / eventNames
function demoMaxListeners() {
  const bus = new EventEmitter();

  // 默认单个事件最大监听器数 = 10（超过会在 stderr 打印警告，并非阻止）
  console.log("[max] 默认 maxListeners:", bus.getMaxListeners());

  // 先塞 10 个 hello 监听器（刚到阈值，不警告）
  for (let i = 0; i < 10; i++) bus.on("hello", () => {});
  console.log("[max] hello 监听器数:", bus.listenerCount("hello"));

  // 调高上限
  bus.setMaxListeners(15);
  for (let i = 0; i < 4; i++) bus.on("hello", () => {}); // 10→14，仍 <15，无警告
  console.log("[max] 调高后 maxListeners:", bus.getMaxListeners());
  console.log("[max] hello 监听器数:", bus.listenerCount("hello"));

  // eventNames()：当前已有监听器的事件名数组
  bus.on("world", () => {});
  console.log("[max] eventNames:", bus.eventNames()); // [ 'hello', 'world' ]

  // removeAllListeners([event])：清空
  bus.removeAllListeners("hello");
  console.log("[max] 移除 hello 后 hello count:", bus.listenerCount("hello"));
  console.log("[max] 移除 hello 后 eventNames:", bus.eventNames());
}

// Demo 6：once Promise 化、prependListener 插队、for await...of 异步迭代
async function demoOnceOffPrependAsyncIter() {
  // 6.1 events.once(emitter, name) —— 把一次性事件变成 Promise<参数数组>
  const bus1 = new EventEmitter();
  const p = once(bus1, "done");           // 等到第一次 'done' 触发就 resolve
  setTimeout(() => bus1.emit("done", "ok", 42), 10);
  const result = await p;
  console.log("[once] once() 返回参数数组:", result); // [ 'ok', 42 ]

  // 6.2 prependListener：插到监听器队列最前面
  const bus2 = new EventEmitter();
  const order2 = [];
  bus2.on("q", () => order2.push("on-1"));
  bus2.on("q", () => order2.push("on-2"));
  bus2.prependListener("q", () => order2.push("prepend-1")); // 会跑到最前
  bus2.prependOnceListener("q", () => order2.push("prependOnce-1")); // 同样插最前，但只执行一次
  bus2.emit("q");
  console.log("[prepend] 执行顺序:", order2);
  // 第一次：[ 'prependOnce-1', 'prepend-1', 'on-1', 'on-2' ]

  order2.length = 0;
  bus2.emit("q"); // prependOnce-1 已被自动移除
  console.log("[prepend] 二次 emit:", order2);
  // 第二次：[ 'prepend-1', 'on-1', 'on-2' ]

  // 6.3 on(emitter, name) 返回 AsyncIterator（for await...of），适合消费事件流
  // 注意：这里用内层 emitter + 手动 break，避免把整个 Node 进程挂住
  const bus3 = new EventEmitter();
  (async () => {
    let n = 0;
    for await (const [v] of bus3) { // 或者显式 import { on } from "node:events" 再 on(bus3, 'tick')
      console.log("[asyncIter] tick=", v);
      if (++n >= 3) break; // 到 3 次退出循环，迭代器会自动解绑监听器
    }
    console.log("[asyncIter] 结束迭代");
  })();
  // 触发若干次
  for (let i = 1; i <= 5; i++) setTimeout(() => bus3.emit("tick", i), i * 10);
  // 等待循环结束，再退出 demo
  await new Promise((r) => setTimeout(r, 150));
}


// 依次执行所有 demo（含异步的 demo6 用顶层 await + 执行后捕获错误）
demoBasics();                        // Demo 1：on / emit / once / removeListener / off 别名
demoArgumentsThis();                 // Demo 2：emit 多参数 & 普通函数 vs 箭头函数 this 差异 & 顺序
demoErrorEvent();                    // Demo 3：'error' 事件必须监听，否则同步抛出
demoNewListenerRemoveListener();     // Demo 4：newListener / removeListener 两个内置钩子
demoMaxListeners();                  // Demo 5：maxListeners / listenerCount / eventNames / removeAllListeners
demoOnceOffPrependAsyncIter()        // Demo 6：once() Promise / prepend* 插最前 / for await of 异步迭代
  .catch((err) => {
    console.error("[demo6] async demo 失败:", err);
    process.exitCode = 1;
  });
