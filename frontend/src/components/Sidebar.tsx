'use client'

import { useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { 
  Home, 
  Compass, 
  Square, 
  Bell, 
  User,
  LogOut
} from 'lucide-react'

const navigation = [
  { name: 'Home', href: '/', icon: Home, current: true },
  { name: 'Discover', href: '/discover', icon: Compass, current: false },
  { name: 'My Ideas', href: '/my-ideas', icon: Square, current: false },
  { name: 'Notifications', href: '/notifications', icon: Bell, current: false },
]

const recentUsers = [
  { id: '1', name: 'Jane Doe', avatar: '/avatars/jane.jpg' },
  { id: '2', name: 'John Doe', avatar: '/avatars/john.jpg' },
]

export function Sidebar() {
  const { user, logout } = useAuth()
  const [isCollapsed, setIsCollapsed] = useState(false)

  return (
    <div className={`bg-white border-r border-gray-200 transition-all duration-300 ${
      isCollapsed ? 'w-16' : 'w-64'
    }`}>
      <div className="flex flex-col h-full">
        {/* Logo */}
        <div className="flex items-center px-4 py-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center">
              <span className="text-white font-bold text-sm">n</span>
            </div>
            {!isCollapsed && (
              <span className="text-xl font-bold text-gray-900">neuroo</span>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-6 space-y-2">
          {navigation.map((item) => (
            <a
              key={item.name}
              href={item.href}
              className={`flex items-center px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                item.current
                  ? 'bg-primary-50 text-primary-700 border-r-2 border-primary-600'
                  : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <item.icon className="w-5 h-5 mr-3" />
              {!isCollapsed && item.name}
            </a>
          ))}
        </nav>

        {/* Recent Section */}
        {!isCollapsed && (
          <div className="px-4 py-6 border-t border-gray-200">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
              Recent
            </h3>
            <div className="space-y-2">
              {recentUsers.map((person) => (
                <div key={person.id} className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                    <User className="w-4 h-4 text-gray-500" />
                  </div>
                  <span className="text-sm text-gray-700">{person.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* User Section */}
        {user && (
          <div className="px-4 py-4 border-t border-gray-200">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center">
                <span className="text-white text-sm font-medium">
                  {user.name.charAt(0).toUpperCase()}
                </span>
              </div>
              {!isCollapsed && (
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {user.name}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    {user.email}
                  </p>
                </div>
              )}
            </div>
            {!isCollapsed && (
              <button
                onClick={logout}
                className="mt-3 flex items-center text-sm text-gray-500 hover:text-gray-700"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign out
              </button>
            )}
          </div>
        )}

        {/* Collapse Button */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="absolute top-4 -right-3 w-6 h-6 bg-white border border-gray-200 rounded-full flex items-center justify-center shadow-sm hover:shadow-md transition-shadow"
        >
          <span className="text-gray-500 text-xs">
            {isCollapsed ? '→' : '←'}
          </span>
        </button>
      </div>
    </div>
  )
}
