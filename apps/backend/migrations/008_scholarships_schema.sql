-- Migration: Scholarships Schema
-- Description: Create scholarships table and user bookmark/reminder functionality
-- Version: 1.0
-- Author: System

-- Create scholarships table
CREATE TABLE IF NOT EXISTS scholarships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    amount VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    category VARCHAR(100) NOT NULL,
    income_limit INTEGER,
    branch TEXT[] NOT NULL,
    type VARCHAR(50) NOT NULL,
    eligibility TEXT NOT NULL,
    documents_required TEXT[] NOT NULL,
    application_link TEXT NOT NULL,
    deadline TIMESTAMP NOT NULL,
    posted_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT true,
    tags TEXT[],
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_scholarships_state ON scholarships(state);
CREATE INDEX IF NOT EXISTS idx_scholarships_category ON scholarships(category);
CREATE INDEX IF NOT EXISTS idx_scholarships_branch ON scholarships USING GIN(branch);
CREATE INDEX IF NOT EXISTS idx_scholarships_type ON scholarships(type);
CREATE INDEX IF NOT EXISTS idx_scholarships_deadline ON scholarships(deadline);
CREATE INDEX IF NOT EXISTS idx_scholarships_active ON scholarships(is_active);

-- Add bookmarked scholarships column to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS bookmarked_scholarships UUID[];

-- Add scholarship reminders column to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS scholarship_reminders JSONB DEFAULT '[]';

-- Create index for better performance on bookmarks
CREATE INDEX IF NOT EXISTS idx_users_bookmarked_scholarships ON users USING GIN(bookmarked_scholarships);

-- Add comments for documentation
COMMENT ON TABLE scholarships IS 'Scholarship opportunities for students';
COMMENT ON COLUMN scholarships.name IS 'Name of the scholarship';
COMMENT ON COLUMN scholarships.description IS 'Detailed description of the scholarship';
COMMENT ON COLUMN scholarships.amount IS 'Scholarship amount (can be monetary value or type like Full/Partial)';
COMMENT ON COLUMN scholarships.state IS 'State where scholarship is applicable';
COMMENT ON COLUMN scholarships.category IS 'Category of scholarship (e.g., Education, Sports, Arts)';
COMMENT ON COLUMN scholarships.income_limit IS 'Maximum annual income limit for eligibility';
COMMENT ON COLUMN scholarships.branch IS 'Applicable branches/fields of study';
COMMENT ON COLUMN scholarships.type IS 'Type of scholarship (Merit, Need-based, etc.)';
COMMENT ON COLUMN scholarships.eligibility IS 'Eligibility criteria details';
COMMENT ON COLUMN scholarships.documents_required IS 'List of documents required for application';
COMMENT ON COLUMN scholarships.application_link IS 'Link to apply for the scholarship';
COMMENT ON COLUMN scholarships.deadline IS 'Application deadline';
COMMENT ON COLUMN scholarships.posted_date IS 'Date when scholarship was posted';
COMMENT ON COLUMN scholarships.is_active IS 'Whether scholarship is currently active';
COMMENT ON COLUMN scholarships.tags IS 'Tags for categorization and search';