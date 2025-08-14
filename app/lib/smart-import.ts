import { supabase } from './supabase';
import type { Database } from './database.types';

// Types for Smart Import system
export interface UploadResult {
  success: boolean;
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  error?: string;
}

export interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

export interface FileValidationResult {
  isValid: boolean;
  error?: string;
}

// File validation constants
export const SMART_IMPORT_CONFIG = {
  MAX_FILE_SIZE: 50 * 1024 * 1024, // 50MB
  ALLOWED_TYPES: {
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
    'text/plain': '.txt',
    'text/markdown': '.md',
  },
  STORAGE_BUCKET: 'smart-import-files',
} as const;

export class SmartImportService {
  /**
   * Validates a file for Smart Import
   */
  static validateFile(file: File): FileValidationResult {
    // Check file size
    if (file.size > SMART_IMPORT_CONFIG.MAX_FILE_SIZE) {
      return {
        isValid: false,
        error: `File size (${(file.size / 1024 / 1024).toFixed(1)}MB) exceeds maximum allowed size of ${SMART_IMPORT_CONFIG.MAX_FILE_SIZE / 1024 / 1024}MB`
      };
    }

    // Check file type
    if (!Object.keys(SMART_IMPORT_CONFIG.ALLOWED_TYPES).includes(file.type)) {
      const allowedExtensions = Object.values(SMART_IMPORT_CONFIG.ALLOWED_TYPES).join(', ');
      return {
        isValid: false,
        error: `Unsupported file type. Allowed formats: ${allowedExtensions}`
      };
    }

    return { isValid: true };
  }

  /**
   * Uploads a file to Supabase Storage with progress tracking
   */
  static async uploadFile(
    file: File, 
    userId: string,
    onProgress?: (progress: UploadProgress) => void
  ): Promise<UploadResult> {
    try {
      // Validate file first
      const validation = this.validateFile(file);
      if (!validation.isValid) {
        return {
          success: false,
          error: validation.error
        };
      }

      // Generate unique filename
      const timestamp = Date.now();
      const fileExtension = Object.values(SMART_IMPORT_CONFIG.ALLOWED_TYPES)
        .find(ext => file.name.toLowerCase().endsWith(ext.toLowerCase())) || '';
      const fileName = `${userId}/${timestamp}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;

      // Create XMLHttpRequest for progress tracking
      return new Promise((resolve) => {
        const xhr = new XMLHttpRequest();
        
        // Track upload progress
        xhr.upload.addEventListener('progress', (event) => {
          if (event.lengthComputable && onProgress) {
            const progress: UploadProgress = {
              loaded: event.loaded,
              total: event.total,
              percentage: Math.round((event.loaded / event.total) * 100)
            };
            onProgress(progress);
          }
        });

        xhr.addEventListener('load', async () => {
          if (xhr.status === 200) {
            try {
              // Get the public URL for the uploaded file
              const { data: urlData } = supabase.storage
                .from(SMART_IMPORT_CONFIG.STORAGE_BUCKET)
                .getPublicUrl(fileName);

              resolve({
                success: true,
                fileUrl: urlData.publicUrl,
                fileName: fileName,
                fileSize: file.size
              });
            } catch (error) {
              resolve({
                success: false,
                error: 'Failed to get file URL after upload'
              });
            }
          } else {
            resolve({
              success: false,
              error: `Upload failed with status: ${xhr.status}`
            });
          }
        });

        xhr.addEventListener('error', () => {
          resolve({
            success: false,
            error: 'Network error during upload'
          });
        });

        // Use Supabase storage upload with XMLHttpRequest
        this.uploadWithXHR(xhr, file, fileName);
      });

    } catch (error) {
      console.error('Upload error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown upload error'
      };
    }
  }

  /**
   * Helper method to upload file using XMLHttpRequest for progress tracking
   */
  private static async uploadWithXHR(xhr: XMLHttpRequest, file: File, fileName: string) {
    try {
      // Get the current session
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error('No authenticated session');
      }

      // Prepare the upload URL and headers
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const uploadUrl = `${supabaseUrl}/storage/v1/object/${SMART_IMPORT_CONFIG.STORAGE_BUCKET}/${fileName}`;

      xhr.open('POST', uploadUrl);
      xhr.setRequestHeader('Authorization', `Bearer ${session.access_token}`);
      xhr.setRequestHeader('Content-Type', file.type);
      xhr.setRequestHeader('x-upsert', 'true'); // Allow overwrite

      xhr.send(file);
    } catch (error) {
      console.error('XHR upload setup error:', error);
      throw error;
    }
  }

  /**
   * Alternative upload method using Supabase client directly (simpler but no progress tracking)
   */
  static async uploadFileSimple(
    file: File, 
    userId: string
  ): Promise<UploadResult> {
    try {
      // Validate file first
      const validation = this.validateFile(file);
      if (!validation.isValid) {
        return {
          success: false,
          error: validation.error
        };
      }

      // Generate unique filename
      const timestamp = Date.now();
      const fileName = `${userId}/${timestamp}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;

      // Upload using Supabase client
      const { data, error } = await supabase.storage
        .from(SMART_IMPORT_CONFIG.STORAGE_BUCKET)
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: true
        });

      if (error) {
        console.error('Upload error:', error);
        return {
          success: false,
          error: error.message
        };
      }

      // Get the public URL
      const { data: urlData } = supabase.storage
        .from(SMART_IMPORT_CONFIG.STORAGE_BUCKET)
        .getPublicUrl(fileName);

      return {
        success: true,
        fileUrl: urlData.publicUrl,
        fileName: fileName,
        fileSize: file.size
      };

    } catch (error) {
      console.error('Upload error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown upload error'
      };
    }
  }

  /**
   * Estimates the number of pages in a document
   */
  static estimatePages(file: File): number {
    // Rough estimation: ~250 words per page, ~5 characters per word
    const charactersPerPage = 250 * 5;
    return Math.ceil(file.size / charactersPerPage);
  }

  /**
   * Formats file size for display
   */
  static formatFileSize(bytes: number): string {
    const mb = bytes / (1024 * 1024);
    if (mb < 1) {
      const kb = bytes / 1024;
      return `${kb.toFixed(1)} KB`;
    }
    return `${mb.toFixed(1)} MB`;
  }

  /**
   * Gets the file extension from MIME type
   */
  static getFileExtension(mimeType: string): string {
    return SMART_IMPORT_CONFIG.ALLOWED_TYPES[mimeType as keyof typeof SMART_IMPORT_CONFIG.ALLOWED_TYPES] || '';
  }

  /**
   * Deletes a file from storage (cleanup)
   */
  static async deleteFile(fileName: string): Promise<boolean> {
    try {
      const { error } = await supabase.storage
        .from(SMART_IMPORT_CONFIG.STORAGE_BUCKET)
        .remove([fileName]);

      return !error;
    } catch (error) {
      console.error('File deletion error:', error);
      return false;
    }
  }

  /**
   * Creates a Smart Import job record in the database
   */
  static async createImportJob(data: {
    userId: string;
    fileName: string;
    fileUrl: string;
    fileSize: number;
    originalFileName: string;
  }) {
    try {
      const { data: job, error } = await supabase
        .from('import_jobs')
        .insert({
          user_id: data.userId,
          file_name: data.fileName,
          file_url: data.fileUrl,
          file_size: data.fileSize,
          status: 'uploaded',
          progress_percentage: 0,
          current_stage: 'uploaded',
          created_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;
      return job;
    } catch (error) {
      console.error('Error creating import job:', error);
      throw error;
    }
  }
}