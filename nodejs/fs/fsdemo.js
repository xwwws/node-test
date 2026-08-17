import fsp from "node:fs/promises"
import fs from "node:fs"
import path from "node:path"
import { exec, spawnSync } from"node:child_process"

const readFilePah = path.join(path.dirname(import.meta.filename), 'files', "诗词合集.txt")
const readLargeFilePah = path.join(path.dirname(import.meta.filename), 'files', "诗词合集_500MB.txt")
const fsReadFile = () => {
  fs.readFile(readFilePah,{
    encoding: 'utf-8',
    flag:'r',
  },(err, data) => {
    if(err) {
      throw  err
    }
    console.log(data.toString());
  })
}
// fsReadFile（）
const fspReadFile = async () => {
  const data = await fsp.readFile(readFilePah)
  console.log(String(data));
}

// fspReadFile()



const readStreamFn = () =>{
  const readStream = fs.createReadStream(readLargeFilePah, {
    encoding: 'utf-8',
    highWaterMark: 1024,
  })
  let count = 0
  readStream.on("data", {

  },chunk => {
    console.log(chunk);
  })
  readStream.on("end", () => {
    console.log("Read completed");
  })
}
// readStreamFn()



const fsWrite = (content) => {
  // fs.writeFile(readFilePah, content, {
  //   encoding: 'utf-8',
  //   flag: 'w',
  // }, (err) => {
  //   if (err) {
  //     throw err
  //   }
  //   console.log('Write completed');
  // })

}
// fsWrite()


const mkdir = () => {
  // fs.mkdir(path.join(path.dirname(import.meta.filename), 'files', 'test'), (err) => {
  //   if (err) {
  //   }
  //   console.log('Directory created');
  // })
  fs.mkdir('./test1/wz/wz1/wz2', (err) => {
    if (err) {
      // throw err
    }
    console.log('Director222y created');
  })
}
mkdir()
const touchFile = () => {
  console.log(path.join(path.dirname(`./test1/wz/wz1/wz2`), 'files', 'test', 'test2.txt'));
  fs.writeFile(path.join(path.dirname(`./test1/wz/wz1/wz2`), 'files', 'test', 'test2.txt'), '', (err) => {
    if (err) {
      // throw err
    }
    console.log('File created');
  })
}
touchFile()
const fsAppend = (content) => {
  fs.appendFile(readFilePah, content,  (err) => {
    if (err) {
      throw err
    }
    console.log('Append completed');
  })
}
// fsAppend(`
// <body>
//   <h1>asdfasdf</h1>
//   <div></div>
//   <div>
//     <p>asdfasdf</p>
//   </div>
//
// </body>
// `)

const writeStream = () => {
  const writeStream = fs.createWriteStream(readFilePah, {
    flags:'a'
  })
  writeStream.write('Hello, world!\n')
  writeStream.write('This is a test.\n')
  writeStream.end()
  writeStream.on('finish', () => {
    console.log('Write completed');
  })
}
writeStream()
