const Skill = require('../models/Skill');
const Progress = require('../models/Progress');
const Achievement = require('../models/Achievement');
const { pgPool } = require('../config/database');

class SkillAssessmentService {
  // Assess skill level based on learning progress and quiz performance
  static async assessSkillLevel(userId, skillName, assessmentData = {}) {
    try {
      const { quizScores = [], courseCompletions = [], timeSpent = 0, practiceActivities = [] } = assessmentData;

      // Calculate base score from different factors
      const quizScore = this.calculateQuizScore(quizScores);
      const completionScore = this.calculateCompletionScore(courseCompletions);
      const practiceScore = this.calculatePracticeScore(practiceActivities);
      const consistencyScore = await this.calculateConsistencyScore(userId, skillName);

      // Weighted scoring algorithm
      const weights = {
        quiz: 0.4,        // Quiz performance is most important
        completion: 0.3,  // Course completion shows commitment
        practice: 0.2,    // Practice activities show application
        consistency: 0.1  // Consistency shows retention
      };

      const totalScore = (
        quizScore * weights.quiz +
        completionScore * weights.completion +
        practiceScore * weights.practice +
        consistencyScore * weights.consistency
      );

      // Convert to 1-5 skill level
      const skillLevel = this.scoreToSkillLevel(totalScore);

      // Update or create skill record
      const existingSkill = await Skill.findByUserId(userId);
      const userSkill = existingSkill.find(skill => skill.skillName === skillName);

      let updatedSkill;
      if (userSkill) {
        updatedSkill = await userSkill.update({ 
          level: skillLevel, 
          verified: totalScore >= 80 // Auto-verify if score is high enough
        });
      } else {
        updatedSkill = await Skill.create({
          userId,
          skillName,
          level: skillLevel,
          verified: totalScore >= 80
        });
      }

      // Check for skill mastery achievement
      if (skillLevel >= 4) {
        await Achievement.checkSkillMastery(userId, skillName);
      }

      return {
        skill: updatedSkill,
        assessment: {
          totalScore: Math.round(totalScore),
          breakdown: {
            quiz: Math.round(quizScore),
            completion: Math.round(completionScore),
            practice: Math.round(practiceScore),
            consistency: Math.round(consistencyScore)
          },
          level: skillLevel,
          verified: totalScore >= 80
        }
      };
    } catch (error) {
      throw error;
    }
  }

  // Calculate quiz performance score (0-100)
  static calculateQuizScore(quizScores) {
    if (quizScores.length === 0) return 0;

    // Weight recent quizzes more heavily
    const weightedScores = quizScores.map((score, index) => {
      const recencyWeight = Math.pow(0.9, quizScores.length - index - 1);
      return score * recencyWeight;
    });

    const averageScore = weightedScores.reduce((sum, score) => sum + score, 0) / weightedScores.length;
    
    // Bonus for improvement trend
    if (quizScores.length >= 3) {
      const recentAvg = quizScores.slice(-3).reduce((sum, score) => sum + score, 0) / 3;
      const earlierAvg = quizScores.slice(0, -3).reduce((sum, score) => sum + score, 0) / Math.max(1, quizScores.length - 3);
      
      if (recentAvg > earlierAvg) {
        return Math.min(100, averageScore * 1.1); // 10% bonus for improvement
      }
    }

    return Math.min(100, averageScore);
  }

  // Calculate course completion score (0-100)
  static calculateCompletionScore(courseCompletions) {
    if (courseCompletions.length === 0) return 0;

    let totalScore = 0;
    let totalWeight = 0;

    courseCompletions.forEach(completion => {
      const { difficulty, completionPercentage, timeToComplete, expectedTime } = completion;
      
      // Base score from completion percentage
      let score = completionPercentage;
      
      // Difficulty multiplier
      const difficultyMultiplier = {
        'beginner': 1.0,
        'intermediate': 1.2,
        'advanced': 1.5
      };
      score *= (difficultyMultiplier[difficulty] || 1.0);
      
      // Time efficiency bonus/penalty
      if (timeToComplete && expectedTime) {
        const efficiency = expectedTime / timeToComplete;
        if (efficiency > 1.2) {
          score *= 1.1; // Bonus for completing faster than expected
        } else if (efficiency < 0.8) {
          score *= 0.9; // Small penalty for taking much longer
        }
      }
      
      totalScore += score;
      totalWeight += (difficultyMultiplier[difficulty] || 1.0);
    });

    return Math.min(100, totalScore / totalWeight);
  }

  // Calculate practice activity score (0-100)
  static calculatePracticeScore(practiceActivities) {
    if (practiceActivities.length === 0) return 0;

    let totalScore = 0;
    practiceActivities.forEach(activity => {
      const { type, success, attempts, complexity } = activity;
      
      let score = (success / attempts) * 100;
      
      // Complexity bonus
      const complexityMultiplier = {
        'basic': 1.0,
        'intermediate': 1.3,
        'advanced': 1.6
      };
      score *= (complexityMultiplier[complexity] || 1.0);
      
      // Activity type weighting
      const typeWeight = {
        'coding': 1.5,
        'problem_solving': 1.4,
        'project': 1.6,
        'exercise': 1.0
      };
      score *= (typeWeight[type] || 1.0);
      
      totalScore += score;
    });

    return Math.min(100, totalScore / practiceActivities.length);
  }

