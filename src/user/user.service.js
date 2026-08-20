import { ConfigDb } from "../../utils/config.db.js";


/**
 * 获取所有用户数据
 */
export const getUserALL = async () => {
  const db = await ConfigDb.generateDB();
  const [ data ] = await db.query(`
      select id,
             name,
             age,
             case sex
                 when 1 then '男'
                 when 0 then '女'
                 else '未知'
                 end as sex,
             address
      from user
  `);
  return data;
};

/**
 * 根据id获取用户数据
 * @param id
 * @returns {Promise<*>}
 */
export const getUserByID = async (id) => {
  const db = await ConfigDb.generateDB();
  const [ data ] = await db.query(`
      select *
      from user
      where id = ?
  `, [ id ]);
  return data;
};
/**
 * 创建用户
 * @params {{
 *   name: string,
 *   age: number,
 *   sex: number,
 *   address: string,
 * }} 用户信息
 * @returns {Promise<{userId: number}>}
 */
export const createUser = async (userInfo) => {
  const db = await ConfigDb.generateDB();
  const [ data ] = await db.query(`
      insert into user (name, age, sex, address)
      values (?, ?, ?, ?)
  `, [ userInfo.name, userInfo.age, userInfo.sex, userInfo.address ]);
  return { userid: data.insertId };
};
/**
 * 修改用户信息
 * @param id 用户id
 * @params {{
 *   name: string,
 *   age: number,
 *   sex: number,
 *   address: string,
 * }} 用户信息
 * @returns {Promise<{userId: number}>}
 */
export const updateUser = async (id, userInfo) => {
  const db = await ConfigDb.generateDB();
  await db.query(`
      update user set name = ?, age = ?, sex = ?, address = ?
      where id = ?
  `, [ userInfo.name, userInfo.age, userInfo.sex, userInfo.address, id ]);
};

/**
 * 删除用户
 * @param id 用户id
 * @returns {Promise<void>}
 */

export const deleteUser = async (id) => {
  const db = await ConfigDb.generateDB();
  await db.query(`
      delete from user
      where id = ?
  `, [ id ]);
};
