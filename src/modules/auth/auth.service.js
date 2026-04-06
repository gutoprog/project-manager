import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { eq } from 'drizzle-orm';
import { getDb } from '../../config/database.js';
import { users } from '../../db/schema.js';
import { ApiError } from '../../utils/ApiError.js';

const SALT_ROUNDS = 12;

function signToken(userId) {
  return jwt.sign({ sub: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

function sanitizeUser(user) {
  const { password: _pw, ...rest } = user;
  return rest;
}

export async function register({ name, email, password }) {
  const db = getDb();
  const [existing] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (existing) {
    throw new ApiError(409, 'Email already registered');
  }

  const hashed = await bcrypt.hash(password, SALT_ROUNDS);
  const now = new Date().toISOString();
  const id = uuidv4();

  await db.insert(users).values({
    id,
    name,
    email,
    password: hashed,
    role: 'member',
    createdAt: now,
    updatedAt: now,
  });

  const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  const token = signToken(id);

  return { token, user: sanitizeUser(user) };
}

export async function login({ email, password }) {
  const db = getDb();
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user) {
    throw new ApiError(401, 'Invalid credentials');
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    throw new ApiError(401, 'Invalid credentials');
  }

  const token = signToken(user.id);
  return { token, user: sanitizeUser(user) };
}

export async function refresh({ token }) {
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

  const newToken = signToken(user.id);
  return { token: newToken };
}
