const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const jwt = require('jsonwebtoken');
const { createAuthRateLimiter } = require('../backend/middleware/authRateLimit');
const { verifySessionToken, readBearerToken } = require('../backend/utils/sessionToken');

test('Session tokens require a signed HS256 session with expiry and a valid user ID', () => {
    process.env.JWT_SECRET = 'synthetic-test-secret-do-not-use-in-production';
    const id = '0123456789abcdef01234567';
    const sign = (value, options = {}) => jwt.sign(value, process.env.JWT_SECRET, options);
    assert.equal(verifySessionToken(sign({userId: id}, {expiresIn: '1h'})).userId, id);
    assert.throws(() => verifySessionToken(sign({userId: 'invalid'}, {expiresIn: '1h'})));
    assert.throws(() => verifySessionToken(sign({userId: id})));
    assert.throws(() => verifySessionToken(sign({userId: id}, {expiresIn: '1h', algorithm: 'HS384'})));
    assert.throws(() => verifySessionToken(sign({userId: id}, {expiresIn: -1})));
    assert.equal(readBearerToken('Bearer valid-token'), 'valid-token');
    assert.equal(readBearerToken('valid-token'), undefined);
    assert.equal(readBearerToken('Bearer valid-token extra'), undefined);
});

test('Authentication throttling normalizes identifiers, bounds buckets and resets', () => {
    let now = 1000;
    const limiter = createAuthRateLimiter({max: 2, maxPerIp: 3, maxBuckets: 2, windowMs: 1000, now: () => now});
    function attempt(ip, identifier) {
        let code = 200;
        const headers = {};
        const response = {
            set(key,value) { headers[key] = value; return this; },
            status(value) { code = value; return this; },
            json() { return this; }
        };
        limiter({ip, body: {identifier}}, response, () => {});
        return {code, headers};
    }
    assert.equal(attempt('test-ip',' Demo ').code, 200);
    assert.equal(attempt('test-ip','DEMO').code, 200);
    assert.deepEqual(attempt('test-ip','demo'), {code:429, headers:{'Retry-After':'1'}});
    assert.equal(attempt('test-ip','other').code, 200);
    assert.equal(attempt('test-ip','third').code, 429);
    assert.equal(attempt('another-ip','demo').code, 429);
    now += 1000;
    assert.equal(attempt('another-ip','demo').code, 200);
});

test('Retirement worker only deletes its own legacy caches and does not intercept requests', async () => {
    const handlers = {};
    const removed = [];
    let unregistered = false;
    let skipped = false;
    const names = new Set(['cubby-education-v1.0.0','cubby-static-v1.0.0','cubby-dynamic-v1.0.0','unrelated-app']);
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../frontend/assets/js/sw.js'), 'utf8'), {
        self: {
            addEventListener(name, handler) { handlers[name] = handler; },
            async skipWaiting() { skipped = true; },
            registration: { async unregister() { unregistered = true; } }
        },
        caches: { async delete(name) { removed.push(name); return names.delete(name); } }
    });
    let promise;
    const event = { waitUntil(value) { promise = value; } };
    handlers.install(event); await promise;
    handlers.activate(event); await promise;
    assert.ok(skipped && unregistered);
    assert.equal(removed.length, 3);
    assert.deepEqual([...names], ['unrelated-app']);
    assert.equal(handlers.fetch, undefined);
    assert.equal(handlers.sync, undefined);
});
