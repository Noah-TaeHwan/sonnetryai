import { supabase } from './supabase';
import { authorshipLedger } from './authorship-ledger';
import { authorshipAnalyzer, type AuthorshipAnalysis } from './authorship-analyzer';
import type { Document, TextSegment } from './database.types';

export interface ExportOptions {
  format: 'html' | 'markdown' | 'text' | 'json';
  includeAuthorship: boolean;
  includeMetadata: boolean;
  authorshipDisplay: 'inline' | 'sidebar' | 'none';
  publishingMode: boolean; // Remove AI indicators for publishing
  includeReport: boolean; // Attach authorship report
  customCSS?: string; // For HTML export
}

export interface ExportResult {
  content: string;
  filename: string;
  mimeType: string;
  metadata?: {
    title: string;
    wordCount: number;
    characterCount: number;
    authorshipBreakdown: any;
    exportedAt: Date;
  };
  attachments?: Array<{
    filename: string;
    content: string;
    mimeType: string;
  }>;
}

export class DocumentExporter {
  /**
   * Export a document with specified options
   */
  async exportDocument(documentId: string, options: ExportOptions): Promise<ExportResult> {
    // Get document data
    const { data: document, error: docError } = await supabase
      .from('documents')
      .select(`
        *,
        project:projects(title, genre)
      `)
      .eq('id', documentId)
      .single();

    if (docError || !document) {
      throw new Error(`Failed to fetch document: ${docError?.message}`);
    }

    // Get authorship data if needed
    let segments: TextSegment[] = [];
    let analysis: AuthorshipAnalysis | null = null;

    if (options.includeAuthorship || options.includeReport) {
      segments = await authorshipLedger.getDocumentAuthorship(documentId);
      
      if (options.includeReport) {
        analysis = await authorshipAnalyzer.analyzeDocument(documentId);
      }
    }

    // Generate content based on format
    let content: string;
    let filename: string;
    let mimeType: string;

    switch (options.format) {
      case 'html':
        content = this.exportToHTML(document, segments, options);
        filename = `${this.sanitizeFilename(document.title)}.html`;
        mimeType = 'text/html';
        break;
      case 'markdown':
        content = this.exportToMarkdown(document, segments, options);
        filename = `${this.sanitizeFilename(document.title)}.md`;
        mimeType = 'text/markdown';
        break;
      case 'text':
        content = this.exportToText(document, segments, options);
        filename = `${this.sanitizeFilename(document.title)}.txt`;
        mimeType = 'text/plain';
        break;
      case 'json':
        content = this.exportToJSON(document, segments, analysis, options);
        filename = `${this.sanitizeFilename(document.title)}.json`;
        mimeType = 'application/json';
        break;
      default:
        throw new Error(`Unsupported export format: ${options.format}`);
    }

    // Prepare metadata
    const metadata = {
      title: document.title,
      wordCount: document.word_count || 0,
      characterCount: document.content?.length || 0,
      authorshipBreakdown: analysis?.authorshipBreakdown,
      exportedAt: new Date()
    };

    // Prepare attachments
    const attachments: ExportResult['attachments'] = [];

    if (options.includeReport && analysis) {
      // Add authorship report as attachment
      const report = await authorshipAnalyzer.generateReport(documentId);
      attachments.push({
        filename: `authorship-report-${this.sanitizeFilename(document.title)}.json`,
        content: authorshipAnalyzer.exportToJSON(report),
        mimeType: 'application/json'
      });

      // Add legal declaration
      attachments.push({
        filename: `authorship-declaration-${this.sanitizeFilename(document.title)}.txt`,
        content: authorshipAnalyzer.generateLegalDocumentation(analysis),
        mimeType: 'text/plain'
      });
    }

    return {
      content,
      filename,
      mimeType,
      metadata: options.includeMetadata ? metadata : undefined,
      attachments: attachments.length > 0 ? attachments : undefined
    };
  }

