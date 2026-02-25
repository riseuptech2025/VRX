const { describe, it } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'x'.repeat(32);
}
if (!process.env.MONGODB_URI) {
  process.env.MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/vrx_test';
}

const app = require('../api/index.js');

describe('API health', () => {
  it('GET /api/health returns 200 and success true', async () => {
    const res = await request(app).get('/api/health');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.ok(res.body.message);
  });
});
