import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { ApiError } from '../utils/ApiError';

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
   throw new ApiError(401, 'Missing or invalid authorization header');
  }

  const token = authHeader.slice(7);
  if (!token) throw new ApiError(401, 'Missing token');
  
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!, {
      algorithms: ['HS256'],
    }) as jwt.JwtPayload;
    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
     throw new ApiError(401, 'Invalid token payload');
    }
    res.locals.userId = userId;
  } catch {
    throw new ApiError(401, 'Invalid or expired token');
  }

  next();
}