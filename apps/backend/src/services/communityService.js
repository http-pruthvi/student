const Forum = require('../models/Forum');
const Discussion = require('../models/Discussion');
const Post = require('../models/Post');
const { Mentorship, MentorProfile, MentorshipRequest } = require('../models/Mentorship');
const Notification = require('../models/Notification');
const { PostInteraction, DiscussionInteraction } = require('../models/Interaction');

class CommunityService {
  // Forum operations
  async getForums() {
    return await Forum.findAll();
  }

  async getForumsByCategory(category) {
    return await Forum.findByCategory(category);
  }

  async getForum(forumId) {
    return await Forum.findById(forumId);
  }

  async createForum(forumData) {
    return await Forum.create(forumData);
  }

  // Discussion operations
  async getDiscussions(forumId, options = {}) {
    return await Discussion.findByForum(forumId, options);
  }

  async getDiscussion(discussionId, userId = null) {
    const discussion = await Discussion.findById(discussionId, userId);
    if (discussion) {
      await discussion.incrementViewCount();
    }
    return discussion;
  }

  async createDiscussion(discussionData) {
    const discussion = await Discussion.create(discussionData);
    
    // Create notification for forum followers (if implemented)
    // This could be extended to notify users following the forum
    
    return discussion;
  }

  async updateDiscussion(discussionId, updateData, userId) {
    const discussion = await Discussion.findById(discussionId);
    if (!discussion) {
      throw new Error('Discussion not found');
    }
    
    if (discussion.user_id !== userId) {
      throw new Error('Unauthorized to update this discussion');
    }
    
    return await discussion.update(updateData);
  }

  async deleteDiscussion(discussionId, userId, isAdmin = false) {
    const discussion = await Discussion.findById(discussionId);
    if (!discussion) {
      throw new Error('Discussion not found');
    }
    
    if (discussion.user_id !== userId && !isAdmin) {
      throw new Error('Unauthorized to delete this discussion');
    }
    
    return await discussion.delete();
  }

  async searchDiscussions(searchTerm, options = {}) {
    return await Discussion.search(searchTerm, options);
  }

  async getPopularDiscussions(options = {}) {
    return await Discussion.getPopular(options);
  }

  // Post operations
  async getPosts(discussionId, options = {}) {
    return await Post.findByDiscussion(discussionId, options);
  }

  async getPost(postId, userId = null) {
    return await Post.findById(postId, userId);
  }

  async createPost(postData) {
    const post = await Post.create(postData);
    
    // Create notifications for relevant users
    await this.createPostNotifications(post);
    
    return post;
  }

  async updatePost(postId, updateData, userId) {
    const post = await Post.findById(postId);
    if (!post) {
      throw new Error('Post not found');
    }
    
    if (post.user_id !== userId) {
      throw new Error('Unauthorized to update this post');
    }
    
    return await post.update(updateData);
  }

  async deletePost(postId, userId, isAdmin = false) {
    const post = await Post.findById(postId);
    if (!post) {
      throw new Error('Post not found');
    }
    
    if (post.user_id !== userId && !isAdmin) {
      throw new Error('Unauthorized to delete this post');
    }
    
    return await post.delete();
  }

  async getUserPosts(userId, options = {}) {
    return await Post.findByUser(userId, options);
  }

  // Interaction operations
  async togglePostInteraction(userId, postId, interactionType) {
    const existingInteraction = await PostInteraction.getUserInteraction(userId, postId, interactionType);
    
    if (existingInteraction) {
      // Remove interaction
      await PostInteraction.remove(userId, postId, interactionType);
      return { action: 'removed', interaction: null };
    } else {
      // Add interaction
      const interaction = await PostInteraction.create({
        user_id: userId,
        post_id: postId,
        interaction_type: interactionType
      });
      
      // Create notification for post author if it's a like
      if (interactionType === 'like' && interaction) {
        await this.createLikeNotification(userId, postId);
      }
      
      return { action: 'added', interaction };
    }
  }

  async toggleDiscussionInteraction(userId, discussionId, interactionType) {
    const existingInteraction = await DiscussionInteraction.getUserInteraction(userId, discussionId, interactionType);
    
    if (existingInteraction) {
      // Remove interaction
      await DiscussionInteraction.remove(userId, discussionId, interactionType);
      return { action: 'removed', interaction: null };
    } else {
      // Add interaction
      const interaction = await DiscussionInteraction.create({
        user_id: userId,
        discussion_id: discussionId,
        interaction_type: interactionType
      });
      
      return { action: 'added', interaction };
    }
  }

  async getPostInteractions(postId, interactionType = null) {
    return await PostInteraction.getByPost(postId, interactionType);
  }

  async getDiscussionInteractions(discussionId, interactionType = null) {
    return await DiscussionInteraction.getByDiscussion(discussionId, interactionType);
  }

