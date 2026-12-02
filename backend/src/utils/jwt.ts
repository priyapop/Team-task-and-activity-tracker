import 'dotenv/config';
import jwt, { SignOptions } from 'jsonwebtoken';

const rawSecret = process.env.JWT_SECRET;
if (!rawSecret) {
  throw new Error('JWT_SECRET is not configured');
}
const expiresIn = (process.env.JWT_EXPIRES_IN ?? '1h') as SignOptions['expiresIn'];
const secret: string = rawSecret;
export function signAccessToken(userId: number): string {
  return jwt.sign({}, secret, {
    subject: String(userId),
    expiresIn,
    algorithm: 'HS256',
  });
}