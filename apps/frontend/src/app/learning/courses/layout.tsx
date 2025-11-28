import React from 'react';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Course - Learning Hub',
  description: 'Learn with interactive courses, videos, and quizzes',
};

export default function CourseLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}