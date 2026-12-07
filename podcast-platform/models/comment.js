module.exports = (sequelize, DataTypes) => {
  const Comment = sequelize.define(
    'Comment',
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      podcastId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      text: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
    },
    {
      tableName: 'Comments',
      timestamps: true,
    }
  );

  Comment.associate = (models) => {
    Comment.belongsTo(models.Podcast, { foreignKey: 'podcastId' });
    Comment.belongsTo(models.User, { foreignKey: 'userId' });
  };

  return Comment;
};