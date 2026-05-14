import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useProject } from '../hooks/useProjects';
import { tasksApi } from '../api/tasks';
import { LoadingSpinner } from '../components/LoadingSpinner';

export default function NewTaskPage() {
  const { id: projectId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { project, loading: projLoading } = useProject(projectId);

  const [form, setForm] = useState({
    title: '',
    description: '',
    status: 'TODO',
    priority: 'MEDIUM',
    assigneeId: '',
    dueDate: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrors((err) => ({ ...err, [e.target.name]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!form.title.trim()) errs.title = 'Title is required';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setSubmitting(true);
    try {
      await tasksApi.create(projectId, {
        ...form,
        assigneeId: form.assigneeId || null,
        dueDate: form.dueDate || null,
      });
      toast.success('Task created!');
      navigate(`/projects/${projectId}`);
    } catch (err) {
      toast.error(err.message || 'Failed to create task');
    } finally {
      setSubmitting(false);
    }
  };

  if (projLoading) return <LoadingSpinner size="lg" className="py-24 flex-1" />;

  const members = project?.members || [];

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
      <div className="mb-6">
        <Link
          to={`/projects/${projectId}`}
          className="text-xs text-neutral-500 hover:text-neutral-200 transition-colors inline-flex items-center gap-1 mb-3"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to {project?.name || 'Project'}
        </Link>
        <h1 className="page-title">Create New Task</h1>
        <p className="text-neutral-500 text-sm mt-1">
          Adding to{' '}
          <span className="text-white font-medium">{project?.name}</span>
        </p>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Title */}
          <div className="form-group">
            <label htmlFor="task-title" className="label">Task Title *</label>
            <input
              id="task-title"
              type="text"
              name="title"
              className={`input ${errors.title ? 'ring-2 ring-red-500' : ''}`}
              placeholder="e.g. Design login screen"
              value={form.title}
              onChange={handleChange}
              autoFocus
            />
            {errors.title && <p className="error-text">{errors.title}</p>}
          </div>

          {/* Description */}
          <div className="form-group">
            <label htmlFor="task-desc" className="label">Description</label>
            <textarea
              id="task-desc"
              name="description"
              className="input resize-none"
              rows={4}
              placeholder="What needs to be done?"
              value={form.description}
              onChange={handleChange}
            />
          </div>

          {/* Status + Priority */}
          <div className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label htmlFor="task-status" className="label">Status</label>
              <select
                id="task-status"
                name="status"
                className="input"
                value={form.status}
                onChange={handleChange}
              >
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="IN_REVIEW">In Review</option>
                <option value="DONE">Done</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="task-priority" className="label">Priority</label>
              <select
                id="task-priority"
                name="priority"
                className="input"
                value={form.priority}
                onChange={handleChange}
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
          </div>

          {/* Assignee + Due Date */}
          <div className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label htmlFor="task-assignee" className="label">Assignee</label>
              <select
                id="task-assignee"
                name="assigneeId"
                className="input"
                value={form.assigneeId}
                onChange={handleChange}
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.user.name}{m.userId === user?.id ? ' (you)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="task-due" className="label">Due Date</label>
              <input
                id="task-due"
                type="date"
                name="dueDate"
                className="input"
                value={form.dueDate}
                onChange={handleChange}
                min={new Date().toISOString().split('T')[0]}
              />
            </div>
          </div>

          {/* Priority visual guide */}
          <div className="p-3 rounded-lg bg-neutral-900 border border-neutral-800 text-xs text-neutral-500 space-y-1">
            <p className="font-medium text-neutral-300 mb-2">Priority Guide</p>
            <div className="grid grid-cols-2 gap-x-4">
              <p>▼ <strong className="text-neutral-300">Low</strong> — Nice to have</p>
              <p>● <strong className="text-neutral-300">Medium</strong> — Normal priority</p>
              <p>▲ <strong className="text-neutral-300">High</strong> — Important</p>
              <p>!! <strong className="text-white">Urgent</strong> — Blocking</p>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-2">
            <Link to={`/projects/${projectId}`} className="btn-secondary flex-1 justify-center">
              Cancel
            </Link>
            <button
              type="submit"
              id="create-task-submit"
              disabled={submitting}
              className="btn-primary flex-1 justify-center"
            >
              {submitting ? <LoadingSpinner size="sm" /> : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
