const UserProfile = require('../models/UserProfile');
const Skill = require('../models/Skill');
const Goal = require('../models/Goal');

class CareerRecommendationService {
    constructor() {
        // Career database with skills, education requirements, and growth prospects
        this.careerDatabase = this.initializeCareerDatabase();

        // Skill importance weights for different career categories
        this.skillWeights = this.initializeSkillWeights();

        // Interest-to-career mappings
        this.interestMappings = this.initializeInterestMappings();
    }

    /**
     * Initialize career database with Indian job market focus
     */
    initializeCareerDatabase() {
        return {
            'software-engineer': {
                title: 'Software Engineer',
                category: 'Technology',
                description: 'Design, develop, and maintain software applications and systems',
                requiredSkills: ['programming', 'problem-solving', 'algorithms', 'data-structures'],
                preferredSkills: ['javascript', 'python', 'java', 'react', 'nodejs', 'databases'],
                educationLevel: ['bachelor', 'master'],
                subjects: ['computer-science', 'information-technology', 'mathematics'],
                growthProspects: 'high',
                averageSalary: { min: 400000, max: 2000000 },
                demandLevel: 'very-high',
                workEnvironment: 'office/remote',
                careerPath: ['junior-developer', 'senior-developer', 'tech-lead', 'architect']
            },
            'data-scientist': {
                title: 'Data Scientist',
                category: 'Technology',
                description: 'Analyze complex data to help organizations make informed decisions',
                requiredSkills: ['statistics', 'programming', 'data-analysis', 'machine-learning'],
                preferredSkills: ['python', 'r', 'sql', 'tableau', 'tensorflow', 'pandas'],
                educationLevel: ['bachelor', 'master', 'phd'],
                subjects: ['mathematics', 'statistics', 'computer-science', 'economics'],
                growthProspects: 'very-high',
                averageSalary: { min: 600000, max: 3000000 },
                demandLevel: 'very-high',
                workEnvironment: 'office/remote',
                careerPath: ['data-analyst', 'data-scientist', 'senior-data-scientist', 'chief-data-officer']
            },
            'digital-marketing-specialist': {
                title: 'Digital Marketing Specialist',
                category: 'Marketing',
                description: 'Develop and execute digital marketing strategies across various platforms',
                requiredSkills: ['marketing', 'communication', 'analytics', 'creativity'],
                preferredSkills: ['seo', 'social-media', 'content-marketing', 'google-ads', 'email-marketing'],
                educationLevel: ['bachelor'],
                subjects: ['marketing', 'business', 'communications', 'psychology'],
                growthProspects: 'high',
                averageSalary: { min: 300000, max: 1200000 },
                demandLevel: 'high',
                workEnvironment: 'office/remote',
                careerPath: ['marketing-executive', 'marketing-specialist', 'marketing-manager', 'marketing-director']
            },
            'financial-analyst': {
                title: 'Financial Analyst',
                category: 'Finance',
                description: 'Analyze financial data and market trends to guide investment decisions',
                requiredSkills: ['financial-analysis', 'mathematics', 'critical-thinking', 'attention-to-detail'],
                preferredSkills: ['excel', 'financial-modeling', 'valuation', 'risk-assessment', 'bloomberg'],
                educationLevel: ['bachelor', 'master'],
                subjects: ['finance', 'economics', 'accounting', 'mathematics'],
                growthProspects: 'high',
                averageSalary: { min: 400000, max: 1800000 },
                demandLevel: 'high',
                workEnvironment: 'office',
                careerPath: ['junior-analyst', 'financial-analyst', 'senior-analyst', 'portfolio-manager']
            },
            'mechanical-engineer': {
                title: 'Mechanical Engineer',
                category: 'Engineering',
                description: 'Design, develop, and test mechanical devices and systems',
                requiredSkills: ['engineering-design', 'problem-solving', 'mathematics', 'physics'],
                preferredSkills: ['cad', 'autocad', 'solidworks', 'manufacturing', 'thermodynamics'],
                educationLevel: ['bachelor', 'master'],
                subjects: ['mechanical-engineering', 'physics', 'mathematics'],
                growthProspects: 'medium',
                averageSalary: { min: 350000, max: 1500000 },
                demandLevel: 'medium',
                workEnvironment: 'office/field',
                careerPath: ['junior-engineer', 'mechanical-engineer', 'senior-engineer', 'engineering-manager']
            },
            'doctor': {
                title: 'Medical Doctor',
                category: 'Healthcare',
                description: 'Diagnose and treat patients, promote health and prevent disease',
                requiredSkills: ['medical-knowledge', 'empathy', 'communication', 'critical-thinking'],
                preferredSkills: ['diagnosis', 'patient-care', 'medical-procedures', 'research'],
                educationLevel: ['mbbs', 'md', 'ms'],
                subjects: ['biology', 'chemistry', 'physics', 'medical-science'],
                growthProspects: 'high',
                averageSalary: { min: 600000, max: 5000000 },
                demandLevel: 'high',
                workEnvironment: 'hospital/clinic',
                careerPath: ['intern', 'resident', 'specialist', 'consultant']
            },
            'teacher': {
                title: 'Teacher/Educator',
                category: 'Education',
                description: 'Educate and inspire students following NEP 2020 guidelines',
                requiredSkills: ['teaching', 'communication', 'patience', 'subject-expertise'],
                preferredSkills: ['curriculum-design', 'classroom-management', 'educational-technology', 'assessment'],
                educationLevel: ['bachelor', 'master', 'b.ed', 'm.ed'],
                subjects: ['education', 'subject-specialization'],
                growthProspects: 'medium',
                averageSalary: { min: 250000, max: 800000 },
                demandLevel: 'high',
                workEnvironment: 'school/college',
                careerPath: ['trainee-teacher', 'teacher', 'senior-teacher', 'principal']
            },
            'civil-engineer': {
                title: 'Civil Engineer',
                category: 'Engineering',
                description: 'Design and oversee construction of infrastructure projects',
                requiredSkills: ['engineering-design', 'project-management', 'mathematics', 'physics'],
                preferredSkills: ['autocad', 'structural-analysis', 'construction-management', 'surveying'],
                educationLevel: ['bachelor', 'master'],
                subjects: ['civil-engineering', 'mathematics', 'physics'],
                growthProspects: 'medium',
                averageSalary: { min: 300000, max: 1200000 },
                demandLevel: 'medium',
                workEnvironment: 'office/field',
                careerPath: ['junior-engineer', 'civil-engineer', 'project-engineer', 'project-manager']
            }
        };
    }

