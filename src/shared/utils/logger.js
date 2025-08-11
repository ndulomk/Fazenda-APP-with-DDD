import { createLogger as winstonCreateLogger, format, transports } from 'winston';

export const createLogger = (label) => {
  return winstonCreateLogger({
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    format: format.combine(
      format.label({ label }),
      format.timestamp(),
      format.printf(({ timestamp, label, level, message, ...meta }) => {
        return `${timestamp} [${label}] ${level}: ${message} ${
          Object.keys(meta).length ? JSON.stringify(meta) : ''
        }`;
      })
    ),
    transports: [new transports.Console()],
  });
};
