// 引入 Node.js 内置 crypto 模块（OpenSSL 绑定），提供哈希/HMAC/对称/非对称/随机数等能力
import crypto from "node:crypto";

// ========== 公共辅助函数 ==========
// 把 Buffer 转成 hex 字符串（打印用）
const hex = (buf) => Buffer.isBuffer(buf) ? buf.toString("hex") : String(buf);
// 把 Buffer 转成 base64（打印用）
const b64 = (buf) => Buffer.isBuffer(buf) ? buf.toString("base64") : String(buf);


// Demo 1：Hash 摘要 —— md5 / sha256 / sha512，针对字符串和 Buffer 计算
function demoHash() {
  const text = "Hello, Node.js crypto! 中文也支持 🚀";

  // createHash(alg) 返回 Hash 流对象；update() 可多次追加，digest() 一次性产出
  // 常用算法：md5, sha1, sha256, sha384, sha512, sha3-256, blake2b512, …
  const md5    = crypto.createHash("md5").update(text).digest("hex");
  const sha1   = crypto.createHash("sha1").update(text).digest("hex");
  const sha256 = crypto.createHash("sha256").update(text).digest("hex");
  const sha512 = crypto.createHash("sha512").update(text).digest("base64");

  console.log("[hash] 原文长度:", text.length, "字符");
  console.log("       md5    (32B) =", md5);
  console.log("       sha1   (40B) =", sha1);
  console.log("       sha256 (64B) =", sha256);
  console.log("       sha512 base64 =", sha512.slice(0, 40) + "...");

  // 增量 update：等价于一次性拼接；处理大文件时推荐流式（pipe 到 Hash 流）
  const h = crypto.createHash("sha256");
  h.update("Hello, ");
  h.update("Node.js ");
  h.update("crypto! 中文也支持 🚀");
  const same256 = h.digest("hex");
  console.log("       增量 update sha256 是否一致:", same256 === sha256); // true
}

// Demo 2：HMAC —— 基于密钥的签名（防止篡改，通信双方共享 secret）
function demoHmac() {
  const secret = "my-super-secret-shared-key"; // 真实项目请用随机 32B+ 密钥
  const payload = JSON.stringify({ userId: 1024, ts: Date.now() });

  // createHmac(alg, key)，算法 + 共享密钥
  const sign = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");
  console.log("[hmac] payload :", payload);
  console.log("       sign    :", sign);

  // 接收方用同样 (alg, secret, payload) 再算一遍，比较即可；
  // ⚠️ 比较必须用 timingSafeEqual，避免时序攻击（Demo 6 会演示）
  const verify = crypto.createHmac("sha256", secret).update(payload).digest();
  const ok = crypto.timingSafeEqual(Buffer.from(sign, "hex"), verify);
  console.log("       校验结果:", ok); // true
}

// Demo 3：AES-256-CBC 对称加密 / 解密 —— 密码 → scrypt 派生 key；iv 随密文存储
function demoAesCbc() {
  // 用户给的「密码」≠「AES key」：需要用 KDF 从密码派生长度正确的字节 key
  // AES-256 需要 key=32 字节；CBC 模式需要 iv=16 字节（每次加密都要全新随机）
  const password = "p@ssw0rd";
  const salt = crypto.randomBytes(16);              // 同一密码不同 salt → 不同 key
  const key  = crypto.scryptSync(password, salt, 32); // 32B key，用于 AES-256
  const iv   = crypto.randomBytes(16);                // CBC 需要 16B IV（不能重复）

  const plaintext = "需要加密的敏感消息：身份证 3301****1234";

  // 加密：createCipheriv(算法, key, iv)；AES-256-CBC / aes-128-gcm / chacha20-poly1305 …
  const cipher = crypto.createCipheriv("aes-256-cbc", key, iv);
  // update 多次喂数据 + final 输出末尾块（含 PKCS7 padding）
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);

  // 存储/传输时，把 salt / iv / ciphertext 拼在一起（三者都不需要保密）
  // 真实项目通常会加协议头和 CRC/Tag，这里简单用 length prefix： salt(16) + iv(16) + ciphertext(...)
  const blob = Buffer.concat([salt, iv, ciphertext]);
  console.log("[aes-256-cbc] 明文长度:", plaintext.length);
  console.log("              密文包大小:", blob.length, "字节（salt16 + iv16 + 密文）");
  console.log("              密文 base64:", b64(blob).slice(0, 40) + "...");

  // 解密：从 blob 里拆三段
  const dSalt = blob.subarray(0, 16);
  const dIv   = blob.subarray(16, 32);
  const dCt   = blob.subarray(32);
  const dKey  = crypto.scryptSync(password, dSalt, 32); // 用原密码和同一个 salt 还原 key
  const decipher = crypto.createDecipheriv("aes-256-cbc", dKey, dIv);
  const decrypted = Buffer.concat([decipher.update(dCt), decipher.final()]).toString("utf8");
  console.log("              解密原文  :", decrypted);
  console.log("              解密是否一致:", decrypted === plaintext);
}

