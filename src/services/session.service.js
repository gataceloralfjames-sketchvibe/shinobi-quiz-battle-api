const { sequelize } = require('../models');
const sessionRepository = require('../repositories/session.repository');
const questionSetRepository = require('../repositories/question-set.repository');
const gameplayRepository = require('../repositories/gameplay.repository');
const { notFound, forbidden, conflict, badRequest } = require('../errors/app-error');

const STATUS = { WAITING: 'WAITING', RUNNING: 'RUNNING', CLOSED: 'CLOSED' };
const NEXT_STATUS = {
  [STATUS.WAITING]: [STATUS.RUNNING, STATUS.CLOSED],
  [STATUS.RUNNING]: [STATUS.CLOSED],
  [STATUS.CLOSED]: [],
};
const DEFAULT_TIME_LIMIT = 30;
const DEFAULT_AVATAR = 'default';
const JOIN_CODE_LENGTH = 6;
const JOIN_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const REWARD_OBJECTS = [
  { objectType: 'balloon', chakraChange: 10 },
  { objectType: 'chest', chakraChange: 25 },
  { objectType: 'bomb', chakraChange: -10 },
];

function normalizedStatus(status) {
  const value = String(status).toUpperCase();
  if (value === 'ACTIVE') return STATUS.RUNNING;
  if (value === 'FINISHED') return STATUS.CLOSED;
  return value;
}

function pointsFor(question, isCorrect, elapsedMs) {
  const durationMs = Number(question.timeLimit) * 1000;
  if (!isCorrect || !Number.isFinite(durationMs) || durationMs <= 0) return 0;
  const elapsed = Number(elapsedMs);
  if (!Number.isFinite(elapsed)) return 0;
  return Math.floor(100 * Math.max(0, 1 - Math.max(0, elapsed) / durationMs));
}

function shuffledRewardObjects() {
  const objects = [...REWARD_OBJECTS];
  for (let index = objects.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [objects[index], objects[swapIndex]] = [objects[swapIndex], objects[index]];
  }
  return objects;
}

function randomJoinCode() {
  let code = '';
  for (let i = 0; i < JOIN_CODE_LENGTH; i++) {
    code += JOIN_CODE_CHARS[Math.floor(Math.random() * JOIN_CODE_CHARS.length)];
  }
  return code;
}

async function generateUniqueJoinCode() {
  for (let attempt = 0; attempt < 10; attempt++) {
    const code = randomJoinCode();
    const existing = await sessionRepository.findByJoinCode(code);
    if (!existing) return code;
  }
  throw conflict('JOIN_CODE_UNAVAILABLE', 'Could not generate a unique join code. Try again.');
}

async function findOrFail(joinCode) {
  const session = await sessionRepository.findByJoinCode(joinCode);
  if (!session) throw notFound('SESSION_NOT_FOUND', `No session has the code ${joinCode}.`);
  return session;
}

function isHost(session, user) {
  return session.hostId === user.user_id;
}

async function create(data, user) {
  const questionSet = await questionSetRepository.findById(data.questionSetId);
  if (!questionSet) {
    throw notFound('QUESTION_SET_NOT_FOUND', `No question set has the id ${data.questionSetId}.`);
  }
  if (questionSet.hostId !== user.user_id) {
    throw forbidden('This question set belongs to another host.');
  }
  const joinCode = await generateUniqueJoinCode();
  return sessionRepository.createSession({
    hostId: user.user_id,
    questionSetId: data.questionSetId,
    timeLimit: data.timeLimit ?? DEFAULT_TIME_LIMIT,
    joinCode,
  });
}

async function get(code, user) {
  const session = await findOrFail(code);
  if (!isHost(session, user)) {
    const player = await sessionRepository.findPlayer(session.sessionId, user.user_id);
    if (!player) throw forbidden('You are not part of this session.');
  }
  return session;
}

