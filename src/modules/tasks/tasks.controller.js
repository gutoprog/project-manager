import * as tasksService from './tasks.service.js';
import { success, paginated } from '../../utils/response.js';

export async function listTasks(req, res, next) {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const { data, total } = await tasksService.listTasks(req.params.projectId, req.user.id, {
      status: req.query.status,
      priority: req.query.priority,
      assigneeId: req.query.assigneeId,
      search: req.query.search,
      sortBy: req.query.sortBy,
      order: req.query.order,
      page,
      limit,
    });
    return paginated(res, data, total, page, limit);
  } catch (err) {
    return next(err);
  }
}

export async function createTask(req, res, next) {
  try {
    const task = await tasksService.createTask(req.params.projectId, req.user.id, req.body);
    return success(res, { task }, 201);
  } catch (err) {
    return next(err);
  }
}

export async function getTask(req, res, next) {
  try {
    const task = await tasksService.getTaskById(req.params.id, req.user.id);
    return success(res, { task });
  } catch (err) {
    return next(err);
  }
}

export async function updateTask(req, res, next) {
  try {
    const task = await tasksService.updateTask(req.params.id, req.user.id, req.body);
    return success(res, { task });
  } catch (err) {
    return next(err);
  }
}

export async function updateTaskStatus(req, res, next) {
  try {
    const task = await tasksService.updateTaskStatus(req.params.id, req.user.id, req.body.status);
    return success(res, { task });
  } catch (err) {
    return next(err);
  }
}

export async function reorderTask(req, res, next) {
  try {
    const task = await tasksService.reorderTask(req.params.id, req.user.id, req.body.position);
    return success(res, { task });
  } catch (err) {
    return next(err);
  }
}

export async function deleteTask(req, res, next) {
  try {
    await tasksService.deleteTask(req.params.id, req.user.id);
    return success(res, { message: 'Task deleted' });
  } catch (err) {
    return next(err);
  }
}

export async function createSubtask(req, res, next) {
  try {
    const subtask = await tasksService.createSubtask(req.params.taskId, req.user.id, req.body);
    return success(res, { subtask }, 201);
  } catch (err) {
    return next(err);
  }
}

export async function updateSubtask(req, res, next) {
  try {
    const subtask = await tasksService.updateSubtask(
      req.params.taskId,
      req.params.id,
      req.user.id,
      req.body
    );
    return success(res, { subtask });
  } catch (err) {
    return next(err);
  }
}

export async function deleteSubtask(req, res, next) {
  try {
    await tasksService.deleteSubtask(req.params.taskId, req.params.id, req.user.id);
    return success(res, { message: 'Subtask deleted' });
  } catch (err) {
    return next(err);
  }
}

export async function listComments(req, res, next) {
  try {
    const commentsList = await tasksService.listComments(req.params.taskId, req.user.id);
    return success(res, { comments: commentsList });
  } catch (err) {
    return next(err);
  }
}

export async function createComment(req, res, next) {
  try {
    const comment = await tasksService.createComment(req.params.taskId, req.user.id, req.body);
    return success(res, { comment }, 201);
  } catch (err) {
    return next(err);
  }
}

export async function updateComment(req, res, next) {
  try {
    const comment = await tasksService.updateComment(req.params.id, req.user.id, req.body);
    return success(res, { comment });
  } catch (err) {
    return next(err);
  }
}

export async function deleteComment(req, res, next) {
  try {
    await tasksService.deleteComment(req.params.id, req.user.id);
    return success(res, { message: 'Comment deleted' });
  } catch (err) {
    return next(err);
  }
}

export async function getDashboard(req, res, next) {
  try {
    const data = await tasksService.getDashboard(req.user.id);
    return success(res, data);
  } catch (err) {
    return next(err);
  }
}
