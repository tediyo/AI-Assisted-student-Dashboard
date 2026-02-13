import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { isDashboardAccessAllowed } from '../config/domains';

const DashboardGuard = ({ children }) => {
  const navigate = useNavigate();

  useEffect(() => {
    // Check if current domain is allowed to access dashboard
    if (!isDashboardAccessAllowed()) {
      // Redirect to waitlist if not allowed
      navigate('/waitlist');
    }
  }, [navigate]);

  // If not allowed, don't render children (will redirect)
  if (!isDashboardAccessAllowed()) {
    return null;
  }

  // If allowed, render the dashboard content
  return children;
};

export default DashboardGuard;