async function join(code, data, user) {
  const session = await findOrFail(code);
  const seat = await sessionRepository.findPlayer(session.sessionId, user.user_id);
  if (seat) return { session, player: seat, created: false };

  const status = normalizedStatus(session.status);
  if (status === STATUS.CLOSED) throw conflict('SESSION_ENDED', 'This game has ended.');
  if (status !== STATUS.WAITING) {
    throw conflict('SESSION_NOT_JOINABLE', 'This game has already started.');
  }
  const player = await sessionRepository.addPlayer({
    sessionId: session.sessionId,
    userId: user.user_id,
    nickname: data.nickname,
    avatar: data.avatar ?? DEFAULT_AVATAR,
  });
  return { session, player, created: true };
}

async function listPlayers(code, user, filters) {
  const session = await get(code, user);
  return sessionRepository.listPlayers(session.sessionId, filters);
}

async function changeStatus(code, changes, user) {
  const session = await findOrFail(code);
  if (!isHost(session, user)) throw forbidden('Only the host can change this session.');

  if (changes.status) {
    const currentStatus = normalizedStatus(session.status);
    if (!NEXT_STATUS[currentStatus].includes(changes.status)) {
      throw conflict('INVALID_STATUS_CHANGE', `A ${currentStatus} session cannot become ${changes.status}.`);
    }
    return changes.status === STATUS.RUNNING
      ? sessionRepository.startSession(session.sessionId)
      : sessionRepository.endSession(session.sessionId);
  }

  if (normalizedStatus(session.status) !== STATUS.RUNNING) {
    throw conflict('SESSION_NOT_RUNNING', 'Questions can only advance while the game is running.');
  }
  const questionCount = await gameplayRepository.countQuestions(session.questionSetId);
  if (session.currentPosition >= questionCount) {
    throw conflict('NO_MORE_QUESTIONS', 'The last question has already been reached.');
  }
  if (changes.currentPosition !== session.currentPosition + 1) {
    throw conflict('NOT_NEXT_QUESTION', 'The current position can only advance to the immediate next question.');
  }
  return sessionRepository.updateCurrentPosition(session.sessionId, changes.currentPosition);
}

async function currentQuestion(code, user) {
  const session = await get(code, user);
  if (normalizedStatus(session.status) !== STATUS.RUNNING) {
    throw conflict('SESSION_NOT_RUNNING', 'The game is not running.');
  }
  const question = await gameplayRepository.findQuestionAt(session.questionSetId, session.currentPosition);
  if (!question) throw conflict('NO_CURRENT_QUESTION', 'There is no question at the current position.');
  return question;
}

async function submitAnswer(code, data, user) {
  const session = await findOrFail(code);
  if (normalizedStatus(session.status) !== STATUS.RUNNING) {
    throw conflict('SESSION_NOT_RUNNING', 'The game is not running.');
  }

  const player = await sessionRepository.findPlayer(session.sessionId, user.user_id);
  if (!player) throw forbidden('You are not seated in this game.');

  const question = await gameplayRepository.findQuestionAt(session.questionSetId, session.currentPosition);
  if (!question || question.questionId !== data.question_id) {
    throw conflict('NOT_CURRENT_QUESTION', 'The submitted question is not the current question.');
  }
  const choice = question.choices[data.choice_id];
  if (!choice) throw badRequest('INVALID_CHOICE', 'choice_id does not belong to this question.');

  if (!session.questionStartedAt) {
    throw conflict('QUESTION_NOT_STARTED', 'The current question has not been started.');
  }

  const submittedAt = new Date();
  const questionStartedAt = new Date(session.questionStartedAt).getTime();
  if (!Number.isFinite(questionStartedAt)) {
    throw conflict('QUESTION_NOT_STARTED', 'The current question has not been started.');
  }
  const elapsedMs = Math.max(0, submittedAt.getTime() - questionStartedAt);
  const isCorrect = choice.isCorrect === true;
  const points = pointsFor(question, isCorrect, elapsedMs);

  const result = await sequelize.transaction(async (transaction) => {
    const previousAnswer = await gameplayRepository.findAnswer(
      player.playerId,
      question.questionId,
      transaction,
    );
    if (previousAnswer) {
      throw conflict('DUPLICATE_ANSWER', 'You have already answered this question.');
    }

    const answer = await gameplayRepository.createAnswer({
      playerId: player.playerId,
      questionId: question.questionId,
      selectedIndex: data.choice_id,
      isCorrect,
      submittedAt,
    }, transaction);
    const updatedPlayer = await gameplayRepository.incrementChakra(
      player.playerId,
      points,
      transaction,
    );
    let rewardRound = null;
    let rewardObjects = [];
    if (isCorrect) {
      rewardRound = await gameplayRepository.createRewardRound({
        playerId: player.playerId,
        answerId: answer.answerId,
        duration: 5,
        chakraEarned: 0,
        startedAt: submittedAt,
      }, transaction);
      for (const rewardObject of shuffledRewardObjects()) {
        rewardObjects.push(await gameplayRepository.createRewardObject({
          rewardRoundId: rewardRound.rewardRoundId,
          ...rewardObject,
        }, transaction));
      }
    }

    return { answer, player: updatedPlayer, rewardRound, rewardObjects };
  });

  return {
    answerId: result.answer.answerId,
    question_id: question.questionId,
    choice_id: data.choice_id,
    is_correct: isCorrect,
    points_earned: points,
    chakra: result.player.chakra,
    reward_round: result.rewardRound
      ? {
        id: result.rewardRound.rewardRoundId,
        expires_at: new Date(submittedAt.getTime() + 5000).toISOString(),
        objects: result.rewardObjects.map((object) => ({
          id: object.rewardId,
          object_type: object.objectType,
        })),
      }
      : null,
  };
}

