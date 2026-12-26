const assert = require('node:assert/strict');
const http = require('node:http');
const { after, before, test } = require('node:test');
const express = require('express');
const Environment = require('../models/Environment');
const Report = require('../models/Report');
const environmentRoutes = require('../routes/environmentRoutes');
const reportRoutes = require('../routes/reportRoutes');

const sourceId = '64b000000000000000000001';
const targetId = '64b000000000000000000002';
const reportId = '64b000000000000000000003';
const originals = new Map();
let server;
let baseUrl;

function stub(target, method, implementation) {
  const key = `${target.modelName}.${method}`;
  if (!originals.has(key)) {
    originals.set(key, [target, method, target[method]]);
  }
  target[method] = implementation;
}

async function request(path, { method = 'GET', body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return {
    status: response.status,
    body: response.status === 204 ? undefined : await response.json(),
  };
}

before(async () => {
  const app = express();
  app.use(express.json());
  app.use('/environments', environmentRoutes);
  app.use('/reports', reportRoutes);
  server = http.createServer(app);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  for (const [target, method, implementation] of originals.values()) {
    target[method] = implementation;
  }
});

test('environment routes support validated CRUD operations', async () => {
  const savedEnvironment = { _id: sourceId, name: 'development', envVars: ['A=1'] };
  stub(Environment, 'find', async () => [savedEnvironment]);
  stub(Environment, 'create', async values => ({ _id: sourceId, ...values }));
  stub(Environment, 'findById', async id => id === sourceId ? savedEnvironment : null);
  stub(Environment, 'findByIdAndUpdate', async (id, updates) => (
    id === sourceId ? { ...savedEnvironment, ...updates } : null
  ));
  stub(Environment, 'findByIdAndDelete', async id => id === sourceId ? savedEnvironment : null);

  assert.deepEqual(await request('/environments'), { status: 200, body: [savedEnvironment] });
  assert.deepEqual(await request('/environments', {
    method: 'POST',
    body: { name: 'staging', envVars: ['B=2'] },
  }), {
    status: 201,
    body: { _id: sourceId, name: 'staging', envVars: ['B=2'] },
  });
  assert.equal((await request('/environments', {
    method: 'POST',
    body: { name: 'staging', envVars: [1] },
  })).status, 400);
  assert.deepEqual(await request(`/environments/${sourceId}`), { status: 200, body: savedEnvironment });
  assert.equal((await request('/environments/not-an-id')).status, 400);
  assert.equal((await request(`/environments/${reportId}`)).status, 404);
  assert.deepEqual(await request(`/environments/${sourceId}`, {
    method: 'PUT',
    body: { envVars: ['A=2'] },
  }), {
    status: 200,
    body: { ...savedEnvironment, envVars: ['A=2'] },
  });
  assert.equal((await request(`/environments/${sourceId}`, {
    method: 'PUT',
    body: { name: '   ' },
  })).status, 400);
  assert.equal((await request(`/environments/${sourceId}`, {
    method: 'PUT',
    body: {},
  })).status, 400);
  assert.deepEqual(await request(`/environments/${sourceId}`, { method: 'DELETE' }), {
    status: 200,
    body: { message: 'Environment deleted' },
  });
});

test('report routes compare environments, list and delete reports with validation', async () => {
  const sourceEnv = { name: 'source', envVars: ['A=1', 'B=2'] };
  const targetEnv = { name: 'target', envVars: ['B=2', 'C=3'] };
  const savedReport = {
    _id: reportId,
    sourceEnv: 'source',
    targetEnv: 'target',
    missingInTarget: ['A=1'],
    extraInTarget: ['C=3'],
  };
  stub(Environment, 'findById', async id => id === sourceId ? sourceEnv : id === targetId ? targetEnv : null);
  stub(Report, 'create', async values => ({ _id: reportId, ...values }));
  stub(Report, 'find', async () => [savedReport]);
  stub(Report, 'findByIdAndDelete', async id => id === reportId ? savedReport : null);

  assert.deepEqual(await request('/reports/compare', {
    method: 'POST',
    body: { sourceEnvId: sourceId, targetEnvId: targetId },
  }), { status: 201, body: savedReport });
  assert.equal((await request('/reports/compare', {
    method: 'POST',
    body: { sourceEnvId: sourceId, targetEnvId: sourceId },
  })).status, 400);
  assert.equal((await request('/reports/compare', {
    method: 'POST',
    body: { sourceEnvId: sourceId, targetEnvId: reportId },
  })).status, 404);
  assert.deepEqual(await request('/reports'), { status: 200, body: [savedReport] });
  assert.equal((await request('/reports/not-an-id', { method: 'DELETE' })).status, 400);
  assert.deepEqual(await request(`/reports/${reportId}`, { method: 'DELETE' }), {
    status: 200,
    body: { message: 'Report deleted' },
  });
});

test('route errors are returned as server errors', async () => {
  stub(Environment, 'find', async () => {
    throw new Error('database unavailable');
  });

  assert.deepEqual(await request('/environments'), {
    status: 500,
    body: { error: 'Internal server error' },
  });
});
