import express from 'express';
import { CorsMiddleware } from "./middleware/CorsMiddleware.js";
import { LoggerMiddleware } from "./middleware/logMiddleware.js";
import UserRouter from "./src/user/UserController.js";

const app = express();
app.use(LoggerMiddleware);
app.use(CorsMiddleware)

app.use('/user', UserRouter)





app.listen(9800, () => {
  console.log(`
  ### Server is running at http://localhost:9800
  `);
});
