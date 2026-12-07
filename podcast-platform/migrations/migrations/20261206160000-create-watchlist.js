"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("Watchlist", {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: "Users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      episodeId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: "Episodes",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });

    await queryInterface.addIndex("Watchlist", ["userId", "episodeId"], {
      unique: true,
      name: "watchlist_user_id_episode_id_unique",
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex(
      "Watchlist",
      "watchlist_user_id_episode_id_unique"
    );
    await queryInterface.dropTable("Watchlist");
  },
};