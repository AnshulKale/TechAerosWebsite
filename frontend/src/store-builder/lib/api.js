import api from '@/lib/api';

export async function fetchDraft(storeId) {
  const { data } = await api.get(`/stores/${storeId}/page/draft`);
  return data;
}

export async function saveDraft(storeId, pageDraftJson) {
  const { data } = await api.patch(`/stores/${storeId}/page/draft`, { pageDraftJson });
  return data;
}

export async function publishPage(storeId) {
  const { data } = await api.post(`/stores/${storeId}/page/publish`);
  return data;
}

export async function resetPage(storeId) {
  const { data } = await api.delete(`/stores/${storeId}/page`);
  return data;
}
