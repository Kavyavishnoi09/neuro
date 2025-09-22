'use client'

import { useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { fundingAPI } from '@/services/api'
import { X, DollarSign, CreditCard, Smartphone, Wallet } from 'lucide-react'
import toast from 'react-hot-toast'

interface Idea {
  id: string
  title: string
  funding: {
    targetAmount?: number
    totalRaised: number
    currency: string
    equityOffered?: number
  }
}

interface FundingModalProps {
  idea: Idea
  onClose: () => void
  onSuccess: () => void
}

export function FundingModal({ idea, onClose, onSuccess }: FundingModalProps) {
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState(1)
  const [formData, setFormData] = useState({
    amount: '',
    equityPercentage: '',
    paymentMethod: 'stripe' as 'stripe' | 'razorpay' | 'wallet',
    milestones: [] as Array<{
      title: string
      description: string
      amount: number
      dueDate: string
    }>
  })

  const paymentMethods = [
    {
      id: 'stripe',
      name: 'Credit/Debit Card',
      icon: CreditCard,
      description: 'Visa, Mastercard, American Express'
    },
    {
      id: 'razorpay',
      name: 'UPI & Net Banking',
      icon: Smartphone,
      description: 'UPI, Net Banking, Wallets'
    },
    {
      id: 'wallet',
      name: 'Neuroo Wallet',
      icon: Wallet,
      description: `Balance: ₹${user?.wallet?.balance || 0}`
    }
  ]

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const addMilestone = () => {
    setFormData(prev => ({
      ...prev,
      milestones: [
        ...prev.milestones,
        {
          title: '',
          description: '',
          amount: 0,
          dueDate: ''
        }
      ]
    }))
  }

  const updateMilestone = (index: number, field: string, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      milestones: prev.milestones.map((milestone, i) =>
        i === index ? { ...milestone, [field]: value } : milestone
      )
    }))
  }

  const removeMilestone = (index: number) => {
    setFormData(prev => ({
      ...prev,
      milestones: prev.milestones.filter((_, i) => i !== index)
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!user) {
      toast.error('Please log in to fund ideas')
      return
    }

    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      toast.error('Please enter a valid funding amount')
      return
    }

    setLoading(true)

    try {
      const response = await fundingAPI.createFunding({
        ideaId: idea.id,
        amount: parseFloat(formData.amount),
        equityPercentage: formData.equityPercentage ? parseFloat(formData.equityPercentage) : undefined,
        paymentMethod: formData.paymentMethod,
        milestones: formData.milestones.filter(m => m.title && m.description)
      })
      
      if (response.data.success) {
        toast.success('Funding request created successfully!')
        onSuccess()
      }
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to create funding request'
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  const nextStep = () => {
    if (step === 1 && formData.amount) {
      setStep(2)
    } else if (step === 2) {
      setStep(3)
    }
  }

  const prevStep = () => {
    if (step > 1) {
      setStep(step - 1)
    }
  }

  const fundingAmount = parseFloat(formData.amount) || 0
  const platformFee = fundingAmount * 0.05 // 5% platform fee
  const totalAmount = fundingAmount + platformFee

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Fund This Idea</h2>
            <p className="text-gray-600">Step {step} of 3</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {/* Step 1: Funding Amount */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">How much would you like to invest?</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Investment Amount (INR) *
                    </label>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                      <input
                        type="number"
                        name="amount"
                        value={formData.amount}
                        onChange={handleInputChange}
                        required
                        min="100"
                        className="input pl-10"
                        placeholder="10000"
                      />
                    </div>
                  </div>

                  {idea.funding.equityOffered && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Equity Percentage (Optional)
                      </label>
                      <input
                        type="number"
                        name="equityPercentage"
                        value={formData.equityPercentage}
                        onChange={handleInputChange}
                        min="0"
                        max={idea.funding.equityOffered}
                        className="input"
                        placeholder="5"
                      />
                      <p className="text-sm text-gray-500 mt-1">
                        Maximum available: {idea.funding.equityOffered}%
                      </p>
                    </div>
                  )}

                  <div className="bg-gray-50 rounded-lg p-4">
                    <h4 className="font-medium text-gray-900 mb-2">Funding Summary</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Investment Amount</span>
                        <span>₹{fundingAmount.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Platform Fee (5%)</span>
                        <span>₹{platformFee.toLocaleString()}</span>
                      </div>
                      <div className="border-t border-gray-200 pt-2">
                        <div className="flex justify-between font-medium">
                          <span>Total Amount</span>
                          <span>₹{totalAmount.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Milestones */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Set Milestones (Optional)</h3>
                <p className="text-gray-600 mb-6">
                  Define milestones for the release of your investment. This helps ensure the project progresses as expected.
                </p>

                <div className="space-y-4">
                  {formData.milestones.map((milestone, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="font-medium text-gray-900">Milestone {index + 1}</h4>
                        <button
                          type="button"
                          onClick={() => removeMilestone(index)}
                          className="text-red-600 hover:text-red-700 text-sm"
                        >
                          Remove
                        </button>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Title
                          </label>
                          <input
                            type="text"
                            value={milestone.title}
                            onChange={(e) => updateMilestone(index, 'title', e.target.value)}
                            className="input"
                            placeholder="e.g., MVP Development"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Amount (INR)
                          </label>
                          <input
                            type="number"
                            value={milestone.amount}
                            onChange={(e) => updateMilestone(index, 'amount', parseFloat(e.target.value) || 0)}
                            className="input"
                            placeholder="5000"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Description
                          </label>
                          <textarea
                            value={milestone.description}
                            onChange={(e) => updateMilestone(index, 'description', e.target.value)}
                            className="textarea"
                            rows={2}
                            placeholder="Describe what needs to be completed for this milestone"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Due Date
                          </label>
                          <input
                            type="date"
                            value={milestone.dueDate}
                            onChange={(e) => updateMilestone(index, 'dueDate', e.target.value)}
                            className="input"
                          />
                        </div>
                      </div>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={addMilestone}
                    className="w-full btn btn-outline border-dashed border-2 border-gray-300 hover:border-primary-500"
                  >
                    + Add Milestone
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Payment Method */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Choose Payment Method</h3>
                
                <div className="space-y-3">
                  {paymentMethods.map((method) => (
                    <label
                      key={method.id}
                      className={`flex items-center p-4 border rounded-lg cursor-pointer transition-colors ${
                        formData.paymentMethod === method.id
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={method.id}
                        checked={formData.paymentMethod === method.id}
                        onChange={handleInputChange}
                        className="sr-only"
                      />
                      <method.icon className="w-6 h-6 text-gray-600 mr-3" />
                      <div className="flex-1">
                        <div className="font-medium text-gray-900">{method.name}</div>
                        <div className="text-sm text-gray-600">{method.description}</div>
                      </div>
                      {formData.paymentMethod === method.id && (
                        <div className="w-5 h-5 bg-primary-600 rounded-full flex items-center justify-center">
                          <div className="w-2 h-2 bg-white rounded-full"></div>
                        </div>
                      )}
                    </label>
                  ))}
                </div>

                <div className="bg-gray-50 rounded-lg p-4 mt-6">
                  <h4 className="font-medium text-gray-900 mb-2">Payment Summary</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Investment Amount</span>
                      <span>₹{fundingAmount.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Platform Fee (5%)</span>
                      <span>₹{platformFee.toLocaleString()}</span>
                    </div>
                    <div className="border-t border-gray-200 pt-2">
                      <div className="flex justify-between font-medium">
                        <span>Total Amount</span>
                        <span>₹{totalAmount.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex justify-between mt-8 pt-6 border-t border-gray-200">
            <div>
              {step > 1 && (
                <button
                  type="button"
                  onClick={prevStep}
                  className="btn btn-outline"
                >
                  Previous
                </button>
              )}
            </div>

            <div className="flex space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="btn btn-ghost"
              >
                Cancel
              </button>
              
              {step < 3 ? (
                <button
                  type="button"
                  onClick={nextStep}
                  className="btn btn-primary"
                  disabled={step === 1 && !formData.amount}
                >
                  Next
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={loading}
                  className="btn btn-primary"
                >
                  {loading ? 'Processing...' : 'Complete Investment'}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