  async getFollowedDiscussions(userId, options = {}) {
    return await DiscussionInteraction.getFollowedDiscussions(userId, options);
  }

  // Mentorship operations
  async getMentors(options = {}) {
    return await MentorProfile.findAll(options);
  }

  async getMentorProfile(userId) {
    return await MentorProfile.findByUserId(userId);
  }

  async createMentorProfile(profileData) {
    return await MentorProfile.create(profileData);
  }

  async updateMentorProfile(userId, updateData) {
    const profile = await MentorProfile.findByUserId(userId);
    if (!profile) {
      throw new Error('Mentor profile not found');
    }
    
    return await profile.update(updateData);
  }

  async requestMentorship(requestData) {
    // Check if mentor is available
    const mentorProfile = await MentorProfile.findByUserId(requestData.mentor_id);
    if (!mentorProfile || !mentorProfile.is_available) {
      throw new Error('Mentor is not available');
    }
    
    if (mentorProfile.current_mentees >= mentorProfile.max_mentees) {
      throw new Error('Mentor has reached maximum mentee capacity');
    }
    
    const request = await MentorshipRequest.create(requestData);
    
    // Create notification for mentor
    await Notification.createMentorshipRequest(requestData.mentor_id, {
      request_id: request.id,
      mentee_id: requestData.mentee_id,
      mentee_name: 'Student', // This should be fetched from user data
      career_field: requestData.career_field
    });
    
    return request;
  }

  async respondToMentorshipRequest(requestId, response, mentorId) {
    const request = await MentorshipRequest.findById ? 
      await MentorshipRequest.findById(requestId) : null;
    
    if (!request || request.mentor_id !== mentorId) {
      throw new Error('Mentorship request not found or unauthorized');
    }
    
    await request.updateStatus(response);
    
    if (response === 'accepted') {
      // Create mentorship relationship
      const mentorship = await Mentorship.create({
        mentor_id: mentorId,
        mentee_id: request.mentee_id,
        career_field: request.career_field,
        description: request.message
      });
      
      await mentorship.updateStatus('active');
      
      // Update mentor's current mentee count
      const mentorProfile = await MentorProfile.findByUserId(mentorId);
      if (mentorProfile) {
        await mentorProfile.update({
          current_mentees: mentorProfile.current_mentees + 1
        });
      }
      
      // Create notification for mentee
      await Notification.createMentorshipAccepted(request.mentee_id, {
        mentorship_id: mentorship.id,
        mentor_id: mentorId,
        mentor_name: 'Mentor', // This should be fetched from user data
        career_field: request.career_field
      });
      
      return { request, mentorship };
    }
    
    return { request };
  }

  async getMentorshipRequests(mentorId, options = {}) {
    return await MentorshipRequest.findByMentor(mentorId, options);
  }

  async getUserMentorships(userId, options = {}) {
    const asMentor = await Mentorship.findByMentor(userId, options);
    const asMentee = await Mentorship.findByMentee(userId, options);
    
    return {
      as_mentor: asMentor,
      as_mentee: asMentee
    };
  }

  async getActiveMentorships(userId) {
    return await Mentorship.getActiveMentorships(userId);
  }

  async completeMentorship(mentorshipId, userId) {
    const mentorship = await Mentorship.findById(mentorshipId);
    if (!mentorship) {
      throw new Error('Mentorship not found');
    }
    
    if (mentorship.mentor_id !== userId && mentorship.mentee_id !== userId) {
      throw new Error('Unauthorized to complete this mentorship');
    }
    
    const updatedMentorship = await mentorship.updateStatus('completed');
    
    // Update mentor's current mentee count
    const mentorProfile = await MentorProfile.findByUserId(mentorship.mentor_id);
    if (mentorProfile && mentorProfile.current_mentees > 0) {
      await mentorProfile.update({
        current_mentees: mentorProfile.current_mentees - 1
      });
    }
    
    // Create notifications for both parties
    const partnerName = mentorship.mentor_id === userId ? mentorship.mentee_name : mentorship.mentor_name;
    const partnerId = mentorship.mentor_id === userId ? mentorship.mentee_id : mentorship.mentor_id;
    
    await Notification.createMentorshipCompleted(partnerId, {
      mentorship_id: mentorshipId,
      partner_id: userId,
      partner_name: 'User', // This should be fetched from user data
      career_field: mentorship.career_field
    });
    
    return updatedMentorship;
  }

  async rateMentor(mentorId, rating, raterId) {
    const mentorProfile = await MentorProfile.findByUserId(mentorId);
    if (!mentorProfile) {
      throw new Error('Mentor profile not found');
    }
    
    // Verify that the rater had a mentorship with this mentor
    const mentorships = await Mentorship.findByMentee(raterId, { status: 'completed' });
    const hadMentorship = mentorships.some(m => m.mentor_id === mentorId);
    
    if (!hadMentorship) {
      throw new Error('You can only rate mentors you have had a mentorship with');
    }
    
    return await mentorProfile.updateRating(rating);
  }

