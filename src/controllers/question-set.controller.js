const { matchedData } = require('express-validator');
const questionSetService = require('../services/question-set.service');
const questionController = require('./question.controller');
const { envelope } = require('../utils/paginate');

// What a client is allowed to see of a question set.
function toJson(questionSet) {
  const result = {
    id: questionSet.questionSetId,
    title: questionSet.title,
    subject: questionSet.subject,
    hostId: questionSet.hostId,
    coverUrl: questionSet.coverUrl,
  };
  if (Array.isArray(questionSet.questions)) {
    result.questions = questionSet.questions.map(questionController.toJson);
  }
  return result;
}

async function list(req, res) {
  const filters = matchedData(req, { locations: ['query'] });
  const result = await questionSetService.list(req.user, filters);
  res.status(200).json(envelope(result.rows.map(toJson), result.count, filters));
}

async function get(req, res) {
  const { id, include } = matchedData(req);
  const questionSet = await questionSetService.get(id, req.user, {
    includeQuestions: include === 'questions',
  });
  res.status(200).json(toJson(questionSet));
}

async function create(req, res) {
  const data = matchedData(req, { locations: ['body'] });
  const questionSet = await questionSetService.create(data, req.user);
  res.status(201).json(toJson(questionSet));
}

async function update(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const changes = matchedData(req, { locations: ['body'] });
  const questionSet = await questionSetService.update(id, changes, req.user);
  res.status(200).json(toJson(questionSet));
}

async function remove(req, res) {
  const { id } = matchedData(req);
  await questionSetService.remove(id, req.user);
  res.status(204).end();
}

async function authorizeCover(req, res, next) {
  const { id } = matchedData(req, { locations: ['params'] });
  await questionSetService.authorizeEdit(id, req.user);
  next();
}

async function uploadCover(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const coverUrl = `/uploads/covers/${req.file.filename}`;
  const questionSet = await questionSetService.uploadCover(id, req.user, coverUrl);
  res.status(200).json({ questionSet: toJson(questionSet) });
}

module.exports = { authorizeCover, create, get, list, remove, update, uploadCover };