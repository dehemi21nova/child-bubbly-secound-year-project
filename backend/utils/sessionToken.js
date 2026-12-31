const jwt = require('jsonwebtoken');

function verifySessionToken(token) {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    if (typeof decoded !== 'object' || decoded === null ||
        typeof decoded.userId !== 'string' || !/^[a-f0-9]{24}$/i.test(decoded.userId) ||
        !Number.isFinite(decoded.exp)) {
        throw new jwt.JsonWebTokenError('Invalid session claims');
    }
    return decoded;
}

function readBearerToken(header) {
    return typeof header === 'string' ? /^Bearer ([^\s]+)$/i.exec(header)?.[1] : undefined;
}

module.exports = { verifySessionToken, readBearerToken };
