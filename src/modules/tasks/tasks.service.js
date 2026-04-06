import { eq, and, or, like, asc, desc } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../../config/database.js';
import { tasks, subtasks, comments, projectMembers, projects, users } from '../../db/schema.js';
import { ApiError } from '../../utils/ApiError.js';

const VALID_STATUSES = ['backlog', 'todo', 'in_progress', 'review', 'done'];
const VALID_PRIORITIES = ['low', 'medium', 'high', 'critical'];

function parseTags(tagsStr) {
  try {
    return JSON.parse(tagsStr || '[]');
  } catch {
    return [];
  }
}

function formatTask(task) {
  return { ...task, tags: parseTags(task.tags) };
}

async function assertProjectMember(db, projectId, userId) {
  const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  const [membership] = await db
    .select()
    .from(projectMembers)
    .where(and(eq(projectMembers.projectId, projectId), eq(projectMembers.userId, userId)))
    .limit(1);

  if (!membership && project.ownerId !== userId) {
    throw new ApiError(403, 'Not a member of this project');
  }

  return { project, membership };
}

export async function listTasks(projectId, userId, filters = {}) {
  const db = getDb();
  await assertProjectMember(db, projectId, userId);

  const { status, priority, assigneeId, search, sortBy = 'position', order = 'asc', page = 1, limit = 20 } = filters;

  let query = db.select().from(tasks).where(eq(tasks.projectId, projectId));

  const conditions = [eq(tasks.projectId, projectId)];
  if (status) { conditions.push(eq(tasks.status, status)); }
  if (priority) { conditions.push(eq(tasks.priority, priority)); }
  if (assigneeId) { conditions.push(eq(tasks.assigneeId, assigneeId)); }
  if (search) {
    conditions.push(
      or(like(tasks.title, `%${search}%`), like(tasks.description, `%${search}%`))
    );
  }

  query = db.select().from(tasks).where(and(...conditions));

  const sortCol = sortBy === 'dueDate' ? tasks.dueDate
    : sortBy === 'priority' ? tasks.priority
    : sortBy === 'createdAt' ? tasks.createdAt
    : tasks.position;

  query = query.orderBy(order === 'desc' ? desc(sortCol) : asc(sortCol));

  const all = await query;
  const total = all.length;
  const offset = (page - 1) * limit;
  const data = all.slice(offset, offset + limit).map(formatTask);

  return { data, total };
}

export async function createTask(projectId, userId, input) {
  const db = getDb();
  await assertProjectMember(db, projectId, userId);

  const now = new Date().toISOString();
  const id = uuidv4();

  const tagsJson = JSON.stringify(
    Array.isArray(input.tags) ? input.tags : []
  );

  // Get max position in status column
  const existing = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.projectId, projectId), eq(tasks.status, input.status || 'backlog')));
  const maxPosition = existing.reduce((max, t) => Math.max(max, t.position), -1);

  await db.insert(tasks).values({
    id,
    projectId,
    title: input.title,
    description: input.description || null,
    status: input.status || 'backlog',
    priority: input.priority || 'medium',
    assigneeId: input.assigneeId || null,
    dueDate: input.dueDate || null,
    estimatedHours: input.estimatedHours || null,
    tags: tagsJson,
    position: maxPosition + 1,
    createdById: userId,
    createdAt: now,
    updatedAt: now,
  });

  const [task] = await db.select().from(tasks).where(eq(tasks.id, id)).limit(1);
  return formatTask(task);
}

export async function getTaskById(taskId, userId) {
  const db = getDb();
  const [task] = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  await assertProjectMember(db, task.projectId, userId);

  const taskSubtasks = await db
    .select()
    .from(subtasks)
    .where(eq(subtasks.taskId, taskId))
    .orderBy(asc(subtasks.position));

  const taskComments = await db
    .select({
      id: comments.id,
      content: comments.content,
      createdAt: comments.createdAt,
      updatedAt: comments.updatedAt,
      userId: comments.userId,
      userName: users.name,
      userEmail: users.email,
    })
    .from(comments)
    .innerJoin(users, eq(comments.userId, users.id))
    .where(eq(comments.taskId, taskId))
    .orderBy(asc(comments.createdAt));

  return { ...formatTask(task), subtasks: taskSubtasks, comments: taskComments };
}

