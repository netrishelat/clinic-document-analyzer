import api from "./api";

export const fetchUser = async () => {
  try {
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('No token found');
    }

    const response = await api.get('/auth/home');

    if (response.status === 201) {
      return response.data.user;
     
    } else {
      throw new Error('Failed to fetch user');
    }
  } catch (err) {
    console.error('Error fetching user:', err.message);
    throw err;
  }
};