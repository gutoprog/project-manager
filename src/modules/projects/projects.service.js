import { eq, and, or, inArray } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../../config/database.js';
import { projects, projectMembers, users } from '../../db/schema.js';
import { ApiError } from '../../utils/ApiError.js';

function formatProject(project, members = []) {
  return { ...project, members };
}

async function getMembership(db, projectId, userId) {
  const [membership] = await db
    .select()
    .from(projectMembers)
    .where(and(eq(projectMembers.projectId, projectId), eq(projectMembers.userId, userId)))
    .limit(1);
  return membership || null;
}

export async function listProjects(userId, { page = 1, limit = 20 } = {}) {
  const db = getDb();

  // Get all projects where user is owner or member
  const memberships = await db
    .select({ projectId: projectMembers.projectId })
    .from(projectMembers)
    .where(eq(projectMembers.userId, userId));

  const memberProjectIds = memberships.map((m) => m.projectId);

  let allProjects;
  if (memberProjectIds.length > 0) {
    allProjects = await db
      .select()
      .from(projects)
      .where(or(eq(projects.ownerId, userId), inArray(projects.id, memberProjectIds)));
  } else {
    allProjects = await db.select().from(projects).where(eq(projects.ownerId, userId));
  }

  // Deduplicate
  const seen = new Set();
  const unique = allProjects.filter((p) => {
    if (seen.has(p.id)) { return false; }
    seen.add(p.id);
    return true;
  });

  const total = unique.length;
  const offset = (page - 1) * limit;
  const data = unique.slice(offset, offset + limit).map((p) => formatProject(p));

  return { data, total };
}

export async function createProject(userId, input) {
  const db = getDb();
  const now = new Date().toISOString();
  const id = uuidv4();

  await db.insert(projects).values({
    id,
    name: input.name,
    description: input.description || null,
    status: 'active',
    color: input.color || '#6366F1',
    deadline: input.deadline || null,
    ownerId: userId,
    createdAt: now,
    updatedAt: now,
  });

  // Add owner as manager
  await db.insert(projectMembers).values({
    projectId: id,
    userId,
    role: 'manager',
    joinedAt: now,
  });

  const [project] = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
  return formatProject(project);
}

export async function findById(projectId, userId) {
  const db = getDb();
  const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  const membership = await getMembership(db, projectId, userId);
  if (!membership && project.ownerId !== userId) {
    throw new ApiError(403, 'Not a member of this project');
  }

  const members = await db
    .select({
      userId: projectMembers.userId,
      role: projectMembers.role,
      joinedAt: projectMembers.joinedAt,
      name: users.name,
      email: users.email,
    })
    .from(projectMembers)
    .innerJoin(users, eq(projectMembers.userId, users.id))
    .where(eq(projectMembers.projectId, projectId));

  return formatProject(project, members);
}

export async function updateProject(projectId, userId, updates) {
  const db = getDb();
  const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  const membership = await getMembership(db, projectId, userId);
  const isOwner = project.ownerId === userId;
  const isManager = membership?.role === 'manager';

  if (!isOwner && !isManager) {
    throw new ApiError(403, 'Only the owner or a manager can update this project');
  }

  const patch = { updatedAt: new Date().toISOString() };
  if (updates.name !== undefined) { patch.name = updates.name; }
  if (updates.description !== undefined) { patch.description = updates.description; }
  if (updates.status !== undefined) { patch.status = updates.status; }
  if (updates.color !== undefined) { patch.color = updates.color; }
  if (updates.deadline !== undefined) { patch.deadline = updates.deadline; }

  await db.update(projects).set(patch).where(eq(projects.id, projectId));
  const [updated] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
  return formatProject(updated);
}

export async function archiveProject(projectId, userId) {
  const db = getDb();
  const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }
  if (project.ownerId !== userId) {
    throw new ApiError(403, 'Only the owner can archive this project');
  }

  await db
    .update(projects)
    .set({ status: 'archived', updatedAt: new Date().toISOString() })
    .where(eq(projects.id, projectId));

  const [updated] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
  return formatProject(updated);
}

export async function addMember(projectId, requesterId, { userId, role = 'member' }) {
  const db = getDb();
  const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  const requesterMembership = await getMembership(db, projectId, requesterId);
  const isOwner = project.ownerId === requesterId;
  const isManager = requesterMembership?.role === 'manager';

  if (!isOwner && !isManager) {
    throw new ApiError(403, 'Only the owner or a manager can add members');
  }

  const [targetUser] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!targetUser) {
    throw new ApiError(404, 'User not found');
  }

  const existing = await getMembership(db, projectId, userId);
  if (existing) {
    throw new ApiError(409, 'User is already a member');
  }

  const now = new Date().toISOString();
  await db.insert(projectMembers).values({ projectId, userId, role, joinedAt: now });

  return { projectId, userId, role, joinedAt: now };
}

export async function removeMember(projectId, requesterId, targetUserId) {
  const db = getDb();
  const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  const isOwner = project.ownerId === requesterId;
  const requesterMembership = await getMembership(db, projectId, requesterId);
  const isManager = requesterMembership?.role === 'manager';

  if (!isOwner && !isManager) {
    throw new ApiError(403, 'Only the owner or a manager can remove members');
  }

  if (targetUserId === project.ownerId) {
    throw new ApiError(400, 'Cannot remove the project owner');
  }

  const existing = await getMembership(db, projectId, targetUserId);
  if (!existing) {
    throw new ApiError(404, 'User is not a member of this project');
  }

  await db
    .delete(projectMembers)
    .where(
      and(eq(projectMembers.projectId, projectId), eq(projectMembers.userId, targetUserId))
    );
}
