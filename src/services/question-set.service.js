 const questionSetRepository = require('../repositories/question-set.repository');
 const { notFound, forbidden, conflict } = require('../errors/app-error');

async function findOrFail(id, options) {
  const questionSet = await questionSetRepository.findById(id, options);
  if (!questionSet) throw notFound('QUESTION_SET_NOT_FOUND', `No question set has the id ${id}.`);
  return questionSet;
}
function isOwner(questionSet, user) {
  return questionSet.hostId === user.user_id;
}

// Rule: a host sees only their own sets.
function list(user, filters) {
  return questionSetRepository.findAndCountAllByHost(user.user_id, filters);
}
// Rule: only the owner can read a set.
async function get(id, user, { includeQuestions = false } = {}) {
  const questionSet = await findOrFail(id, { includeQuestions });
  if (!isOwner(questionSet, user)) throw forbidden('This question set belongs to another host.');
  return questionSet;
}
// Rule: the owner is the caller. A client can never choose hostId.
function create(data, user) {
  return questionSetRepository.create({ ...data, hostId: user.user_id });
}

async function assertEditable(questionSet) {
  if (await questionSetRepository.findGameUsingSet(questionSet.questionSetId)) {
    throw conflict('QUESTION_SET_FROZEN', 'A question set used by a game can no longer be changed.');
  }
}

async function authorizeEdit(id, user) {
  const questionSet = await findOrFail(id);
  if (!isOwner(questionSet, user)) throw forbidden('This question set belongs to another host.');
  await assertEditable(questionSet);
  return questionSet;
}

// Rule: only the owner may change or delete a set.
async function update(id, changes, user) {
  const questionSet = await authorizeEdit(id, user);
  return questionSetRepository.update(questionSet, changes);
}
async function remove(id, user) {
  const questionSet = await authorizeEdit(id, user);
  await questionSetRepository.remove(questionSet);
}

async function uploadCover(id, user, coverUrl) {
  const questionSet = await authorizeEdit(id, user);
  return questionSetRepository.update(questionSet, { coverUrl });
}

module.exports = { authorizeEdit, create, get, list, remove, update, uploadCover };