  /**
   * Export to HTML format
   */
  private exportToHTML(document: any, segments: TextSegment[], options: ExportOptions): string {
    const content = document.content || '';
    const title = document.title;
    
    let processedContent = content;
    
    if (options.includeAuthorship && !options.publishingMode) {
      processedContent = this.addAuthorshipMarkup(content, segments, 'html');
    }

    const css = options.customCSS || this.getDefaultCSS();
    
    const authorshipSidebar = options.authorshipDisplay === 'sidebar' && options.includeAuthorship 
      ? this.generateAuthorshipSidebar(segments) 
      : '';

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${this.escapeHtml(title)}</title>
    <style>${css}</style>
</head>
<body>
    <div class="document-container">
        <header class="document-header">
            <h1>${this.escapeHtml(title)}</h1>
            ${options.includeMetadata ? `
            <div class="document-meta">
                <p>Exported on ${new Date().toLocaleDateString()}</p>
                ${document.project?.title ? `<p>Project: ${this.escapeHtml(document.project.title)}</p>` : ''}
            </div>
            ` : ''}
        </header>
        
        <div class="document-body">
            ${authorshipSidebar ? `
            <aside class="authorship-sidebar">
                ${authorshipSidebar}
            </aside>
            ` : ''}
            
            <main class="document-content">
                ${this.formatTextAsHTML(processedContent)}
            </main>
        </div>
        
        ${options.includeAuthorship && !options.publishingMode ? `
        <footer class="authorship-footer">
            <p><small>This document includes AI-assisted content. Authorship indicators show the level of AI assistance used.</small></p>
        </footer>
        ` : ''}
    </div>
</body>
</html>`;
  }

  /**
   * Export to Markdown format
   */
  private exportToMarkdown(document: any, segments: TextSegment[], options: ExportOptions): string {
    const content = document.content || '';
    const title = document.title;
    
    let markdown = `# ${title}\n\n`;
    
    if (options.includeMetadata) {
      markdown += `**Exported:** ${new Date().toLocaleDateString()}\n`;
      if (document.project?.title) {
        markdown += `**Project:** ${document.project.title}\n`;
      }
      markdown += '\n---\n\n';
    }
    
    let processedContent = content;
    
    if (options.includeAuthorship && !options.publishingMode) {
      processedContent = this.addAuthorshipMarkup(content, segments, 'markdown');
    }
    
    markdown += processedContent;
    
    if (options.includeAuthorship && !options.publishingMode) {
      markdown += '\n\n---\n\n';
      markdown += '**Authorship Information:**\n\n';
      markdown += 'This document includes AI-assisted content. The following indicators are used:\n\n';
      markdown += '- `[AI-ASSISTED]` - Content suggested by AI and accepted by the author\n';
      markdown += '- `[AI-GENERATED]` - Content generated by AI\n';
      markdown += '- Regular text - Human-authored content\n';
    }
    
    return markdown;
  }

  /**
   * Export to plain text format
   */
  private exportToText(document: any, segments: TextSegment[], options: ExportOptions): string {
    const content = document.content || '';
    const title = document.title;
    
    let text = `${title}\n${'='.repeat(title.length)}\n\n`;
    
    if (options.includeMetadata) {
      text += `Exported: ${new Date().toLocaleDateString()}\n`;
      if (document.project?.title) {
        text += `Project: ${document.project.title}\n`;
      }
      text += '\n';
    }
    
    let processedContent = content;
    
    if (options.includeAuthorship && !options.publishingMode) {
      processedContent = this.addAuthorshipMarkup(content, segments, 'text');
    }
    
    text += processedContent;
    
    if (options.includeAuthorship && !options.publishingMode) {
      text += '\n\n' + '-'.repeat(50) + '\n';
      text += 'AUTHORSHIP INFORMATION\n\n';
      text += 'This document includes AI-assisted content:\n';
      text += '• [AI-ASSISTED] - Content suggested by AI and accepted by the author\n';
      text += '• [AI-GENERATED] - Content generated by AI\n';
      text += '• Regular text - Human-authored content\n';
    }
    
    return text;
  }

  /**
   * Export to JSON format
   */
  private exportToJSON(
    document: any, 
    segments: TextSegment[], 
    analysis: AuthorshipAnalysis | null, 
    options: ExportOptions
  ): string {
    const exportData = {
      document: {
        id: document.id,
        title: document.title,
        content: document.content,
        wordCount: document.word_count,
        createdAt: document.created_at,
        updatedAt: document.updated_at
      },
      project: document.project ? {
        title: document.project.title,
        genre: document.project.genre
      } : null,
      authorship: options.includeAuthorship ? {
        segments: segments.map(segment => ({
          id: segment.id,
          startPosition: segment.start_position,
          endPosition: segment.end_position,
          content: segment.content,
          authorshipType: segment.authorship_type,
          aiModel: segment.ai_model,
          confidenceScore: segment.confidence_score,
          createdAt: segment.created_at
        })),
        analysis: analysis
      } : null,
      metadata: {
        exportedAt: new Date().toISOString(),
        exportOptions: options,
        version: '1.0.0'
      }
    };
    
    return JSON.stringify(exportData, null, 2);
  }

