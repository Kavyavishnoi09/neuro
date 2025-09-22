'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { ideasAPI, fundingAPI } from '@/services/api'
import { 
  ArrowLeft, 
  Play, 
  Heart, 
  Share2, 
  MessageCircle, 
  UserPlus, 
  DollarSign,
  Shield,
  CheckCircle,
  Eye,
  Clock,
  Tag,
  MapPin
} from 'lucide-react'
import { FundingModal } from '@/components/FundingModal'
import toast from 'react-hot-toast'

interface Idea {
  id: string
  title: string
  description: string
  uploader: {
    id: string
    name: string
    profilePicture?: string
    kycStatus: string
  }
  video: {
    url: string
    thumbnail?: string
    duration?: number
  }
  transcript?: {
    text: string
    language: string
    confidence: number
  }
  aiAnalysis?: {
    tags: string[]
    category: string
    summary: string
    noveltyScore: number
    marketPotential: number
    technicalFeasibility: number
  }
  engagement: {
    views: number
    likes: number
    shares: number
    comments: number
    fundingRequests: number
  }
  funding: {
    totalRaised: number
    targetAmount?: number
    currency: string
    equityOffered?: number
    milestones: any[]
  }
  patent: {
    status: string
    noveltyReport?: {
      score: number
      priorArt: any[]
      recommendations: string
    }
  }
  verification: {
    isVerified: boolean
    verifiedBy?: string
    verifiedAt?: string
  }
  promotion: {
    isPromoted: boolean
    promotionType: string
  }
  tags: string[]
  category?: string
  location?: {
    country?: string
    state?: string
    city?: string
  }
  team: any[]
  comments: any[]
  createdAt: string
}

