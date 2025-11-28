const Forum = require('../models/Forum');
const Discussion = require('../models/Discussion');
const Post = require('../models/Post');
const { PostInteraction, DiscussionInteraction } = require('../models/Interaction');
const User = require('../models/User');

class CommunityController {
  // Forum methods
  static async getForums(req, res) {
    try {
      const forums = await Forum.findAll();
      res.json({ success: true, data: forums });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch forums', error: error.message });
    }
  }
  
  static async getForum(req, res) {
    try {
      const { forumId } = req.params;
      const forum = await Forum.findById(forumId);
      
      if (!forum) {
        return res.status(404).json({ success: false, message: 'Forum not found' });
      }
      
      res.json({ success: true, data: forum });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch forum', error: error.message });
    }
  }
  
  static async createForum(req, res) {
    try {
      const { name, description, category, career_field } = req.body;
      
      // Validate required fields
      if (!name || !description || !category) {
        return res.status(400).json({ 
          success: false, 
          message: 'Name, description, and category are required' 
        });
      }
      
      const forumData = { name, description, category, career_field };
      const forum = await Forum.create(forumData);
      
      res.status(201).json({ success: true, data: forum });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to create forum', error: error.message });
    }
  }
  
  // Discussion methods
  static async getDiscussions(req, res) {
    try {
      const { forumId } = req.params;
      const { page = 1, limit = 20 } = req.query;
      const userId = req.user ? req.user.id : null;
      
      const discussions = await Discussion.findByForum(forumId, { page, limit, userId });
      res.json({ success: true, data: discussions });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch discussions', error: error.message });
    }
  }
  
  static async getDiscussion(req, res) {
    try {
      const { discussionId } = req.params;
      const userId = req.user ? req.user.id : null;
      
      const discussion = await Discussion.findById(discussionId, userId);
      
      if (!discussion) {
        return res.status(404).json({ success: false, message: 'Discussion not found' });
      }
      
      // Increment view count
      await discussion.incrementViewCount();
      
      res.json({ success: true, data: discussion });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch discussion', error: error.message });
    }
  }
  
  static async createDiscussion(req, res) {
    try {
      const { forum_id, title, content } = req.body;
      const userId = req.user.id;
      
      // Validate required fields
      if (!forum_id || !title || !content) {
        return res.status(400).json({ 
          success: false, 
          message: 'Forum ID, title, and content are required' 
        });
      }
      
      const discussionData = { forum_id, user_id: userId, title, content };
      const discussion = await Discussion.create(discussionData);
      
      res.status(201).json({ success: true, data: discussion });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to create discussion', error: error.message });
    }
  }
  
  static async updateDiscussion(req, res) {
    try {
      const { discussionId } = req.params;
      const updateData = req.body;
      const userId = req.user.id;
      
      const discussion = await Discussion.findById(discussionId);
      
      if (!discussion) {
        return res.status(404).json({ success: false, message: 'Discussion not found' });
      }
      
      // Check if user is the author
      if (discussion.user_id !== userId) {
        return res.status(403).json({ success: false, message: 'Not authorized to update this discussion' });
      }
      
      const updatedDiscussion = await discussion.update(updateData);
      res.json({ success: true, data: updatedDiscussion });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to update discussion', error: error.message });
    }
  }
  
  static async deleteDiscussion(req, res) {
    try {
      const { discussionId } = req.params;
      const userId = req.user.id;
      
      const discussion = await Discussion.findById(discussionId);
      
      if (!discussion) {
        return res.status(404).json({ success: false, message: 'Discussion not found' });
      }
      
      // Check if user is the author or admin
      if (discussion.user_id !== userId) {
        return res.status(403).json({ success: false, message: 'Not authorized to delete this discussion' });
      }
      
      const result = await discussion.delete();
      if (result) {
        res.json({ success: true, message: 'Discussion deleted successfully' });
      } else {
        res.status(500).json({ success: false, message: 'Failed to delete discussion' });
      }
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to delete discussion', error: error.message });
    }
  }
  
  static async searchDiscussions(req, res) {
    try {
      const { q, forumId } = req.query;
      const { page = 1, limit = 20 } = req.query;
      const userId = req.user ? req.user.id : null;
      
      if (!q) {
        return res.status(400).json({ success: false, message: 'Search query is required' });
      }
      
      const discussions = await Discussion.search(q, { page, limit, forumId, userId });
      res.json({ success: true, data: discussions });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to search discussions', error: error.message });
    }
  }
  
