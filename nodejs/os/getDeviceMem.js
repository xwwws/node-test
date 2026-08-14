import os from "node:os";

const getDeviceMem = () => {
  const totalmem = os.totalmem()
  const freemem = os.freemem()
  const result = {
    totalmem: totalmem/1024/1024/1024,
    freemem: freemem/1024/1024/1024,
    usedmem: (totalmem - freemem)/1024/1024/1024
  }
  return `
    总内存：${result.totalmem}GB
    空闲内存：${result.freemem}GB
    已用内存：${result.usedmem}GB
  `
}
const data = getDeviceMem()
console.log(data);
