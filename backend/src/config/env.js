const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

module.exports = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  sqliteDbPath:
    process.env.SQLITE_DB_PATH ||
    path.resolve(__dirname, '../../data/localji.db'),
  jwtAccessSecret:
    process.env.JWT_ACCESS_SECRET || 'localji_dev_access_secret_change_in_prod_32',
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET || 'localji_dev_refresh_secret_change_in_prod_32',
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '2h',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  qrHmacSecret:
    process.env.QR_HMAC_SECRET || 'localji_dev_qr_hmac_secret_change_in_prod_32',
};
