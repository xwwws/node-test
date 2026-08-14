import { exec } from "node:child_process";
import os from "node:os";
// exec  可以执行shell


/**
 * 打开浏览器
 * @param url { string } 需要打开的url
 * @return { void }
 */
const OpenBrowser = (url) => {
  const platform = os.platform()
  if(platform === 'darwin') {
    exec(`open ${url}`)
  } else if(platform === 'win32') {
    exec(`start ${url}`)
  } else if(platform === 'linux'){
    exec(`xdg-open ${url}`)
  }
}

OpenBrowser('https://www.bilibili.com/video/BV1cV4y1B7P4/?spm_id_from=333.788.player.switch&vd_source=6ce6bba4350e98adf0add4fca340de6e&p=13')
