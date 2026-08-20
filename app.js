import express from 'express';
import { CorsMiddleware } from "./middleware/CorsMiddleware.js";
import { LoggerMiddleware } from "./middleware/logMiddleware.js";
import UserRouter from "./src/user/user.controller.js";

const app = express();
// 解析 POST 请求体参数
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(LoggerMiddleware);
app.use(CorsMiddleware)

app.use('/user', UserRouter)





app.listen(9800, () => {
  console.log(`
  ### Server is running at http://localhost:9800
  `);
});
