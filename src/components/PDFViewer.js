import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

const PDFViewer = () => {
  const [searchParams] = useSearchParams();
  const [pdfUrl, setPdfUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const url = searchParams.get('url');
    const name = searchParams.get('name');
    
    if (url) {
      setPdfUrl(decodeURIComponent(url));
      setFileName(name ? decodeURIComponent(name) : 'Document');
      setLoading(false);
    } else {
      setError('No PDF URL provided');
      setLoading(false);
    }
  }, [searchParams]);

  if (loading) {
    return (
      <div style={{
        width: '100vw',
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        margin: 0,
        padding: 0,
        backgroundColor: '#f5f5f5'
      }}>
        <div>Loading PDF...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{
        width: '100vw',
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        margin: 0,
        padding: 0,
        backgroundColor: '#f5f5f5'
      }}>
        <div>{error}</div>
      </div>
    );
  }

  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      margin: 0,
      padding: 0,
      overflow: 'hidden'
    }}>
      <iframe
        src={pdfUrl}
        title={fileName}
        style={{
          width: '100%',
          height: '100%',
          border: 'none',
          margin: 0,
          padding: 0
        }}
        frameBorder="0"
      />
    </div>
  );
};

export default PDFViewer;