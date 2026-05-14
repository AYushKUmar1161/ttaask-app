import axiosInstance from './axios';

export const subtasksApi = {
  getSubtasks: (taskId) => axiosInstance.get(`/tasks/${taskId}/subtasks`),
  createSubtask: (taskId, title) => axiosInstance.post(`/tasks/${taskId}/subtasks`, { title }),
  updateSubtask: (taskId, subtaskId, updates) => axiosInstance.patch(`/tasks/${taskId}/subtasks/${subtaskId}`, updates),
  deleteSubtask: (taskId, subtaskId) => axiosInstance.delete(`/tasks/${taskId}/subtasks/${subtaskId}`),
};
