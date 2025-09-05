import React, { useState } from 'react';
import { Task, TaskQuery } from '../../types';
import { useTasks } from '../../hooks/useTasks';
import { TaskItem } from './TaskItem';
import { TaskFilters } from './TaskFilters';
import { TaskForm } from './TaskForm';

export const TaskList: React.FC = () => {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [filters, setFilters] = useState<TaskQuery>({
    completed: undefined,
    sort: 'createdAt',
    order: 'desc',
  });

  const { data: tasks, isLoading, error } = useTasks(filters);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
        Failed to load tasks. Please try again.
      </div>
    );
  }

  const taskList = tasks || [];
  const completedCount = taskList.filter((task: Task) => task.completed).length;
  const pendingCount = taskList.length - completedCount;

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="bg-white p-4 rounded-lg shadow border">
        <div className="flex items-center justify-between">
          <div className="flex space-x-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{taskList.length}</div>
              <div className="text-sm text-gray-500">Total Tasks</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">{pendingCount}</div>
              <div className="text-sm text-gray-500">Pending</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{completedCount}</div>
              <div className="text-sm text-gray-500">Completed</div>
            </div>
          </div>
          
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {showCreateForm ? 'Cancel' : 'New Task'}
          </button>
        </div>
      </div>

      {/* Create Task Form */}
      {showCreateForm && (
        <div className="bg-white p-4 rounded-lg shadow border">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Create New Task</h3>
          <TaskForm onSuccess={() => setShowCreateForm(false)} />
        </div>
      )}

      {/* Filters */}
      <TaskFilters filters={filters} onFiltersChange={setFilters} />

      {/* Task List */}
      <div className="space-y-4">
        {taskList.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-gray-500">
              {filters.completed !== undefined
                ? `No ${filters.completed ? 'completed' : 'pending'} tasks found`
                : 'No tasks yet. Create your first task!'}
            </div>
          </div>
        ) : (
          taskList.map((task: Task) => (
            <TaskItem key={task.id} task={task} />
          ))
        )}
      </div>
    </div>
  );
};