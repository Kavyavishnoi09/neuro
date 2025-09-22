'use client'

import { useState, useEffect } from 'react'
import { Eye, Clock, User, Star } from 'lucide-react'
import { ideasAPI } from '@/services/api'
import { IdeaCard } from './IdeaCard'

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
    likes: number
  }
  createdAt: string
  video: {
    thumbnail: string
  }
  verification: {
    isVerified: boolean
  }
  promotion: {
    isPromoted: boolean
    promotionType: string
  }
}

export function VideoFeed() {
  const [ideas, setIdeas] = useState<Idea[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)

  useEffect(() => {
    fetchIdeas()
  }, [])

  const fetchIdeas = async (pageNum = 1) => {
    try {
      setLoading(true)
      const response = await ideasAPI.getIdeas({ 
        page: pageNum,
        limit: 12,
        sortBy: 'createdAt',
        sortOrder: 'desc'
      })
      
      if (response.data.success) {
        const newIdeas = response.data.data.ideas
        if (pageNum === 1) {
          setIdeas(newIdeas)
        } else {
          setIdeas(prev => [...prev, ...newIdeas])
        }
        setHasMore(response.data.data.pagination.hasNext)
      }
    } catch (error) {
      console.error('Failed to fetch ideas:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadMore = () => {
    if (!loading && hasMore) {
      const nextPage = page + 1
      setPage(nextPage)
      fetchIdeas(nextPage)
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

  if (loading && ideas.length === 0) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(6)].map((_, index) => (
          <div key={index} className="card p-4 animate-pulse">
            <div className="h-48 bg-gray-200 rounded-lg mb-4"></div>
            <div className="h-4 bg-gray-200 rounded mb-2"></div>
            <div className="h-3 bg-gray-200 rounded w-2/3"></div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {ideas.map((idea) => (
          <IdeaCard key={idea.id} idea={idea} />
        ))}
      </div>

      {/* Load More Button */}
      {hasMore && (
        <div className="mt-8 text-center">
          <button
            onClick={loadMore}
            disabled={loading}
            className="btn btn-outline btn-lg px-8"
          >
            {loading ? 'Loading...' : 'Load More'}
          </button>
        </div>
      )}
    </div>
  )
}
