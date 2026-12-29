function createDashboardService({ dashboardRepository }) {
  async function getDashboard() {
    const [summary, priorities, activities] = await Promise.all([
      dashboardRepository.getSummary(),
      dashboardRepository.findPriorityProjects(5),
      dashboardRepository.findRecentActivities(10),
    ]);

    return {
      summary,
      priorities,
      activities,
    };
  }

  async function getActivities() {
    return dashboardRepository.findRecentActivities(10);
  }

  async function getPriorities() {
    return dashboardRepository.findPriorityProjects(5);
  }

  return {
    getDashboard,
    getActivities,
    getPriorities,
  };
}

module.exports = { createDashboardService };
