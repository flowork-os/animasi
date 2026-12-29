import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACCESS_PASSWORD,
  ACCESS_USERNAME,
  validateAccessCredentials,
} from './accessGate.ts';

test('validateAccessCredentials accepts exact credentials and trims/ignores username case', () => {
  assert.equal(validateAccessCredentials(ACCESS_USERNAME, ACCESS_PASSWORD).ok, true);
  assert.equal(validateAccessCredentials('  AwenKaudico  ', ACCESS_PASSWORD).ok, true);
});

test('validateAccessCredentials rejects empty or mismatched inputs with friendly error', () => {
  const emptyUser = validateAccessCredentials('', ACCESS_PASSWORD);
  assert.equal(emptyUser.ok, false);
  assert.ok(emptyUser.error);

  const emptyPass = validateAccessCredentials(ACCESS_USERNAME, '');
  assert.equal(emptyPass.ok, false);
  assert.ok(emptyPass.error);

  const wrongUser = validateAccessCredentials('guest', ACCESS_PASSWORD);
  assert.equal(wrongUser.ok, false);
  assert.ok(wrongUser.error);

  const wrongPass = validateAccessCredentials(ACCESS_USERNAME, 'salah123');
  assert.equal(wrongPass.ok, false);
  assert.ok(wrongPass.error);

  const wrongCasePass = validateAccessCredentials(ACCESS_USERNAME, 'BEBASMERDEKA');
  assert.equal(wrongCasePass.ok, false);
});
