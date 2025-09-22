'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/services/api'
import toast from 'react-hot-toast'

interface User {
  id: string
  name: string
  email: string
  role: string
  kycStatus: string
  profilePicture?: string
}

interface AuthContextType {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  googleLogin: (googleData: any) => Promise<void>
  logout: () => void
  updateProfile: (data: Partial<User>) => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    try {
      const token = localStorage.getItem('token')
      if (!token) {
        setLoading(false)
        return
      }

      const response = await api.get('/auth/profile')
      if (response.data.success) {
        setUser(response.data.data.user)
      }
    } catch (error) {
      localStorage.removeItem('token')
      localStorage.removeItem('refreshToken')
    } finally {
      setLoading(false)
    }
  }

  const login = async (email: string, password: string) => {
    try {
      const response = await api.post('/auth/login', { email, password })
      
      if (response.data.success) {
        const { user, token, refreshToken } = response.data.data
        
        localStorage.setItem('token', token)
        localStorage.setItem('refreshToken', refreshToken)
        
        setUser(user)
        toast.success('Login successful!')
        router.push('/')
      }
    } catch (error: any) {
      const message = error.response?.data?.message || 'Login failed'
      toast.error(message)
      throw error
    }
  }

  const register = async (name: string, email: string, password: string) => {
    try {
      const response = await api.post('/auth/register', { name, email, password })
      
      if (response.data.success) {
        const { user, token, refreshToken } = response.data.data
        
        localStorage.setItem('token', token)
        localStorage.setItem('refreshToken', refreshToken)
        
        setUser(user)
        toast.success('Registration successful!')
        router.push('/')
      }
    } catch (error: any) {
      const message = error.response?.data?.message || 'Registration failed'
      toast.error(message)
      throw error
    }
  }

  const googleLogin = async (googleData: any) => {
    try {
      const response = await api.post('/auth/google-login', googleData)
      
      if (response.data.success) {
        const { user, token, refreshToken } = response.data.data
        
        localStorage.setItem('token', token)
        localStorage.setItem('refreshToken', refreshToken)
        
        setUser(user)
        toast.success('Google login successful!')
        router.push('/')
      }
    } catch (error: any) {
      const message = error.response?.data?.message || 'Google login failed'
      toast.error(message)
      throw error
    }
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('refreshToken')
    setUser(null)
    router.push('/')
    toast.success('Logged out successfully')
  }

  const updateProfile = async (data: Partial<User>) => {
    try {
      const response = await api.put('/auth/profile', data)
      
      if (response.data.success) {
        setUser(response.data.data.user)
        toast.success('Profile updated successfully!')
      }
    } catch (error: any) {
      const message = error.response?.data?.message || 'Profile update failed'
      toast.error(message)
      throw error
    }
  }

  const value = {
    user,
    loading,
    login,
    register,
    googleLogin,
    logout,
    updateProfile,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
