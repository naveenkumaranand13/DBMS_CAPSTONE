import React from 'react';
import { useDemo } from '../data/DemoContext';
import { StudentDashboard } from './student/StudentDashboard';
import { WardenDashboard } from './warden/WardenDashboard';
import { AdminDashboard } from './admin/AdminDashboard';

export function Dashboard() {
  const { currentUser } = useDemo();
  if (!currentUser) return null;
  if (currentUser.role === 'warden') return <WardenDashboard />;
  if (currentUser.role === 'admin') return <AdminDashboard />;
  return <StudentDashboard />;
}
