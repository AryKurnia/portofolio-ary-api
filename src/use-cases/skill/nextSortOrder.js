// Skill baru ditaruh paling akhir secara global.
const nextSortOrder = async (skillRepository) => {
  const skills = await skillRepository.findAll();
  return Math.max(0, ...skills.map((skill) => skill.sortOrder)) + 1;
};

module.exports = nextSortOrder;
