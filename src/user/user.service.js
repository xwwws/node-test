import { generateDB } from "../../utils/db.config.js";

/**
 * 获取用户表数据
 */
export const getUserTable = async () => {
  const db = await generateDB()
  return await db.query(`select * from user`)
}
