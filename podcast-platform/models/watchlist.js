// models/watchlist.js
module.exports = (sequelize, DataTypes) => {
  const Watchlist = sequelize.define(
    "Watchlist",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      episodeId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
    },
    {
      tableName: "Watchlist",
      indexes: [
        {
          unique: true,
          fields: ["userId", "episodeId"],
        },
      ],
    }
  );

  Watchlist.associate = (models) => {
    Watchlist.belongsTo(models.User, { foreignKey: "userId" });
    Watchlist.belongsTo(models.Episode, { foreignKey: "episodeId" });
    models.User.hasMany(Watchlist, { foreignKey: "userId", onDelete: "CASCADE" });
    models.Episode.hasMany(Watchlist, { foreignKey: "episodeId", onDelete: "CASCADE" });
  };

  return Watchlist;
};