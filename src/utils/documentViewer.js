// Document viewer utility for handling different file types and access methods
export const DocumentViewer = {
  // Try to view a document with fallback mechanisms
  viewDocument: async (file) => {
    console.log('Attempting to view document:', file.name, 'Type:', file.type);
    
    if (!file.url) {
      throw new Error('File URL not available');
    }

    // For PDFs, try multiple viewing strategies
    if (file.type && file.type.includes('pdf')) {
      return await DocumentViewer.viewPDF(file);
    }
    
    // For images, open directly
    if (file.type && file.type.includes('image')) {
      return DocumentViewer.viewImage(file);
    }
    
    // For other files, download
    return DocumentViewer.downloadFile(file);
  },

  viewPDF: async (file) => {
    const strategies = [
      // Strategy 1: Direct URL
      () => {
        const newWindow = window.open();
        newWindow.location.href = file.url;
        return newWindow;
      },
      
      // Strategy 2: Try with image fallback URL if available
      () => {
        const fallbackUrl = file.metadata?.urls?.imageFallback || 
                           (file.url.includes('/raw/') ? file.url.replace('/raw/', '/image/') : null);
        if (fallbackUrl && fallbackUrl !== file.url) {
          const newWindow = window.open();
          newWindow.location.href = fallbackUrl;
          return newWindow;
        }
        return null;
      },
      
      // Strategy 3: Try with public URL if available
      () => {
        const publicUrl = file.metadata?.urls?.public;
        if (publicUrl && publicUrl !== file.url) {
          const newWindow = window.open();
          newWindow.location.href = publicUrl;
          return newWindow;
        }
        return null;
      },
      
      // Strategy 4: Force download as fallback
      () => {
        DocumentViewer.downloadFile(file);
        return null;
      }
    ];

    for (let i = 0; i < strategies.length; i++) {
      try {
        console.log(`Trying PDF viewing strategy ${i + 1}`);
        const result = strategies[i]();
        
        if (result && i < 3) {
          // For viewing strategies, check if successful after a delay
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          if (!result.closed && result.location.href !== 'about:blank') {
            console.log(`PDF viewing strategy ${i + 1} successful`);
            return result;
          } else {
            result.close();
            console.log(`PDF viewing strategy ${i + 1} failed, trying next...`);
          }
        } else if (i === 3) {
          // Download strategy
          console.log('Using download fallback for PDF');
          return result;
        }
      } catch (error) {
        console.error(`PDF viewing strategy ${i + 1} error:`, error);
      }
    }
    
    throw new Error('All PDF viewing strategies failed');
  },

  viewImage: (file) => {
    return window.open(file.url, '_blank');
  },

  downloadFile: (file) => {
    const a = document.createElement('a');
    a.href = file.url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return null;
  }
};

export default DocumentViewer;