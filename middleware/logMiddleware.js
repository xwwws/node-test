import log4js from "log4js";


log4js.configure({
  appenders: {
    out: { type: 'stdout' },
    app: { type: 'file', filename: 'logs/app.log' },
  },
  categories: {
    default: { appenders: [ 'out', 'app' ], level: 'info' },
  },
});
export const LoggerMiddleware = (req, res, next) => {
  const query = req.query;
  const params = req.params;
  const body = req.body;
  const logger = log4js.getLogger();
  logger.info(`${ req.method } ${ req.url } ${ JSON.stringify( query ) } ${ JSON.stringify( params ) } ${ JSON.stringify( body ) }`);
  next();
};

