import * as jsyaml from 'js-yaml';
import knex from "knex";
import mysql2 from "mysql2/promise";
import fs from "node:fs";
import path from "node:path";

/** @typedef {import('knex').Knex} Knex */ // 拿到Knex实例类型


export class ConfigDb {
  db = null;


  /** @type {Knex | undefined} */
  knexDB = null;

  /**
   * 获取数据库配置信息
   * @returns {Promise<unknown>}
   */
  static async getDBConfigInfo() {
    const db_yaml = fs.readFileSync(path.join(path.dirname(import.meta.filename), '../db.yaml'), 'utf-8');
    return jsyaml.load(db_yaml);
  }

  /**
   * 生成数据库连接
   * @returns {Promise<unknown>}
   */
  static async generateDB() {
    if (this.db) {
      return this.db;
    }
    const dbConfig = await this.getDBConfigInfo().db;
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
    const dbConfig = (await this.getDBConfigInfo()).db;
    this.knexDB = await knex({
      client: 'mysql2',
      connection: {
        host: dbConfig.host,
        user: dbConfig.user,
        password: dbConfig.password,
        database: dbConfig.database,
        port: dbConfig.port,
      },
    });
    return this.knexDB;
  }

  static async initKnexDBTable() {
    if (!this.knexDB) {
      await this.generateKnexDB();
    }
    await this.createKnexDBUserTable();

  }

  /**
   * 创建用户表
   * @returns {Promise<void>}
   */
  static async createKnexDBUserTable() {
    await this.knexDB.schema.createTableIfNotExists(`user_knex`, (table) => {
      table.increments(`id`).primary().comment('用户主键id');
      table.string(`name`).notNullable().comment('用户姓名');
      table.integer(`age`).notNullable().comment('用户年龄');
      table.integer(`sex`).notNullable().comment('用户性别 0 - 女    1 - 男');
      table.integer('is_delete').defaultTo(0).comment('是否删除 0 - 否    1 - 是');
      // 这行代码等价于下面两行代码
      table.timestamps(true, true)
      // table.dateTime(`created_at`).notNullable().defaultTo(this.knexDB.raw('CURRENT_TIMESTAMP')).comment('创建时间');
      // table.dateTime(`updated_at`).notNullable().defaultTo(this.knexDB.raw('CURRENT_TIMESTAMP')).comment('更新时间');
    });
  }
}
