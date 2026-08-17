# Node.js crypto 模块

本文档对应 [crypto.js](./crypto.js)，介绍 Node.js 内置 `crypto` 模块提供的哈希、加密、签名、安全随机数等能力。
当前文件以 ESM 模块规范书写（`import` 而非 `require`），按功能拆分为 6 个独立 demo 函数。

## 模块引入

```js
import crypto from "node:crypto";
```

> `crypto` 是 Node.js 内置模块，无需额外安装。底层依赖 OpenSSL，算法列表取决于当前系统的 OpenSSL 版本。

> ⚠️ **安全第一**：密码学细节复杂，不建议自行设计协议。密码存储、数字签名等场景应参考行业最佳实践。

## Demo 函数列表

| 函数 | 说明 |
| --- | --- |
| `demoHash()` | 哈希摘要：MD5 / SHA-1 / SHA-256 / SHA-512 + 增量 `update` |
| `demoHmac()` | HMAC-SHA256 基于密钥的消息签名 + `timingSafeEqual` 校验 |
| `demoAesCbc()` | AES-256-CBC 对称加解密：`scrypt` 派生 key、salt/iv 打包进密文 |
| `demoAesGcm()` | AES-256-GCM AEAD 加解密：AAD + authTag，含篡改验证 |
| `demoRsaKeyPairSign()` | RSA-2048 生成 PEM 密钥对、私钥 PSS 签名 / 公钥验签 |
| `demoRandomSafe()` | 安全随机数 `randomBytes` / `randomInt` / `randomUUID` + 恒时比较 |

> 6 个 demo 之间相互独立，JS 文件末尾按顺序依次调用，并在行尾注释标注编号与用途。

## 常用 API

### 1. 哈希（Hash）

```js
import crypto from "node:crypto";

// 常见算法：'md5' | 'sha1' | 'sha256' | 'sha512' | 'sha3-256' | 'blake2b512'
const sha256 = crypto
  .createHash("sha256")
  .update("要哈希的内容")        // 可多次 update，会自动拼接
  .digest("hex");               // 'hex' | 'base64' | Buffer

console.log(sha256);
```

- 哈希**不可逆**，常用于文件校验、内容指纹、去重唯一标识
- 增量 `update`：处理大文件时可以流式 `Readable.pipe(hash)`，不必一次性读入内存
- `md5` / `sha1` 已被证明存在碰撞，仅用于兼容性场景；安全场景请用 `sha256` 起步

### 2. HMAC（带密钥哈希）

```js
const secret = "my-super-secret-shared-key";
const payload = JSON.stringify({ userId: 1024, ts: Date.now() });

const sign = crypto
  .createHmac("sha256", secret)
  .update(payload)
  .digest("hex");
```

接收方校验：

```js
const verify = crypto.createHmac("sha256", secret).update(payload).digest();
// ⚠️ 比较必须用 timingSafeEqual，防止时序攻击（详见第 6 节）
const ok = crypto.timingSafeEqual(Buffer.from(sign, "hex"), verify);
```

- 相比普通哈希，HMAC 需要一个共享密钥，可防止攻击者自行伪造签名
- 常用于：API 请求签名、Cookie / Session 完整性、Webhook 回调验签

### 3. 对称加密（AES-256-CBC）

同一个密钥既加密又解密，速度快、适合大文本/大文件。

```js
const password = "p@ssw0rd";
const salt = crypto.randomBytes(16);                       // 每个密文独立 salt
const key  = crypto.scryptSync(password, salt, 32);        // 派生 32B key → AES-256
const iv   = crypto.randomBytes(16);                       // CBC 必须 16B IV，**每次都要新随机**

const cipher = crypto.createCipheriv("aes-256-cbc", key, iv);
const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);

// 存储/传输打包：salt(16) + iv(16) + ciphertext（三者都不需要保密）
const blob = Buffer.concat([salt, iv, ciphertext]);
```

解密时从 `blob` 反解出 `salt / iv / ciphertext`，用原密码和同一个 `salt` 重新派生 `key` 即可。

- 用户给的「密码」≠ AES 的「key」，必须用 KDF（`scrypt` / `pbkdf2`）派生
- **IV 不能复用**：同一个 key 下重复 IV = 泄露明文前缀；`randomBytes(16)` 每次新生成
- CBC 模式**不带完整性校验**，生产更推荐下面的 GCM

### 4. 对称加密（AES-256-GCM，推荐）

GCM 是「AEAD」模式：**加密 + 认证合二为一**，能检测密文被篡改、密码错误等问题。

```js
const salt = crypto.randomBytes(16);
const key  = crypto.scryptSync(password, salt, 32);
const iv   = crypto.randomBytes(12);          // GCM 推荐 96bit IV（NIST 推荐值，性能最优）
const aad  = Buffer.from("v1|uid=42|app=demo","utf8"); // 附加数据：不加密但参与校验

const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
cipher.setAAD(aad);                              // 必须在 update 之前
const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
const authTag = cipher.getAuthTag();             // 16B 认证标签，解密时必须校验
```

解密：

```js
const decipher = crypto.createDecipheriv("aes-256-gcm", dKey, dIv);
decipher.setAAD(dAad);
decipher.setAuthTag(dTag);                       // 校验失败会在 final() 抛错
const decrypted = Buffer.concat([decipher.update(dCt), decipher.final()]).toString("utf8");
```

