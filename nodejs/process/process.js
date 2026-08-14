// 引入 Node.js 全局 process 对象（虽然可直接全局访问，但显式 import 风格更统一）
import process from "node:process";
// 引入 path 与 fileURLToPath，构造 ESM 下的 __filename / __dirname
import path from "node:path";
import { fileURLToPath } from "node:url";

// ESM 中不存在全局变量 __filename，通过 import.meta.url 还原
const __filename = fileURLToPath(import.meta.url);
// ESM 中不存在全局变量 __dirname，基于 __filename 计算
const __dirname = path.dirname(__filename);


// Demo 1：进程基础信息（身份、版本、路径、平台）
function demoProcessInfo() {
  // 当前进程 PID
  console.log("pid         :", process.pid);
  // 父进程 PID
  console.log("ppid        :", process.ppid);
  // Node.js 版本字符串（等同于 `node -v`）
  console.log("version     :", process.version);
  // 更细粒度的依赖版本（v8 / uv / openssl / zlib 等）
  console.log("versions    :", process.versions);
  // 进程运行平台 darwin / win32 / linux
  console.log("platform    :", process.platform);
  // 进程 CPU 架构 arm64 / x64
  console.log("arch        :", process.arch);
  // ps / 任务管理器中显示的进程标题（可读写）
  console.log("title       :", process.title);
  // Node 可执行文件的绝对路径
  console.log("execPath    :", process.execPath);
  // Node 启动时的 ABI / NODE_MODULE_VERSION
  console.log("moduleVers  :", process.module?.version ?? process.config?.variables?.node_module_version ?? "n/a");
}

// Demo 2：环境变量 & 命令行参数
function demoEnvArgv() {
  // process.env：读取当前进程环境变量（浅拷贝的对象，可读写）
  console.log("HOME        :", process.env.HOME ?? process.env.USERPROFILE);
  console.log("PATH preview:", process.env.PATH?.split(path.delimiter).slice(0, 3), "...");

  // 自定义 env：写入后在当前进程内可见（不会影响父 shell）
  process.env.DEMO_TAG = "nodejs-process";
  console.log("DEMO_TAG    :", process.env.DEMO_TAG);

  // process.argv：命令行参数数组
  //   [0] = node 可执行路径
  //   [1] = 被执行的脚本路径
  //   [2..] = 用户传入的其他参数
  console.log("argv        :", process.argv);
  console.log("argv0       :", process.argv0); // argv[0] 的原始值（可能经软链不同）

  // execArgv：Node 本身的启动选项（位于脚本名之前，如 --experimental-vm-modules）
  console.log("execArgv    :", process.execArgv);
}

// Demo 3：工作目录切换 cwd / chdir
function demoCwdChdir() {
  // 当前工作目录（默认是启动脚本时 shell 所在目录）
  const old = process.cwd();
  console.log("cwd (before):", old);

  // 切到脚本所在目录（注意：会影响后续所有相对路径解析！）
  process.chdir(__dirname);
  console.log("cwd (after) :", process.cwd());

  // 切回原目录，避免污染后续 demo
  process.chdir(old);
}

// Demo 4：内存占用 memoryUsage / cpuUsage
function demoMemoryUsage() {
  // memoryUsage()：进程内存占用（单位字节）
  const mem = process.memoryUsage();
  const fmt = (b) => `${(b / 1024 / 1024).toFixed(2)} MB`;

  console.log("rss         :", fmt(mem.rss));          // 常驻集：物理内存总占用
  console.log("heapTotal   :", fmt(mem.heapTotal));    // V8 堆总量
  console.log("heapUsed    :", fmt(mem.heapUsed));     // V8 堆已使用
  console.log("external    :", fmt(mem.external));     // V8 管理的 C++ 对象内存（Buffer 等）
  console.log("arrayBuffers:", fmt(mem.arrayBuffers ?? 0)); // ArrayBuffer 占用（Node 13+）

  // cpuUsage()：进程累计 CPU 时长（微秒），两次相减可算区间占用
  const start = process.cpuUsage();
  // 执行一段计算，简单触发 CPU 占用
  let s = 0;
  for (let i = 0; i < 5_000_000; i++) s += i;
  const diff = process.cpuUsage(start);
  console.log("cpuUsage(Δ) : user %s ms, system %s ms", (diff.user / 1000).toFixed(1), (diff.system / 1000).toFixed(1));
  console.log("(sum s=)    :", s);
}

