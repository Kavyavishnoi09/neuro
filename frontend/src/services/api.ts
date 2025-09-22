import axios from 'axios'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      try {
        const refreshToken = localStorage.getItem('refreshToken')
        if (refreshToken) {
          const response = await axios.post(`${API_URL}/auth/refresh-token`, {
            refreshToken
          })

          if (response.data.success) {
            const { token, refreshToken: newRefreshToken } = response.data.data
            localStorage.setItem('token', token)
            localStorage.setItem('refreshToken', newRefreshToken)
            
            originalRequest.headers.Authorization = `Bearer ${token}`
            return api(originalRequest)
          }
        }
      } catch (refreshError) {
        localStorage.removeItem('token')
        localStorage.removeItem('refreshToken')
        window.location.href = '/login'
      }
    }

    return Promise.reject(error)
  }
)

// API endpoints
export const authAPI = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  register: (name: string, email: string, password: string) =>
    api.post('/auth/register', { name, email, password }),
  googleLogin: (googleData: any) =>
    api.post('/auth/google-login', googleData),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data: any) => api.put('/auth/profile', data),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.put('/auth/change-password', { currentPassword, newPassword }),
  logout: () => api.post('/auth/logout'),
}

export const ideasAPI = {
  getIdeas: (params?: any) => api.get('/ideas', { params }),
  getIdeaById: (id: string) => api.get(`/ideas/${id}`),
  createIdea: (data: any) => api.post('/ideas', data),
  updateIdea: (id: string, data: any) => api.put(`/ideas/${id}`, data),
  deleteIdea: (id: string) => api.delete(`/ideas/${id}`),
  addComment: (id: string, text: string) =>
    api.post(`/ideas/${id}/comments`, { text }),
  toggleLike: (id: string) => api.post(`/ideas/${id}/like`),
  joinTeam: (id: string, role: string) =>
    api.post(`/ideas/${id}/join-team`, { role }),
  getUserIdeas: (userId: string, params?: any) =>
    api.get(`/ideas/user/${userId}`, { params }),
}

export const fundingAPI = {
  createFunding: (data: any) => api.post('/funding', data),
  confirmPayment: (data: any) => api.post('/funding/confirm-payment', data),
  getFundingHistory: (params?: any) => api.get('/funding/history', { params }),
  getIdeaFundings: (ideaId: string, params?: any) =>
    api.get(`/funding/idea/${ideaId}`, { params }),
  releaseMilestone: (fundingId: string, milestoneId: string, evidence: any) =>
    api.post(`/funding/${fundingId}/milestone/${milestoneId}/release`, { evidence }),
  requestRefund: (fundingId: string, reason: string) =>
    api.post(`/funding/${fundingId}/refund`, { reason }),
  getStats: () => api.get('/funding/stats'),
}

export const patentAPI = {
  requestPatent: (data: any) => api.post('/patent/request', data),
  getPatent: (id: string) => api.get(`/patent/${id}`),
  getUserPatents: (params?: any) => api.get('/patent/user', { params }),
  payFees: (data: any) => api.post('/patent/pay-fees', data),
  confirmPayment: (data: any) => api.post('/patent/confirm-payment', data),
}

export const kycAPI = {
  startKYC: (data: any) => api.post('/kyc/start', data),
  uploadDocument: (data: any) => api.post('/kyc/upload-document', data),
  verifyAadhaar: (data: any) => api.post('/kyc/verify-aadhaar', data),
  verifyPAN: (data: any) => api.post('/kyc/verify-pan', data),
  getStatus: () => api.get('/kyc/status'),
}

export const promotionAPI = {
  createPromotion: (data: any) => api.post('/promote', data),
  confirmPayment: (data: any) => api.post('/promote/confirm-payment', data),
  getPromotion: (id: string) => api.get(`/promote/${id}`),
  getUserPromotions: (params?: any) => api.get('/promote/user', { params }),
  pausePromotion: (id: string) => api.put(`/promote/${id}/pause`),
  resumePromotion: (id: string) => api.put(`/promote/${id}/resume`),
  getAnalytics: (id: string, params?: any) =>
    api.get(`/promote/${id}/analytics`, { params }),
  getActivePromotions: (params?: any) => api.get('/promote/active', { params }),
  getStats: () => api.get('/promote/stats'),
}

export const govAPI = {
  getDashboard: () => api.get('/gov/dashboard'),
  getVettedIdeas: (params?: any) => api.get('/gov/ideas/vetted', { params }),
  verifyIdea: (ideaId: string, data: any) =>
    api.put(`/gov/ideas/${ideaId}/verify`, data),
  getFundingAnalytics: (params?: any) =>
    api.get('/gov/analytics/funding', { params }),
  getPatentAnalytics: (params?: any) =>
    api.get('/gov/analytics/patents', { params }),
  getUserAnalytics: (params?: any) =>
    api.get('/gov/analytics/users', { params }),
  getAuditLogs: (params?: any) => api.get('/gov/audit-logs', { params }),
  requestPilot: (data: any) => api.post('/gov/pilot-request', data),
  getComplianceReport: (params?: any) =>
    api.get('/gov/compliance-report', { params }),
}
