#!/usr/bin/env tsx

/**
 * Translation Completion Script
 * Identifies missing translation keys and ensures consistency between languages
 */

import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { join, extname } from 'path';

interface TranslationKey {
  key: string;
  value: string;
  context?: string;
  file?: string;
  line?: number;
}

interface TranslationReport {
  totalKeys: number;
  missingInKorean: TranslationKey[];
  missingInEnglish: TranslationKey[];
  inconsistentKeys: TranslationKey[];
  unusedKeys: TranslationKey[];
  recommendations: string[];
}

class TranslationManager {
  private englishTranslations: Record<string, any> = {};
  private koreanTranslations: Record<string, any> = {};
  private usedKeys: Set<string> = new Set();

  constructor() {
    this.loadTranslations();
    this.scanForUsedKeys();
  }

  private loadTranslations(): void {
    try {
      this.englishTranslations = JSON.parse(
        readFileSync('app/locales/en/translation.json', 'utf8')
      );
      this.koreanTranslations = JSON.parse(
        readFileSync('app/locales/ko/translation.json', 'utf8')
      );
    } catch (error) {
      console.error('Failed to load translation files:', error);
      process.exit(1);
    }
  }

  private scanForUsedKeys(): void {
    const scanDirectory = (dir: string): void => {
      const files = readdirSync(dir);
      
      for (const file of files) {
        const filePath = join(dir, file);
        const stat = statSync(filePath);
        
        if (stat.isDirectory() && !file.startsWith('.') && file !== 'node_modules') {
          scanDirectory(filePath);
        } else if (stat.isFile() && (extname(file) === '.tsx' || extname(file) === '.ts')) {
          this.scanFileForTranslationKeys(filePath);
        }
      }
    };

    scanDirectory('app');
  }

