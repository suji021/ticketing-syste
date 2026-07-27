const path = require('path');
const knex = require('knex');

const dbPath = path.resolve(__dirname, '../database.sqlite');

const db = knex({
  client: 'sqlite3',
  connection: {
    filename: dbPath
  },
  useNullAsDefault: true,
  pool: {
    afterCreate: (conn, cb) => {
      conn.run('PRAGMA foreign_keys = ON;', cb);
    }
  }
});

module.exports = db;
