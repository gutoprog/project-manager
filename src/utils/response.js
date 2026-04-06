/**
 * Send a successful JSON response
 * @param {import('express').Response} res
 * @param {*} data
 * @param {number} [statusCode=200]
 */
export function success(res, data, statusCode = 200) {
  return res.status(statusCode).json({ success: true, data });
}

/**
 * Send a paginated JSON response
 * @param {import('express').Response} res
 * @param {Array} data
 * @param {number} total
 * @param {number} page
 * @param {number} limit
 */
export function paginated(res, data, total, page, limit) {
  return res.status(200).json({
    success: true,
    data,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    },
  });
}
