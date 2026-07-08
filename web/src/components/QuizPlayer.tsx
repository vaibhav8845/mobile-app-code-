'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Clock, Trophy, Check, X, AlertCircle, Loader2 } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { apiService } from '@/services/api';
import { useRouter, useSearchParams } from 'next/navigation';

export default function QuizPlayer() {
  const { tr, language } = useLang();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Category and Level from search params
  const categoryId = searchParams.get('categoryId');
  const categoryName = searchParams.get('categoryName') === 'undefined' ? '' : searchParams.get('categoryName');
  const categoryType = searchParams.get('type') || 'technical';
  const level = searchParams.get('level') || 'easy';

  const [questions, setQuestions] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [timeLeft, setTimeLeft] = useState(15);
  const [currentScore, setCurrentScore] = useState(0);
  const [startTime] = useState(Date.now());
  
  const answersRef = useRef<Record<number, string>>({});
  const timerRef = useRef<any>(null);

  useEffect(() => {
    fetchQuestions();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!loading && questions.length > 0) {
      startTimer();
    }
  }, [currentIndex, loading]);

  const startTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setTimeLeft(15);
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          handleNext();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const fetchQuestions = async () => {
    try {
      setLoading(true);
      const res = await apiService.playQuiz(categoryType, categoryName || '', level, language);
      const resData = res.data;
      const questionData = resData?.data || resData?.questions || (Array.isArray(resData) ? resData : []);
      setQuestions(questionData);
      if (questionData.length === 0) setError(tr.noQuestionsFound);
    } catch (err) {
      console.error(err);
      setError(tr.cannotConnect);
    } finally {
      setLoading(false);
    }
  };

  const handleOptionSelect = (optionId: string) => {
    if (showResult) return;
    
    const currentQuestion = questions[currentIndex];
    setSelectedOption(optionId);
    
    const correctIndex = parseInt(currentQuestion.correct || currentQuestion.correct_answer || '0');
    const correctAnswer = String.fromCharCode(65 + correctIndex);
    const correct = optionId === correctAnswer;
    
    setIsCorrect(correct);
    setShowResult(true);
    if (correct) setCurrentScore(prev => prev + 10);
    
    answersRef.current[currentQuestion.id] = optionId;
    
    if (timerRef.current) clearInterval(timerRef.current);
    
    setTimeout(handleNext, 1500);
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setSelectedOption(null);
      setShowResult(false);
    } else {
      submitQuiz();
    }
  };

  const submitQuiz = async () => {
    setLoading(true);
    try {
      const timeTaken = Math.floor((Date.now() - startTime) / 1000);
      const res = await apiService.submitQuiz(answersRef.current, categoryType, categoryName || 'quiz', timeTaken);
      const resData = res.data;
      const responseData = resData?.data || resData;
      router.push(`/quiz/results?score=${responseData.score || 0}&total=${responseData.total_questions || 10}`);
    } catch (err) {
      console.error(err);
      alert(tr.submissionFailed);
      router.back();
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading && questions.length === 0) {
    return (
      <div className="min-h-screen bg-background-app flex flex-col items-center justify-center p-6 text-center">
        <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
        <h2 className="text-xl font-black italic text-secondary uppercase tracking-widest">{tr.loadingQuestions}</h2>
        <p className="text-xs font-bold text-gray-400 mt-2 uppercase tracking-[0.2em]">{categoryName}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background-app flex flex-col items-center justify-center p-6 text-center">
        <AlertCircle className="w-16 h-16 text-error mb-4" />
        <h2 className="text-xl font-black italic text-secondary uppercase">{error}</h2>
        <button 
          onClick={() => router.back()}
          className="mt-8 bg-primary text-white px-8 py-4 rounded-2xl font-black italic shadow-xl shadow-primary/20 transition-transform active:scale-95"
        >
          {tr.goBack}
        </button>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const options = [
    { id: 'A', text: currentQuestion?.options?.[0] || currentQuestion?.option_a || 'Option A' },
    { id: 'B', text: currentQuestion?.options?.[1] || currentQuestion?.option_b || 'Option B' },
    { id: 'C', text: currentQuestion?.options?.[2] || currentQuestion?.option_c || 'Option C' },
    { id: 'D', text: currentQuestion?.options?.[3] || currentQuestion?.option_d || 'Option D' },
  ];

  return (
    <div className="min-h-screen bg-background-app pb-12 font-sans">
      {/* Header */}
      <header className="px-6 pt-10 pb-6 flex justify-between items-center max-w-2xl mx-auto">
        <button onClick={() => router.back()} className="w-10 h-10 bg-[#E7E2D6] rounded-full flex items-center justify-center shadow-sm transition-transform active:scale-90">
          <ArrowLeft className="w-6 h-6 text-secondary" />
        </button>
        <div className="flex gap-2">
          <div className="bg-[#E7E2D6] px-5 py-2.5 rounded-full shadow-sm flex items-center gap-2">
            <span className="text-xs font-black text-secondary tracking-tight">Score: {currentScore}</span>
          </div>
          <div className="bg-[#E7E2D6] px-5 py-2.5 rounded-full shadow-sm flex items-center gap-2">
            <span className="text-xs font-black text-secondary tracking-tight">⏱ {formatTime(timeLeft)}</span>
          </div>
        </div>
      </header>

      {/* Segmented Progress Bar */}
      <div className="max-w-2xl mx-auto px-6 mb-8 flex justify-between gap-1">
        {questions.map((_, i) => (
          <div 
            key={i} 
            className={`h-1 flex-1 rounded-full transition-all duration-500 ${
              i <= currentIndex ? 'bg-[#72A383]' : 'bg-[#D1CEC4]'
            }`}
          />
        ))}
      </div>

      {/* Question Card Area */}
      <main className="max-w-2xl mx-auto px-6">
        <motion.div 
          key={currentIndex}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-background-card rounded-[2rem] p-8 shadow-sm border border-gray-100 relative"
        >
          {/* Question Text */}
          <h2 className="text-[22px] font-black text-secondary italic leading-[1.4] mb-6 font-serif uppercase tracking-tight">
            {String(currentIndex + 1).padStart(2, '0')}. {currentQuestion?.question}
          </h2>

          {/* Inner Timer Bar */}
          <div className="h-2 bg-[#DEDEDE] rounded-full mb-8 overflow-hidden">
            <motion.div 
              initial={{ width: '100%' }}
              animate={{ width: `${(timeLeft / 15) * 100}%` }}
              className={`h-full rounded-full transition-colors duration-500 ${
                timeLeft <= 5 ? 'bg-error' : timeLeft <= 10 ? 'bg-warning' : 'bg-info'
              }`}
            />
          </div>

          {/* Options Grid */}
          <div className="space-y-1">
            {options.map((option, i) => {
              const isSelected = selectedOption === option.id;
              const correctIndex = parseInt(currentQuestion.correct || currentQuestion.correct_answer || '0');
              const correctAnswer = String.fromCharCode(65 + correctIndex);
              const isCorrectOption = option.id === correctAnswer;
              
              let containerStyle = 'bg-transparent hover:bg-gray-50';
              let badgeStyle = 'bg-[#EBE5D6] text-secondary';
              let textStyle = 'text-secondary';

              if (showResult) {
                if (isCorrectOption) {
                  containerStyle = 'bg-success text-white shadow-lg shadow-success/20';
                  badgeStyle = 'bg-white/20 text-white';
                  textStyle = 'text-white';
                } else if (isSelected) {
                  containerStyle = 'bg-error text-white shadow-lg shadow-error/20';
                  badgeStyle = 'bg-white/20 text-white';
                  textStyle = 'text-white';
                }
              } else if (isSelected) {
                containerStyle = 'bg-primary text-white shadow-lg shadow-primary/20';
                badgeStyle = 'bg-white/20 text-white';
                textStyle = 'text-white';
              }

              return (
                <button
                  key={option.id}
                  disabled={showResult}
                  onClick={() => handleOptionSelect(option.id)}
                  className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all active:translate-y-1 group ${containerStyle} ${!showResult && i !== options.length - 1 ? 'border-b border-[#EBE5D6] rounded-none' : ''}`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black italic transition-colors ${badgeStyle}`}>
                      {option.id}
                    </div>
                    <span className={`font-black text-[15px] leading-snug text-left italic uppercase tracking-tight ${textStyle}`}>
                      {option.text}
                    </span>
                  </div>
                  <div className="flex items-center">
                    {showResult && isCorrectOption && <Check className="w-5 h-5 text-white" />}
                    {showResult && isSelected && !isCorrectOption && <X className="w-5 h-5 text-white" />}
                    {!showResult && isSelected && <Check className="w-5 h-5 text-white" />}
                  </div>
                </button>
              );
            })}
          </div>
        </motion.div>
      </main>
    </div>
  );
}