async function claimReward(code, rewardRoundId, rewardObjectId, user) {
  const session = await findOrFail(code);
  const player = await sessionRepository.findPlayer(session.sessionId, user.user_id);
  if (!player) throw forbidden('You are not seated in this game.');

  return sequelize.transaction(async (transaction) => {
    const rewardRound = await gameplayRepository.findRewardRound(rewardRoundId, transaction);
    if (!rewardRound || rewardRound.playerId !== player.playerId) {
      throw notFound('REWARD_ROUND_NOT_FOUND', 'No reward round was found for this player.');
    }
    if (rewardRound.claimedAt) {
      throw conflict('REWARD_ALREADY_CLAIMED', 'This reward round has already been claimed.');
    }
    const rewardObject = await gameplayRepository.findRewardObject(rewardObjectId, transaction);
    if (!rewardObject || rewardObject.rewardRoundId !== rewardRound.rewardRoundId) {
      throw badRequest('INVALID_REWARD_OBJECT', 'The reward object does not belong to this round.');
    }

    const now = new Date();
    const startedAt = rewardRound.startedAt ? new Date(rewardRound.startedAt).getTime() : 0;
    const elapsedMs = now.getTime() - startedAt;
    const withinWindow = startedAt > 0
      && elapsedMs >= 0
      && elapsedMs < rewardRound.duration * 1000;
    const chakraChange = withinWindow ? rewardObject.chakraChange : 0;

    await gameplayRepository.updateRewardRound(rewardRound, {
      claimedAt: now,
      chakraEarned: chakraChange,
    }, transaction);
    if (!withinWindow) {
      await rewardObject.update({ chakraChange: 0 }, { transaction });
    }
    const updatedPlayer = await gameplayRepository.incrementChakra(
      player.playerId,
      chakraChange,
      transaction,
    );

    return {
      reward_round_id: rewardRound.rewardRoundId,
      object_type: rewardObject.objectType,
      chakra_change: chakraChange,
      chakra: updatedPlayer.chakra,
    };
  });
}

function ninjaRank(rank) {
  if (rank === 1) return 'Kage';
  if (rank === 2) return 'Jonin';
  if (rank === 3) return 'Chunin';
  return 'Genin';
}

async function leaderboard(code, user) {
  const session = await get(code, user);
  const players = await gameplayRepository.listLeaderboard(session.sessionId);
  let rank = 0;
  let previousChakra;
  return players.map((player, index) => {
    if (index === 0 || player.chakra !== previousChakra) rank = index + 1;
    previousChakra = player.chakra;
    return {
      nickname: player.nickname,
      avatar: player.avatar,
      chakra: player.chakra,
      rank,
      ninja_rank: ninjaRank(rank),
    };
  });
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
  pointsFor,
  submitAnswer,
};
