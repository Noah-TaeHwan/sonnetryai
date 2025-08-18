#!/usr/bin/env tsx

import { execSync } from 'child_process';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

interface BundleAnalysis {
  totalSize: number;
  gzippedSize: number;
  chunks: Array<{
    name: string;
    size: number;
    modules: string[];
  }>;
  unusedDependencies: string[];
  recommendations: string[];
}

class BundleAnalyzer {
  private buildDir = './build';
  private packageJson: any;

  constructor() {
    this.packageJson = JSON.parse(readFileSync('./package.json', 'utf-8'));
  }

  async analyze(): Promise<BundleAnalysis> {
    console.log('🔍 Analyzing bundle...');
    
    // Build the project first
    console.log('📦 Building project...');
    execSync('npm run build', { stdio: 'inherit' });

    const analysis: BundleAnalysis = {
      totalSize: 0,
      gzippedSize: 0,
      chunks: [],
      unusedDependencies: [],
      recommendations: []
    };

    // Analyze build output
    if (existsSync(this.buildDir)) {
      analysis.chunks = await this.analyzeChunks();
      analysis.totalSize = analysis.chunks.reduce((sum, chunk) => sum + chunk.size, 0);
    }

    // Find unused dependencies
    analysis.unusedDependencies = await this.findUnusedDependencies();
    
    // Generate recommendations
    analysis.recommendations = this.generateRecommendations(analysis);

    return analysis;
  }

  private async analyzeChunks(): Promise<Array<{ name: string; size: number; modules: string[] }>> {
    const chunks: Array<{ name: string; size: number; modules: string[] }> = [];
    
    try {
      // This is a simplified analysis - in a real scenario you'd use tools like webpack-bundle-analyzer
      const clientBuildPath = join(this.buildDir, 'client');
      if (existsSync(clientBuildPath)) {
        const files = execSync(`find ${clientBuildPath} -name "*.js" -o -name "*.css"`, { encoding: 'utf-8' })
          .split('\n')
          .filter(Boolean);

        for (const file of files) {
          if (existsSync(file)) {
            const stats = execSync(`stat -f%z "${file}"`, { encoding: 'utf-8' }).trim();
            const size = parseInt(stats, 10);
            
            chunks.push({
              name: file.split('/').pop() || 'unknown',
              size,
              modules: [] // Would need more sophisticated analysis
            });
          }
        }
      }
    } catch (error) {
      console.warn('Could not analyze chunks:', error);
    }

    return chunks.sort((a, b) => b.size - a.size);
  }

  private async findUnusedDependencies(): Promise<string[]> {
    const dependencies = Object.keys(this.packageJson.dependencies || {});
    const unusedDeps: string[] = [];

    console.log('🔍 Checking for unused dependencies...');

    for (const dep of dependencies) {
      try {
        // Simple check - look for imports in source files
        const result = execSync(`grep -r "from ['\"]${dep}['\"]\\|import.*['\"]${dep}['\"]\\|require(['\"]${dep}['\"])" app/ --include="*.ts" --include="*.tsx" --include="*.js" --include="*.jsx"`, 
          { encoding: 'utf-8', stdio: 'pipe' });
        
        if (!result.trim()) {
          unusedDeps.push(dep);
        }
      } catch (error) {
        // grep returns non-zero exit code when no matches found
        unusedDeps.push(dep);
      }
    }

    return unusedDeps;
  }

  private generateRecommendations(analysis: BundleAnalysis): string[] {
    const recommendations: string[] = [];

    // Bundle size recommendations
    if (analysis.totalSize > 500 * 1024) { // 500KB
      recommendations.push('Bundle size exceeds 500KB target. Consider code splitting.');
    }

    // Large chunks
    const largeChunks = analysis.chunks.filter(chunk => chunk.size > 100 * 1024);
    if (largeChunks.length > 0) {
      recommendations.push(`Large chunks detected: ${largeChunks.map(c => c.name).join(', ')}`);
    }

    // Unused dependencies
    if (analysis.unusedDependencies.length > 0) {
      recommendations.push(`Remove unused dependencies: ${analysis.unusedDependencies.join(', ')}`);
    }

    // General recommendations
    recommendations.push('Enable gzip compression on server');
    recommendations.push('Implement lazy loading for non-critical components');
    recommendations.push('Use dynamic imports for large libraries');

    return recommendations;
  }

  printReport(analysis: BundleAnalysis) {
    console.log('\n📊 Bundle Analysis Report');
    console.log('========================');
    
    console.log(`\n📦 Total Bundle Size: ${(analysis.totalSize / 1024).toFixed(2)} KB`);
    
    if (analysis.chunks.length > 0) {
      console.log('\n📄 Largest Chunks:');
      analysis.chunks.slice(0, 10).forEach(chunk => {
        console.log(`  ${chunk.name}: ${(chunk.size / 1024).toFixed(2)} KB`);
      });
    }

    if (analysis.unusedDependencies.length > 0) {
      console.log('\n🗑️  Unused Dependencies:');
      analysis.unusedDependencies.forEach(dep => {
        console.log(`  - ${dep}`);
      });
    }

    console.log('\n💡 Recommendations:');
    analysis.recommendations.forEach(rec => {
      console.log(`  • ${rec}`);
    });
  }
}

// Run analysis
async function main() {
  const analyzer = new BundleAnalyzer();
  const analysis = await analyzer.analyze();
  analyzer.printReport(analysis);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export { BundleAnalyzer };