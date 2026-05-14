import { format, isPast, isToday } from 'date-fns';
import { StatusBadge } from './StatusBadge';
import { PriorityBadge } from './PriorityBadge';

export function TaskCard({ task, onClick, dragHandleProps }) {
  const isOverdue =
    task.dueDate &&
    isPast(new Date(task.dueDate)) &&
    task.status !== 'DONE';

  const isDueToday = task.dueDate && isToday(new Date(task.dueDate));

  return (
    <div
      className="task-card-draggable"
      onClick={onClick}
      {...dragHandleProps}
    >
      {/* Priority + Status */}
      <div className="flex items-center justify-between mb-2">
        <PriorityBadge priority={task.priority} />
        <StatusBadge status={task.status} />
      </div>

      {/* Title */}
      <h4 className="text-sm font-semibold text-white leading-snug mb-2 line-clamp-2">
        {task.title}
      </h4>

      {/* Description preview */}
      {task.description && (
        <p className="text-xs text-neutral-600 line-clamp-2 mb-3">{task.description}</p>
      )}

      {/* Footer row */}
      <div className="flex items-center justify-between pt-2 border-t border-neutral-800 mt-2">
        {/* Assignee */}
        <div className="flex items-center gap-1.5">
          {task.assignee ? (
            <>
              <div className="w-5 h-5 rounded-full bg-white flex items-center justify-center text-[10px] font-bold text-black">
                {task.assignee.name.charAt(0)}
              </div>
              <span className="text-xs text-neutral-400 max-w-[80px] truncate">
                {task.assignee.name}
              </span>
            </>
          ) : (
            <span className="text-xs text-neutral-700">Unassigned</span>
          )}
        </div>

        {/* Due date */}
        {task.dueDate && (
          <span
            className={`text-[11px] font-medium px-1.5 py-0.5 rounded ${
              isOverdue
                ? 'bg-white text-black'
                : isDueToday
                ? 'bg-neutral-800 text-neutral-300'
                : 'text-neutral-600'
            }`}
          >
            {isOverdue && '⚠ '}
            {format(new Date(task.dueDate), 'MMM d')}
          </span>
        )}
      </div>
    </div>
  );
}
