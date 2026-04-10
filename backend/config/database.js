const mariadb = require('mariadb');

const pool = mariadb.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'covoit',
  password: process.env.DB_PASSWORD || 'covoit123',
  database: process.env.DB_NAME || 'covoitapp',
  connectionLimit: 10,
});

module.exports = pool;
