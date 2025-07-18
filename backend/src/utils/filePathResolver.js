export const buildR2Key = (userId, category, originalName) => {
  const safeCategory = category?.replace(/[^a-zA-Z0-9_-]/g, '') || 'uncategorized';
  const timestamp = Date.now();
  return `${userId}/${safeCategory}/${timestamp}_${originalName}`;
};
