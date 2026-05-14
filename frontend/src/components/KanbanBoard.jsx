import { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import toast from 'react-hot-toast';
import { tasksApi } from '../api/tasks';
import { TaskCard } from './TaskCard';
import { StatusBadge } from './StatusBadge';

const COLUMNS = [
  { id: 'TODO',        label: 'To Do',       color: 'border-t-neutral-600' },
  { id: 'IN_PROGRESS', label: 'In Progress', color: 'border-t-neutral-400' },
  { id: 'IN_REVIEW',   label: 'In Review',   color: 'border-t-neutral-300' },
  { id: 'DONE',        label: 'Done',        color: 'border-t-white' },
];

function SortableTaskCard({ task, onCardClick }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <TaskCard
        task={task}
        onClick={() => onCardClick(task)}
        dragHandleProps={{ ...attributes, ...listeners }}
      />
    </div>
  );
}

export function KanbanBoard({ tasks, onTaskUpdate, onCardClick }) {
  const [activeTask, setActiveTask] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const getColumnTasks = (columnId) =>
    tasks.filter((t) => t.status === columnId);

  const findTaskColumn = (taskId) => {
    for (const col of COLUMNS) {
      if (tasks.find((t) => t.id === taskId && t.status === col.id)) {
        return col.id;
      }
    }
    return null;
  };

  const handleDragStart = (event) => {
    const task = tasks.find((t) => t.id === event.active.id);
    setActiveTask(task);
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    setActiveTask(null);

    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    // Determine target column: over could be a column ID or a task ID
    const targetColumn = COLUMNS.find((c) => c.id === overId)?.id
      || findTaskColumn(overId);

    if (!targetColumn) return;

    const activeTask = tasks.find((t) => t.id === activeId);
    if (!activeTask || activeTask.status === targetColumn) return;

    // Optimistic update
    onTaskUpdate(activeId, { status: targetColumn });

    try {
      await tasksApi.update(activeId, { status: targetColumn });
    } catch {
      toast.error('Failed to update task status');
      // Revert
      onTaskUpdate(activeId, { status: activeTask.status });
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 overflow-x-auto pb-4 min-h-[60vh]">
        {COLUMNS.map((col) => {
          const colTasks = getColumnTasks(col.id);
          return (
            <Column
              key={col.id}
              column={col}
              tasks={colTasks}
              onCardClick={onCardClick}
            />
          );
        })}
      </div>

      <DragOverlay>
        {activeTask ? (
          <div className="rotate-1 scale-105 opacity-90">
            <TaskCard task={activeTask} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

function Column({ column, tasks, onCardClick }) {
  const { setNodeRef, isOver } = useSortable
    ? { setNodeRef: undefined, isOver: false }
    : {};

  return (
    <div
      className={`kanban-column border-t-2 ${column.color} flex-1 min-w-[260px] max-w-[320px]
        transition-colors duration-200 ${isOver ? 'bg-neutral-900' : ''}`}
    >
      {/* Column header */}
      <div className="kanban-column-header sticky top-0 bg-neutral-950 z-10 rounded-t-xl">
        <div className="flex items-center gap-2">
          <StatusBadge status={column.id} />
        </div>
        <span className="text-xs font-bold text-neutral-500 bg-neutral-900 px-2 py-0.5 rounded-full">
          {tasks.length}
        </span>
      </div>

      {/* Drop zone */}
      <SortableContext
        items={tasks.map((t) => t.id)}
        strategy={verticalListSortingStrategy}
        id={column.id}
      >
        <div
          className="p-3 flex flex-col gap-2.5 min-h-[100px]"
          id={column.id}
        >
          {tasks.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-8">
              <p className="text-xs text-neutral-700">Drop tasks here</p>
            </div>
          ) : (
            tasks.map((task) => (
              <SortableTaskCard
                key={task.id}
                task={task}
                onCardClick={onCardClick}
              />
            ))
          )}
        </div>
      </SortableContext>
    </div>
  );
}
