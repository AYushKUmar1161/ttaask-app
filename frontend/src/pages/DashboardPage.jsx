import { Link } from 'react-router-dom';
import { format, isPast } from 'date-fns';
import { useAuth } from '../context/AuthContext';
import { useDashboard } from '../hooks/useDashboard';
import { StatusBadge } from '../components/StatusBadge';
import { PriorityBadge } from '../components/PriorityBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';

const STATUS_CONFIG = {
  TODO:        { label: 'To Do',       icon: '○', color: 'text-neutral-300',  bg: 'bg-neutral-900',   ring: 'ring-neutral-800' },
  IN_PROGRESS: { label: 'In Progress', icon: '◑', color: 'text-white',         bg: 'bg-neutral-800',   ring: 'ring-neutral-700' },
  IN_REVIEW:   { label: 'In Review',   icon: '◐', color: 'text-neutral-200',   bg: 'bg-neutral-850',   ring: 'ring-neutral-700' },
  DONE:        { label: 'Done',        icon: '●', color: 'text-white',          bg: 'bg-neutral-800',   ring: 'ring-neutral-600' },
};

export default function DashboardPage() {
  const { user } = useAuth();
  const { data, loading, error } = useDashboard();

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <LoadingSpinner size="lg" className="py-24" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center py-24">
          <p className="text-white mb-4">{error}</p>
          <button onClick={() => window.location.reload()} className="btn-secondary">Retry</button>
        </div>
      </div>
    );
  }

  const { totalProjects = 0, tasksByStatus = {}, overdueTasks = [], recentTasks = [] } = data || {};
  const totalTasks = Object.values(tasksByStatus).reduce((a, b) => a + b, 0);

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <h1 className="page-title">
          Good {getGreeting()},{' '}
          <span className="text-neutral-400">
            {user?.name?.split(' ')[0]}
          </span>
        </h1>
        <p className="text-neutral-500 mt-1">Here's what's happening across your projects.</p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        {/* Projects */}
        <div className="stat-card col-span-1">
          <div className="stat-icon bg-neutral-800 ring-1 ring-neutral-700">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
            </svg>
          </div>
          <div>
            <p className="text-2xl font-bold text-white">{totalProjects}</p>
            <p className="text-xs text-neutral-400">Projects</p>
          </div>
        </div>

        {/* Task status cards */}
        {Object.entries(STATUS_CONFIG).map(([status, cfg]) => (
          <div key={status} className={`stat-card col-span-1 ring-1 ${cfg.ring} ${cfg.bg}`}>
            <div className="flex flex-col w-full">
              <p className={`text-3xl font-bold ${cfg.color}`}>
                {tasksByStatus[status] || 0}
              </p>
              <p className="text-xs text-neutral-500 mt-0.5">{cfg.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Progress bar */}
      {totalTasks > 0 && (
        <div className="card mb-8">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-neutral-300">Overall Progress</h3>
            <span className="text-sm text-neutral-500">
              {tasksByStatus.DONE || 0} / {totalTasks} done
            </span>
          </div>
          <div className="h-2.5 bg-neutral-900 rounded-full overflow-hidden">
            <div
              className="h-full bg-white rounded-full transition-all duration-700"
              style={{ width: `${((tasksByStatus.DONE || 0) / totalTasks) * 100}%` }}
            />
          </div>
          <p className="text-xs text-neutral-600 mt-2">
            {Math.round(((tasksByStatus.DONE || 0) / totalTasks) * 100)}% complete
          </p>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Overdue Tasks */}
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
            <h2 className="section-title mb-0 text-white">
              Overdue Tasks ({overdueTasks.length})
            </h2>
          </div>
          {overdueTasks.length === 0 ? (
            <div className="empty-state py-10">
              <div className="text-3xl mb-2">✅</div>
              <p className="text-neutral-500 text-sm">No overdue tasks!</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {overdueTasks.map((task) => (
                <Link
                  key={task.id}
                  to={`/projects/${task.projectId}`}
                  className="block p-3 rounded-lg bg-neutral-900 border border-neutral-800 hover:border-neutral-700 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate">{task.title}</p>
                      <p className="text-xs text-neutral-600 mt-0.5">{task.project?.name}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                      <PriorityBadge priority={task.priority} />
                      <span className="text-[11px] text-white font-medium">
                        {format(new Date(task.dueDate), 'MMM d')}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent Tasks */}
        <div className="card">
          <h2 className="section-title">Recent Activity</h2>
          {recentTasks.length === 0 ? (
            <div className="empty-state py-10">
              <div className="text-3xl mb-2">📋</div>
              <p className="text-neutral-500 text-sm">No tasks yet</p>
              <Link to="/projects" className="btn-primary mt-3 text-xs">Go to Projects</Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentTasks.map((task) => (
                <Link
                  key={task.id}
                  to={`/projects/${task.projectId}`}
                  className="block p-3 rounded-lg bg-neutral-900 hover:bg-neutral-800 transition-colors border border-transparent hover:border-neutral-700"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <p className="text-sm font-medium text-white truncate flex-1">{task.title}</p>
                    <StatusBadge status={task.status} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-neutral-600">{task.project?.name}</span>
                    <span className="text-xs text-neutral-600">
                      {format(new Date(task.updatedAt), 'MMM d, HH:mm')}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 18) return 'afternoon';
  return 'evening';
}
