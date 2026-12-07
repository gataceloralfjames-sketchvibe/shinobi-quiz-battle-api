const { GameSession, Player } = require('../models');
const { Op } = require('sequelize');
const { toOffset } = require('../utils/paginate');

// ---------- Session ----------
async function createSession({ hostId, questionSetId, joinCode, timeLimit }) {
  return GameSession.create({
    hostId,
    questionSetId,
    joinCode,
    timeLimit,
    status: 'WAITING',
  });
}

async function findById(sessionId) {
  return GameSession.findByPk(sessionId);
}

async function findByJoinCode(joinCode) {
  return GameSession.findOne({ where: { joinCode } });
}

async function startSession(sessionId) {
  const session = await GameSession.findByPk(sessionId);
  if (!session) return null;
  const now = new Date();
  return session.update({
    status: 'RUNNING',
    startTime: now,
    currentPosition: 1,
    questionStartedAt: now,
  });
}

async function endSession(sessionId) {
  const session = await GameSession.findByPk(sessionId);
  if (!session) return null;
  return session.update({ status: 'CLOSED', endTime: new Date() });
}

async function updateCurrentPosition(sessionId, currentPosition) {
  const session = await GameSession.findByPk(sessionId);
  if (!session) return null;
  return session.update({ currentPosition, questionStartedAt: new Date() });
}

// ---------- Player ----------
async function addPlayer({ sessionId, userId, nickname, avatar }) {
  return Player.create({
    sessionId,
    user_id: userId,
    nickname,
    avatar,
  });
}

async function findPlayer(sessionId, userId) {
  return Player.findOne({ where: { sessionId, user_id: userId } });
}

async function listPlayers(sessionId, { page, limit, sort, order, q }) {
  const where = { sessionId };
  if (q) where.nickname = { [Op.iLike]: `%${q}%` };
  return Player.findAndCountAll({
    where,
    order: [[sort || 'playerId', (order || 'asc').toUpperCase()]],
    ...toOffset({ page, limit }),
  });
}

module.exports = {
  createSession,
  findById,
  findByJoinCode,
  startSession,
  endSession,
  updateCurrentPosition,
  addPlayer,
  findPlayer,
  listPlayers,
};