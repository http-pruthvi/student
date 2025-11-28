// Common skills and categories for the Career Education Advisor platform

const SKILL_CATEGORIES = {
  TECHNICAL: 'Technical',
  COMMUNICATION: 'Communication',
  LEADERSHIP: 'Leadership',
  CREATIVE: 'Creative',
  ANALYTICAL: 'Analytical',
  INTERPERSONAL: 'Interpersonal',
  DOMAIN_SPECIFIC: 'Domain Specific',
};

const COMMON_SKILLS = {
  // Technical Skills
  PROGRAMMING: 'Programming',
  WEB_DEVELOPMENT: 'Web Development',
  DATA_ANALYSIS: 'Data Analysis',
  DIGITAL_MARKETING: 'Digital Marketing',
  GRAPHIC_DESIGN: 'Graphic Design',
  
  // Communication Skills
  PUBLIC_SPEAKING: 'Public Speaking',
  WRITING: 'Writing',
  PRESENTATION: 'Presentation',
  LANGUAGE_PROFICIENCY: 'Language Proficiency',
  
  // Leadership Skills
  TEAM_MANAGEMENT: 'Team Management',
  PROJECT_MANAGEMENT: 'Project Management',
  DECISION_MAKING: 'Decision Making',
  STRATEGIC_THINKING: 'Strategic Thinking',
  
  // Analytical Skills
  PROBLEM_SOLVING: 'Problem Solving',
  CRITICAL_THINKING: 'Critical Thinking',
  RESEARCH: 'Research',
  MATHEMATICS: 'Mathematics',
  
  // Creative Skills
  INNOVATION: 'Innovation',
  DESIGN_THINKING: 'Design Thinking',
  ARTISTIC_ABILITY: 'Artistic Ability',
  CREATIVE_WRITING: 'Creative Writing',
  
  // Interpersonal Skills
  TEAMWORK: 'Teamwork',
  EMPATHY: 'Empathy',
  NETWORKING: 'Networking',
  CONFLICT_RESOLUTION: 'Conflict Resolution',
};

const SKILL_LEVELS = {
  BEGINNER: 1,
  BASIC: 2,
  INTERMEDIATE: 3,
  ADVANCED: 4,
  EXPERT: 5,
};

const SKILL_LEVEL_LABELS = {
  [SKILL_LEVELS.BEGINNER]: 'Beginner',
  [SKILL_LEVELS.BASIC]: 'Basic',
  [SKILL_LEVELS.INTERMEDIATE]: 'Intermediate',
  [SKILL_LEVELS.ADVANCED]: 'Advanced',
  [SKILL_LEVELS.EXPERT]: 'Expert',
};

module.exports = {
  SKILL_CATEGORIES,
  COMMON_SKILLS,
  SKILL_LEVELS,
  SKILL_LEVEL_LABELS,
};