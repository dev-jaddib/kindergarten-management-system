import axiosInstance from './axiosInstance';

export const authApi = {
  login: async (credentials) => {
    const { data } = await axiosInstance.post('/users/login', credentials);
    return data;
  },
  signup: async (payload) => {
    const { data } = await axiosInstance.post('/users/signup', payload);
    return data;
  },
  logout: async () => {
    const { data } = await axiosInstance.post('/users/logout');
    return data;
  },
  getProfile: async () => {
    const { data } = await axiosInstance.get('/users/profile');
    return data;
  },
  getAllUsers: async () => {
    const { data } = await axiosInstance.get('/users/getAll');
    return data;
  },
  updateUser: async (id, payload) => {
    const { data } = await axiosInstance.put(`/users/${id}`, payload);
    return data;
  },
  deleteUser: async (id) => {
    const { data } = await axiosInstance.delete(`/users/${id}`);
    return data;
  },
};

export const classroomsApi = {
  getAll: async () => {
    const { data } = await axiosInstance.get('/classrooms/getAll');
    return data;
  },
  create: async (payload) => {
    const { data } = await axiosInstance.post('/classrooms/create', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await axiosInstance.put(`/classrooms/${id}`, payload);
    return data;
  },
  remove: async (id) => {
    const { data } = await axiosInstance.delete(`/classrooms/${id}`);
    return data;
  },
};

export const childrenApi = {
  getAll: async (page = 1, limit = 10) => {
    const { data } = await axiosInstance.get('/children/getAll', {
      params: { page, limit },
    });
    return data;
  },
  getMyChildren: async () => {
    const { data } = await axiosInstance.get('/children/my-children');
    return data;
  },
  create: async (payload) => {
    const { data } = await axiosInstance.post('/children/create', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await axiosInstance.put(`/children/${id}`, payload);
    return data;
  },
  remove: async (id) => {
    const { data } = await axiosInstance.delete(`/children/${id}`);
    return data;
  },
};

export const attendanceApi = {
  getAll: async () => {
    const { data } = await axiosInstance.get('/attendance/getAll');
    return data;
  },
  getMyAttendance: async () => {
    const { data } = await axiosInstance.get('/attendance/my-attendance');
    return data;
  },
  record: async (payload) => {
    const { data } = await axiosInstance.post('/attendance/record-attendance', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await axiosInstance.put(`/attendance/${id}`, payload);
    return data;
  },
  remove: async (id) => {
    const { data } = await axiosInstance.delete(`/attendance/${id}`);
    return data;
  },
};

export const gradesApi = {
  getAll: async () => {
    const { data } = await axiosInstance.get('/grades/getAll');
    return data;
  },
  getMyGrades: async () => {
    const { data } = await axiosInstance.get('/grades/my-grades');
    return data;
  },
  create: async (payload) => {
    const { data } = await axiosInstance.post('/grades/adding-Grades', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await axiosInstance.put(`/grades/${id}`, payload);
    return data;
  },
  remove: async (id) => {
    const { data } = await axiosInstance.delete(`/grades/${id}`);
    return data;
  },
};