  private scanFileForTranslationKeys(filePath: string): void {
    try {
      const content = readFileSync(filePath, 'utf8');
      
      // Look for t('key') patterns
      const tFunctionPattern = /t\(['"`]([^'"`]+)['"`]\)/g;
      let match;
      
      while ((match = tFunctionPattern.exec(content)) !== null) {
        this.usedKeys.add(match[1]);
      }

      // Look for useTranslation hook usage
      const useTranslationPattern = /useTranslation\(\s*['"`]([^'"`]+)['"`]\s*\)/g;
      while ((match = useTranslationPattern.exec(content)) !== null) {
        // This indicates a namespace, we should scan for keys in that namespace
        this.scanForNamespaceKeys(content, match[1]);
      }

      // Look for Trans component usage
      const transComponentPattern = /<Trans\s+i18nKey=['"`]([^'"`]+)['"`]/g;
      while ((match = transComponentPattern.exec(content)) !== null) {
        this.usedKeys.add(match[1]);
      }

    } catch (error) {
      console.warn(`Could not scan file ${filePath}:`, error);
    }
  }

  private scanForNamespaceKeys(content: string, namespace: string): void {
    // Look for direct key usage after useTranslation
    const keyPattern = new RegExp(`t\\(['"\`]([^'"\`]+)['"\`]\\)`, 'g');
    let match;
    
    while ((match = keyPattern.exec(content)) !== null) {
      const key = match[1];
      if (!key.includes('.')) {
        // If no namespace prefix, add the namespace
        this.usedKeys.add(`${namespace}.${key}`);
      } else {
        this.usedKeys.add(key);
      }
    }
  }

  private flattenTranslations(obj: any, prefix = ''): Record<string, string> {
    const flattened: Record<string, string> = {};
    
    for (const [key, value] of Object.entries(obj)) {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      
      if (typeof value === 'object' && value !== null) {
        Object.assign(flattened, this.flattenTranslations(value, fullKey));
      } else {
        flattened[fullKey] = String(value);
      }
    }
    
    return flattened;
  }

  private unflattenTranslations(flattened: Record<string, string>): Record<string, any> {
    const unflattened: Record<string, any> = {};
    
    for (const [key, value] of Object.entries(flattened)) {
      const keys = key.split('.');
      let current = unflattened;
      
      for (let i = 0; i < keys.length - 1; i++) {
        if (!current[keys[i]]) {
          current[keys[i]] = {};
        }
        current = current[keys[i]];
      }
      
      current[keys[keys.length - 1]] = value;
    }
    
    return unflattened;
  }

  generateReport(): TranslationReport {
    console.log('🔍 Analyzing translations...\n');

    const englishFlat = this.flattenTranslations(this.englishTranslations);
    const koreanFlat = this.flattenTranslations(this.koreanTranslations);

    const report: TranslationReport = {
      totalKeys: Math.max(Object.keys(englishFlat).length, Object.keys(koreanFlat).length),
      missingInKorean: [],
      missingInEnglish: [],
      inconsistentKeys: [],
      unusedKeys: [],
      recommendations: []
    };

    // Find missing keys in Korean
    for (const [key, value] of Object.entries(englishFlat)) {
      if (!koreanFlat[key]) {
        report.missingInKorean.push({ key, value });
      }
    }

    // Find missing keys in English
    for (const [key, value] of Object.entries(koreanFlat)) {
      if (!englishFlat[key]) {
        report.missingInEnglish.push({ key, value });
      }
    }

    // Find unused keys
    for (const key of Object.keys(englishFlat)) {
      if (!this.usedKeys.has(key)) {
        report.unusedKeys.push({ key, value: englishFlat[key] });
      }
    }

    // Generate recommendations
    this.generateRecommendations(report);

    return report;
  }

  private generateRecommendations(report: TranslationReport): void {
    if (report.missingInKorean.length > 0) {
      report.recommendations.push(`🇰🇷 Add ${report.missingInKorean.length} missing Korean translations`);
    }

    if (report.missingInEnglish.length > 0) {
      report.recommendations.push(`🇺🇸 Add ${report.missingInEnglish.length} missing English translations`);
    }

    if (report.unusedKeys.length > 0) {
      report.recommendations.push(`🧹 Consider removing ${report.unusedKeys.length} unused translation keys`);
    }

    if (report.missingInKorean.length === 0 && report.missingInEnglish.length === 0) {
      report.recommendations.push('✅ All translations are complete and consistent');
    }

    report.recommendations.push('🔄 Re-run this check after adding new features');
    report.recommendations.push('📝 Consider adding context comments for complex translations');
  }

  printReport(report: TranslationReport): void {
    console.log('📊 Translation Analysis Report');
    console.log('==============================');
    console.log(`Total translation keys: ${report.totalKeys}`);
    console.log(`Missing in Korean: ${report.missingInKorean.length}`);
    console.log(`Missing in English: ${report.missingInEnglish.length}`);
    console.log(`Unused keys: ${report.unusedKeys.length}`);
    console.log('');

    if (report.missingInKorean.length > 0) {
      console.log('🇰🇷 Missing Korean translations:');
      report.missingInKorean.slice(0, 10).forEach(item => {
        console.log(`  - ${item.key}: "${item.value}"`);
      });
      if (report.missingInKorean.length > 10) {
        console.log(`  ... and ${report.missingInKorean.length - 10} more`);
      }
      console.log('');
    }

    if (report.missingInEnglish.length > 0) {
      console.log('🇺🇸 Missing English translations:');
      report.missingInEnglish.slice(0, 10).forEach(item => {
        console.log(`  - ${item.key}: "${item.value}"`);
      });
      if (report.missingInEnglish.length > 10) {
        console.log(`  ... and ${report.missingInEnglish.length - 10} more`);
      }
      console.log('');
    }

    if (report.unusedKeys.length > 0) {
      console.log('🧹 Potentially unused keys:');
      report.unusedKeys.slice(0, 5).forEach(item => {
        console.log(`  - ${item.key}`);
      });
      if (report.unusedKeys.length > 5) {
        console.log(`  ... and ${report.unusedKeys.length - 5} more`);
      }
      console.log('');
    }

    console.log('💡 Recommendations:');
    report.recommendations.forEach((rec, index) => {
      console.log(`  ${index + 1}. ${rec}`);
    });
  }

  addMissingTranslations(): void {
    console.log('🔧 Adding missing translations...\n');

    const report = this.generateReport();
    let changes = 0;

    // Add missing Korean translations with placeholder values
    if (report.missingInKorean.length > 0) {
      const koreanFlat = this.flattenTranslations(this.koreanTranslations);
      
      for (const missing of report.missingInKorean) {
        // Generate Korean placeholder based on English text
        const koreanPlaceholder = this.generateKoreanPlaceholder(missing.value);
        koreanFlat[missing.key] = koreanPlaceholder;
        changes++;
        console.log(`✅ Added Korean: ${missing.key} = "${koreanPlaceholder}"`);
      }

      this.koreanTranslations = this.unflattenTranslations(koreanFlat);
    }

    // Add missing English translations with placeholder values
    if (report.missingInEnglish.length > 0) {
      const englishFlat = this.flattenTranslations(this.englishTranslations);
      
      for (const missing of report.missingInEnglish) {
        // Use Korean text as placeholder for English
        englishFlat[missing.key] = `[TRANSLATE: ${missing.value}]`;
        changes++;
        console.log(`✅ Added English: ${missing.key} = "[TRANSLATE: ${missing.value}]"`);
      }

      this.englishTranslations = this.unflattenTranslations(englishFlat);
    }

    if (changes > 0) {
      this.saveTranslations();
      console.log(`\n🎉 Added ${changes} missing translations`);
      console.log('⚠️  Please review and improve the auto-generated translations');
    } else {
      console.log('✅ No missing translations found');
    }
  }

  private generateKoreanPlaceholder(englishText: string): string {
    // Simple mapping for common terms
    const commonMappings: Record<string, string> = {
      'Login': '로그인',
      'Sign Up': '회원가입',
      'Dashboard': '대시보드',
      'Settings': '설정',
      'Profile': '프로필',
      'Projects': '프로젝트',
      'Import': '가져오기',
      'Export': '내보내기',
      'Save': '저장',
      'Cancel': '취소',
      'Delete': '삭제',
      'Edit': '편집',
      'Create': '만들기',
      'Loading': '로딩 중',
      'Error': '오류',
      'Success': '성공',
      'Warning': '경고',
      'Info': '정보',
      'Characters': '캐릭터',
      'Locations': '장소',
      'Timeline': '타임라인',
      'Analysis': '분석',
      'AI': 'AI',
      'Chat': '채팅',
      'Assistant': '어시스턴트',
      'Writing': '글쓰기',
      'Story': '이야기',
      'Chapter': '챕터',
      'Scene': '씬',
      'Word': '단어',
      'Words': '단어',
      'Page': '페이지',
      'Pages': '페이지'
    };

    // Check for exact matches first
    if (commonMappings[englishText]) {
      return commonMappings[englishText];
    }

    // Check for partial matches
    for (const [english, korean] of Object.entries(commonMappings)) {
      if (englishText.includes(english)) {
        return englishText.replace(english, korean);
      }
    }

    // Return placeholder for manual translation
    return `[번역 필요: ${englishText}]`;
  }

  private saveTranslations(): void {
    try {
      writeFileSync(
        'app/locales/en/translation.json',
        JSON.stringify(this.englishTranslations, null, 2) + '\n'
      );
      
      writeFileSync(
        'app/locales/ko/translation.json',
        JSON.stringify(this.koreanTranslations, null, 2) + '\n'
      );
      
      console.log('💾 Translation files saved successfully');
    } catch (error) {
      console.error('❌ Failed to save translation files:', error);
    }
  }

  validateTranslations(): boolean {
    console.log('🔍 Validating translation files...\n');

    let isValid = true;
    const issues: string[] = [];

    // Check JSON syntax
    try {
      JSON.parse(readFileSync('app/locales/en/translation.json', 'utf8'));
    } catch (error) {
      issues.push('❌ English translation file has invalid JSON syntax');
      isValid = false;
    }

    try {
      JSON.parse(readFileSync('app/locales/ko/translation.json', 'utf8'));
    } catch (error) {
      issues.push('❌ Korean translation file has invalid JSON syntax');
      isValid = false;
    }

    // Check for placeholder values
    const englishFlat = this.flattenTranslations(this.englishTranslations);
    const koreanFlat = this.flattenTranslations(this.koreanTranslations);

    for (const [key, value] of Object.entries(englishFlat)) {
      if (value.includes('[TRANSLATE:') || value.includes('your_')) {
        issues.push(`⚠️  English placeholder found: ${key}`);
      }
    }

    for (const [key, value] of Object.entries(koreanFlat)) {
      if (value.includes('[번역 필요:') || value.includes('your_')) {
        issues.push(`⚠️  Korean placeholder found: ${key}`);
      }
    }

    // Check for missing interpolation variables
    for (const [key, englishValue] of Object.entries(englishFlat)) {
      const koreanValue = koreanFlat[key];
      if (koreanValue) {
        const englishVars = (englishValue.match(/\{\{[^}]+\}\}/g) || []).sort();
        const koreanVars = (koreanValue.match(/\{\{[^}]+\}\}/g) || []).sort();
        
        if (JSON.stringify(englishVars) !== JSON.stringify(koreanVars)) {
          issues.push(`⚠️  Interpolation mismatch in ${key}: EN(${englishVars.join(',')}) vs KO(${koreanVars.join(',')})`);
        }
      }
    }

    if (issues.length > 0) {
      console.log('Issues found:');
      issues.forEach(issue => console.log(`  ${issue}`));
      console.log('');
    }

    if (isValid && issues.length === 0) {
      console.log('✅ All translations are valid');
    } else if (isValid) {
      console.log('⚠️  Translations are valid but have warnings');
    }

    return isValid;
  }

  generateMissingKeys(): void {
    console.log('🔧 Generating missing translation keys...\n');

    // Common keys that might be missing for production
    const productionKeys = {
      'import.analysis.parsing': 'Parsing document...',
      'import.analysis.structure': 'Analyzing structure...',
      'import.analysis.characters': 'Extracting characters...',
      'import.analysis.locations': 'Mapping locations...',
      'import.analysis.timeline': 'Building timeline...',
      'import.analysis.style': 'Analyzing writing style...',
      'import.success.projectCreated': 'Project created successfully',
      'import.success.charactersFound': '{{count}} characters identified',
      'import.success.locationsFound': '{{count}} locations mapped',
      'import.success.chaptersStructured': '{{count}} chapters structured',
      'errors.networkError': 'Network connection error',
      'errors.serverError': 'Server error occurred',
      'errors.fileUploadFailed': 'File upload failed',
      'errors.analysisTimeout': 'Analysis timed out',
      'errors.invalidFileFormat': 'Invalid file format',
      'ai.responseGenerating': 'Generating AI response...',
      'ai.responseError': 'Failed to generate response',
      'ai.usageLimitReached': 'Daily usage limit reached',
      'ai.modelUnavailable': 'AI model temporarily unavailable',
      'subscription.upgradeRequired': 'Upgrade required for this feature',
      'subscription.trialExpired': 'Free trial has expired',
      'subscription.paymentFailed': 'Payment failed',
      'subscription.cancelled': 'Subscription cancelled',
      'focus.sessionStarted': 'Focus session started',
      'focus.sessionEnded': 'Focus session ended',
      'focus.breakTime': 'Time for a break',
      'focus.goalReached': 'Writing goal reached!',
      'authorship.trackingEnabled': 'Authorship tracking enabled',
      'authorship.reportGenerated': 'Authorship report generated',
      'authorship.exportComplete': 'Export completed',
      'performance.slowConnection': 'Slow connection detected',
      'performance.optimizing': 'Optimizing performance...',
      'performance.cacheCleared': 'Cache cleared'
    };

    const englishFlat = this.flattenTranslations(this.englishTranslations);
    const koreanFlat = this.flattenTranslations(this.koreanTranslations);

    let added = 0;

    for (const [key, value] of Object.entries(productionKeys)) {
      if (!englishFlat[key]) {
        englishFlat[key] = value;
        koreanFlat[key] = this.generateKoreanPlaceholder(value);
        added++;
        console.log(`✅ Added: ${key}`);
      }
    }

    if (added > 0) {
      this.englishTranslations = this.unflattenTranslations(englishFlat);
      this.koreanTranslations = this.unflattenTranslations(koreanFlat);
      this.saveTranslations();
      console.log(`\n🎉 Added ${added} new translation keys`);
    } else {
      console.log('✅ All production keys already exist');
    }
  }
}

// CLI interface
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  const manager = new TranslationManager();

  switch (command) {
    case 'analyze':
      const report = manager.generateReport();
      manager.printReport(report);
      break;

    case 'add-missing':
      manager.addMissingTranslations();
      break;

    case 'validate':
      const isValid = manager.validateTranslations();
      process.exit(isValid ? 0 : 1);

    case 'generate-keys':
      manager.generateMissingKeys();
      break;

    case 'complete':
      manager.addMissingTranslations();
      manager.generateMissingKeys();
      manager.validateTranslations();
      break;

    default:
      console.log('Translation Management Tool');
      console.log('');
      console.log('Commands:');
      console.log('  analyze        Analyze translation completeness');
      console.log('  add-missing    Add missing translations with placeholders');
      console.log('  validate       Validate translation file syntax and consistency');
      console.log('  generate-keys  Generate common production translation keys');
      console.log('  complete       Run all translation completion tasks');
      console.log('');
      console.log('Examples:');
      console.log('  npm run i18n:analyze');
      console.log('  npm run i18n:complete');
      break;
  }
}

if (require.main === module) {
  main().catch(console.error);
}

export { TranslationManager };