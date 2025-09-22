'use client'

import { useState } from 'react'
import { Eye, Clock, User, Star, CheckCircle } from 'lucide-react'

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

interface IdeaCardProps {
  idea: Idea
}

export function IdeaCard({ idea }: IdeaCardProps) {
  const [isHovered, setIsHovered] = useState(false)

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

  const getPromotionBadgeColor = (type: string) => {
    switch (type) {
      case 'featured':
        return 'bg-yellow-500 text-white'
      case 'boosted':
        return 'bg-purple-500 text-white'
      case 'sponsored':
        return 'bg-blue-500 text-white'
      default:
        return 'bg-gray-500 text-white'
    }
  }

  return (
    <div
      className="card p-4 hover:shadow-lg transition-all duration-300 cursor-pointer group"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Video Thumbnail */}
      <div className="relative mb-4 rounded-lg overflow-hidden">
        <div className="aspect-video bg-gray-200 flex items-center justify-center">
          {idea.video.thumbnail ? (
            <img
              src={idea.video.thumbnail}
              alt={idea.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-16 h-16 bg-gray-300 rounded-full flex items-center justify-center">
              <User className="w-8 h-8 text-gray-500" />
            </div>
          )}
        </div>

        {/* Promotion Badge */}
        {idea.promotion.isPromoted && (
          <div className={`absolute top-2 left-2 px-2 py-1 rounded-full text-xs font-medium ${getPromotionBadgeColor(idea.promotion.promotionType)}`}>
            {idea.promotion.promotionType === 'featured' ? 'Featured' : 
             idea.promotion.promotionType === 'boosted' ? 'Promoted' : 'Sponsored'}
          </div>
        )}

        {/* Verified Badge */}
        {idea.verification.isVerified && (
          <div className="absolute top-2 right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
            <CheckCircle className="w-4 h-4 text-white" />
          </div>
        )}

        {/* Play Button Overlay */}
        <div className={`absolute inset-0 bg-black/20 flex items-center justify-center transition-opacity duration-300 ${
          isHovered ? 'opacity-100' : 'opacity-0'
        }`}>
          <div className="w-12 h-12 bg-white/90 rounded-full flex items-center justify-center">
            <div className="w-0 h-0 border-l-[8px] border-l-primary-600 border-t-[6px] border-t-transparent border-b-[6px] border-b-transparent ml-1"></div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="space-y-3">
        {/* Title */}
        <h3 className="font-semibold text-gray-900 line-clamp-2 group-hover:text-primary-600 transition-colors">
          {idea.title}
        </h3>

        {/* Tags */}
        <div className="flex flex-wrap gap-1">
          {idea.tags.slice(0, 3).map((tag, index) => (
            <span
              key={index}
              className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full"
            >
              {tag}
            </span>
          ))}
        </div>

        {/* Meta Info */}
        <div className="flex items-center justify-between text-sm text-gray-500">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-1">
              <Eye className="w-4 h-4" />
              <span>{formatViews(idea.engagement.views)}</span>
            </div>
            <div className="flex items-center space-x-1">
              <Clock className="w-4 h-4" />
              <span>{formatTimeAgo(idea.createdAt)}</span>
            </div>
          </div>
        </div>

        {/* Uploader */}
        <div className="flex items-center space-x-2">
          <div className="w-6 h-6 bg-gray-200 rounded-full flex items-center justify-center">
            <User className="w-3 h-3 text-gray-500" />
          </div>
          <span className="text-sm text-gray-600">{idea.uploader.name}</span>
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-2 pt-2">
          <button className="flex-1 btn btn-primary btn-sm">
            Join Team
          </button>
          <button className="flex-1 btn btn-outline btn-sm">
            Fund
          </button>
        </div>
      </div>
    </div>
  )
}
