'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { ideasAPI } from '@/services/api'
import { IdeaCard } from '@/components/IdeaCard'
import { CreateIdeaModal } from '@/components/CreateIdeaModal'
import { Search, Filter, Plus } from 'lucide-react'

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

export default function IdeasPage() {
  const { user } = useAuth()
  const [ideas, setIdeas] = useState<Idea[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    sortBy: 'createdAt',
    sortOrder: 'desc' as 'asc' | 'desc'
  })
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    hasNext: false,
    hasPrev: false
  })

  useEffect(() => {
    fetchIdeas()
  }, [filters, pagination.currentPage])

  const fetchIdeas = async () => {
    try {
      setLoading(true)
      const response = await ideasAPI.getIdeas({
        page: pagination.currentPage,
        limit: 12,
        ...filters
      })
      
      if (response.data.success) {
        setIdeas(response.data.data.ideas)
        setPagination(response.data.data.pagination)
      }
    } catch (error) {
      console.error('Failed to fetch ideas:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilters(prev => ({ ...prev, search: e.target.value }))
    setPagination(prev => ({ ...prev, currentPage: 1 }))
  }

  const handleCategoryChange = (category: string) => {
    setFilters(prev => ({ ...prev, category }))
    setPagination(prev => ({ ...prev, currentPage: 1 }))
  }

  const handleSortChange = (sortBy: string) => {
    setFilters(prev => ({ ...prev, sortBy }))
  }

  const loadMore = () => {
    if (pagination.hasNext) {
      setPagination(prev => ({ ...prev, currentPage: prev.currentPage + 1 }))
    }
  }

  const categories = [
    'All', 'Technology', 'Healthcare', 'Finance', 'Education', 'Environment', 'Social'
  ]

  const sortOptions = [
    { value: 'createdAt', label: 'Latest' },
    { value: 'engagement.views', label: 'Most Viewed' },
    { value: 'engagement.likes', label: 'Most Liked' },
    { value: 'funding.totalRaised', label: 'Most Funded' }
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Discover Ideas</h1>
              <p className="mt-2 text-gray-600">Find innovative projects to fund and collaborate on</p>
            </div>
            {user && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="btn btn-primary btn-lg flex items-center space-x-2"
              >
                <Plus className="w-5 h-5" />
                <span>Share Your Idea</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search ideas..."
                value={filters.search}
                onChange={handleSearch}
                className="input pl-10"
              />
            </div>

            {/* Category Filter */}
            <select
              value={filters.category}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="input"
            >
              {categories.map(category => (
                <option key={category} value={category === 'All' ? '' : category.toLowerCase()}>
                  {category}
                </option>
              ))}
            </select>

            {/* Sort */}
            <select
              value={filters.sortBy}
              onChange={(e) => handleSortChange(e.target.value)}
              className="input"
            >
              {sortOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            {/* Sort Order */}
            <select
              value={filters.sortOrder}
              onChange={(e) => setFilters(prev => ({ ...prev, sortOrder: e.target.value as 'asc' | 'desc' }))}
              className="input"
            >
              <option value="desc">Newest First</option>
              <option value="asc">Oldest First</option>
            </select>
          </div>
        </div>

        {/* Ideas Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, index) => (
              <div key={index} className="card p-4 animate-pulse">
                <div className="h-48 bg-gray-200 rounded-lg mb-4"></div>
                <div className="h-4 bg-gray-200 rounded mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-2/3"></div>
              </div>
            ))}
          </div>
        ) : ideas.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {ideas.map((idea) => (
                <IdeaCard key={idea.id} idea={idea} />
              ))}
            </div>

            {/* Load More */}
            {pagination.hasNext && (
              <div className="mt-8 text-center">
                <button
                  onClick={loadMore}
                  className="btn btn-outline btn-lg px-8"
                >
                  Load More Ideas
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-12 h-12 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No ideas found</h3>
            <p className="text-gray-600 mb-6">Try adjusting your search criteria or share the first idea!</p>
            {user && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="btn btn-primary btn-lg"
              >
                Share Your Idea
              </button>
            )}
          </div>
        )}
      </div>

      {/* Create Idea Modal */}
      {showCreateModal && (
        <CreateIdeaModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false)
            fetchIdeas()
          }}
        />
      )}
    </div>
  )
}
