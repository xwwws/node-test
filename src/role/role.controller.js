import express from "express";


const RoleRoute = express.Router()

RoleRoute.get('',() => {
  console.log('Role Route')
  res.send('Role Route')
})





export default RoleRoute
