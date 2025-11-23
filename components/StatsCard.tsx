import React from 'react';

interface StatsCardProps {
  title: string;
  value: string;
  subValue?: string;
  icon?: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
}

export const StatsCard: React.FC<StatsCardProps> = ({ title, value, subValue, icon, trend }) => {
  return (
    <div className="bg-base-card border border-base-border p-5 rounded-xl shadow-lg hover:border-base-blue transition-colors duration-300">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-gray-400 text-sm font-medium uppercase tracking-wider">{title}</p>
          <h3 className="text-3xl font-bold text-white mt-2">{value}</h3>
          {subValue && (
            <p className={`text-xs mt-1 font-medium ${
              trend === 'up' ? 'text-success' : trend === 'down' ? 'text-danger' : 'text-gray-500'
            }`}>
              {subValue}
            </p>
          )}
        </div>
        {icon && (
          <div className="p-3 bg-base-dark rounded-lg border border-base-border text-base-blue">
            {icon}
          </div>
        )}
      </div>
    </div>
  );
};