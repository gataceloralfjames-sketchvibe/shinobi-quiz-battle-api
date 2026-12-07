'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Question', 'choices', {
      type: Sequelize.JSONB,
      allowNull: false,
      defaultValue: [],
    });
    await queryInterface.addColumn('Question', 'position', {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });
    await queryInterface.sequelize.query(`
      WITH question_positions AS (
        SELECT "questionId",
          ROW_NUMBER() OVER (
            PARTITION BY "questionSetId"
            ORDER BY "questionId"
          ) AS position
        FROM "Question"
      )
      UPDATE "Question" AS question
      SET "position" = question_positions.position
      FROM question_positions
      WHERE question."questionId" = question_positions."questionId";
    `);
    await queryInterface.addColumn('QuestionSet', 'coverUrl', {
      type: Sequelize.STRING(255),
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('QuestionSet', 'coverUrl');
    await queryInterface.removeColumn('Question', 'position');
    await queryInterface.removeColumn('Question', 'choices');
  },
};
