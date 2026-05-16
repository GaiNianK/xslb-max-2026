
import React from 'react';

interface RadarChartProps {
  data: {
    attraction: number;
    clarity: number;
    trust: number;
    desire: number;
    action: number;
  };
  size?: number;
  labels: Record<string, string>;
}

export const RadarChart: React.FC<RadarChartProps> = ({ data, size = 200, labels }) => {
  const radius = size / 2;
  const center = size / 2;
  const axisLength = radius - 40; // Padding for labels
  
  const keys = ['attraction', 'clarity', 'trust', 'desire', 'action'];
  const angleSlice = (Math.PI * 2) / 5;

  // Helper to get coordinates
  const getCoords = (value: any, index: number) => {
    // Safety: Handle NaN/Infinity/Undefined/String
    let safeValue = 0;
    const num = Number(value);
    
    if (!isNaN(num) && isFinite(num)) {
        safeValue = num;
    }
    
    const angle = index * angleSlice - Math.PI / 2; // Start from top
    const r = (safeValue / 100) * axisLength;
    
    const x = center + Math.cos(angle) * r;
    const y = center + Math.sin(angle) * r;
    
    // Final check for the coordinate itself
    if (isNaN(x) || isNaN(y)) {
        return { x: center, y: center };
    }
    return { x, y };
  };

  // Safe data access
  const safeData = data || { attraction: 0, clarity: 0, trust: 0, desire: 0, action: 0 };

  // Calculate polygon points
  const points = keys.map((key, i) => {
    const val = (safeData as any)[key];
    const { x, y } = getCoords(val, i);
    return `${x},${y}`;
  }).join(' ');

  // Calculate background webs (20%, 40%, 60%, 80%, 100%)
  const webs = [0.2, 0.4, 0.6, 0.8, 1].map(scale => {
    return keys.map((_, i) => {
      const { x, y } = getCoords(100 * scale, i);
      return `${x},${y}`;
    }).join(' ');
  });

  return (
    <div className="relative flex items-center justify-center">
      <svg width={size} height={size} className="overflow-visible">
        {/* Background Webs */}
        {webs.map((points, i) => (
          <polygon 
            key={i} 
            points={points} 
            fill="transparent" 
            stroke="currentColor" 
            className="text-stone-200 dark:text-stone-600" 
            strokeWidth="1"
          />
        ))}

        {/* Axes */}
        {keys.map((key, i) => {
          const { x, y } = getCoords(100, i);
          const labelCoords = getCoords(125, i); // Push labels out
          return (
            <g key={key}>
              <line x1={center} y1={center} x2={x} y2={y} className="stroke-stone-200 dark:stroke-stone-600" strokeWidth="1" />
              <text 
                x={labelCoords.x} 
                y={labelCoords.y} 
                textAnchor="middle" 
                dominantBaseline="middle"
                className="text-[10px] font-bold fill-stone-500 dark:fill-stone-400 uppercase tracking-wider"
              >
                {labels[key]}
              </text>
            </g>
          );
        })}

        {/* Data Polygon */}
        <polygon 
          points={points} 
          fill="rgba(59, 130, 246, 0.2)" 
          stroke="#3b82f6" 
          strokeWidth="2"
          className="drop-shadow-sm"
        />

        {/* Data Points */}
        {keys.map((key, i) => {
          const val = (safeData as any)[key];
          const { x, y } = getCoords(val, i);
          return (
            <circle 
              key={i} 
              cx={x} 
              cy={y} 
              r="3" 
              className="fill-blue-600 stroke-white dark:stroke-stone-800" 
              strokeWidth="1.5"
            />
          );
        })}
      </svg>
    </div>
  );
};
