import getSupabaseClient from './supabaseClient';

const BUCKET = process.env.REACT_APP_SUPABASE_BUCKET || 'documents';

function buildStoragePath(userId, category, fileName) {
  const safeCategory = category || 'misc';
  const timestamp = Date.now();
  const baseName = fileName.replace(/[^a-zA-Z0-9-_.]/g, '_');
  return `${userId}/${safeCategory}/${timestamp}-${baseName}`;
}

export async function uploadDocumentToSupabase(file, userId, category) {
  if (!userId) throw new Error('Missing userId');
  if (!file) throw new Error('No file provided');

  const path = buildStoragePath(userId, category, file.name);

  const supabase = getSupabaseClient();
  const { data, error } = await supabase.storage.from(BUCKET).upload(path, file, {
    upsert: false
  });

  if (error) throw error;

  // Always create a signed URL so it works for both public and private buckets
  const { data: signedData, error: signedErr } = await supabase
    .storage
    .from(BUCKET)
    .createSignedUrl(path, 60 * 60); // 1 hour
  if (signedErr) throw signedErr;
  const url = signedData.signedUrl;

  return {
    success: true,
    documentId: data?.path || path,
    url,
    metadata: {
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
      createdAt: new Date().toISOString(),
      category,
      userId
    }
  };
}

export async function listUserDocumentsFromSupabase(userId) {
  if (!userId) throw new Error('Missing userId');

  const supabase = getSupabaseClient();
  const categories = ['work', 'school'];
  const results = [];

  for (const cat of categories) {
    const folder = `${userId}/${cat}`;
    const { data: files, error } = await supabase.storage.from(BUCKET).list(folder, {
      limit: 100,
      offset: 0,
      sortBy: { column: 'name', order: 'desc' }
    });
    if (error && error.message && !/not found/i.test(error.message)) throw error;
    for (const f of files || []) {
      const path = `${folder}/${f.name}`;
      const { data: signedData, error: signedErr } = await supabase
        .storage
        .from(BUCKET)
        .createSignedUrl(path, 60 * 60);
      if (signedErr) continue;
      results.push({
        id: path,
        name: f.name,
        size: f.metadata?.size ?? f.size ?? 0,
        type: f.metadata?.mimetype ?? '',
        uploadDate: new Date(f.updated_at || f.created_at || Date.now()),
        category: cat,
        url: signedData.signedUrl
      });
    }
  }

  return { success: true, documents: results };
}

export async function deleteDocumentFromSupabase(documentPath) {
  if (!documentPath) throw new Error('Missing document path');
  const supabase = getSupabaseClient();
  const { error } = await supabase.storage.from(BUCKET).remove([documentPath]);
  if (error) throw error;
  return { success: true };
}

export async function getDocumentContent(documentUrl, documentType) {
  try {
    const response = await fetch(documentUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch document: ${response.statusText}`);
    }

    const blob = await response.blob();
    
    // Handle different document types
    if (documentType.includes('text/') || documentType.includes('application/json')) {
      return await blob.text();
    } else if (documentType.includes('application/pdf')) {
      // For PDFs, we'll need to use PDF.js to extract text
      // This is a simplified version - in production you might want to use a more robust PDF parser
      return `[PDF Document - ${blob.size} bytes]`;
    } else if (documentType.includes('image/')) {
      // For images, we'll return metadata since OCR would require additional processing
      return `[Image Document - ${blob.size} bytes]`;
    } else {
      return `[Document - ${blob.size} bytes, Type: ${documentType}]`;
    }
  } catch (error) {
    console.error('Error fetching document content:', error);
    throw error;
  }
}

export default {
  uploadDocumentToSupabase,
  listUserDocumentsFromSupabase,
  deleteDocumentFromSupabase,
  getDocumentContent
};


