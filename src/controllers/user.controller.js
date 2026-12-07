const { matchedData } = require('express-validator');
const userService = require('../services/user.service');
const { toJson } = require('./auth.controller');
const { envelope } = require('../utils/paginate');

async function list(req, res) {
  const filters = matchedData(req, { locations: ['query'] });
  const result = await userService.list(filters);
  res.status(200).json(envelope(result.rows.map(toJson), result.count, filters));
}

async function changeRole(req, res) {
  const { id, role } = matchedData(req);
  const user = await userService.changeRole(id, role, req.user);
  res.status(200).json({ user: toJson(user) });
}

module.exports = { changeRole, list };
