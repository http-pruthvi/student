import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  glow?: boolean;
  gradient?: boolean;
  glass?: boolean;
  interactive?: boolean;
  style?: React.CSSProperties;
}

const Card: React.FC<CardProps> = ({
  children,
  className = '',
  hover = true,
  glow = false,
  gradient = false,
  glass = false,
  interactive = false,
  style,
}) => {
  const baseClasses = 'rounded-2xl overflow-hidden transition-all duration-300';
  const backgroundClasses = glass 
    ? 'bg-white/80 backdrop-blur-xl border border-gray-200/50' 
    : gradient 
    ? 'bg-gradient-to-br from-white to-primary-50/30' 
    : 'bg-white border border-gray-200/50';
  const hoverClasses = hover ? 'hover:shadow-soft-lg transform hover:-translate-y-1' : 'shadow-soft';
  const glowClasses = glow ? 'shadow-glow hover:shadow-glow-lg' : '';
  const interactiveClasses = interactive ? 'cursor-pointer group hover:scale-[1.02]' : '';
  
  return (
    <div 
      className={`${baseClasses} ${backgroundClasses} ${hoverClasses} ${glowClasses} ${interactiveClasses} ${className}`}
      style={style}
    >
      {interactive && (
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/0 to-purple-600/0 group-hover:from-blue-600/5 group-hover:to-purple-600/5 transition-all duration-300 pointer-events-none rounded-xl" />
      )}
      <div className="relative z-10">
        {children}
      </div>
    </div>
  );
};

interface CardHeaderProps {
  children: React.ReactNode;
  className?: string;
}

const CardHeader: React.FC<CardHeaderProps> = ({ children, className = '' }) => (
  <div className={`px-6 py-4 border-b border-gray-100 ${className}`}>
    {children}
  </div>
);

interface CardBodyProps {
  children: React.ReactNode;
  className?: string;
}

const CardBody: React.FC<CardBodyProps> = ({ children, className = '' }) => (
  <div className={`px-6 py-4 ${className}`}>
    {children}
  </div>
);

interface CardFooterProps {
  children: React.ReactNode;
  className?: string;
}

const CardFooter: React.FC<CardFooterProps> = ({ children, className = '' }) => (
  <div className={`px-6 py-4 border-t border-gray-100 bg-gray-50 ${className}`}>
    {children}
  </div>
);

export default Card;
export { Card, CardHeader, CardBody, CardFooter };