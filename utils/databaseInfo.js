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

