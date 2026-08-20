import express from "express";
import mysql2 from 'mysql2/promise'
import UserRouter from "./src/user/user.controller.js";
import { generateDB, getDBConfigInfo } from "./utils/db.config.js";
const dbConfig = getDBConfigInfo().db
const sql = await generateDB()
const app = express();
app.use(express.json())
app.use('/user', UserRouter)
// app.get("/", async (req, res) => {
//   const [data] = await sql.query(`select * from user`);
//   res.send(data);
// });


app.listen(9800, () => {
  console.log(`
  ### Server is running at http://localhost:9800
  `);
});

