import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SetupError, findAdb, findJdk, parseProperties } from '../environment.mjs';

test('parses properties, skipping comments and unescaping Windows paths', () => {
  const properties = parseProperties(
    ['# generated', 'sdk.dir=C\\:\\\\Users\\\\me\\\\Sdk', '', 'api.baseUrl=https://example.com/dev'].join('\r\n'),
  );
  assert.equal(properties['sdk.dir'], 'C:\\Users\\me\\Sdk');
  assert.equal(properties['api.baseUrl'], 'https://example.com/dev');
});

test('findJdk prefers JAVA_HOME when it holds a java executable', () => {
  const exists = (path) => path.includes('chosen-jdk');
  assert.equal(findJdk({ JAVA_HOME: '/chosen-jdk' }, exists), '/chosen-jdk');
});

test('findJdk falls back to the next candidate when JAVA_HOME is wrong', () => {
  const exists = (path) => path.includes('Android Studio');
  const jdk = findJdk({ JAVA_HOME: '/missing' }, exists);
  assert.ok(jdk.includes('Android Studio'));
});

test('findJdk names the places it looked in when nothing is found', () => {
  assert.throws(
    () => findJdk({ JAVA_HOME: '/missing' }, () => false),
    (error) => error instanceof SetupError && error.message.includes('/missing'),
  );
});

test('findAdb uses the sdk.dir of local.properties first', () => {
  const exists = (path) => path.includes('my-sdk');
  const adb = findAdb({ 'sdk.dir': '/my-sdk' }, {}, exists);
  assert.ok(adb.startsWith('/my-sdk') || adb.startsWith('\\my-sdk'));
});

test('findAdb explains what to set when the SDK is not found', () => {
  assert.throws(() => findAdb({}, {}, () => false), SetupError);
});
