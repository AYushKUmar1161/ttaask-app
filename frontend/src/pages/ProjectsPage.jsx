import { useState } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { useProjects } from '../hooks/useProjects';
import { projectsApi } from '../api/projects';
import { Modal } from '../components/Modal';
import { LoadingSpinner } from '../components/LoadingSpinner';

export default function ProjectsPage() {
  const { projects, loading, error, refetch } = useProjects();
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });
  const [creating, setCreating] = useState(false);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setCreating(true);
    try {
      await projectsApi.create(form);
      toast.success('Project created!');
      setForm({ name: '', description: '' });
      setShowModal(false);
      refetch();
    } catch (err) {
      toast.error(err.message || 'Failed to create project');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="text-neutral-500 text-sm mt-1">All projects you're a member of</p>
        </div>
        <button
          id="new-project-btn"
          onClick={() => setShowModal(true)}
          className="btn-primary"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          New Project
        </button>
      </div>

      {loading ? (
        <LoadingSpinner size="lg" className="py-24" />
      ) : error ? (
        <div className="text-center py-24 text-red-400">{error}</div>
      ) : projects.length === 0 ? (
        <div className="empty-state">
          <div className="w-20 h-20 rounded-2xl bg-neutral-900 flex items-center justify-center text-4xl mb-4">
            📁
          </div>
          <h2 className="text-lg font-semibold text-white mb-1">No projects yet</h2>
          <p className="text-neutral-500 text-sm mb-5">Create your first project and start tracking tasks.</p>
          <button onClick={() => setShowModal(true)} className="btn-primary">
            Create Project
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} onRefetch={refetch} />
          ))}
        </div>
      )}

      {/* Create Project Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="New Project">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="form-group">
            <label className="label">Project Name *</label>
            <input
              type="text"
              className="input"
              placeholder="e.g. Website Redesign"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
              autoFocus
            />
          </div>
          <div className="form-group">
            <label className="label">Description</label>
            <textarea
              className="input resize-none"
              rows={3}
              placeholder="What is this project about?"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
          <div className="flex gap-2 justify-end pt-2">
            <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={creating}>
              {creating ? <LoadingSpinner size="sm" /> : 'Create'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function ProjectCard({ project, onRefetch }) {
  const [deleting, setDeleting] = useState(false);
  const isAdmin = project.myRole === 'ADMIN';

  const handleDelete = async (e) => {
    e.preventDefault();
    if (!confirm(`Delete project "${project.name}"? This cannot be undone.`)) return;
    setDeleting(true);
    try {
      await projectsApi.delete(project.id);
      toast.success('Project deleted');
      onRefetch();
    } catch (err) {
      toast.error(err.message || 'Failed to delete');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Link
      to={`/projects/${project.id}`}
      className="card group hover:border-neutral-600 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/40 transition-all duration-200 block">
      {/* White top stripe */}
      <div className="h-px -mt-5 -mx-5 mb-4 bg-neutral-700 group-hover:bg-white transition-colors" />

      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-white text-base truncate">{project.name}</h3>
          {project.description && (
            <p className="text-xs text-neutral-600 mt-1 line-clamp-2">{project.description}</p>
          )}
        </div>
        {isAdmin && (
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="btn-danger p-1.5 opacity-0 group-hover:opacity-100 transition-opacity"
          >
            {deleting ? (
              <LoadingSpinner size="sm" />
            ) : (
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            )}
          </button>
        )}
      </div>

      <div className="divider" />

      <div className="flex items-center justify-between text-xs text-neutral-500">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            {project._count?.members || 0} members
          </span>
          <span className="flex items-center gap-1">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            {project._count?.tasks || 0} tasks
          </span>
        </div>
        <span className={`badge ${
          isAdmin
            ? 'bg-white text-black ring-1 ring-white/30'
            : 'bg-neutral-800 text-neutral-400 ring-1 ring-neutral-700'
        }`}>
          {project.myRole}
        </span>
      </div>
    </Link>
  );
}
