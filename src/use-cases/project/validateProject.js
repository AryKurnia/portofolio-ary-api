const ValidationError = require('../../exceptions/ValidationError');

// Aturan entity + semua gambar galeri harus ada di tabel media dan berjenis project_image.
const validateProject = async (project, mediaRepository, { imageField = 'image_id' } = {}) => {
  const errors = project.validate();
  const uniqueIds = [...new Set(project.imageMediaIds)];

  for (const mediaId of uniqueIds) {
    const media = await mediaRepository.findById(mediaId);
    if (!media) {
      errors.push({ field: imageField, message: 'Image was not found. Upload it first.' });
      break;
    }
    if (media.kind !== 'project_image') {
      errors.push({ field: imageField, message: 'Image must be uploaded as a project image.' });
      break;
    }
  }
  if (errors.length) {
    throw new ValidationError('Some fields are invalid.', errors);
  }
};

module.exports = validateProject;
