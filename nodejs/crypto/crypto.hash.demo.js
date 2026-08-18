import crypto from "node:crypto";
/**
 * 哈希函数
 * 不能被解密
 * 因为是单向不可逆
 * sha256  md5
 *
 */
/**
 * hash函数加密  用途（大多数使用md5）
 * 1. 文件完整性校验
 *    - 前端读取文件内容转换成md5
 *    - 上传给服务器
 *    - 后端拿到文件内容生成md5
 *    - 比较两个md5是否一致
 * 2. 密码存储
 */
/**
 * 哈希函数加密
 * @param text
 * @returns {string}
 */
const encrypted = (text) => {
  const hash = crypto.createHash('sha256');

  return hash.update(text).digest('hex');
};
console.log(encrypted('wz'));
