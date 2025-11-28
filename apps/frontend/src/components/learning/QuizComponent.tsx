'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button, Card, CardHeader, CardBody } from '@/components/ui';

interface QuizQuestion {
  id: string;
  type: 'multiple-choice' | 'true-false' | 'fill-blank' | 'essay';
  question: string;
  options?: string[];
  correctAnswer: string | string[];
  explanation?: string;
  points: number;
}

interface QuizData {
  id: string;
  title: string;
  description: string;
  questions: QuizQuestion[];
  passingScore: number;
  timeLimit?: number; // in minutes
  allowRetake: boolean;
}

interface QuizComponentProps {
  quizData: QuizData;
  onComplete: () => void;
  isCompleted: boolean;
}

interface UserAnswer {
  questionId: string;
  answer: string | string[];
  isCorrect: boolean;
}

export function QuizComponent({ quizData, onComplete, isCompleted }: QuizComponentProps) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<UserAnswer[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
  const [quizStarted, setQuizStarted] = useState(false);
  const [currentAnswer, setCurrentAnswer] = useState<string | string[]>('');

  const currentQuestion = quizData.questions[currentQuestionIndex];
  const totalQuestions = quizData.questions.length;
  const isLastQuestion = currentQuestionIndex === totalQuestions - 1;

  useEffect(() => {
    if (quizData.timeLimit && quizStarted && timeRemaining === null) {
      setTimeRemaining(quizData.timeLimit * 60); // Convert to seconds
    }
  }, [quizData.timeLimit, quizStarted, timeRemaining]);

  const checkAnswer = (question: QuizQuestion, answer: string | string[]): boolean => {
    if (question.type === 'multiple-choice' || question.type === 'true-false') {
      return answer === question.correctAnswer;
    } else if (question.type === 'fill-blank') {
      const correctAnswers = Array.isArray(question.correctAnswer) 
        ? question.correctAnswer 
        : [question.correctAnswer];
      return correctAnswers.some(correct => 
        answer.toString().toLowerCase().trim() === correct.toLowerCase().trim()
      );
    } else if (question.type === 'essay') {
      // Essay questions require manual grading, return true for now
      return true;
    }
    return false;
  };

  const calculateScore = (answers: UserAnswer[]): number => {
    const totalPoints = quizData.questions.reduce((sum, q) => sum + q.points, 0);
    const earnedPoints = answers.reduce((sum, answer) => {
      const question = quizData.questions.find(q => q.id === answer.questionId);
      return sum + (answer.isCorrect ? (question?.points || 0) : 0);
    }, 0);
    
    return Math.round((earnedPoints / totalPoints) * 100);
  };

  const handleSubmitQuiz = useCallback(() => {
    // Calculate final answers including current question if not already saved
    const finalAnswers = [...userAnswers];
    
    if (!finalAnswers.find(a => a.questionId === currentQuestion.id)) {
      const isCorrect = checkAnswer(currentQuestion, currentAnswer);
      finalAnswers.push({
        questionId: currentQuestion.id,
        answer: currentAnswer,
        isCorrect
      });
    }

    setUserAnswers(finalAnswers);
    setShowResults(true);
    
    // Check if passed
    const score = calculateScore(finalAnswers);
    const passed = score >= quizData.passingScore;
    
    if (passed && !isCompleted) {
      onComplete();
    }
  }, [userAnswers, currentQuestion, currentAnswer, checkAnswer, calculateScore, quizData.passingScore, isCompleted, onComplete]);

  useEffect(() => {
    if (timeRemaining !== null && timeRemaining > 0 && quizStarted && !showResults) {
      const timer = setTimeout(() => {
        setTimeRemaining(timeRemaining - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (timeRemaining === 0) {
      handleSubmitQuiz();
    }
  }, [timeRemaining, quizStarted, showResults, handleSubmitQuiz]);

  const startQuiz = () => {
    setQuizStarted(true);
    setCurrentQuestionIndex(0);
    setUserAnswers([]);
    setShowResults(false);
    setCurrentAnswer('');
  };

  const handleAnswerChange = (answer: string | string[]) => {
    setCurrentAnswer(answer);
  };

  const handleNextQuestion = () => {
    // Save current answer
    const isCorrect = checkAnswer(currentQuestion, currentAnswer);
    const userAnswer: UserAnswer = {
      questionId: currentQuestion.id,
      answer: currentAnswer,
      isCorrect
    };

    setUserAnswers(prev => {
      const existing = prev.findIndex(a => a.questionId === currentQuestion.id);
      if (existing >= 0) {
        const updated = [...prev];
        updated[existing] = userAnswer;
        return updated;
      }
      return [...prev, userAnswer];
    });

    if (isLastQuestion) {
      handleSubmitQuiz();
    } else {
      setCurrentQuestionIndex(prev => prev + 1);
      setCurrentAnswer('');
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
      
      // Load previous answer if exists
      const previousAnswer = userAnswers.find(a => a.questionId === quizData.questions[currentQuestionIndex - 1].id);
      setCurrentAnswer(previousAnswer?.answer || '');
    }
  };

  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const retakeQuiz = () => {
    setQuizStarted(false);
    setShowResults(false);
    setUserAnswers([]);
    setCurrentQuestionIndex(0);
    setCurrentAnswer('');
    setTimeRemaining(null);
  };

  if (!quizStarted) {
    return (
      <Card>
        <CardHeader>
          <h2 className="text-2xl font-bold">{quizData.title}</h2>
          <p className="text-gray-600">{quizData.description}</p>
        </CardHeader>
        <CardBody>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium">Questions:</span> {totalQuestions}
              </div>
              <div>
                <span className="font-medium">Passing Score:</span> {quizData.passingScore}%
              </div>
              {quizData.timeLimit && (
                <div>
                  <span className="font-medium">Time Limit:</span> {quizData.timeLimit} minutes
                </div>
              )}
              <div>
                <span className="font-medium">Retakes:</span> {quizData.allowRetake ? 'Allowed' : 'Not allowed'}
              </div>
            </div>
            
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-semibold text-blue-900 mb-2">Instructions</h4>
              <ul className="text-blue-800 text-sm space-y-1">
                <li>• Read each question carefully before answering</li>
                <li>• You can navigate between questions using the Previous/Next buttons</li>
                {quizData.timeLimit && <li>• Complete the quiz within the time limit</li>}
                <li>• Click Submit when you&apos;re ready to finish</li>
              </ul>
            </div>
            
            <Button onClick={startQuiz} variant="primary" className="w-full">
              Start Quiz
            </Button>
          </div>
        </CardBody>
      </Card>
    );
  }

  if (showResults) {
    const score = calculateScore(userAnswers);
    const passed = score >= quizData.passingScore;
    
    return (
      <Card>
        <CardHeader>
          <h2 className="text-2xl font-bold">Quiz Results</h2>
        </CardHeader>
        <CardBody>
          <div className="text-center mb-6">
            <div className={`text-6xl font-bold mb-2 ${passed ? 'text-green-600' : 'text-red-600'}`}>
              {score}%
            </div>
            <div className={`text-lg font-medium ${passed ? 'text-green-600' : 'text-red-600'}`}>
              {passed ? '✓ Passed' : '✗ Failed'}
            </div>
            <p className="text-gray-600 mt-2">
              You answered {userAnswers.filter(a => a.isCorrect).length} out of {totalQuestions} questions correctly
            </p>
          </div>

          {/* Question Review */}
          <div className="space-y-4 mb-6">
            <h3 className="text-lg font-semibold">Review Your Answers</h3>
            {quizData.questions.map((question, index) => {
              const userAnswer = userAnswers.find(a => a.questionId === question.id);
              const isCorrect = userAnswer?.isCorrect || false;
              
              return (
                <div key={question.id} className="border rounded-lg p-4">
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-medium">Question {index + 1}</h4>
                    <span className={`px-2 py-1 rounded text-sm ${
                      isCorrect ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {isCorrect ? 'Correct' : 'Incorrect'}
                    </span>
                  </div>
                  
                  <p className="mb-3">{question.question}</p>
                  
                  <div className="space-y-2 text-sm">
                    <div>
                      <span className="font-medium">Your answer:</span>{' '}
                      <span className={isCorrect ? 'text-green-600' : 'text-red-600'}>
                        {Array.isArray(userAnswer?.answer) 
                          ? userAnswer?.answer.join(', ') 
                          : userAnswer?.answer || 'No answer'}
                      </span>
                    </div>
                    
                    {!isCorrect && (
                      <div>
                        <span className="font-medium">Correct answer:</span>{' '}
                        <span className="text-green-600">
                          {Array.isArray(question.correctAnswer) 
                            ? question.correctAnswer.join(', ') 
                            : question.correctAnswer}
                        </span>
                      </div>
                    )}
                    
                    {question.explanation && (
                      <div className="bg-gray-50 p-3 rounded">
                        <span className="font-medium">Explanation:</span> {question.explanation}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex gap-4">
            {quizData.allowRetake && !passed && (
              <Button onClick={retakeQuiz} variant="primary">
                Retake Quiz
              </Button>
            )}
            
            <Button
              onClick={onComplete}
              disabled={isCompleted}
              variant={isCompleted ? "outline" : "primary"}
            >
              {isCompleted ? "Completed" : "Mark as Complete"}
            </Button>
          </div>
        </CardBody>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-xl font-semibold">{quizData.title}</h2>
            <p className="text-gray-600">
              Question {currentQuestionIndex + 1} of {totalQuestions}
            </p>
          </div>
          
          {timeRemaining !== null && (
            <div className={`text-lg font-mono ${timeRemaining < 300 ? 'text-red-600' : 'text-gray-600'}`}>
              ⏱️ {formatTime(timeRemaining)}
            </div>
          )}
        </div>
        
        {/* Progress Bar */}
        <div className="w-full bg-gray-200 rounded-full h-2 mt-4">
          <div 
            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${((currentQuestionIndex + 1) / totalQuestions) * 100}%` }}
          />
        </div>
      </CardHeader>
      
      <CardBody>
        <div className="mb-6">
          <h3 className="text-lg font-medium mb-4">{currentQuestion.question}</h3>
          
          <QuestionInput
            question={currentQuestion}
            value={currentAnswer}
            onChange={handleAnswerChange}
          />
        </div>
        
        <div className="flex justify-between">
          <Button
            onClick={handlePreviousQuestion}
            disabled={currentQuestionIndex === 0}
            variant="outline"
          >
            Previous
          </Button>
          
          <Button
            onClick={handleNextQuestion}
            disabled={!currentAnswer || (Array.isArray(currentAnswer) && currentAnswer.length === 0)}
            variant="primary"
          >
            {isLastQuestion ? 'Submit Quiz' : 'Next'}
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

interface QuestionInputProps {
  question: QuizQuestion;
  value: string | string[];
  onChange: (value: string | string[]) => void;
}

function QuestionInput({ question, value, onChange }: QuestionInputProps) {
  switch (question.type) {
    case 'multiple-choice':
      return (
        <div className="space-y-3">
          {question.options?.map((option, index) => (
            <label key={index} className="flex items-center space-x-3 cursor-pointer">
              <input
                type="radio"
                name={question.id}
                value={option}
                checked={value === option}
                onChange={(e) => onChange(e.target.value)}
                className="w-4 h-4 text-blue-600"
              />
              <span>{option}</span>
            </label>
          ))}
        </div>
      );
      
    case 'true-false':
      return (
        <div className="space-y-3">
          <label className="flex items-center space-x-3 cursor-pointer">
            <input
              type="radio"
              name={question.id}
              value="true"
              checked={value === 'true'}
              onChange={(e) => onChange(e.target.value)}
              className="w-4 h-4 text-blue-600"
            />
            <span>True</span>
          </label>
          <label className="flex items-center space-x-3 cursor-pointer">
            <input
              type="radio"
              name={question.id}
              value="false"
              checked={value === 'false'}
              onChange={(e) => onChange(e.target.value)}
              className="w-4 h-4 text-blue-600"
            />
            <span>False</span>
          </label>
        </div>
      );
      
    case 'fill-blank':
      return (
        <input
          type="text"
          value={value as string}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Enter your answer..."
          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      );
      
    case 'essay':
      return (
        <textarea
          value={value as string}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Enter your essay response..."
          rows={6}
          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-vertical"
        />
      );
      
    default:
      return <div>Unsupported question type</div>;
  }
}