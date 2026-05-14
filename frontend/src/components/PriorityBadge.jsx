export function PriorityBadge({ priority }) {
  const config = {
    LOW:    { label: 'Low',    icon: '▼', classes: 'bg-neutral-900 text-neutral-500 ring-1 ring-neutral-800' },
    MEDIUM: { label: 'Medium', icon: '●', classes: 'bg-neutral-800 text-neutral-300 ring-1 ring-neutral-700' },
    HIGH:   { label: 'High',   icon: '▲', classes: 'bg-neutral-700 text-white ring-1 ring-neutral-600' },
    URGENT: { label: 'Urgent', icon: '!!', classes: 'bg-white text-black ring-1 ring-white/50' },
  };

  const { label, icon, classes } = config[priority] || config.MEDIUM;

  return (
    <span className={`badge ${classes}`}>
      <span className="text-[10px]">{icon}</span>
      {label}
    </span>
  );
}
