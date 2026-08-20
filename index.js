import express from "express";
import RoleRoute from "./src/role/role.controller.js";
import UserRouter from "./src/user/user.controller.js";
const app = express();
app.use(express.json())
app.use('/user', UserRouter)
app.use('/role', RoleRoute)


app.listen(9800, () => {
  console.log(`
  ### Server is running at http://localhost:9800
  `);
});

