-- Migration: Resources Schema
-- Description: Create resources table for free resources hub
-- Version: 1.0
-- Author: System

-- Create resources table
CREATE TABLE IF NOT EXISTS resources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100) NOT NULL,
    type VARCHAR(50) NOT NULL,
    url TEXT NOT NULL,
    thumbnail TEXT,
    is_free BOOLEAN DEFAULT true,
    tags TEXT[],
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_resources_category ON resources(category);
CREATE INDEX IF NOT EXISTS idx_resources_type ON resources(type);
CREATE INDEX IF NOT EXISTS idx_resources_free ON resources(is_free);
CREATE INDEX IF NOT EXISTS idx_resources_tags ON resources USING GIN(tags);

-- Add comments for documentation
COMMENT ON TABLE resources IS 'Free resources hub for students';
COMMENT ON COLUMN resources.title IS 'Title of the resource';
COMMENT ON COLUMN resources.description IS 'Detailed description of the resource';
COMMENT ON COLUMN resources.category IS 'Category of the resource (Courses, Coding Platforms, etc.)';
COMMENT ON COLUMN resources.type IS 'Type of resource (Video, Article, Course, etc.)';
COMMENT ON COLUMN resources.url IS 'URL to access the resource';
COMMENT ON COLUMN resources.thumbnail IS 'Thumbnail image URL';
COMMENT ON COLUMN resources.is_free IS 'Whether the resource is free';
COMMENT ON COLUMN resources.tags IS 'Tags for categorization and search';