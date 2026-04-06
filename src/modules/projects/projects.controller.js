import * as projectsService from './projects.service.js';
import { success, paginated } from '../../utils/response.js';

export async function listProjects(req, res, next) {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const { data, total } = await projectsService.listProjects(req.user.id, { page, limit });
    return paginated(res, data, total, page, limit);
  } catch (err) {
    return next(err);
  }
}

export async function createProject(req, res, next) {
  try {
    const project = await projectsService.createProject(req.user.id, req.body);
    return success(res, { project }, 201);
  } catch (err) {
    return next(err);
  }
}

export async function getProject(req, res, next) {
  try {
    const project = await projectsService.findById(req.params.id, req.user.id);
    return success(res, { project });
  } catch (err) {
    return next(err);
  }
}

export async function updateProject(req, res, next) {
  try {
    const project = await projectsService.updateProject(req.params.id, req.user.id, req.body);
    return success(res, { project });
  } catch (err) {
    return next(err);
  }
}

export async function deleteProject(req, res, next) {
  try {
    const project = await projectsService.archiveProject(req.params.id, req.user.id);
    return success(res, { project });
  } catch (err) {
    return next(err);
  }
}

export async function addMember(req, res, next) {
  try {
    const member = await projectsService.addMember(req.params.id, req.user.id, req.body);
    return success(res, { member }, 201);
  } catch (err) {
    return next(err);
  }
}

export async function removeMember(req, res, next) {
  try {
    await projectsService.removeMember(req.params.id, req.user.id, req.params.userId);
    return success(res, { message: 'Member removed' });
  } catch (err) {
    return next(err);
  }
}
