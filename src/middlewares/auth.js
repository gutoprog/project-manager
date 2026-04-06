import jwt from 'jsonwebtoken';
import { ApiError } from '../utils/ApiError.js';
import { getDb } from '../config/database.js';
import { users } from '../db/schema.js';
import { eq } from 'drizzle-orm';

/**
 * JWT authentication middleware — attaches req.user
 */
export async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'No token provided');
    }

    const token = authHeader.slice(7);
    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      throw new ApiError(401, 'Invalid or expired token');
    }

    const db = getDb();
    const [user] = await db.select().from(users).where(eq(users.id, payload.sub)).limit(1);

    if (!user) {
      throw new ApiError(401, 'User not found');
    }

    req.user = { id: user.id, email: user.email, role: user.role, name: user.name };
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Require admin role middleware
 */
export function requireAdmin(req, _res, next) {
  if (req.user?.role !== 'admin') {
    return next(new ApiError(403, 'Admin access required'));
  }
  return next();
}