    /**
     * Initialize skill importance weights for different career categories
     */
    initializeSkillWeights() {
        return {
            'Technology': {
                'programming': 0.9,
                'problem-solving': 0.8,
                'mathematics': 0.7,
                'algorithms': 0.8,
                'data-structures': 0.8,
                'communication': 0.6
            },
            'Engineering': {
                'mathematics': 0.9,
                'physics': 0.8,
                'problem-solving': 0.8,
                'engineering-design': 0.9,
                'project-management': 0.7
            },
            'Healthcare': {
                'medical-knowledge': 0.9,
                'empathy': 0.8,
                'communication': 0.8,
                'critical-thinking': 0.8,
                'attention-to-detail': 0.7
            },
            'Finance': {
                'financial-analysis': 0.9,
                'mathematics': 0.8,
                'critical-thinking': 0.8,
                'attention-to-detail': 0.7,
                'communication': 0.6
            },
            'Marketing': {
                'communication': 0.9,
                'creativity': 0.8,
                'analytics': 0.7,
                'marketing': 0.9,
                'social-media': 0.6
            },
            'Education': {
                'teaching': 0.9,
                'communication': 0.9,
                'patience': 0.8,
                'subject-expertise': 0.8,
                'empathy': 0.7
            }
        };
    }

    /**
     * Initialize interest-to-career mappings
     */
    initializeInterestMappings() {
        return {
            'technology': ['software-engineer', 'data-scientist'],
            'programming': ['software-engineer', 'data-scientist'],
            'computers': ['software-engineer', 'data-scientist'],
            'mathematics': ['data-scientist', 'financial-analyst', 'mechanical-engineer'],
            'finance': ['financial-analyst'],
            'business': ['financial-analyst', 'digital-marketing-specialist'],
            'marketing': ['digital-marketing-specialist'],
            'engineering': ['mechanical-engineer', 'civil-engineer'],
            'healthcare': ['doctor'],
            'medicine': ['doctor'],
            'teaching': ['teacher'],
            'education': ['teacher'],
            'helping-others': ['doctor', 'teacher'],
            'research': ['data-scientist', 'doctor'],
            'creativity': ['digital-marketing-specialist'],
            'problem-solving': ['software-engineer', 'mechanical-engineer', 'civil-engineer']
        };
    }

