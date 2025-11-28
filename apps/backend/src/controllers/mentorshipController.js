const { Mentorship, MentorProfile, MentorshipRequest } = require('../models/Mentorship');
const User = require('../models/User');

class MentorshipController {
    /**
     * Get all mentors with filtering
     */
    async getMentors(req, res) {
        try {
            const { career_field, page, limit, search } = req.query;

            const options = {
                career_field,
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 10,
                available_only: true
            };

            const mentors = await MentorProfile.findAll(options);

            res.json({
                success: true,
                data: mentors
            });
        } catch (error) {
            console.error('Get Mentors Error:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * Get mentor profile by ID
     */
    async getMentorProfile(req, res) {
        try {
            const { id } = req.params;

            // Check if id is a user_id or profile_id. 
            // The frontend usually passes user_id for mentor profile pages.
            // Let's try to find by user_id first as that's more common in this app structure
            let profile = await MentorProfile.findByUserId(id);

            if (!profile) {
                return res.status(404).json({
                    success: false,
                    error: 'Mentor profile not found'
                });
            }

            res.json({
                success: true,
                data: profile
            });
        } catch (error) {
            console.error('Get Mentor Profile Error:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * Create a mentorship request
     */
    async createRequest(req, res) {
        try {
            const { mentor_id, career_field, message } = req.body;
            const mentee_id = req.user.id;

            // Check if mentor exists
            const mentorProfile = await MentorProfile.findByUserId(mentor_id);
            if (!mentorProfile) {
                return res.status(404).json({
                    success: false,
                    error: 'Mentor not found'
                });
            }

            // Check if request already exists
            // (Skipping for now, but ideally should check)

            const request = await MentorshipRequest.create({
                mentee_id,
                mentor_id,
                career_field,
                message
            });

            res.status(201).json({
                success: true,
                data: request
            });
        } catch (error) {
            console.error('Create Request Error:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * Get requests for a mentor
     */
    async getMentorRequests(req, res) {
        try {
            const mentor_id = req.user.id;
            const { status, page, limit } = req.query;

            const requests = await MentorshipRequest.findByMentor(mentor_id, {
                status,
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 20
            });

            res.json({
                success: true,
                data: requests
            });
        } catch (error) {
            console.error('Get Mentor Requests Error:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * Get requests sent by a mentee
     */
    async getMenteeRequests(req, res) {
        try {
            const mentee_id = req.user.id;
            const { status, page, limit } = req.query;

            const requests = await MentorshipRequest.findByMentee(mentee_id, {
                status,
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 20
            });

            res.json({
                success: true,
                data: requests
            });
        } catch (error) {
            console.error('Get Mentee Requests Error:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * Update request status (accept/reject)
     */
    async updateRequestStatus(req, res) {
        try {
            const { id } = req.params;
            const { status } = req.body; // 'accepted' or 'rejected'
            const mentor_id = req.user.id;

            const request = await MentorshipRequest.findById(id);
            if (!request) {
                return res.status(404).json({
                    success: false,
                    error: 'Request not found'
                });
            }

            // Verify request belongs to mentor
            if (request.mentor_id !== mentor_id) {
                return res.status(403).json({
                    success: false,
                    error: 'Unauthorized'
                });
            }

            const updatedRequest = await request.updateStatus(status);

            if (status === 'accepted') {
                // Create actual mentorship record
                await Mentorship.create({
                    mentor_id: request.mentor_id,
                    mentee_id: request.mentee_id,
                    career_field: request.career_field,
                    description: request.message
                });
            }

            res.json({
                success: true,
                data: updatedRequest
            });
        } catch (error) {
            console.error('Update Request Status Error:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * Register as a mentor
     */
    async registerAsMentor(req, res) {
        try {
            const user_id = req.user.id;
            const { bio, expertise_areas, experience_years, max_mentees } = req.body;

            // Check if already a mentor
            const existingProfile = await MentorProfile.findByUserId(user_id);
            if (existingProfile) {
                return res.status(400).json({
                    success: false,
                    error: 'User is already a mentor'
                });
            }

            const profile = await MentorProfile.create({
                user_id,
                bio,
                expertise_areas,
                experience_years,
                max_mentees
            });

            res.status(201).json({
                success: true,
                data: profile
            });
        } catch (error) {
            console.error('Register Mentor Error:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * Get active mentorships for current user
     */
    async getActiveMentorships(req, res) {
        try {
            const user_id = req.user.id;

            const mentorships = await Mentorship.getActiveMentorships(user_id);

            res.json({
                success: true,
                data: mentorships
            });
        } catch (error) {
            console.error('Get Active Mentorships Error:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }
}

module.exports = MentorshipController;
