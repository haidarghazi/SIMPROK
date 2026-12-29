// Perakitan dependensi modul Brief, Proyek, Tugas, Diskusi, Aset, dan Revisi.
const { createBriefService } = require('./services/briefService');
const { createProjectService } = require('./services/projectService');
const { createTaskService } = require('./services/taskService');
const { createDiscussionService } = require('./services/discussionService');
const { createAssetService } = require('./services/assetService');
const { createRevisionService } = require('./services/revisionService');
const { createProjectModuleRoutes } = require('./routes/projectModuleRoutes');

function createProjectModule(deps = {}) {
  const briefRepository = deps.briefRepository || require('./repositories/briefRepository');
  const projectRepository = deps.projectRepository || require('./repositories/projectRepository');
  const taskRepository = deps.taskRepository || require('./repositories/taskRepository');
  const discussionRepository = deps.discussionRepository || require('./repositories/discussionRepository');
  const assetRepository = deps.assetRepository || require('./repositories/assetRepository');
  const revisionRepository = deps.revisionRepository || require('./repositories/revisionRepository');
  const notifications = deps.notificationRepository || require('./repositories/notificationRepository');
  const fileStorage = deps.fileStorage || require('./services/fileStorage');

  return createProjectModuleRoutes({
    briefs: createBriefService({ briefRepository, projectRepository }),
    projects: createProjectService({ projectRepository, briefRepository, fileStorage, notificationRepository: notifications }),
    tasks: createTaskService({ taskRepository }),
    discussions: createDiscussionService({ discussionRepository }),
    assets: createAssetService({ assetRepository, fileStorage }),
    revisions: createRevisionService({ revisionRepository }),
    notifications,
  });
}

module.exports = { createProjectModule };
