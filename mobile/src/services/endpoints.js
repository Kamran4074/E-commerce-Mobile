// One function per backend endpoint. Each returns the JSON body.
import api from './api';

// Auth
export const registerUser = (body) => api.post('/register', body);
export const loginUser = (body) => api.post('/login', body);
export const logoutUser = (refreshToken) => api.post('/logout', { refreshToken });
export const getMe = () => api.get('/me');
// (POST /refresh is called automatically by services/api.js when an access token expires)
export const forgotPassword = (email) => api.post('/forgot-password', { email });
export const resetPassword = (token, password) => api.post('/reset-password', { token, password });

// Products
export const getProducts = (params = {}) => api.get('/products', { params });
export const getCategories = () => api.get('/products/categories');
export const getProduct = (id) => api.get(`/products/${id}`);

// Cart
export const getCart = () => api.get('/cart');
export const addCartItem = (productId, quantity = 1) => api.post('/cart', { productId, quantity });
export const updateCartItem = (productId, quantity) => api.put(`/cart/${productId}`, { quantity });
export const removeCartItem = (productId) => api.delete(`/cart/${productId}`);

// Orders
export const placeOrder = (body) => api.post('/order', body);
export const getOrders = () => api.get('/orders');

// Wishlist
export const getWishlist = () => api.get('/wishlist');
export const addToWishlist = (productId) => api.post(`/wishlist/${productId}`);
export const removeFromWishlist = (productId) => api.delete(`/wishlist/${productId}`);

// Reviews
export const getReviews = (productId) => api.get(`/products/${productId}/reviews`);
export const saveReview = (productId, rating, comment) => api.post(`/products/${productId}/reviews`, { rating, comment });
export const deleteReview = (productId) => api.delete(`/products/${productId}/reviews`);

// Admin
export const getAdminStats = () => api.get('/admin/stats');
export const getAdminOrders = (status) => api.get('/admin/orders', { params: status ? { status } : {} });
export const updateOrderStatus = (orderId, status) => api.put(`/admin/orders/${orderId}/status`, { status });
export const createProduct = (body) => api.post('/admin/products', body);
export const updateProduct = (id, body) => api.put(`/admin/products/${id}`, body);
export const deleteProduct = (id) => api.delete(`/admin/products/${id}`);
