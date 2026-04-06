import * as usersService from './users.service.js';
import { success, paginated } from '../../utils/response.js';

export async function getMe(req, res, next) {
  try {
    const user = await usersService.getMe(req.user.id);
    return success(res, { user });
  } catch (err) {
    return next(err);
  }
}

export async function updateMe(req, res, next) {
  try {
    const user = await usersService.updateMe(req.user.id, req.body);
    return success(res, { user });
  } catch (err) {
    return next(err);
  }
}

export async function listUsers(req, res, next) {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const { data, total } = await usersService.listUsers({
      search: req.query.search,
      page,
      limit,
    });
    return paginated(res, data, total, page, limit);
  } catch (err) {
    return next(err);
  }
}

export async function getUserById(req, res, next) {
  try {
    const user = await usersService.getUserById(req.params.id);
    return success(res, { user });
  } catch (err) {
    return next(err);
  }
}