// Demo 4：AES-256-GCM 对称加密 / 解密（带认证，推荐用）
function demoAesGcm() {
  // GCM 是「AEAD」模式：加密 + 完整性校验一体，能检测密文/IV被篡改、密码错误等
  // AES-256-GCM 需要 key=32B；推荐 12B（96bit）IV（NIST 推荐值，性能最优）
  const password = "p@ssw0rd";
  const salt = crypto.randomBytes(16);
  const key  = crypto.scryptSync(password, salt, 32);
  const iv   = crypto.randomBytes(12);          // 96 bit IV for GCM
  const aad  = Buffer.from("v1|uid=42|app=demo","utf8"); // 额外认证数据：不加密但参与 tag 校验

  const plaintext = "AES-GCM 既能加密也能校验，还能附带 AAD 未加密上下文";

  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(aad); // 设置 AAD（必须在 update 之前）
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag(); // GCM 认证标签 16B；解密时必须一并传入校验

  // 打包：salt16 + iv12 + tag16 + aadLen(4BE) + aad + ciphertext
  const aadLenBuf = Buffer.alloc(4); aadLenBuf.writeUInt32BE(aad.length, 0);
  const blob = Buffer.concat([salt, iv, authTag, aadLenBuf, aad, ciphertext]);
  console.log("[aes-256-gcm] blob 大小:", blob.length, "字节（salt16+iv12+tag16+aadLen4+aad+ciphertext）");

  // 解包
  let p = 0;
  const dSalt    = blob.subarray(p, p + 16); p += 16;
  const dIv      = blob.subarray(p, p + 12); p += 12;
  const dTag     = blob.subarray(p, p + 16); p += 16;
  const dAadLen  = blob.readUInt32BE(p);     p += 4;
  const dAad     = blob.subarray(p, p + dAadLen); p += dAadLen;
  const dCt      = blob.subarray(p);
  const dKey     = crypto.scryptSync(password, dSalt, 32);

  try {
    const decipher = crypto.createDecipheriv("aes-256-gcm", dKey, dIv);
    decipher.setAAD(dAad);
    decipher.setAuthTag(dTag); // 把 tag 传进去；校验失败会在 final() 抛错
    const decrypted = Buffer.concat([decipher.update(dCt), decipher.final()]).toString("utf8");
    console.log("              解密成功:", decrypted === plaintext);
    // 模拟被篡改：改 1 bit ciphertext → final() 会抛「Unsupported state / auth tag」错
  } catch (err) {
    console.log("              ❌ 认证失败（密文被篡改或密码错误）：", err.message);
  }

  // 演示：确实能检测篡改
  try {
    const badCt = Buffer.from(dCt);
    badCt[0] ^= 1; // 翻转第 0 字节一位
    const decipher2 = crypto.createDecipheriv("aes-256-gcm", dKey, dIv);
    decipher2.setAAD(dAad);
    decipher2.setAuthTag(dTag);
    Buffer.concat([decipher2.update(badCt), decipher2.final()]);
    console.log("              篡改演示失败：居然没抛错（不正常）");
  } catch (_) {
    console.log("              ✅ 篡改密文后解密按预期报错，GCM 有效");
  }
}

