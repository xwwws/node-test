import express from "express";


const UserRouter = express.Router()


UserRouter.get('', (req, res) => {
  res.json({ data: 'user' })
})


export default UserRouter
