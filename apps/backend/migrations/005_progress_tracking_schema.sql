-- Progress Tracking System Migration
-- This migration creates all tables needed for the progress tracking system

-- Create progress table
CREATE TABLE IF NOT EXISTS progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  module_id UUID REFERENCES course_modules(id) ON DELETE CASCADE,
  progress_type VARCHAR(50) NOT NULL CHECK (progress_type IN ('course', 'module', 'quiz', 'video', 'reading')),
  progress_value INTEGER NOT NULL CHECK (progress_value >= 0 AND progress_value <= 100),
  completed_at TIMESTAMP,
  time_spent INTEGER DEFAULT 0, -- in seconds
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, course_id, module_id, progress_type)
);

-- Create indexes for progress table
CREATE INDEX IF NOT EXISTS idx_progress_user_id ON progress(user_id);
CREATE INDEX IF NOT EXISTS idx_progress_course_id ON progress(course_id);
CREATE INDEX IF NOT EXISTS idx_progress_module_id ON progress(module_id);
CREATE INDEX IF NOT EXISTS idx_progress_type ON progress(progress_type);
CREATE INDEX IF NOT EXISTS idx_progress_completed ON progress(completed_at) WHERE completed_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_progress_updated ON progress(updated_at);

-- Create learning_analytics table
CREATE TABLE IF NOT EXISTS learning_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  analytics_type VARCHAR(50) NOT NULL CHECK (analytics_type IN ('skill_progress', 'learning_velocity', 'engagement_pattern', 'performance_trend', 'goal_achievement')),
  timeframe VARCHAR(20) NOT NULL CHECK (timeframe IN ('daily', 'weekly', 'monthly', 'quarterly', 'yearly')),
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, analytics_type, timeframe, calculated_at::date)
);

-- Create indexes for learning_analytics table
CREATE INDEX IF NOT EXISTS idx_learning_analytics_user_id ON learning_analytics(user_id);
CREATE INDEX IF NOT EXISTS idx_learning_analytics_type ON learning_analytics(analytics_type);
CREATE INDEX IF NOT EXISTS idx_learning_analytics_timeframe ON learning_analytics(timeframe);
CREATE INDEX IF NOT EXISTS idx_learning_analytics_calculated ON learning_analytics(calculated_at);

-- Create achievements table
CREATE TABLE IF NOT EXISTS achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  achievement_type VARCHAR(50) NOT NULL CHECK (achievement_type IN ('course_completion', 'skill_mastery', 'streak', 'milestone', 'special')),
  title VARCHAR(200) NOT NULL,
  description TEXT,
  badge_icon VARCHAR(100),
  points INTEGER DEFAULT 0,
  criteria JSONB DEFAULT '{}'::jsonb,
  unlocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for achievements table
CREATE INDEX IF NOT EXISTS idx_achievements_user_id ON achievements(user_id);
CREATE INDEX IF NOT EXISTS idx_achievements_type ON achievements(achievement_type);
CREATE INDEX IF NOT EXISTS idx_achievements_unlocked ON achievements(unlocked_at);
CREATE INDEX IF NOT EXISTS idx_achievements_points ON achievements(points);

