-- Gamification System Schema
-- This migration creates tables for badges, achievements, leaderboards, and point system

-- Create badge definitions table
CREATE TABLE IF NOT EXISTS badge_definitions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    icon VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL CHECK (category IN ('learning', 'achievement', 'social', 'milestone', 'special')),
    rarity VARCHAR(20) DEFAULT 'common' CHECK (rarity IN ('common', 'uncommon', 'rare', 'epic', 'legendary')),
    points INTEGER DEFAULT 0,
    unlock_criteria JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create user badges table (many-to-many relationship)
CREATE TABLE IF NOT EXISTS user_badges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    badge_id UUID NOT NULL REFERENCES badge_definitions(id) ON DELETE CASCADE,
    earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    progress_data JSONB DEFAULT '{}'::jsonb,
    UNIQUE(user_id, badge_id)
);

-- Create user points table for tracking different point categories
CREATE TABLE IF NOT EXISTS user_points (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category VARCHAR(50) NOT NULL DEFAULT 'general',
    points INTEGER DEFAULT 0,
    lifetime_points INTEGER DEFAULT 0,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, category)
);

-- Create leaderboard entries table
CREATE TABLE IF NOT EXISTS leaderboard_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    leaderboard_type VARCHAR(50) NOT NULL,
    period VARCHAR(20) NOT NULL CHECK (period IN ('daily', 'weekly', 'monthly', 'all_time')),
    score INTEGER NOT NULL DEFAULT 0,
    rank_position INTEGER,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, leaderboard_type, period, period_start)
);

-- Create achievement unlock conditions table
CREATE TABLE IF NOT EXISTS achievement_conditions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    condition_type VARCHAR(50) NOT NULL,
    parameters JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create notification queue for achievements
CREATE TABLE IF NOT EXISTS achievement_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    notification_type VARCHAR(50) NOT NULL CHECK (notification_type IN ('badge_earned', 'achievement_unlocked', 'milestone_reached', 'leaderboard_position')),
    title VARCHAR(200) NOT NULL,
    message TEXT,
    data JSONB DEFAULT '{}'::jsonb,
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    read_at TIMESTAMP
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_badge_definitions_category ON badge_definitions(category);
CREATE INDEX IF NOT EXISTS idx_badge_definitions_rarity ON badge_definitions(rarity);
CREATE INDEX IF NOT EXISTS idx_badge_definitions_active ON badge_definitions(is_active);

CREATE INDEX IF NOT EXISTS idx_user_badges_user_id ON user_badges(user_id);
CREATE INDEX IF NOT EXISTS idx_user_badges_badge_id ON user_badges(badge_id);
CREATE INDEX IF NOT EXISTS idx_user_badges_earned_at ON user_badges(earned_at);

CREATE INDEX IF NOT EXISTS idx_user_points_user_id ON user_points(user_id);
CREATE INDEX IF NOT EXISTS idx_user_points_category ON user_points(category);
CREATE INDEX IF NOT EXISTS idx_user_points_points ON user_points(points DESC);

CREATE INDEX IF NOT EXISTS idx_leaderboard_entries_type_period ON leaderboard_entries(leaderboard_type, period);
CREATE INDEX IF NOT EXISTS idx_leaderboard_entries_score ON leaderboard_entries(score DESC);
CREATE INDEX IF NOT EXISTS idx_leaderboard_entries_rank ON leaderboard_entries(rank_position);
CREATE INDEX IF NOT EXISTS idx_leaderboard_entries_period_dates ON leaderboard_entries(period_start, period_end);

CREATE INDEX IF NOT EXISTS idx_achievement_notifications_user_id ON achievement_notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_achievement_notifications_unread ON achievement_notifications(user_id, is_read) WHERE is_read = false;
CREATE INDEX IF NOT EXISTS idx_achievement_notifications_created ON achievement_notifications(created_at);

