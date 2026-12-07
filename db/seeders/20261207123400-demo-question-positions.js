'use strict';

/** @type {import('sequelize-cli').Seeder} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(`
      WITH question_positions AS (
        SELECT question."questionId",
          ROW_NUMBER() OVER (
            PARTITION BY question."questionSetId"
            ORDER BY question."questionId"
          ) + COALESCE((
            SELECT MAX(existing."position")
            FROM "Question" AS existing
            WHERE existing."questionSetId" = question."questionSetId"
              AND existing."position" > 0
          ), 0) AS position
        FROM "Question" AS question
        WHERE question."position" = 0
      )
      UPDATE "Question" AS question
      SET "position" = question_positions.position
      FROM question_positions
      WHERE question."questionId" = question_positions."questionId";
    `);
  },

  async down(queryInterface) {
    await queryInterface.bulkUpdate('Question', { position: 0 }, { questionSetId: 1 });
  },
};
