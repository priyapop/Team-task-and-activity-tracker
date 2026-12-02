import { NextFunction, Request, Response } from 'express';

interface HttpError extends Error {
  statusCode?: number;
  status?: number;
}

export function errorHandler(
  err: HttpError,
  req: Request,
  res: Response,
  next: NextFunction,
) {
  if (res.headersSent) {
    return next(err);
  }

  const candidate = err.statusCode ?? err.status ?? 500;

  const statusCode =
    Number.isInteger(candidate) && candidate >= 400 && candidate <= 599? candidate: 500;
  const isProduction = process.env.NODE_ENV === 'production';

  if (statusCode >= 500) {
    console.error(err);
  }

  res.status(statusCode).json({
    status: 'error',
    message:
      statusCode >= 500 && isProduction ? 'Internal server error' : err.message,
    ...(!isProduction && { stack: err.stack }),
  });
}