-- Insert default badge definitions
INSERT INTO badge_definitions (name, title, description, icon, category, rarity, points, unlock_criteria) VALUES
-- Learning badges
('first_course', 'First Steps', 'Complete your first course', 'graduation-cap', 'learning', 'common', 50, '{"type": "course_completion", "count": 1}'),
('course_master', 'Course Master', 'Complete 10 courses', 'trophy', 'learning', 'rare', 500, '{"type": "course_completion", "count": 10}'),
('skill_explorer', 'Skill Explorer', 'Learn 5 different skills', 'compass', 'learning', 'uncommon', 200, '{"type": "skill_learning", "count": 5}'),
('knowledge_seeker', 'Knowledge Seeker', 'Spend 100 hours learning', 'book-open', 'learning', 'epic', 1000, '{"type": "learning_time", "hours": 100}'),

-- Achievement badges
('early_bird', 'Early Bird', 'Complete a lesson before 8 AM', 'sunrise', 'achievement', 'uncommon', 100, '{"type": "early_completion", "time": "08:00"}'),
('night_owl', 'Night Owl', 'Complete a lesson after 10 PM', 'moon', 'achievement', 'uncommon', 100, '{"type": "late_completion", "time": "22:00"}'),
('perfectionist', 'Perfectionist', 'Score 100% on 5 quizzes', 'star', 'achievement', 'rare', 300, '{"type": "perfect_score", "count": 5}'),
('speed_learner', 'Speed Learner', 'Complete a course in under 2 hours', 'zap', 'achievement', 'epic', 400, '{"type": "fast_completion", "max_hours": 2}'),

-- Social badges
('helpful_peer', 'Helpful Peer', 'Help 10 other students in forums', 'users', 'social', 'uncommon', 250, '{"type": "forum_help", "count": 10}'),
('mentor', 'Mentor', 'Become a mentor and help 5 students', 'user-check', 'social', 'rare', 500, '{"type": "mentorship", "students": 5}'),
('community_leader', 'Community Leader', 'Get 100 likes on forum posts', 'heart', 'social', 'epic', 750, '{"type": "forum_likes", "count": 100}'),

-- Milestone badges
('streak_warrior', 'Streak Warrior', 'Maintain a 30-day learning streak', 'fire', 'milestone', 'rare', 600, '{"type": "learning_streak", "days": 30}'),
('dedication', 'Dedication', 'Learn for 100 consecutive days', 'calendar', 'milestone', 'legendary', 1500, '{"type": "learning_streak", "days": 100}'),
('goal_crusher', 'Goal Crusher', 'Complete 5 personal goals', 'target', 'milestone', 'rare', 400, '{"type": "goals_completed", "count": 5}'),

-- Special badges
('beta_tester', 'Beta Tester', 'Join during beta period', 'flask', 'special', 'legendary', 1000, '{"type": "early_adopter", "before_date": "2024-12-31"}'),
('feedback_champion', 'Feedback Champion', 'Provide 20 course reviews', 'message-circle', 'special', 'epic', 300, '{"type": "reviews_given", "count": 20}')

ON CONFLICT (name) DO NOTHING;

-- Insert default achievement conditions
INSERT INTO achievement_conditions (name, description, condition_type, parameters) VALUES
('course_completion', 'User completes a course', 'course_completion', '{"required_progress": 100}'),
('quiz_perfect_score', 'User scores 100% on a quiz', 'quiz_score', '{"min_score": 100}'),
('learning_streak', 'User maintains daily learning activity', 'streak', '{"activity_type": "learning"}'),
('skill_level_up', 'User increases skill level', 'skill_progress', '{"min_level": 1}'),
('forum_participation', 'User participates in forum discussions', 'forum_activity', '{"min_posts": 1}'),
('goal_completion', 'User completes a personal goal', 'goal_completion', '{"status": "completed"}'),
('time_spent_learning', 'User spends time in learning activities', 'time_tracking', '{"min_minutes": 60}')

ON CONFLICT (name) DO NOTHING;