  /**
   * Add authorship markup to content
   */
  private addAuthorshipMarkup(content: string, segments: TextSegment[], format: 'html' | 'markdown' | 'text'): string {
    if (segments.length === 0) return content;
    
    // Sort segments by position
    const sortedSegments = [...segments].sort((a, b) => a.start_position - b.start_position);
    
    let result = '';
    let lastPosition = 0;
    
    for (const segment of sortedSegments) {
      // Add content before this segment (human-authored)
      if (segment.start_position > lastPosition) {
        result += content.substring(lastPosition, segment.start_position);
      }
      
      // Add the segment with markup
      const segmentContent = content.substring(segment.start_position, segment.end_position);
      
      switch (format) {
        case 'html':
          result += this.wrapWithHTMLAuthorship(segmentContent, segment);
          break;
        case 'markdown':
          result += this.wrapWithMarkdownAuthorship(segmentContent, segment);
          break;
        case 'text':
          result += this.wrapWithTextAuthorship(segmentContent, segment);
          break;
      }
      
      lastPosition = segment.end_position;
    }
    
    // Add remaining content
    if (lastPosition < content.length) {
      result += content.substring(lastPosition);
    }
    
    return result;
  }

  /**
   * Wrap content with HTML authorship markup
   */
  private wrapWithHTMLAuthorship(content: string, segment: TextSegment): string {
    const className = `authorship-${segment.authorship_type}`;
    const title = this.getAuthorshipTitle(segment);
    
    return `<span class="${className}" title="${this.escapeHtml(title)}" data-author="${segment.authorship_type}">${this.escapeHtml(content)}</span>`;
  }

  /**
   * Wrap content with Markdown authorship markup
   */
  private wrapWithMarkdownAuthorship(content: string, segment: TextSegment): string {
    switch (segment.authorship_type) {
      case 'ai_assisted':
        return `${content} [AI-ASSISTED]`;
      case 'ai_generated':
        return `${content} [AI-GENERATED]`;
      default:
        return content;
    }
  }

  /**
   * Wrap content with text authorship markup
   */
  private wrapWithTextAuthorship(content: string, segment: TextSegment): string {
    switch (segment.authorship_type) {
      case 'ai_assisted':
        return `${content} [AI-ASSISTED]`;
      case 'ai_generated':
        return `${content} [AI-GENERATED]`;
      default:
        return content;
    }
  }

  /**
   * Generate authorship sidebar for HTML export
   */
  private generateAuthorshipSidebar(segments: TextSegment[]): string {
    const stats = this.calculateBasicStats(segments);
    
    return `
    <div class="authorship-stats">
        <h3>Authorship Breakdown</h3>
        <div class="stat-item">
            <span class="stat-label">Human-authored:</span>
            <span class="stat-value">${stats.human}%</span>
        </div>
        <div class="stat-item">
            <span class="stat-label">AI-assisted:</span>
            <span class="stat-value">${stats.aiAssisted}%</span>
        </div>
        <div class="stat-item">
            <span class="stat-label">AI-generated:</span>
            <span class="stat-value">${stats.aiGenerated}%</span>
        </div>
    </div>
    `;
  }

  /**
   * Calculate basic authorship statistics
   */
  private calculateBasicStats(segments: TextSegment[]) {
    const totalChars = segments.reduce((sum, s) => sum + (s.end_position - s.start_position), 0);
    
    const humanChars = segments
      .filter(s => s.authorship_type === 'human')
      .reduce((sum, s) => sum + (s.end_position - s.start_position), 0);
    
    const aiAssistedChars = segments
      .filter(s => s.authorship_type === 'ai_assisted')
      .reduce((sum, s) => sum + (s.end_position - s.start_position), 0);
    
    const aiGeneratedChars = segments
      .filter(s => s.authorship_type === 'ai_generated')
      .reduce((sum, s) => sum + (s.end_position - s.start_position), 0);
    
    return {
      human: totalChars > 0 ? Math.round((humanChars / totalChars) * 100) : 0,
      aiAssisted: totalChars > 0 ? Math.round((aiAssistedChars / totalChars) * 100) : 0,
      aiGenerated: totalChars > 0 ? Math.round((aiGeneratedChars / totalChars) * 100) : 0
    };
  }

