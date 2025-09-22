'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { kycAPI } from '@/services/api'
import { 
  Shield, 
  CheckCircle, 
  XCircle, 
  Upload, 
  Camera, 
  FileText,
  AlertCircle,
  ArrowRight
} from 'lucide-react'
import toast from 'react-hot-toast'

interface KYCStatus {
  kycStatus: string
  kycDetails: {
    aadhaarVerified: boolean
    panVerified: boolean
    verificationDate?: string
    documents: Array<{
      type: string
      url: string
      verified: boolean
    }>
  }
}

export default function KYCPage() {
  const { user } = useAuth()
  const [kycStatus, setKycStatus] = useState<KYCStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [step, setStep] = useState(1)
  const [formData, setFormData] = useState({
    aadhaarNumber: '',
    panNumber: '',
    otp: ''
  })
  const [documents, setDocuments] = useState<{
    aadhaar?: File
    pan?: File
  }>({})

  useEffect(() => {
    fetchKYCStatus()
  }, [])

  const fetchKYCStatus = async () => {
    try {
      setLoading(true)
      const response = await kycAPI.getStatus()
      
      if (response.data.success) {
        setKycStatus(response.data.data)
        
        // Determine current step based on status
        if (response.data.data.kycStatus === 'pending') {
          if (!response.data.data.kycDetails.aadhaarVerified && !response.data.data.kycDetails.panVerified) {
            setStep(1)
          } else if (response.data.data.kycDetails.aadhaarVerified && !response.data.data.kycDetails.panVerified) {
            setStep(2)
          } else {
            setStep(3)
          }
        } else if (response.data.data.kycStatus === 'verified') {
          setStep(4)
        }
      }
    } catch (error) {
      console.error('Failed to fetch KYC status:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleDocumentUpload = (type: 'aadhaar' | 'pan', file: File) => {
    setDocuments(prev => ({
      ...prev,
      [type]: file
    }))
  }

  const startKYC = async () => {
    if (!formData.aadhaarNumber && !formData.panNumber) {
      toast.error('Please provide at least one document number')
      return
    }

    try {
      const response = await kycAPI.startKYC({
        aadhaarNumber: formData.aadhaarNumber || undefined,
        panNumber: formData.panNumber || undefined
      })
      
      if (response.data.success) {
        toast.success('KYC process started successfully!')
        setStep(2)
        fetchKYCStatus()
      }
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to start KYC process'
      toast.error(message)
    }
  }

  const uploadDocument = async (type: 'aadhaar' | 'pan') => {
    const file = documents[type]
    if (!file) {
      toast.error('Please select a file to upload')
      return
    }

    try {
      const formData = new FormData()
      formData.append('documentType', type)
      formData.append('document', file)

      const response = await kycAPI.uploadDocument(formData)
      
      if (response.data.success) {
        toast.success(`${type.toUpperCase()} document uploaded successfully!`)
        fetchKYCStatus()
      }
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to upload document'
      toast.error(message)
    }
  }

  const verifyAadhaar = async () => {
    if (!formData.aadhaarNumber || !formData.otp) {
      toast.error('Please provide Aadhaar number and OTP')
      return
    }

    try {
      const response = await kycAPI.verifyAadhaar({
        aadhaarNumber: formData.aadhaarNumber,
        otp: formData.otp
      })
      
      if (response.data.success) {
        toast.success('Aadhaar verified successfully!')
        fetchKYCStatus()
      }
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to verify Aadhaar'
      toast.error(message)
    }
  }

  const verifyPAN = async () => {
    if (!formData.panNumber) {
      toast.error('Please provide PAN number')
      return
    }

    try {
      const response = await kycAPI.verifyPAN({
        panNumber: formData.panNumber
      })
      
      if (response.data.success) {
        toast.success('PAN verified successfully!')
        fetchKYCStatus()
      }
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to verify PAN'
      toast.error(message)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'verified':
        return <CheckCircle className="w-6 h-6 text-green-600" />
      case 'rejected':
        return <XCircle className="w-6 h-6 text-red-600" />
      default:
        return <AlertCircle className="w-6 h-6 text-yellow-600" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'verified':
        return 'text-green-600 bg-green-50'
      case 'rejected':
        return 'text-red-600 bg-red-50'
      default:
        return 'text-yellow-600 bg-yellow-50'
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-primary-600" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">KYC Verification</h1>
            <p className="text-gray-600">
              Complete your identity verification to access all platform features
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {[
              { step: 1, title: 'Start KYC', description: 'Provide document numbers' },
              { step: 2, title: 'Upload Documents', description: 'Upload required documents' },
              { step: 3, title: 'Verification', description: 'Verify your identity' },
              { step: 4, title: 'Complete', description: 'KYC verified' }
            ].map((item, index) => (
              <div key={item.step} className="flex items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  step >= item.step
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-200 text-gray-600'
                }`}>
                  {step > item.step ? <CheckCircle className="w-5 h-5" /> : item.step}
                </div>
                <div className="ml-3">
                  <div className="text-sm font-medium text-gray-900">{item.title}</div>
                  <div className="text-xs text-gray-500">{item.description}</div>
                </div>
                {index < 3 && (
                  <ArrowRight className="w-4 h-4 text-gray-400 mx-4" />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Current Status */}
        {kycStatus && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Current Status</h2>
              <div className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(kycStatus.kycStatus)}`}>
                {kycStatus.kycStatus.charAt(0).toUpperCase() + kycStatus.kycStatus.slice(1)}
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center space-x-3">
                {getStatusIcon(kycStatus.kycDetails.aadhaarVerified ? 'verified' : 'pending')}
                <div>
                  <div className="font-medium text-gray-900">Aadhaar Verification</div>
                  <div className="text-sm text-gray-600">
                    {kycStatus.kycDetails.aadhaarVerified ? 'Verified' : 'Pending'}
                  </div>
                </div>
              </div>
              
              <div className="flex items-center space-x-3">
                {getStatusIcon(kycStatus.kycDetails.panVerified ? 'verified' : 'pending')}
                <div>
                  <div className="font-medium text-gray-900">PAN Verification</div>
                  <div className="text-sm text-gray-600">
                    {kycStatus.kycDetails.panVerified ? 'Verified' : 'Pending'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 1: Start KYC */}
        {step === 1 && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Provide Document Numbers</h2>
            
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Aadhaar Number (Optional)
                </label>
                <input
                  type="text"
                  name="aadhaarNumber"
                  value={formData.aadhaarNumber}
                  onChange={handleInputChange}
                  className="input"
                  placeholder="1234 5678 9012"
                  maxLength={12}
                />
                <p className="text-sm text-gray-500 mt-1">
                  12-digit Aadhaar number without spaces
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  PAN Number (Optional)
                </label>
                <input
                  type="text"
                  name="panNumber"
                  value={formData.panNumber}
                  onChange={handleInputChange}
                  className="input"
                  placeholder="ABCDE1234F"
                  maxLength={10}
                />
                <p className="text-sm text-gray-500 mt-1">
                  10-character PAN number in format: ABCDE1234F
                </p>
              </div>

              <div className="bg-blue-50 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
                  <div>
                    <h3 className="font-medium text-blue-900">Privacy Notice</h3>
                    <p className="text-sm text-blue-700 mt-1">
                      Your document information is encrypted and stored securely. We only use it for identity verification purposes.
                    </p>
                  </div>
                </div>
              </div>

              <button
                onClick={startKYC}
                disabled={!formData.aadhaarNumber && !formData.panNumber}
                className="btn btn-primary btn-lg w-full"
              >
                Start KYC Process
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Upload Documents */}
        {step === 2 && (
          <div className="space-y-6">
            {/* Aadhaar Upload */}
            {formData.aadhaarNumber && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Upload Aadhaar Document</h3>
                
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => e.target.files?.[0] && handleDocumentUpload('aadhaar', e.target.files[0])}
                    className="hidden"
                    id="aadhaar-upload"
                  />
                  <label
                    htmlFor="aadhaar-upload"
                    className="cursor-pointer flex flex-col items-center space-y-4"
                  >
                    <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center">
                      <Upload className="w-8 h-8 text-primary-600" />
                    </div>
                    <div>
                      <p className="text-lg font-medium text-gray-900">Upload Aadhaar Card</p>
                      <p className="text-sm text-gray-500">JPG, PNG, or PDF up to 5MB</p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline"
                    >
                      Choose File
                    </button>
                  </label>
                </div>

                {documents.aadhaar && (
                  <div className="mt-4 flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <FileText className="w-5 h-5 text-gray-500" />
                      <span className="text-sm text-gray-700">{documents.aadhaar.name}</span>
                    </div>
                    <button
                      onClick={() => uploadDocument('aadhaar')}
                      className="btn btn-primary btn-sm"
                    >
                      Upload
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* PAN Upload */}
            {formData.panNumber && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Upload PAN Document</h3>
                
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => e.target.files?.[0] && handleDocumentUpload('pan', e.target.files[0])}
                    className="hidden"
                    id="pan-upload"
                  />
                  <label
                    htmlFor="pan-upload"
                    className="cursor-pointer flex flex-col items-center space-y-4"
                  >
                    <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center">
                      <Upload className="w-8 h-8 text-primary-600" />
                    </div>
                    <div>
                      <p className="text-lg font-medium text-gray-900">Upload PAN Card</p>
                      <p className="text-sm text-gray-500">JPG, PNG, or PDF up to 5MB</p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline"
                    >
                      Choose File
                    </button>
                  </label>
                </div>

                {documents.pan && (
                  <div className="mt-4 flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <FileText className="w-5 h-5 text-gray-500" />
                      <span className="text-sm text-gray-700">{documents.pan.name}</span>
                    </div>
                    <button
                      onClick={() => uploadDocument('pan')}
                      className="btn btn-primary btn-sm"
                    >
                      Upload
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="text-center">
              <button
                onClick={() => setStep(3)}
                className="btn btn-primary btn-lg"
              >
                Continue to Verification
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Verification */}
        {step === 3 && (
          <div className="space-y-6">
            {/* Aadhaar Verification */}
            {formData.aadhaarNumber && !kycStatus?.kycDetails.aadhaarVerified && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Verify Aadhaar</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Aadhaar Number
                    </label>
                    <input
                      type="text"
                      value={formData.aadhaarNumber}
                      disabled
                      className="input bg-gray-50"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      OTP (6 digits)
                    </label>
                    <input
                      type="text"
                      name="otp"
                      value={formData.otp}
                      onChange={handleInputChange}
                      className="input"
                      placeholder="123456"
                      maxLength={6}
                    />
                    <p className="text-sm text-gray-500 mt-1">
                      Enter the OTP sent to your registered mobile number
                    </p>
                  </div>

                  <button
                    onClick={verifyAadhaar}
                    disabled={!formData.otp}
                    className="btn btn-primary"
                  >
                    Verify Aadhaar
                  </button>
                </div>
              </div>
            )}

            {/* PAN Verification */}
            {formData.panNumber && !kycStatus?.kycDetails.panVerified && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Verify PAN</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      PAN Number
                    </label>
                    <input
                      type="text"
                      value={formData.panNumber}
                      disabled
                      className="input bg-gray-50"
                    />
                  </div>

                  <button
                    onClick={verifyPAN}
                    className="btn btn-primary"
                  >
                    Verify PAN
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 4: Complete */}
        {step === 4 && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">KYC Verification Complete!</h2>
            <p className="text-gray-600 mb-6">
              Your identity has been successfully verified. You now have access to all platform features.
            </p>
            <div className="space-y-2">
              <div className="flex items-center justify-center space-x-2 text-green-600">
                <CheckCircle className="w-5 h-5" />
                <span>Identity verified</span>
              </div>
              <div className="flex items-center justify-center space-x-2 text-green-600">
                <CheckCircle className="w-5 h-5" />
                <span>Funding enabled</span>
              </div>
              <div className="flex items-center justify-center space-x-2 text-green-600">
                <CheckCircle className="w-5 h-5" />
                <span>Patent filing enabled</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
