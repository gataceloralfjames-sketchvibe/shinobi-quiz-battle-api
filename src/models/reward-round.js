module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'RewardRound',
    {
      rewardRoundId: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      playerId: { type: DataTypes.INTEGER, allowNull: false },
      answerId: { type: DataTypes.INTEGER },
      duration: { type: DataTypes.INTEGER, allowNull: false },
      chakraEarned: { type: DataTypes.INTEGER, allowNull: false },
      startedAt: { type: DataTypes.DATE },
      claimedAt: { type: DataTypes.DATE },
    },
    { tableName: 'RewardRound', timestamps: false }
  );