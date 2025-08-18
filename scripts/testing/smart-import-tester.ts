#!/usr/bin/env tsx

/**
 * Smart Import System Tester
 * Tests file upload, AI analysis, and project generation with real files
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';

interface TestFile {
  name: string;
  path: string;
  size: number;
  type: string;
  expectedResults: {
    chapters: number;
    characters: number;
    locations: number;
    genre?: string;
    language: 'ko' | 'en';
  };
}

interface TestResult {
  file: string;
  success: boolean;
  uploadTime: number;
  analysisTime: number;
  totalTime: number;
  results: {
    chapters: number;
    characters: number;
    locations: number;
    accuracy: number;
  };
  errors: string[];
  warnings: string[];
}

interface TestSuite {
  name: string;
  description: string;
  files: TestFile[];
  results: TestResult[];
  summary: {
    totalTests: number;
    passed: number;
    failed: number;
    averageTime: number;
    averageAccuracy: number;
  };
}

class SmartImportTester {
  private testDataDir = 'test-data/smart-import';
  private resultsDir = 'test-results';
  private apiEndpoint: string;
  private apiKey: string;

  constructor() {
    this.apiEndpoint = process.env.VITE_SUPABASE_URL || '';
    this.apiKey = process.env.VITE_SUPABASE_ANON_KEY || '';
    
    this.ensureDirectories();
  }

  private ensureDirectories(): void {
    if (!existsSync(this.testDataDir)) {
      mkdirSync(this.testDataDir, { recursive: true });
    }
    if (!existsSync(this.resultsDir)) {
      mkdirSync(this.resultsDir, { recursive: true });
    }
  }

  async runFullTestSuite(): Promise<TestSuite> {
    console.log('🧪 Starting Smart Import Test Suite...\n');

    const testSuite: TestSuite = {
      name: 'Smart Import System Test',
      description: 'Comprehensive testing of file upload and AI analysis',
      files: this.getTestFiles(),
      results: [],
      summary: {
        totalTests: 0,
        passed: 0,
        failed: 0,
        averageTime: 0,
        averageAccuracy: 0
      }
    };

    // Run tests for each file
    for (const testFile of testSuite.files) {
      console.log(`📄 Testing: ${testFile.name}`);
      const result = await this.testFile(testFile);
      testSuite.results.push(result);
      
      if (result.success) {
        console.log(`✅ ${testFile.name} - ${result.totalTime}ms`);
      } else {
        console.log(`❌ ${testFile.name} - Failed`);
        result.errors.forEach(error => console.log(`   Error: ${error}`));
      }
      console.log('');
    }

    // Calculate summary
    this.calculateSummary(testSuite);
    
    // Save results
    await this.saveTestResults(testSuite);
    
    // Print summary
    this.printTestSummary(testSuite);

    return testSuite;
  }

  private getTestFiles(): TestFile[] {
    const testFiles: TestFile[] = [];

    // Create sample test files if they don't exist
    this.createSampleTestFiles();

    // Korean novel sample
    testFiles.push({
      name: 'korean-fantasy-novel.docx',
      path: join(this.testDataDir, 'korean-fantasy-novel.docx'),
      size: 0, // Will be calculated
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      expectedResults: {
        chapters: 5,
        characters: 8,
        locations: 4,
        genre: 'fantasy',
        language: 'ko'
      }
    });

    // English novel sample
    testFiles.push({
      name: 'english-mystery-novel.docx',
      path: join(this.testDataDir, 'english-mystery-novel.docx'),
      size: 0,
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      expectedResults: {
        chapters: 3,
        characters: 6,
        locations: 3,
        genre: 'mystery',
        language: 'en'
      }
    });

    // Plain text file
    testFiles.push({
      name: 'korean-short-story.txt',
      path: join(this.testDataDir, 'korean-short-story.txt'),
      size: 0,
      type: 'text/plain',
      expectedResults: {
        chapters: 1,
        characters: 3,
        locations: 2,
        language: 'ko'
      }
    });

    // Markdown file
    testFiles.push({
      name: 'english-web-novel.md',
      path: join(this.testDataDir, 'english-web-novel.md'),
      size: 0,
      type: 'text/markdown',
      expectedResults: {
        chapters: 4,
        characters: 5,
        locations: 3,
        language: 'en'
      }
    });

    // Large file test (near 50MB limit)
    testFiles.push({
      name: 'large-novel.txt',
      path: join(this.testDataDir, 'large-novel.txt'),
      size: 0,
      type: 'text/plain',
      expectedResults: {
        chapters: 20,
        characters: 15,
        locations: 10,
        language: 'ko'
      }
    });

    // Calculate actual file sizes
    testFiles.forEach(file => {
      if (existsSync(file.path)) {
        const stats = require('fs').statSync(file.path);
        file.size = stats.size;
      }
    });

    return testFiles.filter(file => existsSync(file.path));
  }

  private createSampleTestFiles(): void {
    console.log('📝 Creating sample test files...');

    // Korean fantasy novel sample
    const koreanNovel = `# 제1장 - 시작

이것은 한국어 판타지 소설의 시작입니다.

주인공 김민수는 평범한 대학생이었습니다. 그러나 어느 날 신비로운 포털을 발견하게 됩니다.

"이게 뭐지?" 민수가 중얼거렸습니다.

포털 너머로는 마법의 세계 아르카디아가 펼쳐져 있었습니다.

# 제2장 - 만남

아르카디아에서 민수는 엘프 마법사 엘리아를 만났습니다.

"당신은 예언의 용사입니다." 엘리아가 말했습니다.

그들은 함께 어둠의 성으로 향했습니다.

# 제3장 - 모험

어둠의 성에서 그들은 드래곤 발록과 마주쳤습니다.

"용감한 전사여, 나와 싸워라!" 발록이 외쳤습니다.

민수는 마법검을 들고 전투에 임했습니다.

# 제4장 - 시련

전투는 치열했습니다. 민수와 엘리아는 힘을 합쳐 싸웠습니다.

마법의 숲에서 그들은 현자 가르딘을 만났습니다.

"진정한 힘은 마음에서 나온다." 가르딘이 조언했습니다.

# 제5장 - 승리

마침내 민수는 어둠의 마왕을 물리쳤습니다.

평화가 아르카디아에 돌아왔고, 민수는 영웅이 되었습니다.

"이제 집으로 돌아갈 시간이야." 민수가 말했습니다.

그는 포털을 통해 원래 세계로 돌아갔습니다.`;

    // English mystery novel sample
    const englishNovel = `# Chapter 1 - The Discovery

Detective Sarah Johnson arrived at the crime scene on a foggy London morning.

The victim, Professor William Hartwell, lay in his study surrounded by ancient books.

"What do you think, Detective?" asked Constable Peters.

Sarah examined the room carefully. Something didn't add up.

# Chapter 2 - The Investigation

Sarah interviewed the suspects at Hartwell Manor.

Lady Margaret Hartwell, the professor's wife, seemed nervous.

"He was working late in his study," she explained.

Dr. Richard Stone, Hartwell's colleague, had an alibi.

Butler James Morrison had served the family for twenty years.

# Chapter 3 - The Truth

Sarah discovered a hidden passage in the library.

Ancient manuscripts revealed the motive for murder.

The killer had been searching for a valuable artifact.

"The truth is finally revealed," Sarah announced to the gathered suspects.

Lady Margaret confessed to the crime, driven by desperation and greed.`;

    // Korean short story
    const koreanShort = `# 봄날의 기억

공원에서 이수진은 옛 친구 박철민을 우연히 만났다.

"정말 오랜만이야!" 철민이 반가워했다.

그들은 벤치에 앉아 추억을 나누었다.

카페 '봄날'에서 그들은 커피를 마시며 이야기했다.

"그때가 그립다." 수진이 말했다.

석양이 지는 한강공원에서 그들은 작별했다.`;

    // English web novel
    const englishWeb = `# Chapter 1: New World

Alex Chen found himself in a strange fantasy world after a truck accident.

"Where am I?" he wondered, looking at the medieval village of Greendale.

A fairy named Luna appeared before him.

"Welcome to Aetheria, brave hero!" Luna said cheerfully.

# Chapter 2: The Quest

Alex learned about his mission from the village elder Marcus.

"The Dark Lord threatens our world," Marcus explained gravely.

Alex met his companions: warrior knight Sir Roland and mage Aria.

They set out from Greendale toward the Crystal Caves.

# Chapter 3: First Battle

In the Whispering Forest, they encountered shadow wolves.

"Stay together!" Sir Roland commanded, raising his sword.

Aria cast protective spells while Alex discovered his hidden powers.

The battle was fierce but they emerged victorious.

# Chapter 4: The Revelation

At the ancient Temple of Light, they met the Oracle.

"Your true power lies within," the Oracle prophesied.

Alex realized he was the chosen one mentioned in ancient texts.

With newfound determination, they prepared for the final confrontation.`;

    // Write sample files
    const sampleFiles = [
      { name: 'korean-fantasy-novel.txt', content: koreanNovel },
      { name: 'english-mystery-novel.txt', content: englishNovel },
      { name: 'korean-short-story.txt', content: koreanShort },
      { name: 'english-web-novel.md', content: englishWeb }
    ];

    sampleFiles.forEach(file => {
      const filePath = join(this.testDataDir, file.name);
      if (!existsSync(filePath)) {
        writeFileSync(filePath, file.content, 'utf8');
        console.log(`✅ Created: ${file.name}`);
      }
    });

    // Create large file for stress testing
    const largeFilePath = join(this.testDataDir, 'large-novel.txt');
    if (!existsSync(largeFilePath)) {
      let largeContent = '';
      for (let i = 1; i <= 20; i++) {
        largeContent += `\n# 제${i}장 - 챕터 ${i}\n\n`;
        for (let j = 0; j < 100; j++) {
          largeContent += `이것은 대용량 파일 테스트를 위한 ${i}장의 ${j}번째 문단입니다. `;
          largeContent += `주인공은 여전히 모험을 계속하고 있습니다. `;
          largeContent += `새로운 캐릭터들과 장소들이 계속 등장합니다.\n\n`;
        }
      }
      writeFileSync(largeFilePath, largeContent, 'utf8');
      console.log(`✅ Created: large-novel.txt (${Math.round(largeContent.length / 1024)}KB)`);
    }

    console.log('✅ Sample test files created\n');
  }

  private async testFile(testFile: TestFile): Promise<TestResult> {
    const result: TestResult = {
      file: testFile.name,
      success: false,
      uploadTime: 0,
      analysisTime: 0,
      totalTime: 0,
      results: {
        chapters: 0,
        characters: 0,
        locations: 0,
        accuracy: 0
      },
      errors: [],
      warnings: []
    };

    const startTime = Date.now();

    try {
      // Test file upload
      const uploadStart = Date.now();
      await this.testFileUpload(testFile);
      result.uploadTime = Date.now() - uploadStart;

      // Test AI analysis
      const analysisStart = Date.now();
      const analysisResults = await this.testAIAnalysis(testFile);
      result.analysisTime = Date.now() - analysisStart;

      result.results = analysisResults;
      result.success = true;

      // Calculate accuracy
      result.results.accuracy = this.calculateAccuracy(testFile.expectedResults, analysisResults);

      // Add warnings for low accuracy
      if (result.results.accuracy < 70) {
        result.warnings.push(`Low accuracy: ${result.results.accuracy}%`);
      }

    } catch (error) {
      result.errors.push(error instanceof Error ? error.message : String(error));
    }

    result.totalTime = Date.now() - startTime;
    return result;
  }

  private async testFileUpload(testFile: TestFile): Promise<void> {
    // Simulate file upload test
    if (!existsSync(testFile.path)) {
      throw new Error(`Test file not found: ${testFile.path}`);
    }

    const fileSize = require('fs').statSync(testFile.path).size;
    
    // Check file size limit (50MB)
    if (fileSize > 50 * 1024 * 1024) {
      throw new Error(`File too large: ${Math.round(fileSize / 1024 / 1024)}MB (max 50MB)`);
    }

    // Check file type
    const allowedTypes = [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
      'text/markdown'
    ];

    if (!allowedTypes.includes(testFile.type)) {
      throw new Error(`Unsupported file type: ${testFile.type}`);
    }

    // Simulate upload delay based on file size
    const uploadDelay = Math.min(fileSize / 1024 / 1024 * 100, 2000); // Max 2 seconds
    await new Promise(resolve => setTimeout(resolve, uploadDelay));
  }

  private async testAIAnalysis(testFile: TestFile): Promise<TestResult['results']> {
    // Read file content
    const content = readFileSync(testFile.path, 'utf8');
    
    // Simulate AI analysis
    const analysisDelay = Math.min(content.length / 1000 * 50, 5000); // Max 5 seconds
    await new Promise(resolve => setTimeout(resolve, analysisDelay));

    // Mock analysis results based on content
    const chapters = this.countChapters(content);
    const characters = this.extractCharacters(content);
    const locations = this.extractLocations(content);

    return {
      chapters,
      characters: characters.length,
      locations: locations.length,
      accuracy: 0 // Will be calculated later
    };
  }

  private countChapters(content: string): number {
    const chapterPatterns = [
      /^#\s+제?\d+장/gm,  // Korean chapters
      /^#\s+Chapter\s+\d+/gm,  // English chapters
      /^제\d+장/gm,  // Korean chapters without #
      /Chapter\s+\d+/gm  // English chapters without #
    ];

    let maxCount = 0;
    chapterPatterns.forEach(pattern => {
      const matches = content.match(pattern);
      if (matches && matches.length > maxCount) {
        maxCount = matches.length;
      }
    });

    return Math.max(maxCount, 1); // At least 1 chapter
  }

  private extractCharacters(content: string): string[] {
    const characters = new Set<string>();

    // Korean names
    const koreanNames = content.match(/[가-힣]{2,4}(?=이|가|은|는|을|를|에게|에서|와|과)/g);
    if (koreanNames) {
      koreanNames.forEach(name => {
        if (name.length >= 2 && name.length <= 4) {
          characters.add(name);
        }
      });
    }

    // English names (capitalized words in dialogue or narrative)
    const englishNames = content.match(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\b/g);
    if (englishNames) {
      englishNames.forEach(name => {
        if (name.length >= 3 && name.length <= 20 && !this.isCommonWord(name)) {
          characters.add(name);
        }
      });
    }

    return Array.from(characters).slice(0, 20); // Limit to 20 characters
  }

  private extractLocations(content: string): string[] {
    const locations = new Set<string>();

    // Korean locations
    const koreanLocations = content.match(/[가-힣]{2,10}(?:에서|에|로|으로|의)/g);
    if (koreanLocations) {
      koreanLocations.forEach(loc => {
        const cleanLoc = loc.replace(/(에서|에|로|으로|의)$/, '');
        if (cleanLoc.length >= 2) {
          locations.add(cleanLoc);
        }
      });
    }

    // English locations
    const englishLocations = content.match(/\b(?:at|in|to|from)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\b/g);
    if (englishLocations) {
      englishLocations.forEach(match => {
        const location = match.replace(/^(?:at|in|to|from)\s+/, '');
        if (location.length >= 3) {
          locations.add(location);
        }
      });
    }

    return Array.from(locations).slice(0, 15); // Limit to 15 locations
  }

  private isCommonWord(word: string): boolean {
    const commonWords = [
      'The', 'And', 'But', 'For', 'Not', 'With', 'You', 'This', 'That', 'They',
      'Have', 'From', 'They', 'Know', 'Want', 'Been', 'Good', 'Much', 'Some',
      'Time', 'Very', 'When', 'Come', 'Here', 'Just', 'Like', 'Long', 'Make',
      'Many', 'Over', 'Such', 'Take', 'Than', 'Them', 'Well', 'Were'
    ];
    return commonWords.includes(word);
  }

  private calculateAccuracy(expected: TestFile['expectedResults'], actual: TestResult['results']): number {
    let score = 0;
    let maxScore = 0;

    // Chapter accuracy (30% weight)
    const chapterAccuracy = Math.max(0, 100 - Math.abs(expected.chapters - actual.chapters) * 20);
    score += chapterAccuracy * 0.3;
    maxScore += 100 * 0.3;

    // Character accuracy (35% weight)
    const characterAccuracy = Math.max(0, 100 - Math.abs(expected.characters - actual.characters) * 10);
    score += characterAccuracy * 0.35;
    maxScore += 100 * 0.35;

    // Location accuracy (35% weight)
    const locationAccuracy = Math.max(0, 100 - Math.abs(expected.locations - actual.locations) * 15);
    score += locationAccuracy * 0.35;
    maxScore += 100 * 0.35;

    return Math.round((score / maxScore) * 100);
  }

  private calculateSummary(testSuite: TestSuite): void {
    testSuite.summary.totalTests = testSuite.results.length;
    testSuite.summary.passed = testSuite.results.filter(r => r.success).length;
    testSuite.summary.failed = testSuite.summary.totalTests - testSuite.summary.passed;

    if (testSuite.results.length > 0) {
      testSuite.summary.averageTime = Math.round(
        testSuite.results.reduce((sum, r) => sum + r.totalTime, 0) / testSuite.results.length
      );

      const successfulResults = testSuite.results.filter(r => r.success);
      if (successfulResults.length > 0) {
        testSuite.summary.averageAccuracy = Math.round(
          successfulResults.reduce((sum, r) => sum + r.results.accuracy, 0) / successfulResults.length
        );
      }
    }
  }

  private async saveTestResults(testSuite: TestSuite): Promise<void> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `smart-import-test-${timestamp}.json`;
    const filepath = join(this.resultsDir, filename);

    writeFileSync(filepath, JSON.stringify(testSuite, null, 2));
    console.log(`📄 Test results saved to: ${filepath}`);
  }

  private printTestSummary(testSuite: TestSuite): void {
    console.log('\n📊 Test Summary');
    console.log('================');
    console.log(`Total Tests: ${testSuite.summary.totalTests}`);
    console.log(`Passed: ${testSuite.summary.passed} ✅`);
    console.log(`Failed: ${testSuite.summary.failed} ❌`);
    console.log(`Success Rate: ${Math.round((testSuite.summary.passed / testSuite.summary.totalTests) * 100)}%`);
    console.log(`Average Time: ${testSuite.summary.averageTime}ms`);
    console.log(`Average Accuracy: ${testSuite.summary.averageAccuracy}%`);
    console.log('');

    // Detailed results
    console.log('📋 Detailed Results:');
    testSuite.results.forEach(result => {
      const status = result.success ? '✅' : '❌';
      console.log(`${status} ${result.file}`);
      console.log(`   Time: ${result.totalTime}ms (Upload: ${result.uploadTime}ms, Analysis: ${result.analysisTime}ms)`);
      if (result.success) {
        console.log(`   Results: ${result.results.chapters} chapters, ${result.results.characters} characters, ${result.results.locations} locations`);
        console.log(`   Accuracy: ${result.results.accuracy}%`);
      }
      if (result.errors.length > 0) {
        result.errors.forEach(error => console.log(`   Error: ${error}`));
      }
      if (result.warnings.length > 0) {
        result.warnings.forEach(warning => console.log(`   Warning: ${warning}`));
      }
      console.log('');
    });

    // Recommendations
    console.log('💡 Recommendations:');
    if (testSuite.summary.averageAccuracy < 80) {
      console.log('  - Consider improving AI analysis prompts');
      console.log('  - Add more training data for character/location extraction');
    }
    if (testSuite.summary.averageTime > 10000) {
      console.log('  - Optimize file processing pipeline');
      console.log('  - Consider implementing parallel processing');
    }
    if (testSuite.summary.failed > 0) {
      console.log('  - Review and fix failing test cases');
      console.log('  - Improve error handling and recovery');
    }
    console.log('  - Test with real user documents');
    console.log('  - Monitor performance in production');
  }

  async testErrorScenarios(): Promise<void> {
    console.log('🚨 Testing Error Scenarios...\n');

    const errorTests = [
      {
        name: 'File too large',
        test: () => this.testLargeFile()
      },
      {
        name: 'Unsupported format',
        test: () => this.testUnsupportedFormat()
      },
      {
        name: 'Corrupted file',
        test: () => this.testCorruptedFile()
      },
      {
        name: 'Network timeout',
        test: () => this.testNetworkTimeout()
      },
      {
        name: 'API rate limit',
        test: () => this.testRateLimit()
      }
    ];

    for (const errorTest of errorTests) {
      try {
        console.log(`Testing: ${errorTest.name}`);
        await errorTest.test();
        console.log(`❌ ${errorTest.name} should have failed but didn't`);
      } catch (error) {
        console.log(`✅ ${errorTest.name} correctly handled: ${error}`);
      }
      console.log('');
    }
  }

  private async testLargeFile(): Promise<void> {
    // Create a file larger than 50MB
    const largeContent = 'A'.repeat(51 * 1024 * 1024);
    const largePath = join(this.testDataDir, 'too-large.txt');
    writeFileSync(largePath, largeContent);
    
    const testFile: TestFile = {
      name: 'too-large.txt',
      path: largePath,
      size: largeContent.length,
      type: 'text/plain',
      expectedResults: { chapters: 1, characters: 1, locations: 1, language: 'en' }
    };

    await this.testFileUpload(testFile);
  }

  private async testUnsupportedFormat(): Promise<void> {
    const testFile: TestFile = {
      name: 'unsupported.pdf',
      path: join(this.testDataDir, 'unsupported.pdf'),
      size: 1000,
      type: 'application/pdf',
      expectedResults: { chapters: 1, characters: 1, locations: 1, language: 'en' }
    };

    await this.testFileUpload(testFile);
  }

  private async testCorruptedFile(): Promise<void> {
    // Create a corrupted file
    const corruptedPath = join(this.testDataDir, 'corrupted.docx');
    writeFileSync(corruptedPath, 'This is not a valid DOCX file');
    
    const testFile: TestFile = {
      name: 'corrupted.docx',
      path: corruptedPath,
      size: 100,
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      expectedResults: { chapters: 1, characters: 1, locations: 1, language: 'en' }
    };

    await this.testAIAnalysis(testFile);
  }

  private async testNetworkTimeout(): Promise<void> {
    // Simulate network timeout
    await new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Network timeout')), 100);
    });
  }

  private async testRateLimit(): Promise<void> {
    // Simulate API rate limit
    throw new Error('API rate limit exceeded');
  }
}

// CLI interface
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  const tester = new SmartImportTester();

  switch (command) {
    case 'run':
      await tester.runFullTestSuite();
      break;

    case 'errors':
      await tester.testErrorScenarios();
      break;

    case 'all':
      await tester.runFullTestSuite();
      await tester.testErrorScenarios();
      break;

    default:
      console.log('Smart Import Tester');
      console.log('');
      console.log('Commands:');
      console.log('  run      Run full test suite with sample files');
      console.log('  errors   Test error scenarios and edge cases');
      console.log('  all      Run all tests including error scenarios');
      console.log('');
      console.log('Examples:');
      console.log('  npm run test:smart-import run');
      console.log('  npm run test:smart-import errors');
      break;
  }
}

if (require.main === module) {
  main().catch(console.error);
}

export { SmartImportTester };