module.exports = (sequelize, DataTypes) => {
  const CommentLike = sequelize.define(
    "CommentLike",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      commentId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
    },
    {
      tableName: "CommentLikes",
      indexes: [
        {
          unique: true,
          fields: ["commentId", "userId"],
        },
      ],
    }
  );

  CommentLike.associate = (models) => {
    CommentLike.belongsTo(models.Comment, { foreignKey: "commentId" });
    CommentLike.belongsTo(models.User, { foreignKey: "userId" });
    models.Comment.hasMany(CommentLike, {
      foreignKey: "commentId",
      as: "likes",
      onDelete: "CASCADE",
    });
    models.User.hasMany(CommentLike, {
      foreignKey: "userId",
      onDelete: "CASCADE",
    });
  };

  return CommentLike;
};