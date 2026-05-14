import axiosInstance from './axios';

export const usersApi = {
  search: (query) => axiosInstance.get(`/users/search?q=${query}`),
};