export default function IdeaDetailPage() {
  const params = useParams()
  const { user } = useAuth()
  const [idea, setIdea] = useState<Idea | null>(null)
  const [loading, setLoading] = useState(true)
  const [showFundingModal, setShowFundingModal] = useState(false)
  const [isLiked, setIsLiked] = useState(false)
  const [newComment, setNewComment] = useState('')

  useEffect(() => {
    if (params.id) {
      fetchIdea()
    }
  }, [params.id])

  const fetchIdea = async () => {
    try {
      setLoading(true)
      const response = await ideasAPI.getIdeaById(params.id as string)
      
      if (response.data.success) {
        setIdea(response.data.data.idea)
      }
    } catch (error) {
      console.error('Failed to fetch idea:', error)
      toast.error('Failed to load idea details')
    } finally {
      setLoading(false)
    }
  }

  const handleLike = async () => {
    if (!user) {
      toast.error('Please log in to like ideas')
      return
    }

    try {
      await ideasAPI.toggleLike(idea!.id)
      setIsLiked(!isLiked)
      setIdea(prev => prev ? {
        ...prev,
        engagement: {
          ...prev.engagement,
          likes: prev.engagement.likes + (isLiked ? -1 : 1)
        }
      } : null)
    } catch (error) {
      toast.error('Failed to like idea')
    }
  }

  const handleJoinTeam = async () => {
    if (!user) {
      toast.error('Please log in to join teams')
      return
    }

    try {
      await ideasAPI.joinTeam(idea!.id, 'Collaborator')
      toast.success('Team join request sent!')
    } catch (error) {
      toast.error('Failed to join team')
    }
  }

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!user) {
      toast.error('Please log in to comment')
      return
    }

    if (!newComment.trim()) return

    try {
      await ideasAPI.addComment(idea!.id, newComment)
      setNewComment('')
      fetchIdea() // Refresh to get updated comments
      toast.success('Comment added!')
    } catch (error) {
      toast.error('Failed to add comment')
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
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (!idea) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Idea not found</h1>
          <p className="text-gray-600">The idea you're looking for doesn't exist or has been removed.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => window.history.back()}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <h1 className="text-2xl font-bold text-gray-900">{idea.title}</h1>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Video Section */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="aspect-video bg-black relative">
                {idea.video.thumbnail ? (
                  <img
                    src={idea.video.thumbnail}
                    alt={idea.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Play className="w-16 h-16 text-white" />
                  </div>
                )}
                <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                  <button className="w-16 h-16 bg-white/90 rounded-full flex items-center justify-center hover:bg-white transition-colors">
                    <Play className="w-6 h-6 text-gray-900 ml-1" />
                  </button>
                </div>
              </div>
            </div>

            {/* Description */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">About this idea</h2>
              <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                {idea.description}
              </p>
            </div>

            {/* AI Analysis */}
            {idea.aiAnalysis && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">AI Analysis</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">{idea.aiAnalysis.noveltyScore}%</div>
                    <div className="text-sm text-blue-600">Novelty Score</div>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <div className="text-2xl font-bold text-green-600">{idea.aiAnalysis.marketPotential}%</div>
                    <div className="text-sm text-green-600">Market Potential</div>
                  </div>
                  <div className="text-center p-4 bg-purple-50 rounded-lg">
                    <div className="text-2xl font-bold text-purple-600">{idea.aiAnalysis.technicalFeasibility}%</div>
                    <div className="text-sm text-purple-600">Technical Feasibility</div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <h3 className="font-medium text-gray-900 mb-2">Summary</h3>
                    <p className="text-gray-700">{idea.aiAnalysis.summary}</p>
                  </div>
                  
                  <div>
                    <h3 className="font-medium text-gray-900 mb-2">Tags</h3>
                    <div className="flex flex-wrap gap-2">
                      {idea.aiAnalysis.tags.map((tag, index) => (
                        <span
                          key={index}
                          className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Transcript */}
            {idea.transcript && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Video Transcript</h2>
                <p className="text-gray-700 leading-relaxed">{idea.transcript.text}</p>
              </div>
            )}

            {/* Comments */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Comments ({idea.comments.length})</h2>
              
              {/* Add Comment */}
              {user && (
                <form onSubmit={handleAddComment} className="mb-6">
                  <div className="flex space-x-3">
                    <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center">
                      <span className="text-white text-sm font-medium">
                        {user.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1">
                      <textarea
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        placeholder="Add a comment..."
                        rows={3}
                        className="textarea w-full"
                      />
                      <div className="flex justify-end mt-2">
                        <button
                          type="submit"
                          disabled={!newComment.trim()}
                          className="btn btn-primary btn-sm"
                        >
                          Post Comment
                        </button>
                      </div>
                    </div>
                  </div>
                </form>
              )}

              {/* Comments List */}
              <div className="space-y-4">
                {idea.comments.map((comment, index) => (
                  <div key={index} className="flex space-x-3">
                    <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                      <span className="text-gray-600 text-sm font-medium">
                        {comment.user.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="font-medium text-gray-900">{comment.user.name}</span>
                        <span className="text-sm text-gray-500">{formatTimeAgo(comment.createdAt)}</span>
                      </div>
                      <p className="text-gray-700">{comment.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Uploader Info */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-12 h-12 bg-primary-600 rounded-full flex items-center justify-center">
                  <span className="text-white font-medium">
                    {idea.uploader.name.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{idea.uploader.name}</h3>
                  <div className="flex items-center space-x-2">
                    {idea.uploader.kycStatus === 'verified' && (
                      <div className="flex items-center space-x-1 text-green-600">
                        <CheckCircle className="w-4 h-4" />
                        <span className="text-sm">Verified</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              
              <button
                onClick={handleJoinTeam}
                className="w-full btn btn-outline"
              >
                <UserPlus className="w-4 h-4 mr-2" />
                Join Team
              </button>
            </div>

            {/* Stats */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="font-semibold text-gray-900 mb-4">Engagement</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Eye className="w-4 h-4 text-gray-500" />
                    <span className="text-gray-700">Views</span>
                  </div>
                  <span className="font-medium">{formatViews(idea.engagement.views)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Heart className="w-4 h-4 text-gray-500" />
                    <span className="text-gray-700">Likes</span>
                  </div>
                  <span className="font-medium">{idea.engagement.likes}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <MessageCircle className="w-4 h-4 text-gray-500" />
                    <span className="text-gray-700">Comments</span>
                  </div>
                  <span className="font-medium">{idea.engagement.comments}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <DollarSign className="w-4 h-4 text-gray-500" />
                    <span className="text-gray-700">Funding Requests</span>
                  </div>
                  <span className="font-medium">{idea.engagement.fundingRequests}</span>
                </div>
              </div>
            </div>

            {/* Funding Info */}
            {idea.funding.targetAmount && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Funding Progress</h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm text-gray-600 mb-1">
                      <span>Raised</span>
                      <span>₹{idea.funding.totalRaised.toLocaleString()}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-primary-600 h-2 rounded-full"
                        style={{
                          width: `${Math.min(100, (idea.funding.totalRaised / idea.funding.targetAmount) * 100)}%`
                        }}
                      ></div>
                    </div>
                    <div className="text-sm text-gray-600 mt-1">
                      of ₹{idea.funding.targetAmount.toLocaleString()} target
                    </div>
                  </div>
                  
                  {idea.funding.equityOffered && (
                    <div className="text-sm text-gray-600">
                      <span className="font-medium">Equity Offered:</span> {idea.funding.equityOffered}%
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="space-y-3">
              <button
                onClick={() => setShowFundingModal(true)}
                className="w-full btn btn-primary btn-lg"
              >
                <DollarSign className="w-5 h-5 mr-2" />
                Fund This Idea
              </button>
              
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={handleLike}
                  className={`btn ${isLiked ? 'btn-secondary' : 'btn-outline'}`}
                >
                  <Heart className={`w-4 h-4 mr-2 ${isLiked ? 'fill-current' : ''}`} />
                  Like
                </button>
                <button className="btn btn-outline">
                  <Share2 className="w-4 h-4 mr-2" />
                  Share
                </button>
              </div>
            </div>

            {/* Tags */}
            {idea.tags.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-900 mb-3">Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {idea.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Location */}
            {idea.location && (idea.location.country || idea.location.state || idea.location.city) && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-900 mb-3">Location</h3>
                <div className="flex items-center space-x-2 text-gray-600">
                  <MapPin className="w-4 h-4" />
                  <span>
                    {[idea.location.city, idea.location.state, idea.location.country]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Funding Modal */}
      {showFundingModal && (
        <FundingModal
          idea={idea}
          onClose={() => setShowFundingModal(false)}
          onSuccess={() => {
            setShowFundingModal(false)
            fetchIdea()
          }}
        />
      )}
    </div>
  )
}
