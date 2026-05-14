import { useState, useCallback, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useProject } from '../hooks/useProjects';
import { useTasks } from '../hooks/useTasks';
import { io } from 'socket.io-client';
import { tasksApi } from '../api/tasks';
import { projectsApi } from '../api/projects';
import { commentsApi } from '../api/comments';
import { subtasksApi } from '../api/subtasks';
import { KanbanBoard } from '../components/KanbanBoard';
import { MemberManager } from '../components/MemberManager';
import { Modal } from '../components/Modal';
import { StatusBadge } from '../components/StatusBadge';
import { PriorityBadge } from '../components/PriorityBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';

const TABS = ['Board', 'Members'];

export default function ProjectDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { project, loading: projLoading, error: projError, refetch: refetchProject } = useProject(id);
  const { tasks, setTasks, loading: tasksLoading, refetch: refetchTasks } = useTasks(id);
  const [activeTab, setActiveTab] = useState('Board');
  const [selectedTask, setSelectedTask] = useState(null);
  const [editingTask, setEditingTask] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [activity, setActivity] = useState([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [commenting, setCommenting] = useState(false);
  const [subtasks, setSubtasks] = useState([]);
  const [newSubtask, setNewSubtask] = useState('');
  const [subtaskLoading, setSubtaskLoading] = useState(false);

  const isAdmin = project?.myRole === 'ADMIN';
  const members = project?.members || [];

  // Optimistic task status update for Kanban drag-and-drop
  const handleTaskUpdate = useCallback((taskId, updates) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, ...updates } : t))
    );
  }, [setTasks]);

  // WebSockets setup
  useEffect(() => {
    if (!id) return;
    
    // In production this URL might need to be dynamic or use relative path
    const socket = io(import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000', {
      withCredentials: true
    });

    socket.emit('join_project', id);

    socket.on('task:updated', ({ taskId }) => {
      refetchTasks();
      if (selectedTask && selectedTask.id === taskId) {
        // We could selectively re-fetch subtasks and activity here
        // For simplicity, we just know something updated
      }
    });

    socket.on('task:deleted', ({ taskId }) => {
      refetchTasks();
      if (selectedTask && selectedTask.id === taskId) {
        setSelectedTask(null);
        setEditingTask(false);
      }
    });

    return () => {
      socket.emit('leave_project', id);
      socket.disconnect();
    };
  }, [id, refetchTasks, selectedTask]);

  const handleCardClick = async (task) => {
    setSelectedTask(task);
    setEditForm({
      title: task.title,
      description: task.description || '',
      status: task.status,
      priority: task.priority,
      assigneeId: task.assigneeId || '',
      dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '',
    });
    setEditingTask(false);
    
    setActivityLoading(true);
    setSubtaskLoading(true);
    try {
      const [actRes, subRes] = await Promise.all([
        commentsApi.getCommentsAndActivity(task.id),
        subtasksApi.getSubtasks(task.id)
      ]);
      setActivity(actRes.data.items);
      setSubtasks(subRes.data.subtasks);
    } catch (err) {
      console.error('Failed to fetch details', err);
    } finally {
      setActivityLoading(false);
      setSubtaskLoading(false);
    }
  };

  const handleAddSubtask = async (e) => {
    e.preventDefault();
    if (!newSubtask.trim()) return;
    try {
      const res = await subtasksApi.createSubtask(selectedTask.id, newSubtask);
      setSubtasks([...subtasks, res.data.subtask]);
      setNewSubtask('');
    } catch (err) {
      toast.error('Failed to add subtask');
    }
  };

  const handleToggleSubtask = async (subtaskId, currentStatus) => {
    try {
      const res = await subtasksApi.updateSubtask(selectedTask.id, subtaskId, { isDone: !currentStatus });
      setSubtasks(subtasks.map(st => st.id === subtaskId ? res.data.subtask : st));
    } catch (err) {
      toast.error('Failed to update subtask');
    }
  };

  const handleDeleteSubtask = async (subtaskId) => {
    try {
      await subtasksApi.deleteSubtask(selectedTask.id, subtaskId);
      setSubtasks(subtasks.filter(st => st.id !== subtaskId));
    } catch (err) {
      toast.error('Failed to delete subtask');
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setCommenting(true);
    try {
      await commentsApi.addComment(selectedTask.id, newComment);
      setNewComment('');
      const res = await commentsApi.getCommentsAndActivity(selectedTask.id);
      setActivity(res.data.items);
    } catch (err) {
      toast.error('Failed to add comment');
    } finally {
      setCommenting(false);
    }
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await tasksApi.update(selectedTask.id, {
        ...editForm,
        assigneeId: editForm.assigneeId || null,
        dueDate: editForm.dueDate || null,
      });
      toast.success('Task updated');
      setSelectedTask(res.data.task);
      setEditingTask(false);
      refetchTasks();
    } catch (err) {
      toast.error(err.message || 'Failed to update task');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTask = async () => {
    if (!confirm('Delete this task?')) return;
    setDeleting(true);
    try {
      await tasksApi.delete(selectedTask.id);
      toast.success('Task deleted');
      setSelectedTask(null);
      refetchTasks();
    } catch (err) {
      toast.error(err.message || 'Failed to delete task');
    } finally {
      setDeleting(false);
    }
  };

  if (projLoading) return <LoadingSpinner size="lg" className="py-24 flex-1" />;
  if (projError) return (
    <div className="text-center py-24 text-white flex-1">
      <p className="mb-4">{projError}</p>
      <Link to="/projects" className="btn-secondary">← Back to Projects</Link>
    </div>
  );
  if (!project) return null;

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
      {/* Header */}
      <div className="mb-6">
        <Link to="/projects" className="text-xs text-neutral-500 hover:text-neutral-300 transition-colors mb-2 inline-flex items-center gap-1">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          All Projects
        </Link>
        <div className="page-header mt-1">
          <div>
            <h1 className="page-title">{project.name}</h1>
            {project.description && (
              <p className="text-neutral-400 text-sm mt-1">{project.description}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className={`badge ${isAdmin ? 'bg-white text-black ring-1 ring-white/20' : 'bg-neutral-800 text-neutral-400 ring-1 ring-neutral-700'}`}>
              {project.myRole}
            </span>
            <Link
              to={`/projects/${id}/tasks/new`}
              id="new-task-btn"
              className="btn-primary text-sm"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              New Task
            </Link>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-neutral-950 rounded-lg p-1 w-fit border border-neutral-800">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
              activeTab === tab
                ? 'bg-white text-black shadow-sm'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            {tab}
            {tab === 'Board' && (
              <span className="ml-2 text-xs bg-neutral-900 text-neutral-400 px-1.5 py-0.5 rounded-full">
                {tasks.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Board Tab */}
      {activeTab === 'Board' && (
        tasksLoading ? (
          <LoadingSpinner size="lg" className="py-24" />
        ) : (
          <KanbanBoard
            tasks={tasks}
            onTaskUpdate={handleTaskUpdate}
            onCardClick={handleCardClick}
          />
        )
      )}

      {/* Members Tab */}
      {activeTab === 'Members' && (
        <div className="card max-w-2xl">
          <MemberManager
            project={project}
            currentUserId={user.id}
            isAdmin={isAdmin}
            onUpdate={refetchProject}
          />
        </div>
      )}

      {/* Task Detail Modal */}
      <Modal
        isOpen={!!selectedTask}
        onClose={() => { setSelectedTask(null); setEditingTask(false); setActivity([]); }}
        title={editingTask ? 'Edit Task' : 'Task Details'}
        maxWidth="max-w-2xl"
      >
        {selectedTask && !editingTask && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <PriorityBadge priority={selectedTask.priority} />
              <StatusBadge status={selectedTask.status} />
            </div>
            <h3 className="text-xl font-bold text-white">{selectedTask.title}</h3>
            {selectedTask.description && (
              <p className="text-neutral-400 text-sm">{selectedTask.description}</p>
            )}

            {/* Subtasks Section */}
            <div className="pt-2 pb-2">
              <h4 className="text-sm font-semibold text-neutral-300 mb-2">Checklist</h4>
              <div className="space-y-2 mb-3">
                {subtasks.map(st => (
                  <div key={st.id} className="flex items-center gap-2 group">
                    <input
                      type="checkbox"
                      checked={st.isDone}
                      onChange={() => handleToggleSubtask(st.id, st.isDone)}
                      className="w-4 h-4 rounded border-neutral-700 bg-neutral-900 text-white focus:ring-white focus:ring-offset-black"
                    />
                    <span className={`text-sm flex-1 ${st.isDone ? 'text-neutral-500 line-through' : 'text-neutral-200'}`}>
                      {st.title}
                    </span>
                    <button
                      onClick={() => handleDeleteSubtask(st.id)}
                      className="text-neutral-500 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </div>
                ))}
              </div>
              <form onSubmit={handleAddSubtask} className="flex gap-2">
                <input
                  type="text"
                  className="input text-sm py-1.5"
                  placeholder="Add a subtask..."
                  value={newSubtask}
                  onChange={(e) => setNewSubtask(e.target.value)}
                />
                <button type="submit" disabled={!newSubtask.trim()} className="btn-secondary text-xs py-1.5 px-3 shrink-0">
                  Add
                </button>
              </form>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-neutral-800/50 mt-2">
              <div>
                <p className="text-xs text-neutral-500 mb-1">Assignee</p>
                <p className="text-sm text-white">{selectedTask.assignee?.name || 'Unassigned'}</p>
              </div>
              {selectedTask.dueDate && (
                <div>
                  <p className="text-xs text-neutral-500 mb-1">Due Date</p>
                  <p className="text-sm text-white">{format(new Date(selectedTask.dueDate), 'MMM d, yyyy')}</p>
                </div>
              )}
              <div>
                <p className="text-xs text-neutral-500 mb-1">Created by</p>
                <p className="text-sm text-white">{selectedTask.createdBy?.name}</p>
              </div>
              <div>
                <p className="text-xs text-neutral-500 mb-1">Updated</p>
                <p className="text-sm text-white">{format(new Date(selectedTask.updatedAt), 'MMM d, HH:mm')}</p>
              </div>
            </div>
            <div className="flex gap-2 pt-2 justify-end border-b border-neutral-800 pb-4">
              {isAdmin && (
                <button
                  onClick={handleDeleteTask}
                  disabled={deleting}
                  className="btn-danger text-xs py-1.5"
                >
                  {deleting ? <LoadingSpinner size="sm" /> : 'Delete'}
                </button>
              )}
              <button onClick={() => setEditingTask(true)} className="btn-secondary text-xs py-1.5">
                Edit Task
              </button>
            </div>

            {/* Comments & Activity Section */}
            <div className="pt-2 space-y-4">
              <h4 className="text-sm font-semibold text-neutral-300">Activity & Comments</h4>
              
              <div className="max-h-60 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                {activityLoading ? (
                  <div className="flex justify-center py-4"><LoadingSpinner size="sm" /></div>
                ) : activity.length === 0 ? (
                  <p className="text-xs text-neutral-500 italic text-center py-4">No activity yet</p>
                ) : (
                  activity.map((item) => (
                    <div key={item.id} className="flex gap-3 text-sm">
                      <div className="w-6 h-6 rounded-full bg-neutral-900 flex items-center justify-center flex-shrink-0 text-[10px] font-bold text-neutral-400">
                        {item.itemType === 'COMMENT' ? item.author.name.charAt(0).toUpperCase() : item.user.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 bg-neutral-900/50 rounded-lg p-3 border border-neutral-700/50">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-neutral-200">
                            {item.itemType === 'COMMENT' ? item.author.name : item.user.name}
                          </span>
                          <span className="text-[10px] text-neutral-500">
                            {format(new Date(item.createdAt), 'MMM d, HH:mm')}
                          </span>
                        </div>
                        {item.itemType === 'COMMENT' ? (
                          <p className="text-neutral-300 whitespace-pre-wrap">{item.content}</p>
                        ) : (
                          <p className="text-neutral-400 text-xs italic">{item.description}</p>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleAddComment} className="flex gap-2 pt-2">
                <input
                  type="text"
                  className="input text-sm py-2"
                  placeholder="Write a comment..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                />
                <button
                  type="submit"
                  disabled={commenting || !newComment.trim()}
                  className="btn-primary py-2 px-3 shrink-0"
                >
                  {commenting ? <LoadingSpinner size="sm" /> : 'Post'}
                </button>
              </form>
            </div>
          </div>
        )}

        {selectedTask && editingTask && (
          <form onSubmit={handleSaveTask} className="space-y-4">
            <div className="form-group">
              <label className="label">Title</label>
              <input
                type="text"
                className="input"
                value={editForm.title}
                onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label className="label">Description</label>
              <textarea
                className="input resize-none"
                rows={3}
                value={editForm.description}
                onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="form-group">
                <label className="label">Status</label>
                <select
                  className="input"
                  value={editForm.status}
                  onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value }))}
                >
                  {['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'].map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="label">Priority</label>
                <select
                  className="input"
                  value={editForm.priority}
                  onChange={(e) => setEditForm((f) => ({ ...f, priority: e.target.value }))}
                >
                  {['LOW', 'MEDIUM', 'HIGH', 'URGENT'].map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="form-group">
                <label className="label">Assignee</label>
                <select
                  className="input"
                  value={editForm.assigneeId}
                  onChange={(e) => setEditForm((f) => ({ ...f, assigneeId: e.target.value }))}
                >
                  <option value="">Unassigned</option>
                  {members.map((m) => (
                    <option key={m.userId} value={m.userId}>{m.user.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="label">Due Date</label>
                <input
                  type="date"
                  className="input"
                  value={editForm.dueDate}
                  onChange={(e) => setEditForm((f) => ({ ...f, dueDate: e.target.value }))}
                />
              </div>
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button type="button" className="btn-secondary" onClick={() => setEditingTask(false)}>
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? <LoadingSpinner size="sm" /> : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
