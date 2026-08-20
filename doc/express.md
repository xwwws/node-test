# Express 常用用法

本文档汇总 Express 5（`express@^5.2.1`）日常开发最常用的写法，对照本项目 [app.js](../app.js) / [src/user/user.controller.js](../src/user/user.controller.js) / [middleware](../middleware) 阅读。
全文使用 ESM 规范（`import` 而非 `require`），与 `package.json` 中 `"type": "module"` 保持一致。

## 目录

- [应用初始化](#应用初始化)
- [路由](#路由)
- [请求参数](#请求参数)
- [请求体解析](#请求体解析)
- [Router 模块化路由](#router-模块化路由)
- [中间件](#中间件)
- [静态文件](#静态文件)
- [错误处理](#错误处理)
- [响应](#响应)
- [模板引擎](#模板引擎)
- [文件上传](#文件上传)
- [Cookie / Session](#cookie--session)
- [常见坑](#常见坑)

---

## 应用初始化

```js
import express from "express";

const app = express();
const PORT = 9800;

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
```

- Express 5 最低要求 Node 18+
- `app` 本身就是一个 `(req, res, next) =>` 风格的中间件，可以挂到另一个 app 上做 sub-app

## 路由

### 基本方法

```js
app.get("/posts",       (req, res) => { /* 列表 */ });
app.post("/posts",      (req, res) => { /* 新建 */ });
app.put("/posts/:id",   (req, res) => { /* 全量更新 */ });
app.patch("/posts/:id", (req, res) => { /* 部分更新 */ });
app.delete("/posts/:id",(req, res) => { /* 删除 */ });
```

### `app.route` 链式

同一路径多方法可用链式：

```js
app.route("/posts/:id")
  .get((req, res) => { /* 详情 */ })
  .put((req, res) => { /* 更新 */ })
  .delete((req, res) => { /* 删除 */ });
```

### 通配 / 正则

> Express 5 移除了 `*` 语法，需要用命名参数或正则。

```js
// ❌ 5.x 不再支持
// app.get('/files/*', handler)

// ✅ 命名通配
app.get("/files/:splat(*)", (req, res) => {
  console.log(req.params.splat); // files/a/b/c → a/b/c
});

// ✅ 正则
app.get(/^\/download\/(.+)\/(.+)$/, (req, res) => {
  const [bucket, file] = req.params; // 注意：正则参数是数组
});
```

### `app.all` / `app.use` 路由前缀

```js
app.all("/api/*", (req, res, next) => {
  res.set("X-API-Version", "v1");
  next();
});

// 路由前缀：所有 /api/users 开头的请求都进入 userRouter
app.use("/api/users", userRouter);
```

## 请求参数

```js
// GET /users?page=1&size=20&keyword=foo
app.get("/users", (req, res) => {
  const { page = 1, size = 10, keyword } = req.query; // query 是对象
  res.json({ page: +page, size: +size, keyword });
});

// GET /users/:id
app.get("/users/:id", (req, res) => {
  const { id } = req.params;            // 路径参数
  const { fields } = req.query;          // 路径参数 + query 共存
  res.json({ id, fields });
});

// GET /users/:id/posts/:postId
app.get("/users/:id/posts/:postId", (req, res) => {
  const { id, postId } = req.params;
  res.json({ id, postId });
});
```

- `req.query`：query string 解析后的对象（Express 5 用 `qs`）
- `req.params`：路由路径中 `:xxx` 命名的参数
- `req.body`：POST/PUT 请求体，**需要 body-parser 中间件才有**（见下节）
- `req.headers` / `req.get('X-Foo')`：请求头（`get` 不分大小写）

## 请求体解析

Express 5 内置了 body-parser，无需 `npm i body-parser`：

```js
// 必须在路由注册之前调用
app.use(express.json());                            // application/json
app.use(express.urlencoded({ extended: true }));   // application/x-www-form-urlencoded
app.use(express.raw({ type: "*/*", limit: "1mb" }));   // 原始 Buffer
app.use(express.text({ type: "text/*" }));              // 纯文本
```

```js
app.post("/user", (req, res) => {
  const { name, age } = req.body ?? {};
  res.json({ name, age });
});
```

- `extended: true`：使用 `qs` 解析，支持嵌套对象（`a[b][c]=1` → `{a:{b:{c:1}}}`）
- `extended: false`：使用 Node 内置 `querystring`，不支持嵌套
- 体积上限用 `limit` 控制：`express.json({ limit: "100kb" })`
- 文件上传（`multipart/form-data`）**不在此处理**，见 [文件上传](#文件上传)

## Router 模块化路由

将路由拆分到多个文件，避免 `app.js` 膨胀。本项目 [src/user/user.controller.js](../src/user/user.controller.js) 就是这种结构：

```js
// src/user/user.controller.js
import express from "express";

const UserRouter = express.Router();

// 路由级中间件：只对 UserRouter 内的路由生效
UserRouter.use((req, res, next) => {
  console.log("user router:", req.method, req.url);
  next();
});

UserRouter.get("",      (req, res) => { res.json({ data: "user" }); });
UserRouter.post("",     (req, res) => { /* create */ });
UserRouter.get("/:id",  (req, res) => { /* detail */ });

export default UserRouter;
```

```js
// app.js
import UserRouter from "./src/user/user.controller.js";
app.use("/user", UserRouter); // 挂载
```

- `express.Router({ mergeParams: true })`：子路由中能拿到父路由的 `:id` 参数

## 中间件

中间件签名：`(req, res, next) => void`，调用 `next()` 放行。

### 内置中间件

```js
app.use(express.json());
app.use(express.static("public"));              // 静态文件
app.use(express.static("public", {              // 多目录叠加
  maxAge: "1d",
  setHeaders: (res, path) => res.set("X-Static", "1"),
}));
```

### 应用级 / 路由级

```js
// 应用级：所有请求都会过
app.use((req, res, next) => {
  req.startedAt = Date.now();
  next();
});

// 路由级：只对 /api 开头
app.use("/api", (req, res, next) => {
  res.set("X-API-Version", "v1");
  next();
});

// 单个路由级：只对一条路由
app.get("/secret", authRequired, (req, res) => {
  res.json({ ok: true });
});
```

### 错误处理中间件

签名是 `(err, req, res, next) =>`，**必须 4 个参数**，否则不会被识别：

```js
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ msg: err.message });
});
```

### 第三方常用中间件

```js
import cors from "cors";                // 跨域
import morgan from "morgan";            // 访问日志
import helmet from "helmet";            // 安全响应头
import rateLimit from "express-rate-limit"; // 限流

app.use(cors());
app.use(helmet());
app.use(morgan("tiny"));
app.use("/api", rateLimit({ windowMs: 60_000, max: 100 }));
```

> 本项目 [middleware/CorsMiddleware.js](../middleware/CorsMiddleware.js) 是手写版 CORS，简单的 `*` 场景就够用，复杂场景（带 cookie / 自定义头部）建议直接 `npm i cors`。

## 静态文件

```js
// http://localhost:9800/img/a.png → ./public/img/a.png
app.use(express.static("public"));

// 加虚拟前缀
app.use("/assets", express.static("public"));
```

常用选项：

| 选项 | 说明 |
| --- | --- |
| `dotfiles` | 是否允许访问 `.` 开头的文件，默认 `ignore` |
| `etag` | 默认 `true` |
| `extensions` | 自动补全扩展名，如 `['html', 'htm']` |
| `index` | 默认首页，默认 `index.html`，设 `false` 关闭 |
| `lastModified` | 默认 `true`，使用文件 mtime |
| `maxAge` | `Cache-Control` 缓存时间 |
| `redirect` | 路径是目录时是否自动加 `/`，默认 `true` |

## 错误处理

### 404

Express 5 没有内置 404 处理，需要自己加在所有路由之后：

```js
app.use((req, res) => {
  res.status(404).json({ msg: "Not Found" });
});
```

### 同步 / 异步错误

Express 5 自动捕获同步 throw 和 async/await 抛出的错误，无需 `express-async-errors`：

```js
app.get("/users/:id", async (req, res) => {
  const user = await db.user.findById(req.params.id);
  if (!user) {
    const err = new Error("User not found");
    err.status = 404;
    throw err; // Express 5 会自动传给错误中间件
  }
  res.json(user);
});
```

### 统一错误中间件

```js
app.use((err, req, res, next) => {
  const status = err.status || 500;
  // 业务错误用 4xx，未知错误用 500 并打日志
  if (status >= 500) console.error(err);
  res.status(status).json({
    msg: err.message,
    // 生产环境不要暴露 stack
    stack: process.env.NODE_ENV === "development" ? err.stack : undefined,
  });
});
```

## 响应

```js
res.json({ ok: true });                 // 自动 JSON + Content-Type
res.send("hello");                       // 文本/Buffer，自动判断 Content-Type
res.status(201).json({ id: 1 });          // 状态码 + JSON
res.set("X-Custom", "1").send("ok");     // 自定义头
res.redirect("/new-path");               // 302
res.redirect(301, "/new-path");          // 301
res.download("/files/a.pdf");            // 触发下载
res.sendFile("/abs/path/a.pdf");        // 发送文件
res.cookie("token", "xxx", { httpOnly: true, maxAge: 86400_000 });
res.clearCookie("token");
```

链式：

```js
res
  .status(200)
  .set("Cache-Control", "no-cache")
  .json({ ok: true });
```

## 模板引擎

```bash
npm i pug ejs
```

```js
app.set("view engine", "pug");          // 或 ejs
app.set("views", "./views");

app.get("/", (req, res) => {
  res.render("index", { title: "Hello", user: { name: "tom" } });
});
```

`views/index.pug`：

```pug
doctype html
html
  head
    title= title
  body
    h1= `Hi, ${user.name}`
```

## 文件上传

`multipart/form-data` 需要第三方库：`multer`。

```bash
npm i multer
```

```js
import multer from "multer";
import path from "node:path";

const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const ok = /\/(png|jpg|jpeg|gif)$/.test(file.mimetype);
    cb(ok ? null : new Error("只允许图片"), ok);
  },
});

// 单文件，字段名 avatar
app.post("/upload", upload.single("avatar"), (req, res) => {
  res.json({ file: req.file });
});

// 多文件，字段名 files，最多 10 个
app.post("/uploads", upload.array("files", 10), (req, res) => {
  res.json({ files: req.files });
});

// 多字段
app.post(
  "/profile",
  upload.fields([
    { name: "avatar", maxCount: 1 },
    { name: "gallery", maxCount: 8 },
  ]),
  (req, res) => {
    res.json({ files: req.files });
  }
);
```

- `req.file` / `req.files` 是 multer 注入的
- `multer({ storage: multer.memoryStorage() })`：不落盘，直接拿 Buffer（适合上传到 OSS）

## Cookie / Session

```bash
npm i cookie-parser express-session
```

```js
import cookieParser from "cookie-parser";
import session from "express-session";

app.use(cookieParser("your-secret"));
app.use(session({
  secret: "your-secret",
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, maxAge: 30 * 60_000 }, // 30min
}));

// 写入
app.post("/login", (req, res) => {
  req.session.userId = 1024;
  res.json({ ok: true });
});

// 读取
app.get("/me", (req, res) => {
  if (!req.session.userId) return res.status(401).json({ msg: "未登录" });
  res.json({ userId: req.session.userId });
});

// 退出
app.post("/logout", (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});
```

## 常见坑

1. **body-parser 顺序**：`express.json()` 必须**在路由之前** `app.use`，否则 `req.body` 永远是 `undefined`。
2. **错误中间件必须 4 个参数**：少一个都识别不了，写成 `(err, req, res, next)`。
3. **404 必须自己加**：放在所有路由之后、错误中间件之前。
4. **Express 5 路径通配变化**：`*` 不再支持，改用 `:splat(*)` 或正则。
5. **同步抛错 vs 异步抛错**：Express 5 自动捕获 async/await 的错误，但**回调风格**的异步错误仍需手动 `next(err)`。
6. **JSON 响应不要用 `res.send`**：`res.send({})` 虽然能跑，但 `res.json` 才会显式设 `Content-Type: application/json`。
7. **静态文件目录**：`express.static("public")` 的路径是**相对于 `process.cwd()`**，不是文件路径，启动目录不同会导致 404。
8. **路由顺序敏感**：先匹配先生效，`app.get("/:id")` 会吞掉 `/new`，专用路由要放在动态参数路由之前。
9. **`req.query` 类型**：所有值都是 `string | string[]`，数字/布尔值要自己转换（`+req.query.page`）。
10. **生产关闭 stack**：错误响应不要把 `err.stack` 暴露给客户端，避免泄露目录结构。
```
