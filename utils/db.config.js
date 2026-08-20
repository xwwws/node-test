import { load } from 'js-yaml';
import mysql2 from "mysql2/promise";
import fs from "node:fs";
import path from "node:path";

/**
 * 获取数据库配置信息
 * @returns {unknown}
 */
export const getDBConfigInfo = () => {
  const db_yaml = fs.readFileSync(path.join(path.dirname(import.meta.filename), '../db.yaml'), 'utf-8');
  return load(db_yaml);
};

let db = null;
export const generateDB = async () => {
  if (db) {
    return db;
  }
  const dbConfig = getDBConfigInfo().db;
  db = await mysql2.createConnection({
    host: dbConfig.host,
    user: dbConfig.user,
    password: dbConfig.password,
    database: dbConfig.database,
    port: dbConfig.port,
  });
  return db;
};
