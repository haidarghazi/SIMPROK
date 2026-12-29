const fs = require('fs/promises');
const path = require('path');
const env = require('../config/env');

const resolvePath = (name) => path.resolve(env.uploadDir, path.basename(name));

module.exports = {
  path: resolvePath,
  exists: (name) => fs.access(resolvePath(name)).then(() => true, () => false),
  remove: (name) => fs.rm(resolvePath(name), { force: true }),
};
