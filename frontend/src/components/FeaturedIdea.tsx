'use client'

import { useState, useEffect } from 'react'
import { CheckCircle, Eye, Clock, User } from 'lucide-react'
import { ideasAPI } from '@/services/api'

interface Idea {
  id: string
  title: string
  description: string
  tags: string[]
  uploader: {
    name: string
    profilePicture?: string
  }
  engagement: {
    views: number
  }
  createdAt: string
  video: {
    thumbnail: string
  }
  verification: {
    isVerified: boolean
  }
}

export function FeaturedIdea() {
  const [featuredIdea, setFeaturedIdea] = useState<Idea | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchFeaturedIdea()
  }, [])

  const fetchFeaturedIdea = async () => {
    try {
      const response = await ideasAPI.getIdeas({ 
        limit: 1, 
        sortBy: 'engagement.views',
        sortOrder: 'desc'
      })
      
      if (response.data.success && response.data.data.ideas.length > 0) {
        setFeaturedIdea(response.data.data.ideas[0])
      }
    } catch (error) {
      console.error('Failed to fetch featured idea:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatViews = (views: number) => {
    if (views >= 1000000) {
      return `${(views / 1000000).toFixed(1)}M`
    } else if (views >= 1000) {
      return `${(views / 1000).toFixed(1)}K`
    }
    return views.toString()
  }

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60))
    
    if (diffInHours < 24) {
      return `${diffInHours} hours ago`
    } else {
      const diffInDays = Math.floor(diffInHours / 24)
      return `${diffInDays} days ago`
    }
  }

  if (loading) {
    return (
      <div className="mb-8">
        <div className="bg-gradient-to-r from-primary-600 to-primary-400 rounded-2xl p-8 h-80 animate-pulse">
          <div className="h-full bg-white/20 rounded-lg"></div>
        </div>
      </div>
    )
  }

  if (!featuredIdea) {
    return null
  }

  return (
    <div className="mb-8">
      <div className="bg-gradient-to-r from-primary-600 to-primary-400 rounded-2xl p-8 text-white relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 bg-black/10"></div>
        
        <div className="relative z-10 flex items-center justify-between">
          {/* Left Content */}
          <div className="flex-1 max-w-2xl">
            {/* Verified Badge */}
            {featuredIdea.verification.isVerified && (
              <div className="inline-flex items-center px-3 py-1 rounded-full bg-green-500 text-white text-sm font-medium mb-4">
                <CheckCircle className="w-4 h-4 mr-1" />
                Verified
              </div>
            )}

            {/* Title */}
            <h1 className="text-3xl font-bold mb-4 leading-tight">
              {featuredIdea.title}
            </h1>

            {/* Tags */}
            <div className="flex flex-wrap gap-2 mb-6">
              {featuredIdea.tags.slice(0, 3).map((tag, index) => (
                <span
                  key={index}
                  className="px-3 py-1 bg-white/20 backdrop-blur-sm rounded-full text-sm font-medium"
                >
                  {tag}
                </span>
              ))}
            </div>

            {/* Meta Info */}
            <div className="flex items-center space-x-6 text-white/80">
              <div className="flex items-center space-x-2">
                <User className="w-4 h-4" />
                <span className="text-sm">{featuredIdea.uploader.name}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Eye className="w-4 h-4" />
                <span className="text-sm">{formatViews(featuredIdea.engagement.views)} views</span>
              </div>
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4" />
                <span className="text-sm">{formatTimeAgo(featuredIdea.createdAt)}</span>
              </div>
            </div>
          </div>

          {/* Right Visual */}
          <div className="hidden lg:block ml-8">
            <div className="w-48 h-48 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center">
              <div className="w-32 h-32 bg-white/30 rounded-full flex items-center justify-center">
                <User className="w-16 h-16 text-white/60" />
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="relative z-10 mt-8 flex flex-wrap gap-4">
          <button className="btn btn-secondary btn-lg px-8">
            Join Team
          </button>
          <button className="btn bg-white text-primary-600 hover:bg-gray-50 btn-lg px-8">
            Fund
          </button>
        </div>
      </div>
    </div>
  )
}
