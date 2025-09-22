const Idea = require('../models/Idea');
const User = require('../models/User');
const aiService = require('../utils/aiService');
const cloudinaryService = require('../utils/cloudinary');
const { validationResult } = require('express-validator');

class IdeaController {
  // Create new idea
  async createIdea(req, res) {
    try {
      const {
        title,
        description,
        category,
        targetAmount,
        equityOffered,
        tags = [],
        location = {}
      } = req.body;

      const uploader = req.user._id;

      // Handle video upload
      let videoData = {};
      if (req.file) {
        try {
          videoData = await cloudinaryService.uploadVideo(req.file.path, {
            public_id: `idea_${Date.now()}_${uploader}`,
            resource_type: 'video'
          });
        } catch (uploadError) {
          return res.status(400).json({
            success: false,
            message: 'Video upload failed',
            error: uploadError.message
          });
        }
      }

      // Create idea
      const idea = new Idea({
        title,
        description,
        uploader,
        video: {
          url: videoData.url,
          thumbnail: videoData.thumbnail,
          duration: videoData.duration,
          size: videoData.bytes,
          format: videoData.format
        },
        funding: {
          targetAmount: targetAmount || 0,
          equityOffered: equityOffered || 0
        },
        tags,
        category,
        location,
        status: 'published'
      });

      await idea.save();

      // Process AI analysis in background
      this.processIdeaAI(idea._id, description, category);

      // Update user stats
      await User.findByIdAndUpdate(uploader, {
        $inc: { 'stats.ideasUploaded': 1 }
      });

      res.status(201).json({
        success: true,
        message: 'Idea created successfully',
        data: { idea }
      });
    } catch (error) {
      console.error('Create idea error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create idea',
        error: error.message
      });
    }
  }

  // Get all ideas with pagination and filters
  async getIdeas(req, res) {
    try {
      const {
        page = 1,
        limit = 10,
        category,
        status = 'published',
        sortBy = 'createdAt',
        sortOrder = 'desc',
        search,
        tags,
        minAmount,
        maxAmount
      } = req.query;

      const query = { status, visibility: 'public' };

      // Apply filters
      if (category) query.category = category;
      if (tags) query.tags = { $in: tags.split(',') };
      if (minAmount || maxAmount) {
        query['funding.targetAmount'] = {};
        if (minAmount) query['funding.targetAmount'].$gte = parseInt(minAmount);
        if (maxAmount) query['funding.targetAmount'].$lte = parseInt(maxAmount);
      }
      if (search) {
        query.$or = [
          { title: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } },
          { tags: { $in: [new RegExp(search, 'i')] } }
        ];
      }

      // Sort options
      const sortOptions = {};
      sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

      const ideas = await Idea.find(query)
        .populate('uploader', 'name profilePicture kycStatus')
        .sort(sortOptions)
        .limit(limit * 1)
        .skip((page - 1) * limit)
        .lean();

      const total = await Idea.countDocuments(query);

      res.json({
        success: true,
        data: {
          ideas,
          pagination: {
            currentPage: parseInt(page),
            totalPages: Math.ceil(total / limit),
            totalItems: total,
            hasNext: page < Math.ceil(total / limit),
            hasPrev: page > 1
          }
        }
      });
    } catch (error) {
      console.error('Get ideas error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch ideas',
        error: error.message
      });
    }
  }

  // Get single idea by ID
  async getIdeaById(req, res) {
    try {
      const { id } = req.params;

      const idea = await Idea.findById(id)
        .populate('uploader', 'name profilePicture kycStatus stats')
        .populate('team.user', 'name profilePicture')
        .populate('comments.user', 'name profilePicture');

      if (!idea) {
        return res.status(404).json({
          success: false,
          message: 'Idea not found'
        });
      }

      // Increment view count
      await idea.incrementViews();

      res.json({
        success: true,
        data: { idea }
      });
    } catch (error) {
      console.error('Get idea by ID error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch idea',
        error: error.message
      });
    }
  }

  // Update idea
  async updateIdea(req, res) {
    try {
      const { id } = req.params;
      const updateData = req.body;
      const userId = req.user._id;

      const idea = await Idea.findById(id);
      if (!idea) {
        return res.status(404).json({
          success: false,
          message: 'Idea not found'
        });
      }

      // Check if user is the uploader or admin
      if (idea.uploader.toString() !== userId.toString() && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to update this idea'
        });
      }

      // Update idea
      const updatedIdea = await Idea.findByIdAndUpdate(
        id,
        updateData,
        { new: true, runValidators: true }
      ).populate('uploader', 'name profilePicture');

      res.json({
        success: true,
        message: 'Idea updated successfully',
        data: { idea: updatedIdea }
      });
    } catch (error) {
      console.error('Update idea error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update idea',
        error: error.message
      });
    }
  }

  // Delete idea
  async deleteIdea(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user._id;

      const idea = await Idea.findById(id);
      if (!idea) {
        return res.status(404).json({
          success: false,
          message: 'Idea not found'
        });
      }

      // Check if user is the uploader or admin
      if (idea.uploader.toString() !== userId.toString() && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to delete this idea'
        });
      }

      // Soft delete by changing status
      idea.status = 'removed';
      await idea.save();

      res.json({
        success: true,
        message: 'Idea deleted successfully'
      });
    } catch (error) {
      console.error('Delete idea error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete idea',
        error: error.message
      });
    }
  }

  // Add comment to idea
  async addComment(req, res) {
    try {
      const { id } = req.params;
      const { text } = req.body;
      const userId = req.user._id;

      const idea = await Idea.findById(id);
      if (!idea) {
        return res.status(404).json({
          success: false,
          message: 'Idea not found'
        });
      }

      idea.comments.push({
        user: userId,
        text
      });

      idea.engagement.comments += 1;
      await idea.save();

      const updatedIdea = await Idea.findById(id)
        .populate('comments.user', 'name profilePicture');

      res.json({
        success: true,
        message: 'Comment added successfully',
        data: { idea: updatedIdea }
      });
    } catch (error) {
      console.error('Add comment error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to add comment',
        error: error.message
      });
    }
  }

  // Like/Unlike idea
  async toggleLike(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user._id;

      const idea = await Idea.findById(id);
      if (!idea) {
        return res.status(404).json({
          success: false,
          message: 'Idea not found'
        });
      }

      // For simplicity, just increment likes
      // In a real app, you'd track individual likes
      idea.engagement.likes += 1;
      await idea.save();

      res.json({
        success: true,
        message: 'Idea liked successfully',
        data: { likes: idea.engagement.likes }
      });
    } catch (error) {
      console.error('Toggle like error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to toggle like',
        error: error.message
      });
    }
  }

  // Join team
  async joinTeam(req, res) {
    try {
      const { id } = req.params;
      const { role } = req.body;
      const userId = req.user._id;

      const idea = await Idea.findById(id);
      if (!idea) {
        return res.status(404).json({
          success: false,
          message: 'Idea not found'
        });
      }

      // Check if user is already in team
      const existingMember = idea.team.find(member => 
        member.user.toString() === userId.toString()
      );

      if (existingMember) {
        return res.status(400).json({
          success: false,
          message: 'You are already a team member'
        });
      }

      await idea.addTeamMember(userId, role);

      res.json({
        success: true,
        message: 'Team join request sent successfully'
      });
    } catch (error) {
      console.error('Join team error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to join team',
        error: error.message
      });
    }
  }

  // Process AI analysis for idea (background task)
  async processIdeaAI(ideaId, description, category) {
    try {
      const idea = await Idea.findById(ideaId);
      if (!idea) return;

      // Generate AI tags and summary
      const aiAnalysis = await aiService.generateTags(description, category);
      
      // Update idea with AI analysis
      idea.aiAnalysis = {
        tags: aiAnalysis.tags,
        category: aiAnalysis.category,
        summary: aiAnalysis.summary,
        generatedAt: new Date()
      };

      // Generate novelty score if needed
      if (idea.patent.status === 'none') {
        const noveltyReport = await aiService.checkNovelty(
          idea.title,
          idea.description,
          []
        );
        
        idea.patent.noveltyReport = {
          score: noveltyReport.noveltyScore,
          priorArt: noveltyReport.priorArt,
          recommendations: noveltyReport.recommendations,
          generatedAt: new Date()
        };
      }

      await idea.save();
    } catch (error) {
      console.error('AI processing error:', error);
    }
  }

  // Get user's ideas
  async getUserIdeas(req, res) {
    try {
      const { userId } = req.params;
      const { page = 1, limit = 10, status } = req.query;

      const query = { uploader: userId };
      if (status) query.status = status;

      const ideas = await Idea.find(query)
        .populate('uploader', 'name profilePicture')
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);

      const total = await Idea.countDocuments(query);

      res.json({
        success: true,
        data: {
          ideas,
          pagination: {
            currentPage: parseInt(page),
            totalPages: Math.ceil(total / limit),
            totalItems: total
          }
        }
      });
    } catch (error) {
      console.error('Get user ideas error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch user ideas',
        error: error.message
      });
    }
  }
}

module.exports = new IdeaController();
