// 引入 child_process 主模块（同步 + 回调风格 API）
import childProcess from "node:child_process";
// 解构出 4 类核心 API，方便使用
const {
  execSync,
  exec,
  execFileSync,
  execFile,
  spawnSync,
  spawn,
  fork,
} = childProcess;
// 引入 child_process 的 Promise 风格（exec/execFile）
import childProcessPromise from "node:child_process/promises";
const {
  exec: execP,
  execFile: execFileP,
} = childProcessPromise;

// 引入 path / fileURLToPath，构造 ESM 下的 __filename / __dirname
import path from "node:path";
import { fileURLToPath } from "node:url";
import process from "node:process";

// ESM 中不存在全局变量 __filename，通过 import.meta.url 还原
const __filename = fileURLToPath(import.meta.url);
// ESM 中不存在全局变量 __dirname，基于 __filename 计算
const __dirname = path.dirname(__filename);

// 跨平台辅助：macOS/Linux 用 sh -c，Windows 用 cmd /c
const shellCmd = process.platform === "win32"
  ? (c) => ({ cmd: "cmd", args: ["/c", c] })
  : (c) => ({ cmd: "sh", args: ["-c", c] });

// Demo 6 使用：当进程以 `node child_process.js --child` 方式被 fork 时，执行子进程分支
if (process.argv[2] === "--child") {
  // ---- 子进程（被 fork）分支开始 ----
  console.log("[child] 子进程启动，pid=%s", process.pid);

  // 监听主进程发来的消息
  process.on("message", (msg) => {
    console.log("[child] 收到父进程消息:", msg);
    // 回发计算结果
    process.send?.({ echo: msg, doubled: (Number(msg.n) ?? 0) * 2 });
  });

  // 2 秒后主动退出（避免主进程忘了关闭）
  setTimeout(() => {
    console.log("[child] 主动结束");
    process.disconnect?.();
  }, 2000).unref?.();
  // ---- 子进程分支结束 ----
} else {
  // ---- 主进程 demo 分支开始 ----

  // Demo 1：execSync —— 同步执行 shell 命令，阻塞直到完成
  function demoExecSync() {
    // execSync(command[, options])：返回 stdout（Buffer 或 指定 encoding 的字符串）
    // 命令执行失败（非 0 退出码）会直接抛错
    const nodeVersion = execSync("node -v", { encoding: "utf8" }).trim();
    console.log("[execSync] node -v =", nodeVersion);

    // 跨平台列目录：win32 用 dir，其他用 ls -la
    const listCmd = process.platform === "win32" ? "dir /b" : "ls -la";
    const list = execSync(listCmd, {
      cwd: __dirname,     // 指定工作目录
      encoding: "utf8",
      maxBuffer: 1024 * 1024, // 输出最大缓存 1MB，超出会抛错
    });
    console.log(`[execSync] 目录（${listCmd}）前 3 行：`);
    console.log(list.split(/\r?\n/).slice(0, 3).join("\n"));
  }

  // Demo 2：exec / exec (Promise) —— 异步执行 shell 命令
  function demoExecAsync() {
    // 回调风格 exec(command, options, (err, stdout, stderr) => {})
    exec("echo hello from exec && node -e \"console.log(process.platform)\"",
      { encoding: "utf8" },
      (err, stdout, stderr) => {
        if (err) { console.error("[exec cb] 失败:", err); return; }
        console.log("[exec cb] stdout:", stdout.trim().replace(/\n/g, " | "));
        if (stderr.trim()) console.log("[exec cb] stderr:", stderr.trim());
      }
    );

    // Promise 风格：node:child_process/promises（Node 15+）
    // 返回 { stdout, stderr }
    execP("echo hello from execP", { encoding: "utf8" })
      .then(({ stdout }) => console.log("[execP]", stdout.trim()))
      .catch((err) => console.error("[execP] 失败:", err));
  }

  // Demo 3：execFileSync —— 直接执行可执行文件，不经过 shell（更安全）
  function demoExecFileSync() {
    // execFileSync(file, args?, options?)
    // 调用 node 可执行文件，传入 -p（打印表达式）
    const r = execFileSync(
      process.execPath,   // node 可执行路径
      ["-p", "process.arch + '-' + process.platform"],
      { encoding: "utf8" }
    );
    console.log("[execFileSync] node -p =", r.trim());

    // 跨平台 echo：Windows 不用 shell 时调用 cmd 本身
    const { cmd, args } = shellCmd(`echo "execFile via ${process.platform}"`);
    try {
      const out = execFileSync(cmd, args, { encoding: "utf8" });
      console.log("[execFileSync]", out.trim());
    } catch { /* 忽略失败 */ }
  }

  // Demo 4：spawn —— 流式执行，适合长时间运行 / 大输出
  function demoSpawn() {
    // spawn(command, args?, options?)
    // 返回 ChildProcess（EventEmitter）：含 stdout / stderr / stdin 三个流
    const { cmd, args } = shellCmd(
      process.platform === "win32"
        ? "for /L %i in (1,1,3) do @echo line %i"
        : "for i in 1 2 3; do echo line $i; sleep 0.2; done"
    );
    const child = spawn(cmd, args, { encoding: "utf8" });

    // 逐行接收 stdout
    let out = [];
    child.stdout?.on("data", (chunk) => {
      out.push(String(chunk).trim());
    });
    child.stderr?.on("data", (chunk) => {
      console.error("[spawn] stderr:", String(chunk).trim());
    });
    child.on("error", (err) => console.error("[spawn] error:", err));
    child.on("close", (code, signal) => {
      console.log(`[spawn] 退出 code=${code} signal=${signal}`);
      console.log("[spawn] stdout:", out.filter(Boolean).join(" | "));
    });

    // 可选：设置超时强制 kill
    setTimeout(() => child.kill("SIGTERM"), 5000).unref();
  }

  // Demo 5：spawn 选项深度演示（cwd / env / stdio / shell）
  function demoSpawnOptions() {
    // 关键 option 集合：
    //   cwd    : 子进程工作目录
    //   env    : 子进程环境变量（默认拷贝父进程 process.env，这里自定义一份并加 DEMO=1）
    //   stdio  : [stdin, stdout, stderr] 配置，"pipe" / "inherit" / "ignore" / stream / fd
    //            "inherit" 表示子进程直接复用父进程对应 fd（即打印到父进程控制台）
    //   shell  : 是否通过 shell 执行（true 时 command 可写成完整 shell 命令）
    //   timeout: 超时强制 kill（毫秒）
    const child = spawn(
      process.platform === "win32" ? "echo %DEMO%_%USERNAME%" : "echo $DEMO_$USER",
      [],
      {
        cwd: __dirname,
        env: { ...process.env, DEMO: "envok" },
        shell: true,           // 让系统 shell 展开环境变量
        stdio: ["ignore", "pipe", "pipe"], // stdin 忽略，stdout/stderr 以 pipe 方式读
        timeout: 3000,
        encoding: "utf8",
      }
    );

    let buf = "";
    child.stdout?.on("data", (c) => (buf += c));
    child.on("close", (code) => {
      console.log(`[spawnOptions] 退出=${code}，输出：${buf.trim()}`);
    });
  }

  // Demo 6：fork —— 派生 Node.js 子进程 + IPC（send / message）
  function demoFork() {
    // fork(modulePath, args?, options?)
    // - 自动建立 IPC 通道（父/子 process.send / .on('message')）
    // - options.silent=true：stdout/stderr 不继承父进程，改由 child.stdout 读取
    const child = fork(__filename, ["--child"], {
      cwd: __dirname,
      silent: true, // 子进程 stdout/stderr 作为流暴露给父进程
    });

    // 打印子进程日志
    child.stdout?.on("data", (c) => process.stdout.write("[fork-out] " + String(c)));
    child.stderr?.on("data", (c) => process.stderr.write("[fork-err] " + String(c)));

    // 接收子进程消息
    child.on("message", (msg) => {
      console.log("[fork-parent] 收到子进程回复:", msg);
    });

    // 等子进程启动一小会儿后发送消息
    setTimeout(() => {
      console.log("[fork-parent] 发送消息 { n: 21 }");
      child.send({ n: 21, from: "parent" });
    }, 500);

    child.on("exit", (code) => {
      console.log(`[fork-parent] 子进程退出 code=${code}`);
    });

    child.on("error", (err) => console.error("[fork-parent] error:", err));
  }


  // 依次执行所有 demo（注意：含异步的 demo 会并行推进，退出时事件等待通过 beforeExit/exit 保证）
  demoExecSync();     // Demo 1：execSync 同步执行 shell（node -v / 列目录）
  demoExecAsync();    // Demo 2：exec 回调 + execP Promise 两种异步风格
  demoExecFileSync(); // Demo 3：execFileSync 直接调用可执行文件（不带 shell 更安全）
  demoSpawn();        // Demo 4：spawn 流式读取 + error/close 事件 + 超时 kill
  demoSpawnOptions(); // Demo 5：spawn 选项组合（cwd/env/stdio/shell/timeout）
  demoFork();         // Demo 6：fork 派生 Node 子进程 + IPC send/message 通信

  // ---- 主进程 demo 分支结束 ----
}
