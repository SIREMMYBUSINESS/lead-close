import React, { useState, useEffect } from 'react';
import {
  User,
  Star,
  TrendingUp,
  Award,
  Briefcase,
  GraduationCap,
  Target,
  CheckCircle,
  XCircle,
  Filter,
  Search,
  ChevronDown,
  Eye,
  BarChart3,
  Shield
} from 'lucide-react';
import { resumeScreeningService, CandidateProfile, CandidateSkill } from '../services/resumeScreeningService';

interface CandidateDashboardProps {
  userId: string;
}

const CandidateDashboard: React.FC<CandidateDashboardProps> = ({ userId }) => {
  const [candidates, setCandidates] = useState<CandidateProfile[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<CandidateProfile | null>(null);
  const [candidateSkills, setCandidateSkills] = useState<CandidateSkill[]>([]);
  const [filterScore, setFilterScore] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCandidates();
  }, [userId, filterScore]);

  useEffect(() => {
    if (selectedCandidate) {
      loadCandidateSkills(selectedCandidate.id);
    }
  }, [selectedCandidate]);

  const loadCandidates = async () => {
    try {
      setLoading(true);
      let data: CandidateProfile[];

      if (filterScore === 'all') {
        data = await resumeScreeningService.getAllCandidates(userId);
      } else if (filterScore === 'high') {
        data = await resumeScreeningService.getCandidatesByScoreRange(userId, 80, 100);
      } else if (filterScore === 'medium') {
        data = await resumeScreeningService.getCandidatesByScoreRange(userId, 60, 79);
      } else {
        data = await resumeScreeningService.getCandidatesByScoreRange(userId, 0, 59);
      }

      setCandidates(data);
    } catch (error) {
      console.error('Failed to load candidates:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadCandidateSkills = async (candidateId: string) => {
    try {
      const skills = await resumeScreeningService.getCandidateSkills(candidateId);
      setCandidateSkills(skills);
    } catch (error) {
      console.error('Failed to load candidate skills:', error);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'from-green-500 to-emerald-600';
    if (score >= 60) return 'from-yellow-500 to-orange-500';
    return 'from-red-500 to-rose-600';
  };

  const getScoreBadge = (score: number) => {
    if (score >= 80) return { text: 'High Fit', color: 'bg-green-500/20 text-green-300 border-green-500/30' };
    if (score >= 60) return { text: 'Medium Fit', color: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30' };
    return { text: 'Low Fit', color: 'bg-red-500/20 text-red-300 border-red-500/30' };
  };

  const getSkillCategoryColor = (category: string) => {
    const colors = {
      technical: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
      soft: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
      domain: 'bg-green-500/20 text-green-300 border-green-500/30',
      certification: 'bg-orange-500/20 text-orange-300 border-orange-500/30'
    };
    return colors[category as keyof typeof colors] || colors.technical;
  };

  const getProficiencyStars = (proficiency: string) => {
    const levels = { beginner: 1, intermediate: 2, advanced: 3, expert: 4 };
    return levels[proficiency as keyof typeof levels] || 2;
  };

  const filteredCandidates = candidates.filter(c =>
    c.candidate_hash.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 via-cyan-500 to-teal-600 bg-clip-text text-transparent mb-3">
            Candidate Dashboard
          </h1>
          <p className="text-gray-400 text-lg">Comprehensive candidate evaluation and matching</p>
        </div>
        <div className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-blue-600/20 to-cyan-600/20 border border-blue-500/30 rounded-xl">
          <Shield className="w-4 h-4 text-blue-400" />
          <span className="text-blue-300 font-medium">Anonymized</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-gray-800/80 to-gray-900/80 backdrop-blur-sm rounded-2xl p-6 border border-gray-700/50">
          <div className="flex items-center space-x-3 mb-2">
            <User className="w-5 h-5 text-blue-400" />
            <span className="text-gray-400">Total Candidates</span>
          </div>
          <div className="text-3xl font-bold text-white">{candidates.length}</div>
        </div>

        <div className="bg-gradient-to-br from-gray-800/80 to-gray-900/80 backdrop-blur-sm rounded-2xl p-6 border border-gray-700/50">
          <div className="flex items-center space-x-3 mb-2">
            <TrendingUp className="w-5 h-5 text-green-400" />
            <span className="text-gray-400">High Fit</span>
          </div>
          <div className="text-3xl font-bold text-white">
            {candidates.filter(c => c.match_score >= 80).length}
          </div>
        </div>

        <div className="bg-gradient-to-br from-gray-800/80 to-gray-900/80 backdrop-blur-sm rounded-2xl p-6 border border-gray-700/50">
          <div className="flex items-center space-x-3 mb-2">
            <Award className="w-5 h-5 text-yellow-400" />
            <span className="text-gray-400">Medium Fit</span>
          </div>
          <div className="text-3xl font-bold text-white">
            {candidates.filter(c => c.match_score >= 60 && c.match_score < 80).length}
          </div>
        </div>

        <div className="bg-gradient-to-br from-gray-800/80 to-gray-900/80 backdrop-blur-sm rounded-2xl p-6 border border-gray-700/50">
          <div className="flex items-center space-x-3 mb-2">
            <BarChart3 className="w-5 h-5 text-purple-400" />
            <span className="text-gray-400">Avg Score</span>
          </div>
          <div className="text-3xl font-bold text-white">
            {candidates.length > 0
              ? Math.round(candidates.reduce((sum, c) => sum + c.match_score, 0) / candidates.length)
              : 0}
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-r from-gray-800/50 to-gray-700/50 backdrop-blur-sm rounded-2xl p-6 border border-gray-700/50">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="w-5 h-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search candidates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-12 pr-6 py-3 w-full bg-gray-700/50 border border-gray-600/50 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="flex items-center space-x-3">
            <Filter className="w-5 h-5 text-gray-400" />
            <select
              value={filterScore}
              onChange={(e) => setFilterScore(e.target.value as any)}
              className="bg-gray-700/50 border border-gray-600/50 rounded-xl text-white px-4 py-3 focus:outline-none focus:border-blue-500/50"
            >
              <option value="all">All Scores</option>
              <option value="high">High Fit (80+)</option>
              <option value="medium">Medium Fit (60-79)</option>
              <option value="low">Low Fit (&lt;60)</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <p className="text-gray-400">Loading candidates...</p>
          </div>
        ) : filteredCandidates.length === 0 ? (
          <div className="text-center py-12">
            <User className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400">No candidates found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredCandidates.map((candidate) => {
              const scoreBadge = getScoreBadge(candidate.match_score);
              return (
                <div
                  key={candidate.id}
                  onClick={() => setSelectedCandidate(candidate)}
                  className="group relative p-6 bg-gradient-to-br from-gray-800/80 to-gray-900/80 rounded-2xl border border-gray-700/50 hover:border-blue-500/50 transition-all duration-300 cursor-pointer transform hover:scale-[1.02]"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-600 flex items-center justify-center text-white font-bold shadow-lg">
                        {candidate.candidate_hash.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <h2 className="text-white font-semibold">
                          Candidate #{candidate.candidate_hash.split('_')[1]?.substring(0, 6)}
                        </h2>
                        <p className="text-sm text-gray-400">
                          {candidate.years_experience}y experience
                        </p>
                      </div>
                    </div>

                    <div className={`w-16 h-16 rounded-xl bg-gradient-to-br ${getScoreColor(candidate.match_score)} flex items-center justify-center shadow-lg`}>
                      <span className="text-white font-bold text-lg">{candidate.match_score}</span>
                    </div>
                  </div>

                  <div className="mb-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium border ${scoreBadge.color}`}>
                      {scoreBadge.text}
                    </span>
                  </div>

                  <div className="space-y-3 mb-4">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center space-x-2 text-gray-400">
                        <GraduationCap className="w-4 h-4" />
                        <span>Education</span>
                      </div>
                      <span className="text-white font-medium">{candidate.education_level}</span>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center space-x-2 text-gray-400">
                        <Target className="w-4 h-4" />
                        <span>Confidence</span>
                      </div>
                      <span className="text-white font-medium">{candidate.confidence_score}%</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-gray-700/50">
                    <span className="text-xs text-gray-400">
                      {new Date(candidate.created_at).toLocaleDateString()}
                    </span>
                    <button className="text-sm text-blue-400 hover:text-blue-300 font-medium transition-colors flex items-center space-x-1">
                      <Eye className="w-4 h-4" />
                      <span>View Details</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {selectedCandidate && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-gradient-to-b from-gray-800 to-gray-900 rounded-2xl border border-gray-700 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-gray-800 border-b border-gray-700 p-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-white">Candidate Details</h2>
              <button
                onClick={() => setSelectedCandidate(null)}
                className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
              >
                <XCircle className="w-6 h-6 text-gray-400" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div className="text-center p-6 bg-gray-700/30 rounded-xl">
                  <div className={`w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br ${getScoreColor(selectedCandidate.match_score)} flex items-center justify-center text-white font-bold text-2xl shadow-lg mb-4`}>
                    {selectedCandidate.match_score}
                  </div>
                  <p className="text-gray-400 text-sm">Match Score</p>
                </div>

                <div className="text-center p-6 bg-gray-700/30 rounded-xl">
                  <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center text-white font-bold text-2xl shadow-lg mb-4">
                    {selectedCandidate.confidence_score}
                  </div>
                  <p className="text-gray-400 text-sm">Confidence Score</p>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-xl font-bold text-white">Profile Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-gray-700/30 rounded-xl">
                    <p className="text-gray-400 text-sm mb-1">Experience</p>
                    <p className="text-white font-semibold">{selectedCandidate.years_experience} years</p>
                  </div>
                  <div className="p-4 bg-gray-700/30 rounded-xl">
                    <p className="text-gray-400 text-sm mb-1">Education</p>
                    <p className="text-white font-semibold">{selectedCandidate.education_level}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-xl font-bold text-white">Skills & Competencies</h3>
                {candidateSkills.length === 0 ? (
                  <p className="text-gray-400">Loading skills...</p>
                ) : (
                  <div className="space-y-4">
                    {['technical', 'soft', 'domain', 'certification'].map((category) => {
                      const categorySkills = candidateSkills.filter(s => s.skill_category === category);
                      if (categorySkills.length === 0) return null;

                      return (
                        <div key={category}>
                          <h4 className="text-white font-semibold mb-2 capitalize">{category} Skills</h4>
                          <div className="flex flex-wrap gap-2">
                            {categorySkills.map((skill) => (
                              <div
                                key={skill.id}
                                className={`px-3 py-2 rounded-lg border ${getSkillCategoryColor(skill.skill_category)} flex items-center space-x-2`}
                              >
                                <span className="text-sm font-medium">{skill.skill_name}</span>
                                <div className="flex items-center">
                                  {Array.from({ length: getProficiencyStars(skill.proficiency_level) }).map((_, i) => (
                                    <Star key={i} className="w-3 h-3 fill-current" />
                                  ))}
                                </div>
                                {skill.years_experience > 0 && (
                                  <span className="text-xs opacity-75">({skill.years_experience}y)</span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CandidateDashboard;