    /**
     * Analyze user profile and generate career recommendations
     * @param {string} userId - User ID
     * @returns {Promise<Object>} - Career recommendations with analysis
     */
    async generateRecommendations(userId) {
        try {
            // Get user profile and skills
            const userProfile = await UserProfile.findByUserId(userId);
            const userSkills = await Skill.findByUserId(userId);
            const userGoals = await Goal.findByUserId(userId, 'active');

            if (!userProfile) {
                throw new Error('User profile not found');
            }

            // Analyze user profile
            const profileAnalysis = this.analyzeUserProfile(userProfile, userSkills, userGoals);

            // Generate career matches
            const careerMatches = this.generateCareerMatches(profileAnalysis);

            // Calculate skill gaps for top recommendations
            const topRecommendations = careerMatches.slice(0, 5);
            const recommendationsWithSkillGaps = await Promise.all(
                topRecommendations.map(async (recommendation) => {
                    const skillGaps = this.calculateSkillGaps(
                        profileAnalysis.skillsMap,
                        this.careerDatabase[recommendation.careerId]
                    );
                    return {
                        ...recommendation,
                        skillGaps
                    };
                })
            );

            return {
                userId,
                profileAnalysis,
                recommendations: recommendationsWithSkillGaps,
                totalCareersAnalyzed: Object.keys(this.careerDatabase).length,
                generatedAt: new Date().toISOString()
            };

        } catch (error) {
            console.error('Error generating career recommendations:', error);
            throw error;
        }
    }

    /**
     * Analyze user profile to extract key characteristics
     * @param {Object} userProfile - User profile data
     * @param {Array} userSkills - User skills array
     * @param {Array} userGoals - User goals array
     * @returns {Object} - Profile analysis
     */
    analyzeUserProfile(userProfile, userSkills, userGoals) {
        // Create skills map for easy lookup
        const skillsMap = {};
        userSkills.forEach(skill => {
            skillsMap[skill.skillName.toLowerCase()] = {
                level: skill.level,
                verified: skill.verified
            };
        });

        // Analyze interests
        const interests = userProfile.interests.map(interest => interest.toLowerCase());

        // Analyze subjects
        const subjects = userProfile.subjects.map(subject => subject.toLowerCase());

        // Analyze career aspirations
        const aspirations = userProfile.careerAspirations.map(aspiration => aspiration.toLowerCase());

        // Calculate overall skill level
        const totalSkillLevel = userSkills.reduce((sum, skill) => sum + skill.level, 0);
        const averageSkillLevel = userSkills.length > 0 ? totalSkillLevel / userSkills.length : 0;

        // Identify skill strengths (level 4-5)
        const strengths = userSkills
            .filter(skill => skill.level >= 4)
            .map(skill => skill.skillName.toLowerCase());

        // Identify areas for improvement (level 1-2)
        const improvementAreas = userSkills
            .filter(skill => skill.level <= 2)
            .map(skill => skill.skillName.toLowerCase());

        return {
            skillsMap,
            interests,
            subjects,
            aspirations,
            averageSkillLevel,
            totalSkills: userSkills.length,
            strengths,
            improvementAreas,
            academicLevel: userProfile.academicPerformance?.level || 'unknown',
            academicGrade: userProfile.academicPerformance?.grade || 0
        };
    }

