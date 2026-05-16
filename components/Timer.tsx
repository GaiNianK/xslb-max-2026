
import React, { useState, useEffect } from 'react';

interface TimerProps {
  startTime?: number;
  className?: string;
}

export const Timer: React.FC<TimerProps> = ({ startTime, className = '' }) => {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!startTime) return;

    // Initial calculation
    setElapsed(Date.now() - startTime);

    const interval = setInterval(() => {
      setElapsed(Date.now() - startTime);
    }, 100);

    return () => clearInterval(interval);
  }, [startTime]);

  if (!startTime) return <span className={className}>0.0s</span>;

  return (
    <span className={`font-mono ${className}`}>
      {(Math.max(0, elapsed) / 1000).toFixed(1)}s
    </span>
  );
};
