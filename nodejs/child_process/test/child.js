let count = 0
const pid = process.pid
console.log(`子进程${pid}启动`);
setInterval(() => {
  count++
  if(count >= 5) {
    // process.exit()
    console.log(`子进${pid}程退出`);
    process.kill(pid)
  }

  process.send(`子进程${pid}发送消息: ${count}`)
}, 1000)

