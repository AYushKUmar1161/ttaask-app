import axiosInstance from './axios';

export const commentsApi = {
  getCommentsAndActivity: (taskId) => axiosInstance.get(`/tasks/${taskId}/comments`),
  addComment: (taskId, content) => axiosInstance.post(`/tasks/${taskId}/comments`, { content }),
};
