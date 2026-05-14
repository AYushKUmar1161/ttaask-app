import { useState, useEffect, useCallback } from 'react';
import { tasksApi } from '../api/tasks';

export function useTasks(projectId, filters = {}) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetch = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await tasksApi.list(projectId, filters);
      setTasks(res.data.tasks);
    } catch (err) {
      setError(err.message || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, [projectId, JSON.stringify(filters)]);

  useEffect(() => { fetch(); }, [fetch]);

  return { tasks, setTasks, loading, error, refetch: fetch };
}
