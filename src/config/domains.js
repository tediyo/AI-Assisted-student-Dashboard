export const DOMAIN_CONFIG = {
  ALLOWED_DASHBOARD_DOMAINS: [
    'taleematrontend.vercel.app',
    'localhost',
    '127.0.0.1'
  ]
};

export const isDashboardAccessAllowed = () => {
  return true;
};

export const getCurrentDomainInfo = () => {
  const hostname = window.location.hostname;
  const origin = window.location.origin;
  
  return {
    hostname,
    origin,
    isAllowed: true,
    isBlocked: false
  };
};