  static async getPopularDiscussions(req, res) {
    try {
      const { limit = 10, timeframe = '7 days' } = req.query;
      const discussions = await Discussion.getPopular({ limit, timeframe });
      res.json({ success: true, data: discussions });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch popular discussions', error: error.message });
    }
  }
  
  // Post methods
  static async getPosts(req, res) {
    try {
      const { discussionId } = req.params;
      const { page = 1, limit = 50 } = req.query;
      const userId = req.user ? req.user.id : null;
      
      const posts = await Post.findByDiscussion(discussionId, { page, limit, userId });
      res.json({ success: true, data: posts });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch posts', error: error.message });
    }
  }
  
  static async createPost(req, res) {
    try {
      const { discussion_id, parent_post_id, content } = req.body;
      const userId = req.user.id;
      
      // Validate required fields
      if (!discussion_id || !content) {
        return res.status(400).json({ 
          success: false, 
          message: 'Discussion ID and content are required' 
        });
      }
      
      const postData = { discussion_id, parent_post_id, user_id: userId, content };
      const post = await Post.create(postData);
      
      res.status(201).json({ success: true, data: post });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to create post', error: error.message });
    }
  }
  
  static async updatePost(req, res) {
    try {
      const { postId } = req.params;
      const updateData = req.body;
      const userId = req.user.id;
      
      const post = await Post.findById(postId);
      
      if (!post) {
        return res.status(404).json({ success: false, message: 'Post not found' });
      }
      
      // Check if user is the author
      if (post.user_id !== userId) {
        return res.status(403).json({ success: false, message: 'Not authorized to update this post' });
      }
      
      const updatedPost = await post.update(updateData);
      res.json({ success: true, data: updatedPost });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to update post', error: error.message });
    }
  }
  
  static async deletePost(req, res) {
    try {
      const { postId } = req.params;
      const userId = req.user.id;
      
      const post = await Post.findById(postId);
      
      if (!post) {
        return res.status(404).json({ success: false, message: 'Post not found' });
      }
      
      // Check if user is the author
      if (post.user_id !== userId) {
        return res.status(403).json({ success: false, message: 'Not authorized to delete this post' });
      }
      
      const result = await post.delete();
      if (result) {
        res.json({ success: true, message: 'Post deleted successfully' });
      } else {
        res.status(500).json({ success: false, message: 'Failed to delete post' });
      }
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to delete post', error: error.message });
    }
  }
  
  // Interaction methods
  static async togglePostInteraction(req, res) {
    try {
      const { postId } = req.params;
      const { type } = req.body;
      const userId = req.user.id;
      
      if (!type) {
        return res.status(400).json({ success: false, message: 'Interaction type is required' });
      }
      
      const validTypes = ['like', 'bookmark'];
      if (!validTypes.includes(type)) {
        return res.status(400).json({ success: false, message: 'Invalid interaction type' });
      }
      
      const existingInteraction = await PostInteraction.getUserInteraction(userId, postId, type);
      
      if (existingInteraction) {
        // Remove interaction
        await PostInteraction.remove(userId, postId, type);
        res.json({ success: true, message: 'Interaction removed', data: { liked: false } });
      } else {
        // Add interaction
        await PostInteraction.create({ user_id: userId, post_id: postId, interaction_type: type });
        res.json({ success: true, message: 'Interaction added', data: { liked: true } });
      }
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to toggle post interaction', error: error.message });
    }
  }
  
  static async toggleDiscussionInteraction(req, res) {
    try {
      const { discussionId } = req.params;
      const { type } = req.body;
      const userId = req.user.id;
      
      if (!type) {
        return res.status(400).json({ success: false, message: 'Interaction type is required' });
      }
      
      const validTypes = ['like', 'follow'];
      if (!validTypes.includes(type)) {
        return res.status(400).json({ success: false, message: 'Invalid interaction type' });
      }
      
      const existingInteraction = await DiscussionInteraction.getUserInteraction(userId, discussionId, type);
      
      if (existingInteraction) {
        // Remove interaction
        await DiscussionInteraction.remove(userId, discussionId, type);
        res.json({ success: true, message: 'Interaction removed', data: { liked: false } });
      } else {
        // Add interaction
        await DiscussionInteraction.create({ user_id: userId, discussion_id: discussionId, interaction_type: type });
        res.json({ success: true, message: 'Interaction added', data: { liked: true } });
      }
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to toggle discussion interaction', error: error.message });
    }
  }
  
  // Mentorship methods
  static async getMentors(req, res) {
    try {
      // Placeholder for now
      res.json({ success: true, data: [] });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch mentors', error: error.message });
    }
  }
  
