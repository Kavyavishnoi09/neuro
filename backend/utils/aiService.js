const axios = require('axios');

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

class AIService {
  constructor() {
    this.baseURL = AI_SERVICE_URL;
    this.timeout = 30000; // 30 seconds
  }

  async makeRequest(endpoint, data, method = 'POST') {
    try {
      const response = await axios({
        method,
        url: `${this.baseURL}${endpoint}`,
        data,
        timeout: this.timeout,
        headers: {
          'Content-Type': 'application/json'
        }
      });
      return response.data;
    } catch (error) {
      console.error(`AI Service ${endpoint} error:`, error.message);
      throw new Error(`AI Service unavailable: ${error.message}`);
    }
  }

  // Transcribe audio/video to text
  async transcribe(fileUrl, language = 'en') {
    try {
      const response = await this.makeRequest('/transcribe', {
        file_url: fileUrl,
        language: language
      });
      return {
        text: response.transcript,
        confidence: response.confidence,
        language: response.language,
        duration: response.duration
      };
    } catch (error) {
      console.error('Transcription error:', error);
      throw error;
    }
  }

  // Generate AI tags and summary
  async generateTags(text, category = null) {
    try {
      const response = await this.makeRequest('/tag', {
        text: text,
        category: category
      });
      return {
        tags: response.tags,
        category: response.category,
        summary: response.summary,
        confidence: response.confidence
      };
    } catch (error) {
      console.error('Tag generation error:', error);
      throw error;
    }
  }

  // Check novelty for patent filing
  async checkNovelty(title, description, claims) {
    try {
      const response = await this.makeRequest('/novelty', {
        title: title,
        description: description,
        claims: claims
      });
      return {
        noveltyScore: response.novelty_score,
        priorArt: response.prior_art,
        recommendations: response.recommendations,
        confidence: response.confidence
      };
    } catch (error) {
      console.error('Novelty check error:', error);
      throw error;
    }
  }

  // Generate idea summary
  async generateSummary(text, maxLength = 200) {
    try {
      const response = await this.makeRequest('/summarize', {
        text: text,
        max_length: maxLength
      });
      return {
        summary: response.summary,
        keyPoints: response.key_points,
        confidence: response.confidence
      };
    } catch (error) {
      console.error('Summary generation error:', error);
      throw error;
    }
  }

  // Categorize idea
  async categorizeIdea(title, description, tags = []) {
    try {
      const response = await this.makeRequest('/categorize', {
        title: title,
        description: description,
        tags: tags
      });
      return {
        category: response.category,
        subcategory: response.subcategory,
        confidence: response.confidence
      };
    } catch (error) {
      console.error('Categorization error:', error);
      throw error;
    }
  }

  // Generate market potential score
  async assessMarketPotential(title, description, category) {
    try {
      const response = await this.makeRequest('/market-potential', {
        title: title,
        description: description,
        category: category
      });
      return {
        marketScore: response.market_score,
        targetAudience: response.target_audience,
        marketSize: response.market_size,
        competition: response.competition,
        recommendations: response.recommendations
      };
    } catch (error) {
      console.error('Market potential assessment error:', error);
      throw error;
    }
  }

  // Generate technical feasibility score
  async assessTechnicalFeasibility(title, description, category) {
    try {
      const response = await this.makeRequest('/technical-feasibility', {
        title: title,
        description: description,
        category: category
      });
      return {
        feasibilityScore: response.feasibility_score,
        technicalChallenges: response.technical_challenges,
        requiredSkills: response.required_skills,
        estimatedTimeline: response.estimated_timeline,
        recommendations: response.recommendations
      };
    } catch (error) {
      console.error('Technical feasibility assessment error:', error);
      throw error;
    }
  }

  // Health check for AI service
  async healthCheck() {
    try {
      const response = await this.makeRequest('/health', {}, 'GET');
      return {
        status: 'healthy',
        version: response.version,
        uptime: response.uptime
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        error: error.message
      };
    }
  }
}

module.exports = new AIService();
