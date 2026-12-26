// Menyelaraskan image_ids (galeri terurut) dan image_id (cover, indeks 0).
const resolveProjectImages = ({ imageMediaId, imageMediaIds, existingIds = [] }) => {
  if (imageMediaIds !== undefined) {
    return {
      imageMediaIds,
      imageMediaId: imageMediaIds[0] ?? null,
      imageField: 'image_ids',
    };
  }
  if (imageMediaId !== undefined) {
    if (imageMediaId === null) {
      return { imageMediaIds: [], imageMediaId: null, imageField: 'image_id' };
    }
    return {
      imageMediaIds: [imageMediaId, ...existingIds.filter((id) => id !== imageMediaId)],
      imageMediaId,
      imageField: 'image_id',
    };
  }
  return {
    imageMediaIds: existingIds,
    imageMediaId: existingIds[0] ?? null,
    imageField: 'image_id',
  };
};

module.exports = resolveProjectImages;