    /**
     * Generate career matches based on profile analysis
     * @param {Object} profileAnalysis - Analyzed user profile
     * @returns {Array} - Sorted array of career recommendations
     */
    generateCareerMatches(profileAnalysis) {
        const recommendations = [];

        // Iterate through each career in the database
        Object.entries(this.careerDatabase).forEach(([careerId, career]) => {
            const score = this.calculateCareerMatchScore(profileAnalysis, career);

            if (score > 0.3) { // Only include careers with reasonable match
                recommendations.push({
                    careerId,
                    career,
                    score,
                    matchReasons: this.generateMatchReasons(profileAnalysis, career, score)
                });
            }
        });

        // Sort by score (highest first)
        return recommendations.sort((a, b) => b.score - a.score);
    }

    /**
     * Calculate career match score based on multiple factors
     * @param {Object} profileAnalysis - Analyzed user profile
     * @param {Object} career - Career data
     * @returns {number} - Match score between 0 and 1
     */
    calculateCareerMatchScore(profileAnalysis, career) {
        let totalScore = 0;
        let weightSum = 0;

        // 1. Skills match (40% weight)
        const skillsScore = this.calculateSkillsMatchScore(profileAnalysis.skillsMap, career);
        totalScore += skillsScore * 0.4;
        weightSum += 0.4;

        // 2. Interests match (25% weight)
        const interestsScore = this.calculateInterestsMatchScore(profileAnalysis.interests, career);
        totalScore += interestsScore * 0.25;
        weightSum += 0.25;

        // 3. Subjects match (20% weight)
        const subjectsScore = this.calculateSubjectsMatchScore(profileAnalysis.subjects, career);
        totalScore += subjectsScore * 0.2;
        weightSum += 0.2;

        // 4. Career aspirations match (15% weight)
        const aspirationsScore = this.calculateAspirationsMatchScore(profileAnalysis.aspirations, career);
        totalScore += aspirationsScore * 0.15;
        weightSum += 0.15;

        return weightSum > 0 ? totalScore / weightSum : 0;
    }

    /**
     * Calculate skills match score
     * @param {Object} userSkills - User skills map
     * @param {Object} career - Career data
     * @returns {number} - Skills match score
     */
    calculateSkillsMatchScore(userSkills, career) {
        const requiredSkills = career.requiredSkills || [];
        const preferredSkills = career.preferredSkills || [];
        const allCareerSkills = [...requiredSkills, ...preferredSkills];

        if (allCareerSkills.length === 0) return 0;

        let matchScore = 0;
        let totalPossibleScore = 0;

        // Check required skills (higher weight)
        requiredSkills.forEach(skill => {
            const skillKey = skill.toLowerCase();
            const userSkill = userSkills[skillKey];

            if (userSkill) {
                matchScore += userSkill.level * 0.2; // Required skills have higher weight
                if (userSkill.verified) {
                    matchScore += 0.1; // Bonus for verified skills
                }
            }
            totalPossibleScore += 1.0; // Max possible score per required skill
        });

        // Check preferred skills (lower weight)
        preferredSkills.forEach(skill => {
            const skillKey = skill.toLowerCase();
            const userSkill = userSkills[skillKey];

            if (userSkill) {
                matchScore += userSkill.level * 0.1; // Preferred skills have lower weight
                if (userSkill.verified) {
                    matchScore += 0.05; // Smaller bonus for verified preferred skills
                }
            }
            totalPossibleScore += 0.5; // Max possible score per preferred skill
        });

        return totalPossibleScore > 0 ? Math.min(matchScore / totalPossibleScore, 1) : 0;
    }

