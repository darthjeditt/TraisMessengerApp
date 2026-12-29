import axios from 'axios';
import { io } from 'socket.io-client';

const SERVER = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const api = axios.create({ baseURL: `${SERVER}/api` });

export const getToken = () => localStorage.getItem('token');
export const logout = () => localStorage.removeItem('token');

// Send the login token with every request.
api.interceptors.request.use((config) => {
    const token = getToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// Return just the data, and turn failures into errors with a readable message.
api.interceptors.response.use(
    (response) => response.data,
    (error) => {
        const problem = new Error(
            error.response?.data?.message || "Can't reach the server."
        );
        problem.status = error.response?.status;
        return Promise.reject(problem);
    }
);

const saveToken = ({ token }) => localStorage.setItem('token', token);

export const login = (data) => api.post('/users/login', data).then(saveToken);
export const signup = ({ username, email, password }) =>
    api.post('/users/signup', { username, email, password }).then(saveToken);

export const getCurrentUser = () => api.get('/users/me');
export const fetchUsers = () => api.get('/users');
export const fetchChatHistory = (userId) => api.get(`/chat/history/${userId}`);
export const sendMessage = (content, receiver) =>
    api.post('/chat/messages', { content, receiver });

/** Opens the live connection used for new messages and online status. */
export const connectLive = () => io(SERVER, { auth: { token: getToken() } });
