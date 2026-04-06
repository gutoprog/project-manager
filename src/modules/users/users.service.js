import bcrypt from 'bcryptjs';
import { eq, like, or } from 'drizzle-orm';
import { getDb } from '../../config/database.js';
import { users } from '../../db/schema.js';
import { ApiError } from '../../utils/ApiError.js';

const SALT_ROUNDS = 12;

function sanitizeUser(user) {
  const { password: _pw, ...rest } = user;
  return rest;
}

export async function getMe(userId) {
  const db = getDb();
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }
  return sanitizeUser(user);
}

export async function updateMe(userId, updates) {
  const db = getDb();
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (updates.email && updates.email !== user.email) {
    const [existing] = await db
      .select()
      .from(users)
      .where(eq(users.email, updates.email))
      .limit(1);
    if (existing) {
      throw new ApiError(409, 'Email already in use');
    }
  }

  const patch = { updatedAt: new Date().toISOString() };
  if (updates.name) { patch.name = updates.name; }
  if (updates.email) { patch.email = updates.email; }
  if (updates.password) {
    patch.password = await bcrypt.hash(updates.password, SALT_ROUNDS);
  }

  await db.update(users).set(patch).where(eq(users.id, userId));
  const [updated] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return sanitizeUser(updated);
}

export async function listUsers({ search, page = 1, limit = 20 }) {
  const db = getDb();
  const offset = (page - 1) * limit;

  let query = db.select().from(users);
  if (search) {
    query = query.where(
      or(like(users.name, `%${search}%`), like(users.email, `%${search}%`))
    );
  }

  const all = await query;
  const total = all.length;
  const data = all.slice(offset, offset + limit).map(sanitizeUser);

  return { data, total };
}

export async function getUserById(id) {
  const db = getDb();
  const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }
  return sanitizeUser(user);
}
