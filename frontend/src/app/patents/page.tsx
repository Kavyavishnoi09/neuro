'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { patentAPI } from '@/services/api'
import { 
  FileText, 
  Plus, 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  DollarSign,
  Calendar,
  User
} from 'lucide-react'
import { CreatePatentModal } from '@/components/CreatePatentModal'
import toast from 'react-hot-toast'

interface Patent {
  id: string
  idea: {
    id: string
    title: string
    description: string
    video: {
      thumbnail: string
    }
  }
  title: string
  description: string
  claims: string[]
  status: string
  noveltyReport?: {
    score: number
    priorArt: any[]
    recommendations: string
  }
  attorney?: {
    name: string
    email: string
    firm: string
  }
  filingDetails?: {
    applicationNumber: string
    filingDate: string
    status: string
  }
  fees: {
    total: number
    paid: number
    pending: number
    currency: string
  }
  timeline: Array<{
    event: string
    description: string
    date: string
    status: string
  }>
  createdAt: string
}

export default function PatentsPage() {
  const { user } = useAuth()
  const [patents, setPatents] = useState<Patent[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    fetchPatents()
  }, [filter])

  const fetchPatents = async () => {
    try {
      setLoading(true)
      const params = filter === 'all' ? {} : { status: filter }
      const response = await patentAPI.getUserPatents(params)
      
      if (response.data.success) {
        setPatents(response.data.data.patents)
      }
    } catch (error) {
      console.error('Failed to fetch patents:', error)
      toast.error('Failed to load patents')
    } finally {
      setLoading(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'granted':
        return <CheckCircle className="w-5 h-5 text-green-600" />
      case 'rejected':
        return <XCircle className="w-5 h-5 text-red-600" />
      case 'filed':
      case 'examination':
        return <Clock className="w-5 h-5 text-blue-600" />
      default:
        return <AlertCircle className="w-5 h-5 text-yellow-600" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'granted':
        return 'text-green-600 bg-green-50'
      case 'rejected':
        return 'text-red-600 bg-red-50'
      case 'filed':
      case 'examination':
        return 'text-blue-600 bg-blue-50'
      default:
        return 'text-yellow-600 bg-yellow-50'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'draft':
        return 'Draft'
      case 'novelty_check':
        return 'Novelty Check'
      case 'attorney_review':
        return 'Attorney Review'
      case 'filing':
        return 'Filing'
      case 'filed':
        return 'Filed'
      case 'examination':
        return 'Under Examination'
      case 'granted':
        return 'Granted'
      case 'rejected':
        return 'Rejected'
      case 'abandoned':
        return 'Abandoned'
      default:
        return status
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const filters = [
    { value: 'all', label: 'All Patents' },
    { value: 'draft', label: 'Draft' },
    { value: 'novelty_check', label: 'Novelty Check' },
    { value: 'attorney_review', label: 'Attorney Review' },
    { value: 'filing', label: 'Filing' },
    { value: 'filed', label: 'Filed' },
    { value: 'examination', label: 'Under Examination' },
    { value: 'granted', label: 'Granted' },
    { value: 'rejected', label: 'Rejected' }
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Patent Management</h1>
              <p className="mt-2 text-gray-600">Manage your patent applications and track their progress</p>
            </div>
            <button
              onClick={() => setShowCreateModal(true)}
              className="btn btn-primary btn-lg flex items-center space-x-2"
            >
              <Plus className="w-5 h-5" />
              <span>File New Patent</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
          <div className="flex flex-wrap gap-2">
            {filters.map((filterOption) => (
              <button
                key={filterOption.value}
                onClick={() => setFilter(filterOption.value)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  filter === filterOption.value
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {filterOption.label}
              </button>
            ))}
          </div>
        </div>

        {/* Patents List */}
        {loading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, index) => (
              <div key={index} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-1/3 mb-4"></div>
                <div className="h-3 bg-gray-200 rounded w-2/3 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        ) : patents.length > 0 ? (
          <div className="space-y-4">
            {patents.map((patent) => (
              <div key={patent.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">{patent.title}</h3>
                      <div className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(patent.status)}`}>
                        {getStatusText(patent.status)}
                      </div>
                    </div>
                    
                    <p className="text-gray-600 mb-4 line-clamp-2">{patent.description}</p>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                      <div className="flex items-center space-x-2 text-sm text-gray-600">
                        <Calendar className="w-4 h-4" />
                        <span>Created: {formatDate(patent.createdAt)}</span>
                      </div>
                      
                      {patent.filingDetails?.filingDate && (
                        <div className="flex items-center space-x-2 text-sm text-gray-600">
                          <FileText className="w-4 h-4" />
                          <span>Filed: {formatDate(patent.filingDetails.filingDate)}</span>
                        </div>
                      )}
                      
                      <div className="flex items-center space-x-2 text-sm text-gray-600">
                        <DollarSign className="w-4 h-4" />
                        <span>Fees: {formatCurrency(patent.fees.total)}</span>
                      </div>
                    </div>

                    {/* Novelty Report */}
                    {patent.noveltyReport && (
                      <div className="bg-blue-50 rounded-lg p-4 mb-4">
                        <div className="flex items-center space-x-2 mb-2">
                          <AlertCircle className="w-5 h-5 text-blue-600" />
                          <h4 className="font-medium text-blue-900">Novelty Analysis</h4>
                        </div>
                        <div className="flex items-center space-x-4">
                          <div className="text-center">
                            <div className="text-2xl font-bold text-blue-600">{patent.noveltyReport.score}%</div>
                            <div className="text-xs text-blue-600">Novelty Score</div>
                          </div>
                          <div className="flex-1">
                            <p className="text-sm text-blue-700">{patent.noveltyReport.recommendations}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Attorney Info */}
                    {patent.attorney && (
                      <div className="bg-gray-50 rounded-lg p-4 mb-4">
                        <div className="flex items-center space-x-2 mb-2">
                          <User className="w-5 h-5 text-gray-600" />
                          <h4 className="font-medium text-gray-900">Assigned Attorney</h4>
                        </div>
                        <div className="text-sm text-gray-600">
                          <div className="font-medium">{patent.attorney.name}</div>
                          <div>{patent.attorney.firm}</div>
                          <div>{patent.attorney.email}</div>
                        </div>
                      </div>
                    )}

                    {/* Timeline */}
                    {patent.timeline.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="font-medium text-gray-900">Recent Updates</h4>
                        <div className="space-y-1">
                          {patent.timeline.slice(0, 3).map((event, index) => (
                            <div key={index} className="flex items-center space-x-2 text-sm text-gray-600">
                              {getStatusIcon(event.status)}
                              <span>{event.event}</span>
                              <span className="text-gray-400">•</span>
                              <span>{formatDate(event.date)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="ml-6 flex flex-col space-y-2">
                    <button className="btn btn-outline btn-sm">
                      View Details
                    </button>
                    {patent.status === 'draft' && (
                      <button className="btn btn-primary btn-sm">
                        Continue Filing
                      </button>
                    )}
                    {patent.fees.pending > 0 && (
                      <button className="btn btn-secondary btn-sm">
                        Pay Fees
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <FileText className="w-12 h-12 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No patents found</h3>
            <p className="text-gray-600 mb-6">
              {filter === 'all' 
                ? "You haven't filed any patents yet. Start by filing your first patent application."
                : `No patents found with status "${getStatusText(filter)}".`
              }
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="btn btn-primary btn-lg"
            >
              File New Patent
            </button>
          </div>
        )}
      </div>

      {/* Create Patent Modal */}
      {showCreateModal && (
        <CreatePatentModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false)
            fetchPatents()
          }}
        />
      )}
    </div>
  )
}
