import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { projectsApi } from '../api/projects';
import { usersApi } from '../api/users';
import { Modal } from './Modal';
import { LoadingSpinner } from './LoadingSpinner';

export function MemberManager({ project, currentUserId, isAdmin, onUpdate }) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [addRole, setAddRole] = useState('MEMBER');
  const [addLoading, setAddLoading] = useState(false);
  const [removeLoading, setRemoveLoading] = useState(null);

  const searchTimeout = useRef(null);

  const members = project.members || [];

  useEffect(() => {
    if (searchQuery.length < 2) {
      setSearchResults([]);
      return;
    }

    if (searchTimeout.current) clearTimeout(searchTimeout.current);

    searchTimeout.current = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await usersApi.search(searchQuery);
        // Filter out users who are already members
        const existingIds = new Set(members.map(m => m.userId));
        setSearchResults(res.data.users.filter(u => !existingIds.has(u.id)));
      } catch (err) {
        console.error('Search failed', err);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(searchTimeout.current);
  }, [searchQuery, members]);

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!selectedUser) {
      toast.error('Please select a user first');
      return;
    }
    setAddLoading(true);
    try {
      await projectsApi.addMember(project.id, { userId: selectedUser.id, role: addRole });
      toast.success('Member added!');
      setSearchQuery('');
      setSelectedUser(null);
      setShowAddModal(false);
      onUpdate();
    } catch (err) {
      toast.error(err.message || 'Failed to add member');
    } finally {
      setAddLoading(false);
    }
  };

  const handleRemoveMember = async (userId, userName) => {
    if (!confirm(`Remove ${userName} from this project?`)) return;
    setRemoveLoading(userId);
    try {
      await projectsApi.removeMember(project.id, userId);
      toast.success('Member removed');
      onUpdate();
    } catch (err) {
      toast.error(err.message || 'Failed to remove member');
    } finally {
      setRemoveLoading(null);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="section-title mb-0">Members ({members.length})</h3>
        {isAdmin && (
          <button
            onClick={() => setShowAddModal(true)}
            className="btn-primary text-xs py-1.5 px-3"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            Add Member
          </button>
        )}
      </div>

      <div className="space-y-2">
        {members.map((m) => (
          <div
            key={m.id}
            className="flex items-center justify-between p-3 rounded-lg bg-neutral-900 border border-neutral-800"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-white to-neutral-300 flex items-center justify-center text-sm font-bold text-white">
                {m.user.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-medium text-white flex items-center gap-2">
                  {m.user.name}
                  {m.userId === currentUserId && (
                    <span className="text-xs text-neutral-300">(you)</span>
                  )}
                </p>
                <p className="text-xs text-neutral-500">{m.user.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className={`badge text-[11px] ${
                m.role === 'ADMIN'
                  ? 'bg-white text-black ring-1 ring-white/20'
                  : 'bg-neutral-800 text-neutral-400 ring-1 ring-neutral-700'
              }`}>
                {m.role}
              </span>
              {isAdmin && m.userId !== project.ownerId && (
                <button
                  onClick={() => handleRemoveMember(m.userId, m.user.name)}
                  disabled={removeLoading === m.userId}
                  className="btn-danger p-1 rounded-md"
                >
                  {removeLoading === m.userId ? (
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
          </div>
        ))}
      </div>

      {/* Add Member Modal */}
      <Modal isOpen={showAddModal} onClose={() => { setShowAddModal(false); setSearchQuery(''); setSelectedUser(null); }} title="Add Member" maxWidth="max-w-md">
        <form onSubmit={handleAddMember} className="space-y-4">
          <div className="form-group relative">
            <label className="label">Search User (Name or Email)</label>
            {!selectedUser ? (
              <>
                <input
                  type="text"
                  className="input pr-10"
                  placeholder="e.g. alice@example.com"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  autoFocus
                />
                {isSearching && (
                  <div className="absolute right-3 top-[34px]">
                    <LoadingSpinner size="sm" />
                  </div>
                )}
                {searchQuery.length >= 2 && searchResults.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-neutral-900 border border-neutral-800 rounded-lg shadow-xl overflow-hidden z-10 max-h-60 overflow-y-auto">
                    {searchResults.map(user => (
                      <button
                        key={user.id}
                        type="button"
                        className="w-full text-left px-4 py-3 hover:bg-neutral-800 border-b border-neutral-800/50 last:border-0 transition-colors flex items-center justify-between"
                        onClick={() => setSelectedUser(user)}
                      >
                        <div>
                          <p className="text-sm font-medium text-white">{user.name}</p>
                          <p className="text-xs text-neutral-400">{user.email}</p>
                        </div>
                        <svg className="w-4 h-4 text-neutral-300 opacity-0 hover:opacity-100" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                      </button>
                    ))}
                  </div>
                )}
                {searchQuery.length >= 2 && searchResults.length === 0 && !isSearching && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-neutral-900 border border-neutral-800 rounded-lg shadow-xl p-4 text-center text-sm text-neutral-400 z-10">
                    No matching users found.
                  </div>
                )}
              </>
            ) : (
              <div className="flex items-center justify-between p-3 bg-neutral-900 border border-neutral-700 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-xs font-bold text-white">
                    {selectedUser.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">{selectedUser.name}</p>
                    <p className="text-xs text-neutral-500">{selectedUser.email}</p>
                  </div>
                </div>
                <button type="button" onClick={() => setSelectedUser(null)} className="text-neutral-400 hover:text-white transition-colors">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
            )}
          </div>
          
          <div className="form-group">
            <label className="label">Role</label>
            <select
              className="input"
              value={addRole}
              onChange={(e) => setAddRole(e.target.value)}
            >
              <option value="MEMBER">Member</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>
          <div className="flex gap-2 justify-end pt-4 border-t border-neutral-800">
            <button type="button" className="btn-secondary" onClick={() => { setShowAddModal(false); setSearchQuery(''); setSelectedUser(null); }}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={addLoading || !selectedUser}>
              {addLoading ? <LoadingSpinner size="sm" /> : 'Add Member'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