    /**
     * Calculate interests match score
     * @param {Array} userInterests - User interests
     * @param {Object} career - Career data
     * @returns {number} - Interests match score
     */
    calculateInterestsMatchScore(userInterests, career) {
        if (userInterests.length === 0) return 0;

        let matchCount = 0;

        userInterests.forEach(interest => {
            const relatedCareers = this.interestMappings[interest] || [];
            const careerKey = Object.keys(this.careerDatabase).find(key =>
                this.careerDatabase[key] === career
            );

            if (relatedCareers.includes(careerKey)) {
                matchCount++;
            }

            // Also check if interest matches career category or title
            const careerTitle = career.title.toLowerCase();
            const careerCategory = career.category.toLowerCase();

            if (careerTitle.includes(interest) || careerCategory.includes(interest)) {
                matchCount += 0.5;
            }
        });

        return Math.min(matchCount / userInterests.length, 1);
    }

    /**
     * Calculate subjects match score
     * @param {Array} userSubjects - User subjects
     * @param {Object} career - Career data
     * @returns {number} - Subjects match score
     */
    calculateSubjectsMatchScore(userSubjects, career) {
        const careerSubjects = career.subjects || [];

        if (userSubjects.length === 0 || careerSubjects.length === 0) return 0;

        let matchCount = 0;

        userSubjects.forEach(userSubject => {
            careerSubjects.forEach(careerSubject => {
                if (userSubject.includes(careerSubject.toLowerCase()) ||
                    careerSubject.toLowerCase().includes(userSubject)) {
                    matchCount++;
                }
            });
        });

        return Math.min(matchCount / Math.max(userSubjects.length, careerSubjects.length), 1);
    }

    /**
     * Calculate career aspirations match score
     * @param {Array} userAspirations - User career aspirations
     * @param {Object} career - Career data
     * @returns {number} - Aspirations match score
     */
    calculateAspirationsMatchScore(userAspirations, career) {
        if (userAspirations.length === 0) return 0;

        let matchScore = 0;

        userAspirations.forEach(aspiration => {
            const careerTitle = career.title.toLowerCase();
            const careerCategory = career.category.toLowerCase();

            if (careerTitle.includes(aspiration) || aspiration.includes(careerTitle)) {
                matchScore += 1;
            } else if (careerCategory.includes(aspiration) || aspiration.includes(careerCategory)) {
                matchScore += 0.5;
            }
        });

        return Math.min(matchScore / userAspirations.length, 1);
    }

