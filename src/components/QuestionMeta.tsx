import React from 'react';
import { Question } from '../types';
import { formatDateShort, formatQuestionTypeShort } from '../utils/testEngine';

interface QuestionMetaProps {
  question: Question;
  showDifficulty?: boolean;
  className?: string;
}

export const QuestionMeta: React.FC<QuestionMetaProps> = ({
  question,
  showDifficulty = false,
  className = '',
}) => {
  const parts: Array<{ text: string; accent?: string }> = [
    {
      text: question.subject,
      accent: question.subject === 'Chemistry' ? 'text-[#0F766E] font-medium' : 'text-[#3730A3] font-medium',
    },
    { text: question.chapter },
    { text: String(question.year) },
  ];

  if (question.date) {
    parts.push({ text: formatDateShort(question.date) });
  }
  if (question.session) {
    parts.push({ text: question.session });
  }
  if (question.originalQuestionNumber) {
    parts.push({ text: `Orig Q${question.originalQuestionNumber}` });
  }
  parts.push({ text: formatQuestionTypeShort(question.type) });
  if (showDifficulty && question.difficulty) {
    parts.push({ text: question.difficulty });
  }
  if (question.source?.cropVerified) {
    parts.push({ text: `PDF p.${question.source.sourcePage}`, accent: 'text-[#1E40AF]' });
  }
  if (question.needsReview) {
    parts.push({ text: 'Needs review', accent: 'text-[#B45309] font-medium' });
  }
  if (question.isDemo) {
    parts.push({ text: 'Demo', accent: 'text-[#92400E] font-medium' });
  }

  return (
    <div className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#526071] ${className}`}>
      {parts.map((part, idx) => (
        <React.Fragment key={`${part.text}-${idx}`}>
          {idx > 0 && (
            <span aria-hidden="true" className="text-[#CBD5E1]">
              ·
            </span>
          )}
          <span className={part.accent ?? ''}>{part.text}</span>
        </React.Fragment>
      ))}
    </div>
  );
};
