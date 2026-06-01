const crypto = require('crypto');
const config = require('./config');

function judgeEncryptSignValid(req) {
  const timestamp = req.headers['x-base-request-timestamp'];
  const nonce = req.headers['x-base-request-nonce'];
  const signature = req.headers['x-base-request-signature'];
  const secretKey = config.secretKey;

  if (!timestamp || !nonce || !signature) {
    return true;
  }

  const body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
  const str = timestamp + nonce + secretKey + body;
  const sha1 = crypto.createHash('sha1');
  sha1.update(str, 'utf8');
  const sig = sha1.digest('hex');

  return sig === signature;
}

module.exports = { judgeEncryptSignValid };