// Demo 5：进程时长、高精度计时、退出码
function demoExitUptime() {
  // process.uptime()：当前进程已运行秒数（Node 自己，非系统 uptime）
  console.log("uptime(s)   :", process.uptime().toFixed(3));

  // process.hrtime / hrtime.bigint：高精度计时（不受系统时钟影响）
  const t0 = process.hrtime.bigint();
  let x = 0;
  for (let i = 0; i < 1_000_000; i++) x += i;
  const ns = Number(process.hrtime.bigint() - t0);
  console.log("hrtime(loop): %s ms (x=%s)", (ns / 1e6).toFixed(3), x);

  // process.exitCode：设置退出码（不要在脚本中间直接 process.exit()，会中断后续逻辑）
  // 正常结束时 Node 会按这个值退出；默认 0（成功）
  process.exitCode = 0;
  console.log("exitCode    :", process.exitCode);

  // 监听 'beforeExit'：当事件循环清空即将退出时触发（主动 exit() 不触发）
  process.once("beforeExit", (code) => {
    console.log("[beforeExit] code=%s（事件循环为空，即将自然退出）", code);
  });

  // 监听 'exit'：进程最终退出前触发，只能做同步操作（异步会被丢弃）
  process.once("exit", (code) => {
    // 这里只能写同步日志；定时器、Promise 等都不会再继续
    console.log("[exit] code=%s（进程即将结束）", code);
  });
}

// Demo 6：标准 IO / 信号监听
function demoSignalsStdio() {
  // process.stdout / stderr 都是可写流，write 同步但无回调保证
  process.stdout.write("→ stdout 行内输出 ");
  process.stdout.write("（同一行继续）\n");
  process.stderr.write("✗ stderr 错误输出示例\n");

  // process.stdin：只读流，示例里只演示 readable 状态，不阻塞等待输入
  console.log("stdin.isTTY :", !!process.stdin.isTTY); // 是否连接到交互式 TTY

  // process.kill(pid, signal)：发送信号到任意进程
  // 这里给自己发 SIGINFO（非致命）做演示；Windows 上支持信号有限
  try {
    const sigName = process.platform === "win32" ? "SIGTERM" : "SIGINFO";
    // 先注册 once 监听器，再接收到后立即解除，避免让进程真的退出
    const handler = (sig) => {
      console.log("[signal] 收到 %s（演示监听器，已忽略）", sig);
    };
    process.once(sigName, handler);
    try {
      process.kill(process.pid, sigName);
    } catch {
      // 某些信号在 Windows 不支持，忽略
      process.removeListener(sigName, handler);
    }
  } catch { /* 忽略不支持的信号 */ }
}


// 依次执行所有 demo
demoProcessInfo();    // Demo 1：进程基础信息（pid / version / platform / execPath ...）
demoEnvArgv();        // Demo 2：环境变量 env & 命令行参数 argv / argv0 / execArgv
demoCwdChdir();       // Demo 3：工作目录 cwd() + chdir()（切到脚本目录再切回）
demoMemoryUsage();    // Demo 4：memoryUsage（rss/heap/external）+ cpuUsage 区间统计
demoExitUptime();     // Demo 5：uptime、hrtime.bigint 高精度计时、exitCode、beforeExit/exit 事件
demoSignalsStdio();   // Demo 6：stdout/stderr 写 + stdin TTY 判断 + 自发送信号监听
