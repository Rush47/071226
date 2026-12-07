import assert from 'node:assert/strict';
import test from 'node:test';
import { isTrustedLocalWebSocketOrigin } from './serverSecurity.ts';

test('accepts WebSocket origins served from localhost', () => {
  assert.equal(isTrustedLocalWebSocketOrigin('http://localhost:3000', 'localhost:3000', 3000), true);
  assert.equal(isTrustedLocalWebSocketOrigin('http://127.0.0.1:3000', '127.0.0.1:3000', 3000), true);
});

test('rejects remote, mismatched, or missing WebSocket origins', () => {
  assert.equal(isTrustedLocalWebSocketOrigin('https://evil.example', 'evil.example', 3000), false);
  assert.equal(isTrustedLocalWebSocketOrigin('http://evil.example', 'localhost:3000', 3000), false);
  assert.equal(isTrustedLocalWebSocketOrigin('', 'localhost:3000', 3000), false);
  assert.equal(isTrustedLocalWebSocketOrigin('http://localhost:3001', 'localhost:3000', 3000), false);
});
