import type { Request } from 'express';
import { UserDocument } from '../../models/user.model.js';
import { JwtPayload } from 'jsonwebtoken';

export interface IAuthReq extends Request {
  credentials: { user: UserDocument; decoded: JwtPayload };
}
