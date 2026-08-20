import express from "express";
import { updateUser } from "./user.service.js";
import * as UserService from "./user.service.js";


const UserRouter = express.Router();


UserRouter.get('', async (req, res) => {
  const data = await UserService.getUserALL();
  res.json({ data });
});


UserRouter.get('/:id', async (req, res) => {
  const data = await UserService.getUserByID(req.params.id);
  res.json({ data: data[0] || null });
});

UserRouter.post('', async (req, res) => {
  const data = await UserService.createUser(req.body);
  res.json({ data });
});

UserRouter.put('/update/:id', async (req, res) => {
  console.log(req.params.id);
  await UserService.updateUser(req.params.id, req.body);
  res.json({
    data: null,
    message: "修改成功",
  });
});

UserRouter.delete('/:id', async (req, res) => {
  await UserService.deleteUser(req.params.id);
  res.json({
    data: null,
    message: "删除成功",
  });
});

export default UserRouter;
