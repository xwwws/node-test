import express from "express";
import { getUserTable } from "./user.service.js";


const UserRouter = express.Router()


UserRouter.get('/', async (req, res) => {
  const [data] = await getUserTable()
  res.json({ data })
})


export default UserRouter