  // Calculate consistency score based on learning patterns (0-100)
  static async calculateConsistencyScore(userId, skillName) {
    try {
      const query = `
        SELECT 
          DATE(updated_at) as learning_date,
          COUNT(*) as activities
        FROM progress p
        JOIN course_modules cm ON p.module_id = cm.id
        JOIN courses c ON p.course_id = c.id
        WHERE p.user_id = $1 
        AND ($2 = ANY(c.skills::text[]) OR c.category ILIKE '%' || $2 || '%')
        AND p.updated_at >= CURRENT_DATE - INTERVAL '30 days'
        GROUP BY DATE(updated_at)
        ORDER BY learning_date
      `;

      const result = await pgPool.query(query, [userId, skillName]);
      const learningDays = result.rows;

      if (learningDays.length === 0) return 0;

      // Calculate consistency metrics
      const totalDays = 30;
      const activeDays = learningDays.length;
      const consistencyRatio = activeDays / totalDays;

      // Check for learning streaks
      let currentStreak = 0;
      let maxStreak = 0;
      let lastDate = null;

      learningDays.forEach(day => {
        const currentDate = new Date(day.learning_date);
        
        if (lastDate && (currentDate - lastDate) / (1000 * 60 * 60 * 24) === 1) {
          currentStreak++;
        } else {
          currentStreak = 1;
        }
        
        maxStreak = Math.max(maxStreak, currentStreak);
        lastDate = currentDate;
      });

      // Score based on consistency ratio and streak length
      const baseScore = consistencyRatio * 70; // Up to 70 points for regular activity
      const streakBonus = Math.min(30, maxStreak * 3); // Up to 30 points for streaks

      return Math.min(100, baseScore + streakBonus);
    } catch (error) {
      console.error('Error calculating consistency score:', error);
      return 0;
    }
  }

  // Convert numerical score to skill level (1-5)
  static scoreToSkillLevel(score) {
    if (score >= 90) return 5; // Expert
    if (score >= 75) return 4; // Advanced
    if (score >= 60) return 3; // Intermediate
    if (score >= 40) return 2; // Beginner+
    return 1; // Beginner
  }

  // Get skill level description
  static getSkillLevelDescription(level) {
    const descriptions = {
      1: 'Beginner - Just starting to learn the basics',
      2: 'Developing - Understanding fundamental concepts',
      3: 'Intermediate - Can apply knowledge in familiar situations',
      4: 'Advanced - Can solve complex problems independently',
      5: 'Expert - Can teach others and innovate in this area'
    };
    return descriptions[level] || 'Unknown level';
  }

  // Recommend skill improvement actions
  static async recommendSkillImprovement(userId, skillName) {
    try {
      const userSkills = await Skill.findByUserId(userId);
      const skill = userSkills.find(s => s.skillName === skillName);
      
      if (!skill) {
        return {
          recommendations: [
            'Start with beginner-level courses in this skill area',
            'Take a skill assessment quiz to establish baseline',
            'Join study groups or forums related to this skill'
          ]
        };
      }

      const level = skill.level;
      const recommendations = [];

      // Level-specific recommendations
      switch (level) {
        case 1:
          recommendations.push(
            'Complete foundational courses in this skill area',
            'Practice with guided exercises and tutorials',
            'Watch educational videos and read introductory materials'
          );
          break;
        case 2:
          recommendations.push(
            'Work on hands-on projects to apply your knowledge',
            'Take intermediate-level courses',
            'Join peer study groups for collaborative learning'
          );
          break;
        case 3:
          recommendations.push(
            'Tackle real-world problems and case studies',
            'Mentor beginners to reinforce your understanding',
            'Explore advanced topics and specializations'
          );
          break;
        case 4:
          recommendations.push(
            'Lead projects and share knowledge with others',
            'Contribute to open-source projects or communities',
            'Stay updated with latest trends and innovations'
          );
          break;
        case 5:
          recommendations.push(
            'Create educational content and teach others',
            'Research and develop new approaches',
            'Mentor other learners and professionals'
          );
          break;
      }

      // Get skill gap analysis
      const skillGaps = await this.analyzeSkillGaps(userId, skillName);
      
      return {
        currentLevel: level,
        levelDescription: this.getSkillLevelDescription(level),
        recommendations,
        skillGaps,
        nextMilestone: level < 5 ? `Reach level ${level + 1}` : 'Maintain expertise and help others'
      };
    } catch (error) {
      throw error;
    }
  }

  // Analyze skill gaps compared to career requirements
  static async analyzeSkillGaps(userId, skillName) {
    try {
      // This would integrate with career recommendation service
      // For now, return basic gap analysis
      const userSkills = await Skill.findByUserId(userId);
      const skill = userSkills.find(s => s.skillName === skillName);
      
      const currentLevel = skill ? skill.level : 0;
      const industryAverage = 3; // This would come from industry data
      const targetLevel = 4; // This would come from career goals
      
      return {
        currentLevel,
        industryAverage,
        targetLevel,
        gap: Math.max(0, targetLevel - currentLevel),
        status: currentLevel >= targetLevel ? 'on_track' : 'needs_improvement'
      };
    } catch (error) {
      throw error;
    }
  }

  // Batch assess multiple skills
  static async batchAssessSkills(userId, skillAssessments) {
    const results = [];
    
    for (const assessment of skillAssessments) {
      try {
        const result = await this.assessSkillLevel(userId, assessment.skillName, assessment.data);
        results.push(result);
      } catch (error) {
        results.push({
          skillName: assessment.skillName,
          error: error.message
        });
      }
    }
    
    return results;
  }
}

module.exports = SkillAssessmentService;