export function StatusBadge({ status }) {
  const config = {
    TODO:        { label: 'Todo',        classes: 'bg-neutral-800 text-neutral-400 ring-1 ring-neutral-700' },
    IN_PROGRESS: { label: 'In Progress', classes: 'bg-neutral-700 text-neutral-200 ring-1 ring-neutral-600' },
    IN_REVIEW:   { label: 'In Review',   classes: 'bg-neutral-800 text-neutral-300 ring-1 ring-neutral-600' },
    DONE:        { label: 'Done',        classes: 'bg-white/10 text-white ring-1 ring-white/20' },
  };

  const { label, classes } = config[status] || config.TODO;

  return (
    <span className={`badge ${classes}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
      {label}
    </span>
  );
}
