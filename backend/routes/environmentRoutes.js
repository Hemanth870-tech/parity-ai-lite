const express = require('express');
const mongoose = require('mongoose');
const Environment = require('../models/Environment');

const router = express.Router();

function isValidEnvironmentInput(body, partial = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return false;
  }
  if (partial && !Object.hasOwn(body, 'name') && !Object.hasOwn(body, 'envVars')) {
    return false;
  }

  if (!partial || Object.hasOwn(body, 'name')) {
    if (typeof body.name !== 'string' || body.name.trim().length === 0) {
      return false;
    }
  }

  if (Object.hasOwn(body, 'envVars')) {
    if (!Array.isArray(body.envVars) || body.envVars.some(value => typeof value !== 'string')) {
      return false;
    }
  } else if (!partial) {
    return false;
  }

  return true;
}

router.get('/', async (req, res, next) => {
  try {
    res.json(await Environment.find());
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  if (!isValidEnvironmentInput(req.body)) {
    return res.status(400).json({ error: 'name and envVars (an array of strings) are required' });
  }

  try {
    const environment = await Environment.create({
      name: req.body.name.trim(),
      envVars: req.body.envVars,
    });
    return res.status(201).json(environment);
  } catch (error) {
    return next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid environment ID' });
  }

  try {
    const environment = await Environment.findById(req.params.id);
    if (!environment) {
      return res.status(404).json({ error: 'Environment not found' });
    }
    return res.json(environment);
  } catch (error) {
    return next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid environment ID' });
  }
  if (!isValidEnvironmentInput(req.body, true)) {
    return res.status(400).json({ error: 'Provide a non-empty name and/or an envVars array of strings' });
  }

  const updates = {};
  if (Object.hasOwn(req.body, 'name')) {
    updates.name = req.body.name.trim();
  }
  if (Object.hasOwn(req.body, 'envVars')) {
    updates.envVars = req.body.envVars;
  }

  try {
    const environment = await Environment.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true },
    );
    if (!environment) {
      return res.status(404).json({ error: 'Environment not found' });
    }
    return res.json(environment);
  } catch (error) {
    return next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid environment ID' });
  }

  try {
    const environment = await Environment.findByIdAndDelete(req.params.id);
    if (!environment) {
      return res.status(404).json({ error: 'Environment not found' });
    }
    return res.json({ message: 'Environment deleted' });
  } catch (error) {
    return next(error);
  }
});

router.use((error, req, res, next) => {
  console.error(error);
  return res.status(500).json({ error: 'Internal server error' });
});

module.exports = router;