// Demo 5：RSA 公私钥生成 + 私钥签名 / 公钥验签（等价现实世界「电子签章」）
function demoRsaKeyPairSign() {
  // 生成 2048 位 RSA 密钥对（真实项目 ≥ 2048，建议 4096）；使用更安全的 PSS padding 方案
  // 同步版，生产如果在 request 路径中请用 generateKeyPair + cb / Promise 版本避免阻塞
  const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding:  { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" /* , cipher + passphrase 可加密码加密私钥 */ },
  });

  console.log("[rsa] 公钥 PEM 头部:\n", publicKey.split(/\r?\n/).slice(0, 3).join("\n"), "...");
  console.log("[rsa] 私钥 PEM 头部:\n", privateKey.split(/\r?\n/).slice(0, 3).join("\n"), "...");

  // 待签名内容
  const doc = "合同 v1.2：甲方向乙方支付 ¥9999";

  // 私钥签名：RSA-SHA256 + PSS padding（PKCS1-v1.5 也能用，PSS 更推荐）
  const signature = crypto.sign("sha256", Buffer.from(doc), {
    key: privateKey,
    padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
    saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST,
  });
  console.log("[rsa] 签名长度:", signature.length, "字节  base64:", b64(signature).slice(0, 30) + "...");

  // 公钥验签：返回 true/false（不会抛错，篡改/密钥错直接 false）
  const ok = crypto.verify("sha256", Buffer.from(doc), {
    key: publicKey,
    padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
    saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST,
  }, signature);
  console.log("[rsa] 原文档验签:", ok); // true

  // 文档被改后验签应为 false
  const ok2 = crypto.verify("sha256", Buffer.from(doc + "（篡改：加价 1 元）"), {
    key: publicKey,
    padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
    saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST,
  }, signature);
  console.log("[rsa] 篡改后验签:", ok2); // false
}

// Demo 6：加密安全随机数 + timingSafeEqual 恒时比较（防时序攻击）
function demoRandomSafe() {
  // 随机字节：从 CSPRNG（OpenSSL RAND_bytes，Linux 下走 getrandom()）取，不可「伪随机替代」
  const r16 = crypto.randomBytes(16);     // 用作 session id / token / iv / salt 等
  const r32 = crypto.randomBytes(32);     // 用作 256-bit key / API secret
  console.log("[random] randomBytes(16) hex:", hex(r16));
  console.log("[random] randomBytes(32) b64:", b64(r32));

  // 随机整数（闭区间 [min, max]）：避免自己用 randomBytes + Math.floor，内部做了无偏拒绝采样
  console.log("[random] randomInt(0,100):", crypto.randomInt(0, 101)); // 含 100
  console.log("[random] randomInt(1e6, 9e6):", crypto.randomInt(1_000_000, 9_000_001));

  // UUID v4：randomUUID() 直接返回符合 RFC4122 的 UUID v4（性能比自拼好很多）
  console.log("[random] randomUUID(v4) :", crypto.randomUUID());

  // timingSafeEqual(a, b)：以与长度相关（而不是与内容相关）的时间比较两个 Buffer
  // 用于比较 HMAC / authTag / token / password hash 等「敏感等长字节」
  // 错误做法：Buffer.from(a).toString() === Buffer.from(b).toString() 会因时序泄露差异
  const tokenA = crypto.randomBytes(32);
  const tokenB = Buffer.from(tokenA);       // 内容完全相同
  const tokenC = crypto.randomBytes(32);    // 不同
  const eqSame = crypto.timingSafeEqual(tokenA, tokenB);
  const eqDiff = (() => {
    try {
      return crypto.timingSafeEqual(tokenA, tokenC); // 长度相同
    } catch {
      return false; // 长度不同会抛 RangeError；业务请显式先比较 length
    }
  })();
  console.log("[safe eq] A===B（恒时）:", eqSame, "   A===C（恒时）:", eqDiff);
}


// 依次执行所有 demo（6 个 demo 都是同步计算为主，顺序完成）
demoHash();          // Demo 1：Hash 摘要（md5/sha1/sha256/sha512 + 增量 update）
demoHmac();          // Demo 2：HMAC-SHA256 基于密钥的签名与校验
demoAesCbc();        // Demo 3：AES-256-CBC 加解密，scrypt 派生 key + iv 随密文打包
demoAesGcm();        // Demo 4：AES-256-GCM AEAD 加解密 + AAD + authTag 篡改校验
demoRsaKeyPairSign();// Demo 5：RSA-2048 生成 PEM 密钥对，私钥 PSS 签名 / 公钥验签
demoRandomSafe();    // Demo 6：randomBytes / randomInt / randomUUID + timingSafeEqual 恒时比较