    /**
     * Calculate skill gaps for a specific career
     * @param {Object} userSkills - User skills map
     * @param {Object} career - Career data
     * @returns {Array} - Array of skill gaps
     */
    calculateSkillGaps(userSkills, career) {
        const skillGaps = [];
        const requiredSkills = career.requiredSkills || [];
        const preferredSkills = career.preferredSkills || [];

        // Check required skills gaps
        requiredSkills.forEach(skill => {
            const skillKey = skill.toLowerCase();
            const userSkill = userSkills[skillKey];
            const requiredLevel = 4; // Assume level 4 is required for required skills

            if (!userSkill) {
                skillGaps.push({
                    skill: skill,
                    type: 'required',
                    currentLevel: 0,
                    requiredLevel: requiredLevel,
                    gap: requiredLevel,
                    priority: 'high'
                });
            } else if (userSkill.level < requiredLevel) {
                skillGaps.push({
                    skill: skill,
                    type: 'required',
                    currentLevel: userSkill.level,
                    requiredLevel: requiredLevel,
                    gap: requiredLevel - userSkill.level,
                    priority: userSkill.level <= 2 ? 'high' : 'medium'
                });
            }
        });

        // Check preferred skills gaps
        preferredSkills.forEach(skill => {
            const skillKey = skill.toLowerCase();
            const userSkill = userSkills[skillKey];
            const preferredLevel = 3; // Assume level 3 is preferred for preferred skills

            if (!userSkill) {
                skillGaps.push({
                    skill: skill,
                    type: 'preferred',
                    currentLevel: 0,
                    requiredLevel: preferredLevel,
                    gap: preferredLevel,
                    priority: 'low'
                });
            } else if (userSkill.level < preferredLevel) {
                skillGaps.push({
                    skill: skill,
                    type: 'preferred',
                    currentLevel: userSkill.level,
                    requiredLevel: preferredLevel,
                    gap: preferredLevel - userSkill.level,
                    priority: 'low'
                });
            }
        });

        // Sort by priority and gap size
        return skillGaps.sort((a, b) => {
            const priorityOrder = { 'high': 3, 'medium': 2, 'low': 1 };
            if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
                return priorityOrder[b.priority] - priorityOrder[a.priority];
            }
            return b.gap - a.gap;
        });
    }

    /**
     * Generate match reasons for a career recommendation
     * @param {Object} profileAnalysis - Analyzed user profile
     * @param {Object} career - Career data
     * @param {number} score - Match score
     * @returns {Array} - Array of match reasons
     */
    generateMatchReasons(profileAnalysis, career, score) {
        const reasons = [];

        // Skills-based reasons
        const matchingSkills = career.requiredSkills.filter(skill =>
            profileAnalysis.skillsMap[skill.toLowerCase()]
        );

        if (matchingSkills.length > 0) {
            reasons.push(`You have ${matchingSkills.length} of the required skills: ${matchingSkills.join(', ')}`);
        }

        // Interests-based reasons
        const matchingInterests = profileAnalysis.interests.filter(interest => {
            const careerTitle = career.title.toLowerCase();
            const careerCategory = career.category.toLowerCase();
            return careerTitle.includes(interest) || careerCategory.includes(interest);
        });

        if (matchingInterests.length > 0) {
            reasons.push(`Your interests align with this career: ${matchingInterests.join(', ')}`);
        }

        // Subjects-based reasons
        const matchingSubjects = profileAnalysis.subjects.filter(subject =>
            career.subjects && career.subjects.some(careerSubject =>
                subject.includes(careerSubject.toLowerCase()) ||
                careerSubject.toLowerCase().includes(subject)
            )
        );

        if (matchingSubjects.length > 0) {
            reasons.push(`Your academic background matches: ${matchingSubjects.join(', ')}`);
        }

        // Growth prospects
        if (career.growthProspects === 'very-high' || career.growthProspects === 'high') {
            reasons.push(`Excellent growth prospects in the current market`);
        }

        // Demand level
        if (career.demandLevel === 'very-high' || career.demandLevel === 'high') {
            reasons.push(`High demand for professionals in this field`);
        }

        return reasons;
    }

    /**
     * Get career details by ID
     * @param {string} careerId - Career ID
     * @returns {Object|null} - Career details
     */
    getCareerDetails(careerId) {
        return this.careerDatabase[careerId] || null;
    }

    /**
     * Get all available careers
     * @returns {Object} - All careers in database
     */
    getAllCareers() {
        return this.careerDatabase;
    }

    /**
     * Search careers by category
     * @param {string} category - Career category
     * @returns {Array} - Careers in the specified category
     */
    getCareersByCategory(category) {
        return Object.entries(this.careerDatabase)
            .filter(([_, career]) => career.category.toLowerCase() === category.toLowerCase())
            .map(([careerId, career]) => ({ careerId, ...career }));
    }

    /**
     * Get recommendation statistics
     * @returns {Object} - Statistics about the recommendation engine
     */
    getStats() {
        const careers = Object.values(this.careerDatabase);
        const categories = [...new Set(careers.map(career => career.category))];

        return {
            totalCareers: careers.length,
            categories: categories.length,
            categoryBreakdown: categories.reduce((acc, category) => {
                acc[category] = careers.filter(career => career.category === category).length;
                return acc;
            }, {}),
            averageRequiredSkills: careers.reduce((sum, career) =>
                sum + (career.requiredSkills?.length || 0), 0) / careers.length,
            averagePreferredSkills: careers.reduce((sum, career) =>
                sum + (career.preferredSkills?.length || 0), 0) / careers.length
        };
    }
}

module.exports = CareerRecommendationService;