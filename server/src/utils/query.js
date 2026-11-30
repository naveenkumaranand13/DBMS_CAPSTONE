/**
 * Query helpers shared by every list endpoint.
 * All list APIs accept: ?page=1&limit=10&sort=-createdAt&search=...
 */

const MAX_LIMIT = 100;

function getPagination(query = {}) {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), MAX_LIMIT);
  return { page, limit, skip: (page - 1) * limit };
}

/**
 * Turn "sort=-createdAt,name" into a Mongoose sort object, but only allow
 * fields the caller explicitly whitelisted. Prevents arbitrary field sorts.
 */
function getSort(sortQuery, allowedFields, fallback = '-createdAt') {
  const raw = typeof sortQuery === 'string' && sortQuery.trim() ? sortQuery : fallback;

  const sort = {};
  raw
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .forEach((part) => {
      const descending = part.startsWith('-');
      const field = descending ? part.slice(1) : part;
      if (allowedFields.includes(field)) {
        sort[field] = descending ? -1 : 1;
      }
    });

  // Always guarantee a stable order for pagination.
  if (Object.keys(sort).length === 0) sort.createdAt = -1;
  if (!sort._id) sort._id = -1;

  return sort;
}

function paginationMeta(total, page, limit) {
  return {
    total,
    page,
    limit,
    pages: Math.max(Math.ceil(total / limit), 1),
    hasNext: page * limit < total,
    hasPrev: page > 1,
  };
}

/** Escape user input before putting it inside a RegExp. */
function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Case-insensitive "contains" regex for search boxes. */
function searchRegex(value) {
  return new RegExp(escapeRegex(value.trim()), 'i');
}

/** Academic year string such as "2025-26" based on today's date. */
function currentAcademicYear(date = new Date()) {
  const year = date.getMonth() >= 5 ? date.getFullYear() : date.getFullYear() - 1;
  return `${year}-${String((year + 1) % 100).padStart(2, '0')}`;
}

module.exports = {
  getPagination,
  getSort,
  paginationMeta,
  escapeRegex,
  searchRegex,
  currentAcademicYear,
};