export async function updateTask(taskId, userId, updates) {
  const db = getDb();
  const [task] = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  await assertProjectMember(db, task.projectId, userId);

  const patch = { updatedAt: new Date().toISOString() };
  if (updates.title !== undefined) { patch.title = updates.title; }
  if (updates.description !== undefined) { patch.description = updates.description; }
  if (updates.priority !== undefined) { patch.priority = updates.priority; }
  if (updates.assigneeId !== undefined) { patch.assigneeId = updates.assigneeId; }
  if (updates.dueDate !== undefined) { patch.dueDate = updates.dueDate; }
  if (updates.estimatedHours !== undefined) { patch.estimatedHours = updates.estimatedHours; }
  if (updates.tags !== undefined) {
    patch.tags = JSON.stringify(Array.isArray(updates.tags) ? updates.tags : []);
  }

  await db.update(tasks).set(patch).where(eq(tasks.id, taskId));
  const [updated] = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
  return formatTask(updated);
}

export async function updateTaskStatus(taskId, userId, status) {
  const db = getDb();
  if (!VALID_STATUSES.includes(status)) {
    throw new ApiError(400, `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`);
  }

  const [task] = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  await assertProjectMember(db, task.projectId, userId);

  // Get max position in new status column
  const existing = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.projectId, task.projectId), eq(tasks.status, status)));
  const maxPosition = existing.reduce((max, t) => Math.max(max, t.position), -1);

  await db
    .update(tasks)
    .set({ status, position: maxPosition + 1, updatedAt: new Date().toISOString() })
    .where(eq(tasks.id, taskId));

  const [updated] = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
  return formatTask(updated);
}

export async function reorderTask(taskId, userId, position) {
  const db = getDb();
  const [task] = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  await assertProjectMember(db, task.projectId, userId);

  await db
    .update(tasks)
    .set({ position, updatedAt: new Date().toISOString() })
    .where(eq(tasks.id, taskId));

  const [updated] = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
  return formatTask(updated);
}

export async function deleteTask(taskId, userId) {
  const db = getDb();
  const [task] = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  await assertProjectMember(db, task.projectId, userId);
  await db.delete(tasks).where(eq(tasks.id, taskId));
}

// --- Subtasks ---

export async function createSubtask(taskId, userId, { title }) {
  const db = getDb();
  const [task] = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  await assertProjectMember(db, task.projectId, userId);

  const existing = await db.select().from(subtasks).where(eq(subtasks.taskId, taskId));
  const maxPosition = existing.reduce((max, s) => Math.max(max, s.position), -1);

  const id = uuidv4();
  const now = new Date().toISOString();

  await db.insert(subtasks).values({
    id,
    taskId,
    title,
    done: 0,
    position: maxPosition + 1,
    createdAt: now,
  });

  const [subtask] = await db.select().from(subtasks).where(eq(subtasks.id, id)).limit(1);
  return subtask;
}

export async function updateSubtask(taskId, subtaskId, userId, updates) {
  const db = getDb();
  const [task] = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  await assertProjectMember(db, task.projectId, userId);

  const [subtask] = await db
    .select()
    .from(subtasks)
    .where(and(eq(subtasks.id, subtaskId), eq(subtasks.taskId, taskId)))
    .limit(1);

  if (!subtask) {
    throw new ApiError(404, 'Subtask not found');
  }

  const patch = {};
  if (updates.title !== undefined) { patch.title = updates.title; }
  if (updates.done !== undefined) { patch.done = updates.done ? 1 : 0; }

  await db.update(subtasks).set(patch).where(eq(subtasks.id, subtaskId));
  const [updated] = await db.select().from(subtasks).where(eq(subtasks.id, subtaskId)).limit(1);
  return updated;
}

export async function deleteSubtask(taskId, subtaskId, userId) {
  const db = getDb();
  const [task] = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  await assertProjectMember(db, task.projectId, userId);

  const [subtask] = await db
    .select()
    .from(subtasks)
    .where(and(eq(subtasks.id, subtaskId), eq(subtasks.taskId, taskId)))
    .limit(1);

  if (!subtask) {
    throw new ApiError(404, 'Subtask not found');
  }

  await db.delete(subtasks).where(eq(subtasks.id, subtaskId));
}

// --- Comments ---