  static async getMentorProfile(req, res) {
    try {
      const { userId } = req.params;
      // Placeholder for now
      res.json({ success: true, data: {} });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch mentor profile', error: error.message });
    }
  }
  
  static async createMentorProfile(req, res) {
    try {
      // Placeholder for now
      res.json({ success: true, data: {} });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to create mentor profile', error: error.message });
    }
  }
  
  static async updateMentorProfile(req, res) {
    try {
      // Placeholder for now
      res.json({ success: true, data: {} });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to update mentor profile', error: error.message });
    }
  }
  
  static async requestMentorship(req, res) {
    try {
      // Placeholder for now
      res.json({ success: true, data: {} });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to request mentorship', error: error.message });
    }
  }
  
  static async respondToMentorshipRequest(req, res) {
    try {
      // Placeholder for now
      res.json({ success: true, data: {} });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to respond to mentorship request', error: error.message });
    }
  }
  
  static async getMentorshipRequests(req, res) {
    try {
      // Placeholder for now
      res.json({ success: true, data: [] });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch mentorship requests', error: error.message });
    }
  }
  
  static async getUserMentorships(req, res) {
    try {
      // Placeholder for now
      res.json({ success: true, data: [] });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch user mentorships', error: error.message });
    }
  }
  
  static async completeMentorship(req, res) {
    try {
      // Placeholder for now
      res.json({ success: true, data: {} });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to complete mentorship', error: error.message });
    }
  }
  
  static async rateMentor(req, res) {
    try {
      // Placeholder for now
      res.json({ success: true, data: {} });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to rate mentor', error: error.message });
    }
  }
  
  // Notification methods
  static async getNotifications(req, res) {
    try {
      // Placeholder for now
      res.json({ success: true, data: [] });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch notifications', error: error.message });
    }
  }
  
  static async getUnreadNotificationCount(req, res) {
    try {
      // Placeholder for now
      res.json({ success: true, data: 0 });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch unread notification count', error: error.message });
    }
  }
  
  static async markNotificationAsRead(req, res) {
    try {
      // Placeholder for now
      res.json({ success: true, data: {} });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to mark notification as read', error: error.message });
    }
  }
  
  static async markAllNotificationsAsRead(req, res) {
    try {
      // Placeholder for now
      res.json({ success: true, data: {} });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to mark all notifications as read', error: error.message });
    }
  }
  
  // Moderation methods
  static async reportContent(req, res) {
    try {
      // Placeholder for now
      res.json({ success: true, data: {} });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to report content', error: error.message });
    }
  }
  
  // Analytics methods
  static async getCommunityStats(req, res) {
    try {
      // Placeholder for now
      res.json({ success: true, data: {} });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch community stats', error: error.message });
    }
  }
}

// Export all static methods individually
module.exports = {
  getForums: CommunityController.getForums,
  getForum: CommunityController.getForum,
  createForum: CommunityController.createForum,
  getDiscussions: CommunityController.getDiscussions,
  getDiscussion: CommunityController.getDiscussion,
  createDiscussion: CommunityController.createDiscussion,
  updateDiscussion: CommunityController.updateDiscussion,
  deleteDiscussion: CommunityController.deleteDiscussion,
  searchDiscussions: CommunityController.searchDiscussions,
  getPopularDiscussions: CommunityController.getPopularDiscussions,
  getPosts: CommunityController.getPosts,
  createPost: CommunityController.createPost,
  updatePost: CommunityController.updatePost,
  deletePost: CommunityController.deletePost,
  togglePostInteraction: CommunityController.togglePostInteraction,
  toggleDiscussionInteraction: CommunityController.toggleDiscussionInteraction,
  getMentors: CommunityController.getMentors,
  getMentorProfile: CommunityController.getMentorProfile,
  createMentorProfile: CommunityController.createMentorProfile,
  updateMentorProfile: CommunityController.updateMentorProfile,
  requestMentorship: CommunityController.requestMentorship,
  respondToMentorshipRequest: CommunityController.respondToMentorshipRequest,
  getMentorshipRequests: CommunityController.getMentorshipRequests,
  getUserMentorships: CommunityController.getUserMentorships,
  completeMentorship: CommunityController.completeMentorship,
  rateMentor: CommunityController.rateMentor,
  getNotifications: CommunityController.getNotifications,
  getUnreadNotificationCount: CommunityController.getUnreadNotificationCount,
  markNotificationAsRead: CommunityController.markNotificationAsRead,
  markAllNotificationsAsRead: CommunityController.markAllNotificationsAsRead,
  reportContent: CommunityController.reportContent,
  getCommunityStats: CommunityController.getCommunityStats
};