- 打包参考：`salt(16) + iv(12) + authTag(16) + aadLen(4BE) + aad + ciphertext`
- 任何一个字节被篡改（密文 / AAD / Tag / IV），`final()` 立即抛错，不会返回假明文
- `setAAD` / `setAuthTag` 必须在 `update` 前调用

### 5. RSA 密钥对 + 数字签名

RSA 是非对称：私钥签名 → 公钥验签；公钥加密 → 私钥解密。

```js
// 生成 2048 位 RSA 密钥对（生产 ≥ 2048，建议 4096）
const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding:  { type: "spki",  format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" /*, cipher, passphrase 可加密私钥*/ },
});

// 私钥签名（RSA-SHA256 + PSS padding，PSS 比旧版 PKCS1-v1.5 更推荐）
const signature = crypto.sign("sha256", Buffer.from(doc), {
  key: privateKey,
  padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
  saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST,
});

// 公钥验签：返回 true/false；内容被篡改直接 false
const ok = crypto.verify("sha256", Buffer.from(doc), {
  key: publicKey,
  padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
  saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST,
}, signature);
```

- RSA 2048 一次最多加密约 245 字节，所以 RSA 几乎从不直接加密数据，只**加密/交换 AES 密钥**（混合加密）
- `generateKeyPairSync` 会阻塞事件循环，HTTP 场景请用异步 `generateKeyPair` 或预生成

### 6. 安全随机数 + 恒时比较

```js
// 安全随机字节：从系统 CSPRNG 获取（≠ Math.random()）
const r16 = crypto.randomBytes(16);         // sessionId / token / iv / salt
const r32 = crypto.randomBytes(32);         // 256-bit key / API secret

// 无偏随机整数 [min, max] 闭区间
crypto.randomInt(0, 101);                   // 0-100
crypto.randomInt(1_000_000, 9_000_001);     // 1e6 ~ 9e6

// UUID v4（Node 14.17+，比自拼性能好）
crypto.randomUUID();                        // 550e8400-e29b-41d4-a716-446655440000
```

**恒时比较**：

```js
// ❌ 错误：'==' / '===' 比较字节串会泄露前缀差异（时序攻击）
// tokenA === tokenB

// ✅ 正确：timingSafeEqual —— 耗时只与长度有关，与内容无关
const eq = (a, b) => a.length === b.length && crypto.timingSafeEqual(a, b);
```

- 任何「敏感相等比较」都用它：HMAC、authTag、Token、Password Hash、Session ID
- 两 Buffer 长度不同时 `timingSafeEqual` 会抛 `RangeError`，所以先比较 `length` 再调用

## 密码存储（补充：scrypt / pbkdf2）

> Demo 中未单独写密码存储示例，但这是 crypto 模块最常见的用途之一，单独列出。

存储密码**禁止明文、禁止普通哈希**，必须使用内存困难函数 + 盐：

```js
// 注册：每个用户一个 salt
const salt = crypto.randomBytes(16);
const hash = crypto.scryptSync("用户密码", salt, 64);  // 64B 输出
// 数据库存 { salt: salt.toString('hex'), hash: hash.toString('hex') }

// 登录验证
function verifyPassword(input, storedSaltHex, storedHashHex) {
  const inputHash = crypto.scryptSync(input, Buffer.from(storedSaltHex, "hex"), 64);
  return crypto.timingSafeEqual(inputHash, Buffer.from(storedHashHex, "hex"));
}
```

两种主流算法：
- `scrypt`：内存困难函数，抗 ASIC/GPU 暴力破解，Node 10+ 原生
- `pbkdf2`：`crypto.pbkdf2Sync(pwd, salt, 100000, 64, 'sha512')`，NIST 标准，迭代次数建议 10 万+

> 新系统可优先考虑业界专用库：`bcrypt` / `argon2`（需 npm 安装，算法设计更现代）。

## 注意事项

1. **不要自己造协议**：加密细节极其容易踩坑（IV 复用、padding oracle、时序攻击、截断攻击等），能用成熟方案就不要自己拼。
2. **算法选择速查**：
   - 内容校验 → `sha256`
   - 完整性 + 共享密钥 → `HMAC-SHA256`
   - 对称加密 → **`AES-256-GCM`**（首选 AEAD）；CBC 需要自己做 MAC
   - 密钥交换 → `RSA-2048+` / `ECDH` / `X25519`
   - 数字签名 → `RSA-PSS` / `Ed25519` / `ECDSA P-256`
   - 密码存储 → `scrypt` / `pbkdf2` / `argon2`（**绝不要** md5 / sha1 / sha256 直存）
3. **恒时比较**：比对签名、Tag、Token、密码哈希时一律 `crypto.timingSafeEqual`，不要用 `===`。
4. **IV / Salt / Key 生成**：全部用 `crypto.randomBytes`；IV / Salt 不保密，但必须够随机且**尽量不重复**。
5. **密钥长度**：RSA ≥ 2048，AES ≥ 128（建议 256），ECC 用 P-256 / X25519 / Ed25519 起步。
6. **编码对齐**：hex / base64 / Buffer 传输两端必须一致；打包解包要写清楚长度前缀，避免混淆字段边界。
7. **避免阻塞**：`xxxSync` 版本仅适合启动/脚本，HTTP 请求路径里用异步版本或预计算，防止阻塞事件循环。
8. **算法列表**：`crypto.getHashes()` 与 `crypto.getCiphers()` 可查看当前 Node/OpenSSL 支持的全部算法。

## 运行方式

```bash
node crypto.js
```
