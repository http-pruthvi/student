const Resource = require('../models/Resource');

// Get all resources with filtering and search
exports.getResources = async (req, res) => {
  try {
    const {
      search,
      category,
      type,
      tag,
      page = 1,
      limit = 20
    } = req.query;

    // Build filters
    const filters = {};
    if (search) filters.search = search;
    if (category) filters.category = category;
    if (type) filters.type = type;
    if (tag) filters.tag = tag;
    if (limit) filters.limit = limit;

    const resources = await Resource.find(filters);

    // Simulate pagination for now
    const total = resources.length;
    const skip = (page - 1) * limit;
    const paginatedResources = resources.slice(skip, skip + parseInt(limit));

    res.json({
      resources: paginatedResources.map(r => r.toJSON()),
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalResources: total,
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching resources', error: error.message });
  }
};

// Get resource by ID
exports.getResourceById = async (req, res) => {
  try {
    const { id } = req.params;
    const resource = await Resource.findById(id);

    if (!resource) {
      return res.status(404).json({ message: 'Resource not found' });
    }

    res.json(resource.toJSON());
  } catch (error) {
    res.status(500).json({ message: 'Error fetching resource', error: error.message });
  }
};

// Create a new resource (admin only)
exports.createResource = async (req, res) => {
  try {
    const resourceData = req.body;
    const resource = await Resource.create(resourceData);
    res.status(201).json(resource.toJSON());
  } catch (error) {
    res.status(500).json({ message: 'Error creating resource', error: error.message });
  }
};

// Update a resource (admin only)
exports.updateResource = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    
    const resource = await Resource.update(id, updateData);

    if (!resource) {
      return res.status(404).json({ message: 'Resource not found' });
    }

    res.json(resource.toJSON());
  } catch (error) {
    res.status(500).json({ message: 'Error updating resource', error: error.message });
  }
};

// Delete a resource (admin only)
exports.deleteResource = async (req, res) => {
  try {
    const { id } = req.params;
    
    const deleted = await Resource.delete(id);

    if (!deleted) {
      return res.status(404).json({ message: 'Resource not found' });
    }

    res.json({ message: 'Resource deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting resource', error: error.message });
  }
};

// Get resource categories
exports.getResourceCategories = async (req, res) => {
  try {
    // For now, return a static list of categories
    const categories = [
      'Courses',
      'Coding Platforms',
      'Design Tools',
      'AI Tools',
      'PDFs/Books',
      'Templates',
      'Utilities'
    ];
    
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching categories', error: error.message });
  }
};

// Get resource types
exports.getResourceTypes = async (req, res) => {
  try {
    // For now, return a static list of types
    const types = [
      'Video',
      'Article',
      'Course',
      'Tool',
      'Book',
      'Template',
      'Platform'
    ];
    
    res.json(types);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching types', error: error.message });
  }
};