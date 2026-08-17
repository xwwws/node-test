import * as crypto from "node:crypto";
const algorithmList = [
  'aes-256-cbc',
  'aes-256-gcm',
  'aes-256-ctr',
  'aes-256-cfb',
  'aes-256-ofb',
  'aes-256-ecb',
  'aes-256-cbc-hmac-sha256',
  'aes-256-ctr-hmac-sha256',
]
const algorithm =  'aes-256-cbc'

const key = Buffer.from(crypto.randomBytes(32))
//  初始化向量 保证生成的密钥穿每次都是不一样的
const iv = Buffer.from(crypto.randomBytes(16))

/**
 * 对称加密  Symmetric encryption
 *
 * @type {Cipheriv}
 */
const encrypt = (text) => {
  const cipher = crypto.createCipheriv(algorithm, key, iv);
  const encrypted = cipher.update(text);
  return Buffer.concat([encrypted, cipher.final()]).toString('hex');
};


/**
 * 对称解密
 */
const decrypt = (text) => {
  const cipher = crypto.createDecipheriv(algorithm, key, iv);
  const decrypted = cipher.update(text, 'hex', 'utf8');
  return decrypted + cipher.final('utf8');
};



// const encryptedText = encrypt('wz');
// const result = decrypt(encryptedText)
// console.log(result);


/**
 * 非对称加密
 * 生成公钥和私钥
 * 私钥只有管理员可以拥有 不能公开
 * 公钥可以对外公开
 */

const {
  privateKey,
  publicKey,
} = crypto.generateKeyPairSync('rsa',{
  // 长度越长越安全  越慢
  modulusLength: 2048,
})












const encryptedText = crypto.publicEncrypt(publicKey, Buffer.from('wz'))

