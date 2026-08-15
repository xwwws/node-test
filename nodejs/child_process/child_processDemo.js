import {
  exec,
  execSync,
  spawn,
  spawnSync,
  execFile,
  execFileSync,
  fork,
} from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";


const doExec = () => {

  // exec 执行较小的shell命令  可以立马拿到结果   超过200kb 会报错
  exec("node -v", (error, stdout, stderr) => {
    if (error) {
      console.error(`执行出错: ${ error.message }`);
      return;
    }
    if (stderr) {
      console.error(`错误输出: ${ stderr }`);
      return;
    }
    console.log(`标准输出: ${ stdout.toString() }`);
  });
  const nodeVersionBuffer = execSync("node -v");
  console.log(111, nodeVersionBuffer.toString());

  // exec('open http://www.baidu.com')

  // 卡住 一直执行
  // const netstatBuffer = execSync(`netstat`)
  // console.log(netstatBuffer.toString());
};
const doSpawn = () => {
  // spawn 执行较大的shell命令  可以持续输出结果  不会报错  实时返回  输出流
  const { stdout } = spawn("netstat", [ '-a' ]);
  stdout.on("data", (msg) => {
    console.log(111);
    console.log(msg.toString());
  });
  stdout.on("close", () => {
    console.log("输出结束");
  });
};
// doSpawn();


const doExecFile = (filepath) => {
  execFile('bash', [ filepath ], (error, stdout, stderr) => {
    if (error) {
      console.log(error);
    }
    if (stderr) {
      console.log(stderr);
    }
    console.log(11111, stdout);
  });

};
// doExecFile(path.join(path.dirname(fileURLToPath(import.meta.url)),'test.sh'))

// doExecFile('./test.sh');


/**
 * fork
 */

const doFork = () => {
  const childProgress = fork(path.join(path.dirname(fileURLToPath(import.meta.url)),'test/child.js'));
  console.log(`主进程： ${childProgress.pid}进程启动`);
  childProgress.on('message', (msg) => {
    console.log('接收到子进程的消息', msg);
  })

  childProgress.on("close", () => {
    console.log("子进程退出");
  })
}
doFork()
