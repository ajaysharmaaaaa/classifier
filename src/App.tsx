import React, { useState, useEffect } from 'react';
import { Play, Square, RotateCcw, BarChart3 } from 'lucide-react';
import { supabase } from './lib/supabase';
import { useClassification } from './hooks/useClassification';
import { StatCard } from './components/StatCard';
import { ProgressBar } from './components/ProgressBar';
import { TopicWeightageView } from './components/TopicWeightageView';

interface Exam {
  id: string;
  name: string;
  description: string | null;
}

interface Course {
  id: string;
  name: string;
  description: string | null;
}

function App() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedExam, setSelectedExam] = useState<string>('');
  const [selectedCourse, setSelectedCourse] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [showWeightage, setShowWeightage] = useState(false);
  
  const { 
    progress, 
    loadStats, 
    startClassification, 
    stopClassification, 
    resetClassification 
  } = useClassification();

  useEffect(() => {
    loadExams();
  }, []);

  useEffect(() => {
    if (selectedExam) {
      loadCourses(selectedExam);
      setSelectedCourse(''); // Reset course selection when exam changes
    } else {
      setCourses([]);
      setSelectedCourse('');
    }
  }, [selectedExam]);

  useEffect(() => {
    if (selectedCourse) {
      loadStats(selectedCourse);
    }
  }, [selectedCourse, loadStats]);

  const loadExams = async () => {
    try {
      const { data, error } = await supabase
        .from('exams')
        .select('id, name, description')
        .order('name');

      if (error) throw error;
      
      setExams(data || []);
      
      // Auto-select first exam if available
      if (data && data.length > 0) {
        setSelectedExam(data[0].id);
      }
    } catch (error) {
      console.error('Error loading exams:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadCourses = async (examId: string) => {
    try {
      const { data, error } = await supabase
        .from('courses')
        .select('id, name, description')
        .eq('exam_id', examId)
        .order('name');

      if (error) throw error;
      
      setCourses(data || []);
      
      // Auto-select first course if available
      if (data && data.length > 0) {
        setSelectedCourse(data[0].id);
      }
    } catch (error) {
      console.error('Error loading courses:', error);
    }
  };

  const handleStartClassification = () => {
    if (!selectedCourse) {
      alert('Please select a course first');
      return;
    }
    startClassification(selectedCourse);
  };

  const handleResetClassification = () => {
    if (!selectedCourse) {
      alert('Please select a course first');
      return;
    }
    
    if (window.confirm('Are you sure you want to reset all classification data for this course? This will delete all existing classifications.')) {
      resetClassification(selectedCourse);
    }
  };

  const selectedCourseName = courses.find(c => c.id === selectedCourse)?.name || '';

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-lg text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            AI Question Classifier
          </h1>
          <p className="text-gray-600 text-lg">
            Automatically categorize questions into topics using advanced ML algorithms
          </p>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-8">
          {/* Exam Selection */}
          <div className="mb-6">
            <label htmlFor="exam" className="block text-sm font-medium text-gray-700 mb-2">
              Select Exam
            </label>
            <select
              id="exam"
              value={selectedExam}
              onChange={(e) => setSelectedExam(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={progress.isRunning}
            >
              <option value="">Choose an exam...</option>
              {exams.map((exam) => (
                <option key={exam.id} value={exam.id}>
                  {exam.name}
                </option>
              ))}
            </select>
          </div>

          {/* Course Selection */}
          <div className="mb-8">
            <label htmlFor="course" className="block text-sm font-medium text-gray-700 mb-2">
              Select Course
            </label>
            <select
              id="course"
              value={selectedCourse}
              onChange={(e) => setSelectedCourse(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={progress.isRunning || !selectedExam}
            >
              <option value="">Choose a course...</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.name}
                </option>
              ))}
            </select>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <StatCard
              title="Total Questions"
              value={progress.stats.totalQuestions}
              color="blue"
            />
            <StatCard
              title="Available Topics"
              value={progress.stats.availableTopics}
              color="green"
            />
            <StatCard
              title="Processed"
              value={progress.stats.processed}
              color="orange"
            />
            <StatCard
              title="Successfully Classified"
              value={progress.stats.successfullyClassified}
              color="purple"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-4 mb-8">
            <button
              onClick={handleStartClassification}
              disabled={!selectedCourse || progress.isRunning}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 font-medium"
            >
              <Play size={20} />
              {progress.isRunning ? 'Classification Running...' : 'Start Classification'}
            </button>

            <button
              onClick={stopClassification}
              disabled={!progress.isRunning}
              className="flex items-center gap-2 px-6 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 font-medium"
            >
              <Square size={20} />
              Stop
            </button>

            <button
              onClick={handleResetClassification}
              disabled={!selectedCourse || progress.isRunning}
              className="flex items-center gap-2 px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 font-medium"
            >
              <RotateCcw size={20} />
              Reset
            </button>

            <button
              onClick={() => setShowWeightage(!showWeightage)}
              disabled={!selectedCourse}
              className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 font-medium"
            >
              <BarChart3 size={20} />
              {showWeightage ? 'Hide' : 'Show'} Topic Weightage
            </button>
          </div>

          {/* Progress Bar */}
          <ProgressBar
            current={progress.isRunning ? progress.currentQuestion : progress.stats.processed}
            total={progress.stats.totalQuestions}
          />

          {/* Status Message */}
          {progress.isRunning && (
            <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-blue-800 font-medium">
                🤖 AI is analyzing questions and assigning topics...
              </p>
              <p className="text-blue-600 text-sm mt-1">
                Processing question {progress.currentQuestion} of {progress.totalQuestions}
              </p>
            </div>
          )}
        </div>

        {/* Topic Weightage View */}
        {showWeightage && selectedCourse && (
          <TopicWeightageView 
            courseId={selectedCourse} 
            courseName={selectedCourseName}
          />
        )}

        {/* Footer */}
        <div className="text-center mt-8 text-gray-500 text-sm">
          <p>Powered by Gemini AI • Built with React & Supabase</p>
        </div>
      </div>
    </div>
  );
}

export default App;