import os from 'node:os'

// 操作平台  win32  linux  darwin(mac)
console.log('操作系统');
console.log(os.platform());


// 操作系统版本
console.log('操作系统版本');
console.log(os.release());
console.log(os.type());
console.log(os.version());



console.log('内存信息');
//  总内存  空闲内存(单位：字节 b)
console.log(os.totalmem());
console.log(os.freemem());
console.log(os.totalmem() - os.freemem());


// 获取用户目录
console.log(os.homedir());


console.log('CPU架构');
console.log(os.arch());  // x64
console.log('核数');
console.log(os.cpus().length);
console.log('CPU信息');
console.log(os.cpus());

// 网络信息

console.log('网络信息');
console.log(os.networkInterfaces());

