const crypto = require('crypto');

function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

function generateOpaqueQrToken() {
  return `lj_${crypto.randomBytes(24).toString('hex')}`;
}

function generateCouponCode(campaignId) {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `LJ-${campaignId}-${rand}`;
}

module.exports = {
  sha256,
  generateOpaqueQrToken,
  generateCouponCode,
};
