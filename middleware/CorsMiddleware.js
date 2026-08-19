
export const CorsMiddleware = (req, res, next) => {
  res.set('content-type', 'application/json')
  res.set("Access-Control-Allow-Origin", "*")
  res.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
  next();
};

