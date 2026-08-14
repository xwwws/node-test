// 引入 Node.js 内置 os 模块，用于获取操作系统、CPU、内存、网络等信息
import os from "node:os";
// 引入 path 与 fileURLToPath，构造 ESM 下的 __filename / __dirname
import path from "node:path";
import { fileURLToPath } from "node:url";

// ESM 中不存在全局变量 __filename，通过 import.meta.url 还原
const __filename = fileURLToPath(import.meta.url);
// ESM 中不存在全局变量 __dirname，基于 __filename 计算
const __dirname = path.dirname(__filename);

// 辅助：把字节数格式化为易读的 B / KB / MB / GB
function toHuman(bytes) {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let i = 0;
  let v = bytes;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v.toFixed(2)} ${units[i]}`;
}


// Demo 1：平台与内核版本
function demoPlatform() {
  // os.arch()：返回 CPU 架构，如 arm64 / x64
  console.log("arch        :", os.arch());

  // os.platform()：Node.js 编译时目标平台，如 darwin / win32 / linux
  console.log("platform    :", os.platform());

  // os.type()：操作系统名（源自 uname），macOS 上为 "Darwin"
  console.log("type        :", os.type());

  // os.release()：内核版本号
  console.log("release     :", os.release());

  // os.version()：操作系统版本字符串（比 release 更友好，Node 18+）
  console.log("version     :", os.version());

  // os.machine()：硬件架构（Node 18+），与 arch 可能一致
  console.log("machine     :", os.machine());
}

// Demo 2：内存（总内存 / 可用内存）
function demoMemory() {
  const total = os.totalmem();   // 系统总内存（字节）
  const free  = os.freemem();    // 当前可用内存（字节）
  const used  = total - free;    // 已使用内存

  console.log("totalmem     :", toHuman(total));
  console.log("freemem      :", toHuman(free));
  console.log("usedmem      :", toHuman(used), `(${(used / total * 100).toFixed(1)}%)`);
}

// Demo 3：主机名 / 当前用户 / 常用目录
function demoHostUser() {
  // os.hostname()：主机名
  console.log("hostname     :", os.hostname());

  // os.userInfo()：当前有效用户（uid/gid/home/username/shell）
  console.log("userInfo     :", os.userInfo());

  // os.homedir()：当前用户主目录
  console.log("homedir      :", os.homedir());

  // os.tmpdir()：系统临时目录
  console.log("tmpdir       :", os.tmpdir());
}

// Demo 4：CPU 信息
function demoCpu() {
  const cpus = os.cpus(); // 返回逻辑核数组，每个元素含 model / speed / times

  console.log("cpu count    :", cpus.length);
  console.log("cpu model    :", cpus[0]?.model);
  console.log("cpu speed    :", `${cpus[0]?.speed ?? "n/a"} MHz`);

  // times：累计占用（毫秒） user / nice / sys / idle / irq
  console.log("times (core0):", cpus[0]?.times);
}

// Demo 5：网络接口信息
function demoNetwork() {
  const nics = os.networkInterfaces(); // { [name]: Array<{ address, netmask, family, mac, internal, cidr }> }

  console.log("network interfaces:");
  for (const [name, addrs] of Object.entries(nics)) {
    for (const a of addrs) {
      // 一般只关心非内部、IPv4 地址（过滤掉 lo / ::1 等）
      const tag = a.family === "IPv6" ? "v6" : "v4";
      console.log(`  ${name} [${tag}] ${a.address}${a.internal ? " (internal)" : ""}`);
    }
  }
}

// Demo 6：运行时长 / 负载 / 常量（EOL、错误码等）
function demoRuntime() {
  // os.uptime()：系统已运行时间（秒）
  const upSec = os.uptime();
  const hours = Math.floor(upSec / 3600);
  const mins  = Math.floor((upSec % 3600) / 60);
  console.log(`uptime       : ${hours}h ${mins}m (${upSec}s)`);

  // os.loadavg()：1/5/15 分钟负载（类 Unix 有意义；Windows 恒 [0,0,0]）
  console.log("loadavg      :", os.loadavg());

  // os.EOL：操作系统换行符 POSIX=\n，Windows=\r\n
  console.log("EOL (JSON)   :", JSON.stringify(os.EOL));

  // os.constants：信号量、错误码、优先级等，常用于 process / child_process
  console.log("constants.errno.ENOENT :", os.constants.errno.ENOENT);
  console.log("constants.signals.SIGINT:", os.constants.signals.SIGINT);
}


// 依次执行所有 demo
demoPlatform();    // Demo 1：平台与内核版本（arch/platform/type/release/version/machine）
demoMemory();      // Demo 2：内存（totalmem / freemem / 使用率）
demoHostUser();    // Demo 3：主机名 / 当前用户 / 主目录 / 临时目录
demoCpu();         // Demo 4：CPU 信息（核数 / 型号 / 主频 / times）
demoNetwork();     // Demo 5：网络接口（网卡名 / 地址 / 家族 / 是否 loopback）
demoRuntime();     // Demo 6：uptime / loadavg / EOL / constants
