const { sequelize } = require('../models');
const questionRepository = require('../repositories/question.repository');
const questionSetService = require('./question-set.service');
const { notFound } = require('../errors/app-error');

async function findQuestionOrFail(questionId) {
  const question = await questionRepository.findById(questionId);
  if (!question) throw notFound('QUESTION_NOT_FOUND', `No question has the id ${questionId}.`);
  return question;
}

function normalizeChoices(choices) {
  return choices.map(({ text, isCorrect }) => ({ text: text.trim(), isCorrect }));
}

async function list(questionSetId, filters, user) {
  await questionSetService.get(questionSetId, user);
  return questionRepository.findAndCountAllBySet(questionSetId, filters);
}

async function create(questionSetId, data, user) {
  await questionSetService.authorizeEdit(questionSetId, user);
  const choices = normalizeChoices(data.choices);

  return sequelize.transaction(async (transaction) => {
    const lastPosition = await questionRepository.maxPosition(questionSetId, transaction);
    return questionRepository.create({
      questionSetId,
      text: data.text,
      type: 'multiple-choice',
      choices,
      correctIndex: choices.findIndex((choice) => choice.isCorrect),
      timeLimit: data.timeLimit || 20,
      position: (lastPosition || 0) + 1,
    }, transaction);
  });
}

async function update(questionSetId, questionId, changes, user) {
  const question = await findQuestionOrFail(questionId);
  if (question.questionSetId !== questionSetId) {
    throw notFound('QUESTION_NOT_FOUND', `No question has the id ${questionId} in this set.`);
  }
  await questionSetService.authorizeEdit(questionSetId, user);

  const updateData = { ...changes };
  if (updateData.choices) {
    updateData.choices = normalizeChoices(updateData.choices);
    updateData.correctIndex = updateData.choices.findIndex((choice) => choice.isCorrect);
  }
  return questionRepository.update(question, updateData);
}

async function remove(questionSetId, questionId, user) {
  const question = await findQuestionOrFail(questionId);
  if (question.questionSetId !== questionSetId) {
    throw notFound('QUESTION_NOT_FOUND', `No question has the id ${questionId} in this set.`);
  }
  await questionSetService.authorizeEdit(questionSetId, user);
  await questionRepository.remove(question);
}

module.exports = { create, list, remove, update };