  // Notification operations
  async getUserNotifications(userId, options = {}) {
    return await Notification.findByUser(userId, options);
  }

  async getUnreadNotificationCount(userId) {
    return await Notification.getUnreadCount(userId);
  }

  async markNotificationAsRead(notificationId, userId) {
    const notification = await Notification.findById ? 
      await Notification.findById(notificationId) : null;
    
    if (!notification || notification.user_id !== userId) {
      throw new Error('Notification not found or unauthorized');
    }
    
    return await notification.markAsRead();
  }

  async markAllNotificationsAsRead(userId) {
    return await Notification.markAllAsRead(userId);
  }

  // Helper methods for creating notifications
  async createPostNotifications(post) {
    try {
      // Get the discussion to find the author
      const discussion = await Discussion.findById(post.discussion_id);
      if (!discussion) return;
      
      // Notify discussion author if someone else replied
      if (discussion.user_id !== post.user_id) {
        await Notification.createDiscussionReply(discussion.user_id, {
          discussion_id: post.discussion_id,
          discussion_title: discussion.title,
          post_id: post.id,
          reply_author: 'User' // This should be fetched from user data
        });
      }
      
      // If this is a reply to another post, notify the parent post author
      if (post.parent_post_id) {
        const parentPost = await Post.findById(post.parent_post_id);
        if (parentPost && parentPost.user_id !== post.user_id) {
          await Notification.createPostReply(parentPost.user_id, {
            post_id: post.parent_post_id,
            discussion_id: post.discussion_id,
            discussion_title: discussion.title,
            reply_author: 'User' // This should be fetched from user data
          });
        }
      }
    } catch (error) {
      console.error('Error creating post notifications:', error);
    }
  }

  async createLikeNotification(likerId, postId) {
    try {
      const post = await Post.findById(postId);
      if (!post || post.user_id === likerId) return;
      
      const discussion = await Discussion.findById(post.discussion_id);
      if (!discussion) return;
      
      await Notification.createPostLike(post.user_id, {
        post_id: postId,
        discussion_id: post.discussion_id,
        liker_id: likerId,
        liker_name: 'User' // This should be fetched from user data
      });
    } catch (error) {
      console.error('Error creating like notification:', error);
    }
  }

  // Moderation operations
  async reportContent(reportData) {
    const { reporter_id, reported_user_id, content_type, content_id, reason, description } = reportData;
    
    const query = `
      INSERT INTO moderation_reports (reporter_id, reported_user_id, content_type, content_id, reason, description)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;
    
    const pool = require('../config/database').pgPool || require('../config/database');
    const result = await pool.query(query, [reporter_id, reported_user_id, content_type, content_id, reason, description]);
    
    return result.rows[0];
  }

  async getModerationReports(options = {}) {
    const { status = 'pending', page = 1, limit = 20 } = options;
    const offset = (page - 1) * limit;
    
    const query = `
      SELECT mr.*, 
             reporter.name as reporter_name,
             reported.name as reported_user_name
      FROM moderation_reports mr
      JOIN users reporter ON mr.reporter_id = reporter.id
      JOIN users reported ON mr.reported_user_id = reported.id
      WHERE mr.status = $1
      ORDER BY mr.created_at DESC
      LIMIT $2 OFFSET $3
    `;
    
    const pool = require('../config/database').pgPool || require('../config/database');
    const result = await pool.query(query, [status, limit, offset]);
    
    return result.rows;
  }

  // Analytics and insights
  async getCommunityStats() {
    const pool = require('../config/database').pgPool || require('../config/database');
    
    const stats = await Promise.all([
      pool.query('SELECT COUNT(*) as total_discussions FROM discussions WHERE is_moderated = false'),
      pool.query('SELECT COUNT(*) as total_posts FROM posts WHERE is_moderated = false'),
      pool.query('SELECT COUNT(*) as active_mentorships FROM mentorships WHERE status = \'active\''),
      pool.query('SELECT COUNT(*) as total_mentors FROM mentor_profiles WHERE is_available = true'),
      pool.query(`
        SELECT COUNT(*) as recent_activity 
        FROM discussions 
        WHERE last_activity_at > CURRENT_TIMESTAMP - INTERVAL '7 days'
      `)
    ]);
    
    return {
      total_discussions: parseInt(stats[0].rows[0].total_discussions),
      total_posts: parseInt(stats[1].rows[0].total_posts),
      active_mentorships: parseInt(stats[2].rows[0].active_mentorships),
      total_mentors: parseInt(stats[3].rows[0].total_mentors),
      recent_activity: parseInt(stats[4].rows[0].recent_activity)
    };
  }
}

module.exports = new CommunityService();