import { load } from 'js-yaml';
import knex from "knex";
import mysql2 from "mysql2/promise";
import fs from "node:fs";
import path from "node:path";

export class ConfigDb {
  db = null;
  knexDB = null;

  /**
   * 获取数据库配置信息
   * @returns {Promise<unknown>}
   */
  static async getDBConfigInfo() {
    const db_yaml = fs.readFileSync(path.join(path.dirname(import.meta.filename), '../db.yaml'), 'utf-8');
    return load(db_yaml);
  }
  /**
   * 生成数据库连接
   * @returns {Promise<unknown>}
   */
  static async generateDB() {
    if (this.db) {
      return this.db;
    }
    const dbConfig = this.getDBConfigInfo().db;
    this.db = await mysql2.createConnection({
      host: dbConfig.host,
      user: dbConfig.user,
      password: dbConfig.password,
      database: dbConfig.database,
      port: dbConfig.port,
    });
    return this.db;
  }
  /**
   * 生成knex数据库连接
   * @returns {Promise<unknown>}
   */
  static async generateKnexDB() {
    if (this.knexDB) {
      return this.knexDB;
    }
    const dbConfig = this.getDBConfigInfo().db;
    this.knexDB = await knex({
      client: 'mysql2',
      connection: {
        host: dbConfig.host,
        user: dbConfig.user,
        password: dbConfig.password,
        database: dbConfig.database,
        port: dbConfig.port,
      }
    })
    return this.knexDB;
  }
}