-- Create milestones table
CREATE TABLE IF NOT EXISTS milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  goal_id UUID REFERENCES goals(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  target_value INTEGER NOT NULL,
  current_value INTEGER DEFAULT 0,
  unit VARCHAR(50) DEFAULT 'count',
  completed_at TIMESTAMP,
  due_date DATE,
  priority VARCHAR(20) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for milestones table
CREATE INDEX IF NOT EXISTS idx_milestones_user_id ON milestones(user_id);
CREATE INDEX IF NOT EXISTS idx_milestones_goal_id ON milestones(goal_id);
CREATE INDEX IF NOT EXISTS idx_milestones_completed ON milestones(completed_at) WHERE completed_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_milestones_due_date ON milestones(due_date);
CREATE INDEX IF NOT EXISTS idx_milestones_priority ON milestones(priority);

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply triggers to tables that need updated_at
CREATE TRIGGER update_progress_updated_at BEFORE UPDATE ON progress
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_learning_analytics_updated_at BEFORE UPDATE ON learning_analytics
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_milestones_updated_at BEFORE UPDATE ON milestones
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert some sample achievement types for reference
INSERT INTO achievements (user_id, achievement_type, title, description, badge_icon, points, criteria) 
VALUES 
  -- Sample achievements (these will be created dynamically, but kept for reference)
  ('00000000-0000-0000-0000-000000000000', 'special', 'First Steps', 'Completed your first learning module', 'star', 10, '{"type": "first_completion"}'),
  ('00000000-0000-0000-0000-000000000000', 'streak', '7-Day Streak', 'Maintained a 7-day learning streak', 'fire', 50, '{"streak_days": 7}'),
  ('00000000-0000-0000-0000-000000000000', 'course_completion', 'Course Master', 'Completed your first course', 'graduation-cap', 100, '{"courses_completed": 1}'),
  ('00000000-0000-0000-0000-000000000000', 'skill_mastery', 'Skill Expert', 'Reached level 4 in any skill', 'trophy', 200, '{"skill_level": 4})
ON CONFLICT DO NOTHING;

-- Create view for user progress summary
CREATE OR REPLACE VIEW user_progress_summary AS
SELECT 
  u.id as user_id,
  u.name as user_name,
  COUNT(DISTINCT p.course_id) as courses_engaged,
  COUNT(CASE WHEN p.progress_value >= 100 THEN 1 END) as modules_completed,
  SUM(p.time_spent) as total_time_spent,
  COUNT(DISTINCT DATE(p.updated_at)) as active_days,
  AVG(p.progress_value) as avg_progress,
  COUNT(DISTINCT a.id) as total_achievements,
  SUM(a.points) as total_points,
  COUNT(DISTINCT s.skill_name) as total_skills,
  AVG(s.level) as avg_skill_level
FROM users u
LEFT JOIN progress p ON u.id = p.user_id
LEFT JOIN achievements a ON u.id = a.user_id
LEFT JOIN skills s ON u.id = s.user_id
GROUP BY u.id, u.name;

-- Create view for learning streaks
CREATE OR REPLACE VIEW user_learning_streaks AS
WITH daily_activity AS (
  SELECT 
    user_id,
    DATE(updated_at) as activity_date
  FROM progress 
  WHERE updated_at >= CURRENT_DATE - INTERVAL '365 days'
  GROUP BY user_id, DATE(updated_at)
),
streak_calculation AS (
  SELECT 
    user_id,
    activity_date,
    activity_date - ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY activity_date DESC)::INTEGER as streak_group
  FROM daily_activity
),
current_streaks AS (
  SELECT 
    user_id,
    COUNT(*) as streak_length,
    MIN(activity_date) as streak_start,
    MAX(activity_date) as streak_end
  FROM streak_calculation
  WHERE streak_group = (
    SELECT streak_group 
    FROM streak_calculation sc2 
    WHERE sc2.user_id = streak_calculation.user_id 
    AND sc2.activity_date = CURRENT_DATE
    LIMIT 1
  )
  GROUP BY user_id, streak_group
)
SELECT 
  da.user_id,
  COALESCE(cs.streak_length, 0) as current_streak,
  COUNT(DISTINCT da.activity_date) as total_active_days,
  MAX(da.activity_date) as last_activity_date,
  cs.streak_start,
  cs.streak_end
FROM daily_activity da
LEFT JOIN current_streaks cs ON da.user_id = cs.user_id
GROUP BY da.user_id, cs.streak_length, cs.streak_start, cs.streak_end;

COMMENT ON TABLE progress IS 'Tracks user progress through courses and modules';
COMMENT ON TABLE learning_analytics IS 'Stores calculated analytics data for users';
COMMENT ON TABLE achievements IS 'User achievements and badges';
COMMENT ON TABLE milestones IS 'User-defined milestones and goals';
COMMENT ON VIEW user_progress_summary IS 'Summary view of user progress across all activities';
COMMENT ON VIEW user_learning_streaks IS 'Calculates learning streaks for users';