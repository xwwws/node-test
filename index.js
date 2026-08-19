import express from "express";
import mysql2 from 'mysql2/promise'
import fs from "node:fs";
import { getDBConfigInfo } from "./utils/databaseInfo.js";
const dbConfig = getDBConfigInfo().db
const sql = await mysql2.createConnection({
  host: dbConfig.host,
  user: dbConfig.user,
  password: dbConfig.password,
  database: dbConfig.database,
  port: dbConfig.port
})
const app = express();
app.get("/", async (req, res) => {
  const [rows, fields] = await sql.query("SELECT 1 + 1 AS solution");
  res.send(rows[0].solution);
});


app.listen(9800, () => {
  console.log(`
  ### Server is running at http://localhost:9800
  `);
});

