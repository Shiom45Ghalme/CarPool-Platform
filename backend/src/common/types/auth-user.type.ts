import { Request } from 'express';

export enum UserRole {
  BUYER = 'buyer',
  DEALER = 'dealer',
  ADMIN = 'admin',
}

export interface AuthenticatedUser {
  sub: string;
  email: string;
  fullName: string;
  role: UserRole;
  zoneId: string | null;
  dealerId: string | null;
  dealerKycStatus: string | null;
  jti: string;
  tokenType: 'access' | 'refresh';
  exp?: number;
}

export interface RequestWithContext extends Request {
  user?: AuthenticatedUser;
  requestId?: string;
}
