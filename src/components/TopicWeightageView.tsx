import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp } from 'lucide-react';
import { weightageService } from '../services/weightageService';

interface Topic {
  id: string;
  name: string;
  description: string | null;
  weightage: number | null;
  chapter_id: string;
  chapters: { name: string };
}

interface TopicWeightageViewProps {
  courseId: string;
  courseName: string;
}

export function TopicWeightageView({ courseId, courseName }: TopicWeightageViewProps) {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (courseId) {
      loadTopicWeightage();
    }
  }, [courseId]);

  const loadTopicWeightage = async () => {
    setLoading(true);
    try {
      const topicsData = await weightageService.getTopicsWithWeightage(courseId);
      setTopics(topicsData);
    } catch (error) {
      console.error('Error loading topic weightage:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRecalculateWeightage = async () => {
    setLoading(true);
    try {
      await weightageService.calculateTopicWeightage(courseId);
      await loadTopicWeightage();
      alert('Topic weightage recalculated successfully!');
    } catch (error) {
      console.error('Error recalculating weightage:', error);
      alert('Error recalculating weightage. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-xl p-8">
        <div className="text-center">
          <div className="text-lg text-gray-600">Loading topic weightage...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-xl p-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <BarChart3 className="w-8 h-8 text-blue-600" />
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Topic Weightage Analysis</h2>
            <p className="text-gray-600">Course: {courseName}</p>
          </div>
        </div>
        <button
          onClick={handleRecalculateWeightage}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-all duration-200"
        >
          <TrendingUp size={16} />
          Recalculate
        </button>
      </div>

      {topics.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-500">No topics found or no questions have been classified yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {topics.map((topic) => (
            <div key={topic.id} className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h3 className="font-semibold text-gray-800">{topic.name}</h3>
                  <p className="text-sm text-gray-500">Chapter: {topic.chapters.name}</p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-blue-600">
                    {topic.weightage?.toFixed(2) || '0.00'}%
                  </div>
                  <div className="text-xs text-gray-500">weightage</div>
                </div>
              </div>
              
              {/* Progress bar */}
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(topic.weightage || 0, 100)}%` }}
                />
              </div>
              
              {topic.description && (
                <p className="text-sm text-gray-600 mt-2">{topic.description}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}