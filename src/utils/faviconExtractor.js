// Utility functions for extracting favicons from websites
import { useState, useEffect } from 'react';

/**
 * Extract favicon URL from a website
 * @param {string} websiteUrl - The website URL to extract favicon from
 * @returns {Promise<string|null>} - The favicon URL or null if not found
 */
export const extractFavicon = async (websiteUrl) => {
  if (!websiteUrl) return null;
  
  try {
    // Ensure the URL has a protocol
    const url = websiteUrl.startsWith('http') ? websiteUrl : `https://${websiteUrl}`;
    const domain = new URL(url).origin;
    
    // Try multiple common favicon paths
    const faviconPaths = [
      '/apple-icon-114x114.png',
      '/apple-icon-120x120.png',
      '/apple-icon-152x152.png',
      '/apple-icon-180x180.png',
      '/apple-touch-icon.png',
      '/apple-touch-icon-precomposed.png',
      '/favicon-32x32.png',
      '/favicon-16x16.png',
      '/favicon.ico'
    ];
    
    // First, try to fetch the HTML and parse for link tags
    try {
      const response = await fetch(`${process.env.REACT_APP_TUNNEL_URL || 'https://endpoints-tunnel.vercel.app'}/api/favicon-extractor?url=${encodeURIComponent(url)}`);
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.favicon) {
          return data.favicon;
        }
      }
    } catch (error) {
      console.log('Favicon extraction API failed, trying fallback methods');
    }
    
    // Fallback: try common favicon paths
    for (const path of faviconPaths) {
      const faviconUrl = domain + path;
      try {
        const response = await fetch(faviconUrl, { method: 'HEAD' });
        if (response.ok) {
          return faviconUrl;
        }
      } catch (error) {
        // Continue to next path
        continue;
      }
    }
    
    // Final fallback: use a favicon service
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=32`;
    
  } catch (error) {
    console.error('Error extracting favicon:', error);
    return null;
  }
};

/**
 * Component for displaying website favicon
 * @param {string} websiteUrl - The website URL
 * @param {string} alt - Alt text for the image
 * @param {string} className - CSS classes for styling
 */
export const WebsiteFavicon = ({ websiteUrl, alt = 'Website favicon', className = 'w-4 h-4' }) => {
  const [faviconUrl, setFaviconUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  
  useEffect(() => {
    const getFavicon = async () => {
      setLoading(true);
      setError(false);
      
      const favicon = await extractFavicon(websiteUrl);
      if (favicon) {
        setFaviconUrl(favicon);
      } else {
        setError(true);
      }
      setLoading(false);
    };
    
    if (websiteUrl) {
      getFavicon();
    } else {
      setLoading(false);
    }
  }, [websiteUrl]);
  
  if (loading) {
    return (
      <div className={`${className} bg-gray-200 animate-pulse rounded`} />
    );
  }
  
  if (error || !faviconUrl) {
    // Default website icon
    return (
      <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s1.343-9-3-9m-9 9a9 9 0 019-9" />
      </svg>
    );
  }
  
  return (
    <img 
      src={faviconUrl} 
      alt={alt}
      className={className}
      onError={() => setError(true)}
    />
  );
};