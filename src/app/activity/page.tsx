import ActivityFeed from '@/components/ActivityFeed'
import { Activity } from 'lucide-react'

export default function ActivityPage() {
  return (
    <div className="min-h-screen p-4 lg:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white flex items-center">
          <Activity className="w-6 h-6 text-emerald-400 mr-2" />
          <span className="bg-gradient-to-r from-emerald-400 to-lime-400 bg-clip-text text-transparent">
            Activity Feed
          </span>
        </h1>
        <p className="text-sm text-slate-500 mt-1">See what the community is completing</p>
      </div>

      <ActivityFeed />
    </div>
  )
}
