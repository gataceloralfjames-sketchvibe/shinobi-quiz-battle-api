const { matchedData } = require('express-validator');
const questionService = require('../services/question.service');
const { envelope } = require('../utils/paginate');

function toJson(question) {
  return {
    id: question.questionId,
    text: question.text,
    type: question.type,
    choices: question.choices,
    correctIndex: question.correctIndex,
    timeLimit: question.timeLimit,
    position: question.position,
  };
}

async function list(req, res) {
  const { id, ...filters } = matchedData(req);
  const result = await questionService.list(id, filters, req.user);
  res.status(200).json(envelope(result.rows.map(toJson), result.count, filters));
}

async function create(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const data = matchedData(req, { locations: ['body'] });
  const question = await questionService.create(id, data, req.user);
  res.status(201).json({ question: toJson(question) });
}

async function update(req, res) {
  const { id, questionId } = matchedData(req, { locations: ['params'] });
  const changes = matchedData(req, { locations: ['body'] });
  const question = await questionService.update(id, questionId, changes, req.user);
  res.status(200).json({ question: toJson(question) });
}

async function remove(req, res) {
  const { id, questionId } = matchedData(req, { locations: ['params'] });
  await questionService.remove(id, questionId, req.user);
  res.status(204).end();
}

module.exports = { create, list, remove, toJson, update };
