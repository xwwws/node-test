import * as crypto from "node:crypto";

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
/**
 * 生成公钥和私钥
 */
const {
  privateKey,
  publicKey,
} = crypto.generateKeyPairSync('rsa',{
  // 长度越长越安全  越慢
  modulusLength: 2048,
})








const encrypted = (text) => {
  return crypto.publicEncrypt(publicKey, Buffer.from(text)).toString("hex")
}

const decrypted = (text) => {
  return crypto.privateDecrypt(privateKey, Buffer.from(text, "hex")).toString("utf8")
}


const encryptedText = encrypted('wz')
console.log(  encryptedText);
console.log(decrypted(encryptedText));

