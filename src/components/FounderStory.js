import React from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';
import ThemeToggle from './ui/ThemeToggle';

const FounderStory = () => {
  const { isDark } = useTheme();

  return (
    <div >
    New
    </div>
  );
};

export default FounderStory;
