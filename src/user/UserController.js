import express from "express";


const UserRouter = express.Router()


UserRouter.get('', (req, res) => {
  res.json({ data: 'user' })
})

// 接收 application/json 参数
UserRouter.post('', (req, res) => {
  const { name, age } = req.body ?? {}
  res.json({ data: 'user', body: req.body, name, age })
})

export default UserRouter
