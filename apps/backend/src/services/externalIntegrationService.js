const axios = require('axios');

class ExternalIntegrationService {
  constructor() {
    this.swayamApiUrl = process.env.SWAYAM_API_URL || 'https://api.swayam.gov.in';
    this.courseraApiKey = process.env.COURSERA_API_KEY;
    this.khanAcademyApiUrl = 'https://www.khanacademy.org/api/v1';
    
    // Cache for external data
    this.cache = new Map();
    this.cacheTimeout = 30 * 60 * 1000; // 30 minutes
  }

  // SWAYAM Integration
  async getSwayamCourses(options = {}) {
    const { category, level, page = 1, limit = 20 } = options;
    const cacheKey = `swayam_courses_${JSON.stringify(options)}`;
    
    // Check cache first
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTimeout) {
        return cached.data;
      }
    }

    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString()
      });
      
      if (category) params.append('category', category);
      if (level) params.append('level', level);

      const response = await axios.get(`${this.swayamApiUrl}/courses?${params}`, {
        timeout: 10000,
        headers: {
          'User-Agent': 'Career-Education-Advisor/1.0'
        }
      });

      const courses = this.normalizeSwayamCourses(response.data);
      
      // Cache the result
      this.cache.set(cacheKey, {
        data: courses,
        timestamp: Date.now()
      });

      return courses;
    } catch (error) {
      console.error('SWAYAM API error:', error.message);
      return this.getFallbackSwayamCourses(options);
    }
  }

  normalizeSwayamCourses(rawData) {
    // Normalize SWAYAM API response to our format
    if (!rawData || !Array.isArray(rawData.courses)) {
      return [];
    }

    return rawData.courses.map(course => ({
      id: course.id,
      title: course.title,
      description: course.description,
      instructor: course.instructor,
      institution: course.institution,
      category: course.category,
      level: course.level,
      duration: course.duration,
      start_date: course.start_date,
      end_date: course.end_date,
      enrollment_url: course.enrollment_url,
      thumbnail: course.thumbnail,
      rating: course.rating || 0,
      enrolled_count: course.enrolled_count || 0,
      platform: 'SWAYAM',
      external_id: course.id,
      is_free: true
    }));
  }

  getFallbackSwayamCourses(options) {
    // Fallback data when SWAYAM API is unavailable
    return [
      {
        id: 'swayam_1',
        title: 'Introduction to Programming',
        description: 'Learn the basics of programming with Python',
        instructor: 'Dr. Rajesh Kumar',
        institution: 'IIT Delhi',
        category: 'Computer Science',
        level: 'Beginner',
        duration: '12 weeks',
        start_date: '2024-01-15',
        end_date: '2024-04-15',
        enrollment_url: 'https://swayam.gov.in/course/123',
        thumbnail: '/images/programming-course.jpg',
        rating: 4.5,
        enrolled_count: 15000,
        platform: 'SWAYAM',
        external_id: 'swayam_123',
        is_free: true
      },
      {
        id: 'swayam_2',
        title: 'Digital Marketing Fundamentals',
        description: 'Master the basics of digital marketing',
        instructor: 'Prof. Priya Sharma',
        institution: 'IIM Bangalore',
        category: 'Business',
        level: 'Intermediate',
        duration: '8 weeks',
        start_date: '2024-02-01',
        end_date: '2024-03-30',
        enrollment_url: 'https://swayam.gov.in/course/456',
        thumbnail: '/images/marketing-course.jpg',
        rating: 4.3,
        enrolled_count: 8500,
        platform: 'SWAYAM',
        external_id: 'swayam_456',
        is_free: true
      }
    ];
  }

  // Coursera Integration
  async getCourseraCourses(options = {}) {
    const { category, level, page = 1, limit = 20 } = options;
    const cacheKey = `coursera_courses_${JSON.stringify(options)}`;
    
    // Check cache first
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTimeout) {
        return cached.data;
      }
    }

    if (!this.courseraApiKey) {
      console.warn('Coursera API key not configured');
      return this.getFallbackCourseraCourses(options);
    }

    try {
      const params = new URLSearchParams({
        start: ((page - 1) * limit).toString(),
        limit: limit.toString()
      });
      
      if (category) params.append('domainIds', this.mapCategoryToCourseraId(category));

      const response = await axios.get(`https://api.coursera.org/api/courses.v1?${params}`, {
        timeout: 10000,
        headers: {
          'Authorization': `Bearer ${this.courseraApiKey}`,
          'User-Agent': 'Career-Education-Advisor/1.0'
        }
      });

      const courses = this.normalizeCourseraCourses(response.data);
      
      // Cache the result
      this.cache.set(cacheKey, {
        data: courses,
        timestamp: Date.now()
      });

      return courses;
    } catch (error) {
      console.error('Coursera API error:', error.message);
      return this.getFallbackCourseraCourses(options);
    }
  }

  normalizeCourseraCourses(rawData) {
    if (!rawData || !Array.isArray(rawData.elements)) {
      return [];
    }

    return rawData.elements.map(course => ({
      id: course.id,
      title: course.name,
      description: course.description,
      instructor: course.instructorIds ? 'Coursera Instructor' : 'Unknown',
      institution: course.partnerIds ? 'Partner Institution' : 'Coursera',
      category: course.domainTypes ? course.domainTypes[0] : 'General',
      level: this.mapCourseraLevel(course.courseType),
      duration: course.workload || 'Self-paced',
      start_date: null,
      end_date: null,
      enrollment_url: `https://www.coursera.org/learn/${course.slug}`,
      thumbnail: course.photoUrl || '/images/default-course.jpg',
      rating: 4.0, // Default rating
      enrolled_count: 0,
      platform: 'Coursera',
      external_id: course.id,
      is_free: false
    }));
  }

  getFallbackCourseraCourses(options) {
    return [
      {
        id: 'coursera_1',
        title: 'Machine Learning',
        description: 'Learn machine learning algorithms and applications',
        instructor: 'Andrew Ng',
        institution: 'Stanford University',
        category: 'Computer Science',
        level: 'Intermediate',
        duration: '11 weeks',
        start_date: null,
        end_date: null,
        enrollment_url: 'https://www.coursera.org/learn/machine-learning',
        thumbnail: '/images/ml-course.jpg',
        rating: 4.9,
        enrolled_count: 500000,
        platform: 'Coursera',
        external_id: 'coursera_ml',
        is_free: false
      }
    ];
  }

  // Khan Academy Integration
  async getKhanAcademyCourses(options = {}) {
    const { category, level, page = 1, limit = 20 } = options;
    const cacheKey = `khan_courses_${JSON.stringify(options)}`;
    
    // Check cache first
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTimeout) {
        return cached.data;
      }
    }

    try {
      const response = await axios.get(`${this.khanAcademyApiUrl}/topic/root/children`, {
        timeout: 10000,
        headers: {
          'User-Agent': 'Career-Education-Advisor/1.0'
        }
      });

      const courses = this.normalizeKhanAcademyCourses(response.data, options);
      
      // Cache the result
      this.cache.set(cacheKey, {
        data: courses,
        timestamp: Date.now()
      });

      return courses;
    } catch (error) {
      console.error('Khan Academy API error:', error.message);
      return this.getFallbackKhanAcademyCourses(options);
    }
  }

  normalizeKhanAcademyCourses(rawData, options) {
    if (!rawData || !Array.isArray(rawData)) {
      return [];
    }

    const { page = 1, limit = 20 } = options;
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;

    return rawData.slice(startIndex, endIndex).map(topic => ({
      id: topic.id,
      title: topic.title,
      description: topic.description || `Learn ${topic.title} with Khan Academy`,
      instructor: 'Khan Academy',
      institution: 'Khan Academy',
      category: this.mapKhanAcademyCategory(topic.id),
      level: 'All Levels',
      duration: 'Self-paced',
      start_date: null,
      end_date: null,
      enrollment_url: `https://www.khanacademy.org${topic.url}`,
      thumbnail: topic.image_url || '/images/khan-academy-logo.png',
      rating: 4.5,
      enrolled_count: 0,
      platform: 'Khan Academy',
      external_id: topic.id,
      is_free: true
    }));
  }

  getFallbackKhanAcademyCourses(options) {
    return [
      {
        id: 'khan_1',
        title: 'Algebra Basics',
        description: 'Master the fundamentals of algebra',
        instructor: 'Khan Academy',
        institution: 'Khan Academy',
        category: 'Mathematics',
        level: 'Beginner',
        duration: 'Self-paced',
        start_date: null,
        end_date: null,
        enrollment_url: 'https://www.khanacademy.org/math/algebra-basics',
        thumbnail: '/images/algebra-course.jpg',
        rating: 4.7,
        enrolled_count: 0,
        platform: 'Khan Academy',
        external_id: 'khan_algebra',
        is_free: true
      }
    ];
  }

  // Scholarship and Internship Integration
  async getScholarships(options = {}) {
    const { field, level, country = 'India', page = 1, limit = 20 } = options;
    const cacheKey = `scholarships_${JSON.stringify(options)}`;
    
    // Check cache first
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTimeout) {
        return cached.data;
      }
    }

    // For now, return mock data. In production, integrate with scholarship APIs
    const scholarships = this.getMockScholarships(options);
    
    // Cache the result
    this.cache.set(cacheKey, {
      data: scholarships,
      timestamp: Date.now()
    });

    return scholarships;
  }

  getMockScholarships(options) {
    const mockScholarships = [
      {
        id: 'scholarship_1',
        title: 'National Science Talent Search Scholarship',
        description: 'Merit-based scholarship for science students',
        provider: 'Government of India',
        amount: '₹1,25,000 per year',
        eligibility: 'Class 10 passed with 60% marks in Science',
        deadline: '2024-03-31',
        field: 'Science',
        level: 'Undergraduate',
        country: 'India',
        application_url: 'https://scholarships.gov.in/ntse',
        is_renewable: true,
        requirements: ['Academic transcripts', 'Income certificate', 'Entrance exam']
      },
      {
        id: 'scholarship_2',
        title: 'Merit-cum-Means Scholarship',
        description: 'Need and merit-based scholarship for minority students',
        provider: 'Ministry of Minority Affairs',
        amount: '₹50,000 per year',
        eligibility: 'Minority community students with family income < ₹2.5 lakh',
        deadline: '2024-04-15',
        field: 'All Fields',
        level: 'All Levels',
        country: 'India',
        application_url: 'https://scholarships.gov.in/mcm',
        is_renewable: true,
        requirements: ['Income certificate', 'Community certificate', 'Academic records']
      }
    ];

    return mockScholarships.filter(scholarship => {
      if (options.field && scholarship.field !== 'All Fields' && scholarship.field !== options.field) {
        return false;
      }
      if (options.level && scholarship.level !== 'All Levels' && scholarship.level !== options.level) {
        return false;
      }
      return true;
    });
  }

  async getInternships(options = {}) {
    const { field, location, type, page = 1, limit = 20 } = options;
    const cacheKey = `internships_${JSON.stringify(options)}`;
    
    // Check cache first
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTimeout) {
        return cached.data;
      }
    }

    // For now, return mock data. In production, integrate with job/internship APIs
    const internships = this.getMockInternships(options);
    
    // Cache the result
    this.cache.set(cacheKey, {
      data: internships,
      timestamp: Date.now()
    });

    return internships;
  }

  getMockInternships(options) {
    const mockInternships = [
      {
        id: 'internship_1',
        title: 'Software Development Intern',
        company: 'Tech Innovations Pvt Ltd',
        description: 'Work on web development projects using React and Node.js',
        location: 'Bangalore, India',
        type: 'Paid',
        duration: '3 months',
        stipend: '₹15,000 per month',
        field: 'Technology',
        requirements: ['Basic knowledge of JavaScript', 'Familiarity with React', 'Good communication skills'],
        application_deadline: '2024-04-30',
        start_date: '2024-06-01',
        application_url: 'https://company.com/careers/intern-1',
        is_remote: false,
        skills_required: ['JavaScript', 'React', 'Node.js', 'HTML/CSS']
      },
      {
        id: 'internship_2',
        title: 'Digital Marketing Intern',
        company: 'Creative Agency Solutions',
        description: 'Assist in social media campaigns and content creation',
        location: 'Mumbai, India',
        type: 'Paid',
        duration: '2 months',
        stipend: '₹12,000 per month',
        field: 'Marketing',
        requirements: ['Basic understanding of social media', 'Creative thinking', 'Good writing skills'],
        application_deadline: '2024-05-15',
        start_date: '2024-06-15',
        application_url: 'https://agency.com/careers/intern-2',
        is_remote: true,
        skills_required: ['Social Media Marketing', 'Content Writing', 'Canva', 'Analytics']
      }
    ];

    return mockInternships.filter(internship => {
      if (options.field && internship.field !== options.field) {
        return false;
      }
      if (options.location && !internship.location.toLowerCase().includes(options.location.toLowerCase())) {
        return false;
      }
      if (options.type && internship.type !== options.type) {
        return false;
      }
      return true;
    });
  }

  // Aggregated search across all platforms
  async searchAllPlatforms(query, options = {}) {
    const { category, level, page = 1, limit = 20 } = options;
    
    try {
      const [swayamCourses, courseraCourses, khanCourses] = await Promise.allSettled([
        this.getSwayamCourses({ category, level, page: 1, limit: 10 }),
        this.getCourseraCourses({ category, level, page: 1, limit: 10 }),
        this.getKhanAcademyCourses({ category, level, page: 1, limit: 10 })
      ]);

      const allCourses = [];
      
      if (swayamCourses.status === 'fulfilled') {
        allCourses.push(...swayamCourses.value);
      }
      
      if (courseraCourses.status === 'fulfilled') {
        allCourses.push(...courseraCourses.value);
      }
      
      if (khanCourses.status === 'fulfilled') {
        allCourses.push(...khanCourses.value);
      }

      // Filter by query if provided
      let filteredCourses = allCourses;
      if (query) {
        const queryLower = query.toLowerCase();
        filteredCourses = allCourses.filter(course => 
          course.title.toLowerCase().includes(queryLower) ||
          course.description.toLowerCase().includes(queryLower) ||
          course.category.toLowerCase().includes(queryLower)
        );
      }

      // Sort by relevance (free courses first, then by rating)
      filteredCourses.sort((a, b) => {
        if (a.is_free && !b.is_free) return -1;
        if (!a.is_free && b.is_free) return 1;
        return b.rating - a.rating;
      });

      // Paginate results
      const startIndex = (page - 1) * limit;
      const endIndex = startIndex + limit;
      
      return {
        courses: filteredCourses.slice(startIndex, endIndex),
        total: filteredCourses.length,
        page,
        limit,
        platforms: {
          swayam: swayamCourses.status === 'fulfilled' ? swayamCourses.value.length : 0,
          coursera: courseraCourses.status === 'fulfilled' ? courseraCourses.value.length : 0,
          khan_academy: khanCourses.status === 'fulfilled' ? khanCourses.value.length : 0
        }
      };
    } catch (error) {
      console.error('Error searching all platforms:', error);
      throw error;
    }
  }

  // Helper methods
  mapCategoryToCourseraId(category) {
    const mapping = {
      'Computer Science': 'computer-science',
      'Business': 'business',
      'Data Science': 'data-science',
      'Arts': 'arts-and-humanities',
      'Health': 'health',
      'Mathematics': 'math-and-logic'
    };
    return mapping[category] || 'computer-science';
  }

  mapCourseraLevel(courseType) {
    const mapping = {
      'COURSE': 'Beginner',
      'SPECIALIZATION': 'Intermediate',
      'PROFESSIONAL_CERTIFICATE': 'Advanced'
    };
    return mapping[courseType] || 'All Levels';
  }

  mapKhanAcademyCategory(topicId) {
    if (topicId.includes('math')) return 'Mathematics';
    if (topicId.includes('science')) return 'Science';
    if (topicId.includes('computing')) return 'Computer Science';
    if (topicId.includes('economics')) return 'Economics';
    return 'General';
  }

  // Content synchronization
  async syncExternalContent() {
    try {
      console.log('Starting external content synchronization...');
      
      // Clear old cache
      this.cache.clear();
      
      // Pre-fetch popular categories
      const categories = ['Computer Science', 'Business', 'Mathematics', 'Science'];
      
      for (const category of categories) {
        await Promise.allSettled([
          this.getSwayamCourses({ category, limit: 50 }),
          this.getCourseraCourses({ category, limit: 50 }),
          this.getKhanAcademyCourses({ category, limit: 50 })
        ]);
      }
      
      console.log('External content synchronization completed');
      return { success: true, message: 'Content synchronized successfully' };
    } catch (error) {
      console.error('Content synchronization failed:', error);
      return { success: false, message: error.message };
    }
  }

  // Health check for external services
  async checkServiceHealth() {
    const services = {
      swayam: false,
      coursera: false,
      khan_academy: false
    };

    try {
      const swayamResponse = await axios.get(`${this.swayamApiUrl}/health`, { timeout: 5000 });
      services.swayam = swayamResponse.status === 200;
    } catch (error) {
      console.warn('SWAYAM service unavailable');
    }

    try {
      if (this.courseraApiKey) {
        const courseraResponse = await axios.get('https://api.coursera.org/api/courses.v1?limit=1', {
          timeout: 5000,
          headers: { 'Authorization': `Bearer ${this.courseraApiKey}` }
        });
        services.coursera = courseraResponse.status === 200;
      }
    } catch (error) {
      console.warn('Coursera service unavailable');
    }

    try {
      const khanResponse = await axios.get(`${this.khanAcademyApiUrl}/topic/root`, { timeout: 5000 });
      services.khan_academy = khanResponse.status === 200;
    } catch (error) {
      console.warn('Khan Academy service unavailable');
    }

    return services;
  }
}

module.exports = new ExternalIntegrationService();