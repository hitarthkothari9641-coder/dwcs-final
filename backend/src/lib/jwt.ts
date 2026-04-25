import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET || 'dwcs-secret-change-in-production';
export type Role = 'ADMIN' | 'JUDGE' | 'DISPLAY';

export interface JWTPayload {
  userId: string;
  role: Role;
  name: string;
}

export function signToken(payload: JWTPayload): string {
  return jwt.sign(payload, SECRET, { expiresIn: '24h' });
}

export function verifyToken(token: string): JWTPayload {
  return jwt.verify(token, SECRET) as JWTPayload;
}