  /**
   * Get authorship title for tooltips
   */
  private getAuthorshipTitle(segment: TextSegment): string {
    const createdAt = new Date(segment.created_at).toLocaleDateString();
    
    switch (segment.authorship_type) {
      case 'ai_assisted':
        return `AI-assisted content (${segment.ai_model || 'Unknown model'}) - ${createdAt}`;
      case 'ai_generated':
        return `AI-generated content (${segment.ai_model || 'Unknown model'}) - ${createdAt}`;
      default:
        return `Human-authored content - ${createdAt}`;
    }
  }

  /**
   * Get default CSS for HTML export
   */
  private getDefaultCSS(): string {
    return `
    body {
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        line-height: 1.6;
        max-width: 800px;
        margin: 0 auto;
        padding: 20px;
        color: #333;
    }
    
    .document-container {
        background: white;
        border-radius: 8px;
        box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        overflow: hidden;
    }
    
    .document-header {
        background: #f8f9fa;
        padding: 30px;
        border-bottom: 1px solid #e9ecef;
    }
    
    .document-header h1 {
        margin: 0 0 10px 0;
        color: #2c3e50;
    }
    
    .document-meta {
        color: #6c757d;
        font-size: 14px;
    }
    
    .document-body {
        display: flex;
        min-height: 400px;
    }
    
    .authorship-sidebar {
        width: 200px;
        background: #f8f9fa;
        padding: 20px;
        border-right: 1px solid #e9ecef;
    }
    
    .authorship-stats h3 {
        margin: 0 0 15px 0;
        font-size: 16px;
        color: #495057;
    }
    
    .stat-item {
        display: flex;
        justify-content: space-between;
        margin-bottom: 8px;
        font-size: 14px;
    }
    
    .document-content {
        flex: 1;
        padding: 30px;
    }
    
    .authorship-human {
        /* No special styling for human content */
    }
    
    .authorship-ai_assisted {
        border-bottom: 1px dotted #8b5cf6;
        background: rgba(139, 92, 246, 0.05);
    }
    
    .authorship-ai_generated {
        border-left: 3px solid #8b5cf6;
        padding-left: 8px;
        margin-left: -8px;
        background: rgba(139, 92, 246, 0.1);
    }
    
    .authorship-footer {
        background: #f8f9fa;
        padding: 20px 30px;
        border-top: 1px solid #e9ecef;
        font-size: 14px;
        color: #6c757d;
    }
    
    @media print {
        .authorship-sidebar {
            display: none;
        }
        .authorship-ai_assisted,
        .authorship-ai_generated {
            border: none !important;
            background: transparent !important;
            padding-left: 0 !important;
            margin-left: 0 !important;
        }
    }
    `;
  }

  /**
   * Format text as HTML with proper line breaks
   */
  private formatTextAsHTML(text: string): string {
    return text
      .split('\n')
      .map(line => line.trim() ? `<p>${this.escapeHtml(line)}</p>` : '<br>')
      .join('\n');
  }

  /**
   * Escape HTML special characters
   */
  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Sanitize filename for safe file system usage
   */
  private sanitizeFilename(filename: string): string {
    return filename
      .replace(/[^a-z0-9]/gi, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '')
      .toLowerCase();
  }

  /**
   * Create and download a file
   */
  downloadFile(result: ExportResult): void {
    // Create main file
    const blob = new Blob([result.content], { type: result.mimeType });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = result.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    // Download attachments if any
    if (result.attachments) {
      result.attachments.forEach(attachment => {
        const attachmentBlob = new Blob([attachment.content], { type: attachment.mimeType });
        const attachmentUrl = URL.createObjectURL(attachmentBlob);
        
        const attachmentLink = document.createElement('a');
        attachmentLink.href = attachmentUrl;
        attachmentLink.download = attachment.filename;
        document.body.appendChild(attachmentLink);
        attachmentLink.click();
        document.body.removeChild(attachmentLink);
        URL.revokeObjectURL(attachmentUrl);
      });
    }
  }
}

// Singleton instance
export const documentExporter = new DocumentExporter();