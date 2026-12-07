const fs = require('fs');
const path = require('path');
const Sequelize = require('sequelize');
const process = require('process');
const basename = path.basename(__filename);
const env = process.env.NODE_ENV || 'development';
const config = require(__dirname + '/../config/config.json')[env];
const db = {};

let sequelize;
if (config.use_env_variable) {
  sequelize = new Sequelize(process.env[config.use_env_variable], { ...config, logging: console.log });
} else {
  sequelize = new Sequelize(config.database, config.username, config.password, { ...config, logging: console.log });
}

// Подключаем модели автоматически или вручную
db.User = require('./user')(sequelize, Sequelize.DataTypes);
db.Episode = require('./episode')(sequelize, Sequelize.DataTypes);
db.Subscription = require('./subscription')(sequelize, Sequelize.DataTypes);
db.Podcast = require('./podcast')(sequelize, Sequelize.DataTypes);
db.Message = require('./Message')(sequelize, Sequelize.DataTypes);
db.Comment = require('./comment')(sequelize, Sequelize.DataTypes);
db.CommentLike = require('./CommentLike')(sequelize, Sequelize.DataTypes);
db.Watchlist = require('./watchlist')(sequelize, Sequelize.DataTypes);
Object.keys(db).forEach((modelName) => {
  if (db[modelName].associate) {
    db[modelName].associate(db);
  }
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;