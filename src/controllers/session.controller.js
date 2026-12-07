 const { matchedData } = require('express-validator');
const sessionService = require('../services/session.service');
 const { envelope } = require('../utils/paginate');

// What a client is allowed to see of a session.
function sessionToJson(session) {
  return {
    id: session.sessionId,
    hostId: session.hostId,
    questionSetId: session.questionSetId,
    joinCode: session.joinCode,
    status: session.status,
    timeLimit: session.timeLimit,
    startTime: session.startTime,
    endTime: session.endTime,
    current_position: session.currentPosition,
    question_started_at: session.questionStartedAt,
  };
}

// What a client is allowed to see of a player: no user id, school id, name or email.
function playerToJson(player) {
  return {
    id: player.playerId,
    nickname: player.nickname,
    avatar: player.avatar,
    chakra: player.chakra,
  };
}

async function create(req, res) {
  const data = matchedData(req, { locations: ['body'] });
  const session = await sessionService.create(data, req.user);
  res.status(201).json(sessionToJson(session));
}

async function get(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const session = await sessionService.get(code, req.user);
  res.status(200).json(sessionToJson(session));
}

async function changeStatus(req, res) {
  const data = matchedData(req, { locations: ['params', 'body'] });
  const changes = data.current_position !== undefined
    ? { currentPosition: data.current_position }
    : { status: data.status };
  const session = await sessionService.changeStatus(data.code, changes, req.user);
  res.status(200).json(sessionToJson(session));
}

async function join(req, res) {
  const { code, nickname, avatar } = matchedData(req, { locations: ['params', 'body'] });
  const { session, player, created } = await sessionService.join(
    code,
    { nickname, avatar },
    req.user,
  );

  // 201 Created for a new seat, 200 OK when the account already had one (rejoin).
  res.status(created ? 201 : 200).json({
    ...playerToJson(player),
    rejoined: !created,
    session: sessionToJson(session),
  });
}

async function listPlayers(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const filters = matchedData(req, { locations: ['query'] });
  const result = await sessionService.listPlayers(code, req.user, filters);
  res.status(200).json(envelope(result.rows.map(playerToJson), result.count, filters));
}

async function currentQuestion(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const question = await sessionService.currentQuestion(code, req.user);
  res.status(200).json({
    id: question.questionId,
    text: question.text,
    type: question.type,
    timeLimit: question.timeLimit,
    position: question.position,
    choices: question.choices.map((choice, id) => ({ id, text: choice.text })),
  });
}

async function submitAnswer(req, res) {
  const data = matchedData(req, { locations: ['params', 'body'] });
  const result = await sessionService.submitAnswer(
    data.code,
    { question_id: data.question_id, choice_id: data.choice_id },
    req.user,
  );
  res.status(201).json(result);
}

async function claimReward(req, res) {
  const { code, rewardRoundId, object_id: rewardObjectId } = matchedData(req, {
    locations: ['params', 'body'],
  });
  const result = await sessionService.claimReward(code, rewardRoundId, rewardObjectId, req.user);
  res.status(200).json(result);
}

async function leaderboard(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const filters = matchedData(req, { locations: ['query'] });
  const result = await sessionService.leaderboard(code, req.user, filters.limit || 10);
  res.status(200).json(result);
}

module.exports = {
  changeStatus,
  claimReward,
  create,
  currentQuestion,
  get,
  join,
  leaderboard,
  listPlayers,
  submitAnswer,
};