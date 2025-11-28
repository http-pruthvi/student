import React from 'react';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Learning Hub - Career & Education Advisor',
  description: 'Access courses, videos, and interactive content to advance your career',
};

export default function LearningLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}