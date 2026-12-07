const { Answer, GameSession, Player, Question, RewardObject, RewardRound } = require('../models');

function countQuestions(questionSetId) {
  return Question.count({ where: { questionSetId } });
}

function findQuestionAt(questionSetId, position) {
  return Question.findOne({ where: { questionSetId, position } });
}

function findAnswer(playerId, questionId, transaction) {
  return Answer.findOne({ where: { playerId, questionId }, transaction });
}

function createAnswer(data, transaction) {
  return Answer.create(data, { transaction });
}

async function incrementChakra(playerId, points, transaction) {
  await Player.increment('chakra', { by: points, where: { playerId }, transaction });
  return Player.findByPk(playerId, { transaction });
}

function createRewardRound(data, transaction) {
  return RewardRound.create(data, { transaction });
}

function findRewardRound(rewardRoundId, transaction) {
  return RewardRound.findByPk(rewardRoundId, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
}

function findRewardObject(rewardId, transaction) {
  return RewardObject.findByPk(rewardId, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
}

function updateRewardRound(rewardRound, changes, transaction) {
  return rewardRound.update(changes, { transaction });
}

function createRewardObject(data, transaction) {
  return RewardObject.create(data, { transaction });
}

function listLeaderboard(sessionId) {
  return Player.findAll({
    where: { sessionId },
    order: [['chakra', 'DESC'], ['nickname', 'ASC']],
  });
}

module.exports = {
  countQuestions,
  createAnswer,
  createRewardObject,
  createRewardRound,
  findAnswer,
  findQuestionAt,
  findRewardObject,
  findRewardRound,
  incrementChakra,
  listLeaderboard,
  updateRewardRound,
};