export async function listComments(taskId, userId) {
  const db = getDb();
  const [task] = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  await assertProjectMember(db, task.projectId, userId);

  const result = await db
    .select({
      id: comments.id,
      content: comments.content,
      createdAt: comments.createdAt,
      updatedAt: comments.updatedAt,
      userId: comments.userId,
      userName: users.name,
      userEmail: users.email,
    })
    .from(comments)
    .innerJoin(users, eq(comments.userId, users.id))
    .where(eq(comments.taskId, taskId))
    .orderBy(asc(comments.createdAt));

  return result;
}

export async function createComment(taskId, userId, { content }) {
  const db = getDb();
  const [task] = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  await assertProjectMember(db, task.projectId, userId);

  const id = uuidv4();
  const now = new Date().toISOString();

  await db.insert(comments).values({ id, taskId, userId, content, createdAt: now, updatedAt: now });

  const [comment] = await db.select().from(comments).where(eq(comments.id, id)).limit(1);
  return comment;
}

export async function updateComment(commentId, userId, { content }) {
  const db = getDb();
  const [comment] = await db.select().from(comments).where(eq(comments.id, commentId)).limit(1);
  if (!comment) {
    throw new ApiError(404, 'Comment not found');
  }

  if (comment.userId !== userId) {
    throw new ApiError(403, 'Only the author can edit this comment');
  }

  await db
    .update(comments)
    .set({ content, updatedAt: new Date().toISOString() })
    .where(eq(comments.id, commentId));

  const [updated] = await db.select().from(comments).where(eq(comments.id, commentId)).limit(1);
  return updated;
}

export async function deleteComment(commentId, userId) {
  const db = getDb();
  const [comment] = await db.select().from(comments).where(eq(comments.id, commentId)).limit(1);
  if (!comment) {
    throw new ApiError(404, 'Comment not found');
  }

  // Check if user is author or project manager
  const [task] = await db.select().from(tasks).where(eq(tasks.id, comment.taskId)).limit(1);
  const [membership] = await db
    .select()
    .from(projectMembers)
    .where(and(eq(projectMembers.projectId, task.projectId), eq(projectMembers.userId, userId)))
    .limit(1);

  const isAuthor = comment.userId === userId;
  const isManager = membership?.role === 'manager';

  if (!isAuthor && !isManager) {
    throw new ApiError(403, 'Not authorized to delete this comment');
  }

  await db.delete(comments).where(eq(comments.id, commentId));
}

// --- Dashboard ---

export async function getDashboard(userId) {
  const db = getDb();
  const now = new Date().toISOString();

  // Get user's project IDs
  const memberships = await db
    .select({ projectId: projectMembers.projectId })
    .from(projectMembers)
    .where(eq(projectMembers.userId, userId));

  const ownedProjects = await db
    .select({ id: projects.id })
    .from(projects)
    .where(eq(projects.ownerId, userId));

  const projectIds = [
    ...new Set([
      ...memberships.map((m) => m.projectId),
      ...ownedProjects.map((p) => p.id),
    ]),
  ];

  const totalProjects = projectIds.length;

  if (totalProjects === 0) {
    return {
      totalProjects: 0,
      activeTasks: 0,
      overdueTasks: 0,
      completedThisWeek: 0,
      tasksByStatus: {},
      myTasks: [],
    };
  }

  const allTasks = await db
    .select()
    .from(tasks)
    .where(
      and(
        eq(tasks.projectId, projectIds[0])
      )
    );

  // Fetch all tasks across all projects
  let allUserTasks = [];
  for (const pid of projectIds) {
    const pts = await db.select().from(tasks).where(eq(tasks.projectId, pid));
    allUserTasks = allUserTasks.concat(pts);
  }

  const activeTasks = allUserTasks.filter((t) => t.status !== 'done').length;
  const overdueTasks = allUserTasks.filter(
    (t) => t.dueDate && t.dueDate < now && t.status !== 'done'
  ).length;

  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const completedThisWeek = allUserTasks.filter(
    (t) => t.status === 'done' && t.updatedAt >= weekAgo
  ).length;

  const tasksByStatus = allUserTasks.reduce((acc, t) => {
    acc[t.status] = (acc[t.status] || 0) + 1;
    return acc;
  }, {});

  const myTasks = allUserTasks
    .filter((t) => t.assigneeId === userId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 10)
    .map(formatTask);

  return { totalProjects, activeTasks, overdueTasks, completedThisWeek, tasksByStatus, myTasks };
}
