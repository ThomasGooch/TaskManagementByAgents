import React from 'react';
import { Layout } from '../components/Layout';
import { TaskList } from '../components/tasks/TaskList';

export const Dashboard: React.FC = () => {
  return (
    <Layout>
      <TaskList />
    </Layout>
  );
};