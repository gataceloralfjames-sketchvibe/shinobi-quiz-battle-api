'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('GameSession', 'current_position', {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
    await queryInterface.addColumn('GameSession', 'question_started_at', {
      type: Sequelize.DATE,
      allowNull: true,
    });
    await queryInterface.addConstraint('Answer', {
      fields: ['playerId', 'questionId'],
      type: 'unique',
      name: 'uq_answer_player_question',
    });

    await queryInterface.addColumn('RewardRound', 'answerId', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: { model: 'Answer', key: 'answerId' },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    });
    await queryInterface.addColumn('RewardRound', 'startedAt', {
      type: Sequelize.DATE,
      allowNull: true,
    });
    await queryInterface.addColumn('RewardRound', 'claimedAt', {
      type: Sequelize.DATE,
      allowNull: true,
    });
    await queryInterface.addConstraint('RewardRound', {
      fields: ['answerId'],
      type: 'unique',
      name: 'uq_reward_round_answer',
    });

    await queryInterface.sequelize.query(`
      CREATE SEQUENCE IF NOT EXISTS "RewardRound_rewardRoundId_seq";
      SELECT setval(
        '"RewardRound_rewardRoundId_seq"',
        COALESCE((SELECT MAX("rewardRoundId") FROM "RewardRound"), 0) + 1,
        false
      );
      ALTER TABLE "RewardRound"
        ALTER COLUMN "rewardRoundId"
        SET DEFAULT nextval('"RewardRound_rewardRoundId_seq"');
      ALTER SEQUENCE "RewardRound_rewardRoundId_seq"
        OWNED BY "RewardRound"."rewardRoundId";

      CREATE SEQUENCE IF NOT EXISTS "RewardObject_rewardId_seq";
      SELECT setval(
        '"RewardObject_rewardId_seq"',
        COALESCE((SELECT MAX("rewardId") FROM "RewardObject"), 0) + 1,
        false
      );
      ALTER TABLE "RewardObject"
        ALTER COLUMN "rewardId"
        SET DEFAULT nextval('"RewardObject_rewardId_seq"');
      ALTER SEQUENCE "RewardObject_rewardId_seq"
        OWNED BY "RewardObject"."rewardId";
    `);
  },

  async down(queryInterface) {
    await queryInterface.removeConstraint('RewardRound', 'uq_reward_round_answer');
    await queryInterface.removeColumn('RewardRound', 'claimedAt');
    await queryInterface.removeColumn('RewardRound', 'startedAt');
    await queryInterface.removeColumn('RewardRound', 'answerId');
    await queryInterface.sequelize.query(`
      ALTER TABLE "RewardRound" ALTER COLUMN "rewardRoundId" DROP DEFAULT;
      DROP SEQUENCE IF EXISTS "RewardRound_rewardRoundId_seq";
      ALTER TABLE "RewardObject" ALTER COLUMN "rewardId" DROP DEFAULT;
      DROP SEQUENCE IF EXISTS "RewardObject_rewardId_seq";
    `);
    await queryInterface.removeConstraint('Answer', 'uq_answer_player_question');
    await queryInterface.removeColumn('GameSession', 'question_started_at');
    await queryInterface.removeColumn('GameSession', 'current_position');
  },
};
