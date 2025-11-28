const Scholarship = require('../models/Scholarship');

// Get all scholarships with filtering and search
exports.getScholarships = async (req, res) => {
  try {
    const {
      search,
      state,
      category,
      branch,
      type,
      page = 1,
      limit = 10
    } = req.query;

    // Build filters
    const filters = {};
    if (search) filters.search = search;
    if (state) filters.state = state;
    if (category) filters.category = category;
    if (branch) filters.branch = branch;
    if (type) filters.type = type;
    if (limit) filters.limit = limit;

    const scholarships = await Scholarship.find(filters);

    // Simulate pagination for now
    const total = scholarships.length;
    const skip = (page - 1) * limit;
    const paginatedScholarships = scholarships.slice(skip, skip + parseInt(limit));

    res.json({
      scholarships: paginatedScholarships.map(s => s.toJSON()),
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalScholarships: total,
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching scholarships', error: error.message });
  }
};

// Get scholarship by ID
exports.getScholarshipById = async (req, res) => {
  try {
    const { id } = req.params;
    const scholarship = await Scholarship.findById(id);

    if (!scholarship) {
      return res.status(404).json({ message: 'Scholarship not found' });
    }

    res.json(scholarship.toJSON());
  } catch (error) {
    res.status(500).json({ message: 'Error fetching scholarship', error: error.message });
  }
};

// Create a new scholarship (admin only)
exports.createScholarship = async (req, res) => {
  try {
    const scholarshipData = req.body;
    const scholarship = await Scholarship.create(scholarshipData);
    res.status(201).json(scholarship.toJSON());
  } catch (error) {
    res.status(500).json({ message: 'Error creating scholarship', error: error.message });
  }
};

// Update a scholarship (admin only)
exports.updateScholarship = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    
    const scholarship = await Scholarship.update(id, updateData);

    if (!scholarship) {
      return res.status(404).json({ message: 'Scholarship not found' });
    }

    res.json(scholarship.toJSON());
  } catch (error) {
    res.status(500).json({ message: 'Error updating scholarship', error: error.message });
  }
};

// Delete a scholarship (admin only)
exports.deleteScholarship = async (req, res) => {
  try {
    const { id } = req.params;
    
    const deleted = await Scholarship.delete(id);

    if (!deleted) {
      return res.status(404).json({ message: 'Scholarship not found' });
    }

    res.json({ message: 'Scholarship deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting scholarship', error: error.message });
  }
};