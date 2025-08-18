#!/usr/bin/env tsx

/**
 * Production Dependency Cleanup Script
 * Removes unnecessary development dependencies and optimizes for production
 */

import { readFileSync, writeFileSync } from 'fs';
import { execSync } from 'child_process';

interface CleanupResult {
  removedPackages: string[];
  movedToDevDependencies: string[];
  pinnedVersions: string[];
  bundleSizeBefore: number;
  bundleSizeAfter: number;
}

class DependencyCleanup {
  private packageJson: any;
  private originalPackageJson: string;

  constructor() {
    this.originalPackageJson = readFileSync('package.json', 'utf8');
    this.packageJson = JSON.parse(this.originalPackageJson);
  }

  async runCleanup(): Promise<CleanupResult> {
    console.log('🧹 Starting production dependency cleanup...\n');

    const result: CleanupResult = {
      removedPackages: [],
      movedToDevDependencies: [],
      pinnedVersions: [],
      bundleSizeBefore: 0,
      bundleSizeAfter: 0
    };

    // Get initial bundle size
    result.bundleSizeBefore = await this.getBundleSize();

    // Remove unnecessary packages
    await this.removeUnnecessaryPackages(result);

    // Move development-only packages to devDependencies
    await this.moveDevelopmentPackages(result);

    // Pin versions for production stability
    await this.pinVersions(result);

    // Remove unused dependencies
    await this.removeUnusedDependencies(result);

    // Get final bundle size
    result.bundleSizeAfter = await this.getBundleSize();

    // Save cleaned package.json
    this.savePackageJson();

    this.printResults(result);
    return result;
  }

  private async getBundleSize(): Promise<number> {
    try {
      const output = execSync('npm run analyze 2>/dev/null || echo "0"', { encoding: 'utf8' });
      const match = output.match(/(\d+(?:\.\d+)?)\s*MB/);
      return match ? parseFloat(match[1]) : 0;
    } catch (error) {
      return 0;
    }
  }

  private async removeUnnecessaryPackages(result: CleanupResult): Promise<void> {
    console.log('🗑️  Removing unnecessary packages...');

    // Packages that are often included but not needed in production
    const unnecessaryPackages = [
      '@types/node', // Should be in devDependencies
      'nodemon',
      'concurrently',
      'cross-env', // Often not needed with proper deployment
    ];

    const dependencies = this.packageJson.dependencies || {};
    
    for (const pkg of unnecessaryPackages) {
      if (dependencies[pkg]) {
        delete dependencies[pkg];
        result.removedPackages.push(pkg);
        console.log(`  ❌ Removed ${pkg}`);
      }
    }

    if (result.removedPackages.length === 0) {
      console.log('  ✅ No unnecessary packages found');
    }
    console.log('');
  }

  private async moveDevelopmentPackages(result: CleanupResult): Promise<void> {
    console.log('📦 Moving development-only packages to devDependencies...');

    // Packages that should be in devDependencies
    const devOnlyPackages = [
      '@types/',
      'eslint',
      'prettier',
      'jest',
      'vitest',
      'playwright',
      'tsx',
      'typescript'
    ];

    const dependencies = this.packageJson.dependencies || {};
    const devDependencies = this.packageJson.devDependencies || {};

    for (const [pkgName, version] of Object.entries(dependencies)) {
      const shouldBeDevDep = devOnlyPackages.some(pattern => 
        pkgName.includes(pattern) || pkgName.startsWith(pattern)
      );

      if (shouldBeDevDep && !devDependencies[pkgName]) {
        devDependencies[pkgName] = version;
        delete dependencies[pkgName];
        result.movedToDevDependencies.push(pkgName);
        console.log(`  📦 Moved ${pkgName} to devDependencies`);
      }
    }

    this.packageJson.devDependencies = devDependencies;

    if (result.movedToDevDependencies.length === 0) {
      console.log('  ✅ All packages are correctly categorized');
    }
    console.log('');
  }

  private async pinVersions(result: CleanupResult): Promise<void> {
    console.log('📌 Pinning versions for production stability...');

    const dependencies = this.packageJson.dependencies || {};
    
    for (const [pkgName, version] of Object.entries(dependencies)) {
      if (typeof version === 'string' && (version.startsWith('^') || version.startsWith('~'))) {
        try {
          // Get exact version from package-lock.json or npm
          const exactVersion = this.getExactVersion(pkgName);
          if (exactVersion && exactVersion !== version) {
            dependencies[pkgName] = exactVersion;
            result.pinnedVersions.push(`${pkgName}: ${version} → ${exactVersion}`);
            console.log(`  📌 Pinned ${pkgName}: ${version} → ${exactVersion}`);
          }
        } catch (error) {
          console.log(`  ⚠️  Could not pin ${pkgName}: ${error}`);
        }
      }
    }

    if (result.pinnedVersions.length === 0) {
      console.log('  ✅ All versions are already pinned or pinning not needed');
    }
    console.log('');
  }

  private getExactVersion(packageName: string): string | null {
    try {
      // Try to get version from package-lock.json first
      const lockFile = JSON.parse(readFileSync('package-lock.json', 'utf8'));
      const lockEntry = lockFile.packages?.[`node_modules/${packageName}`];
      if (lockEntry?.version) {
        return lockEntry.version;
      }

      // Fallback to npm view
      const output = execSync(`npm view ${packageName} version`, { encoding: 'utf8' });
      return output.trim();
    } catch (error) {
      return null;
    }
  }

  private async removeUnusedDependencies(result: CleanupResult): Promise<void> {
    console.log('🔍 Checking for unused dependencies...');

    try {
      // This would require a more sophisticated analysis
      // For now, we'll just report that manual review is needed
      console.log('  💡 Manual review recommended for unused dependencies');
      console.log('  💡 Consider using tools like depcheck or unimported');
    } catch (error) {
      console.log('  ⚠️  Could not automatically detect unused dependencies');
    }
    console.log('');
  }

  private savePackageJson(): void {
    // Sort dependencies alphabetically for consistency
    if (this.packageJson.dependencies) {
      const sorted = Object.keys(this.packageJson.dependencies)
        .sort()
        .reduce((acc, key) => {
          acc[key] = this.packageJson.dependencies[key];
          return acc;
        }, {} as any);
      this.packageJson.dependencies = sorted;
    }

    if (this.packageJson.devDependencies) {
      const sorted = Object.keys(this.packageJson.devDependencies)
        .sort()
        .reduce((acc, key) => {
          acc[key] = this.packageJson.devDependencies[key];
          return acc;
        }, {} as any);
      this.packageJson.devDependencies = sorted;
    }

    writeFileSync('package.json', JSON.stringify(this.packageJson, null, 2) + '\n');
  }

  private printResults(result: CleanupResult): void {
    console.log('📊 Cleanup Results:');
    console.log(`  Removed packages: ${result.removedPackages.length}`);
    console.log(`  Moved to devDependencies: ${result.movedToDevDependencies.length}`);
    console.log(`  Pinned versions: ${result.pinnedVersions.length}`);
    
    if (result.bundleSizeBefore > 0 && result.bundleSizeAfter > 0) {
      const sizeDiff = result.bundleSizeBefore - result.bundleSizeAfter;
      const percentChange = (sizeDiff / result.bundleSizeBefore) * 100;
      console.log(`  Bundle size: ${result.bundleSizeBefore}MB → ${result.bundleSizeAfter}MB (${percentChange.toFixed(1)}% change)`);
    }

    console.log('\n✅ Dependency cleanup completed!');
    console.log('\n💡 Next steps:');
    console.log('  1. Run npm install to update lock file');
    console.log('  2. Test your application thoroughly');
    console.log('  3. Run npm run build to verify production build');
    console.log('  4. Consider running npm audit for security check');
  }

  async createBackup(): Promise<void> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = `package.json.backup.${timestamp}`;
    writeFileSync(backupPath, this.originalPackageJson);
    console.log(`📄 Backup created: ${backupPath}`);
  }

  async restoreBackup(backupPath: string): Promise<void> {
    try {
      const backupContent = readFileSync(backupPath, 'utf8');
      writeFileSync('package.json', backupContent);
      console.log(`✅ Restored from backup: ${backupPath}`);
    } catch (error) {
      console.error(`❌ Failed to restore backup: ${error}`);
    }
  }
}

// CLI interface
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  const cleanup = new DependencyCleanup();

  switch (command) {
    case 'cleanup':
      await cleanup.createBackup();
      await cleanup.runCleanup();
      break;

    case 'backup':
      await cleanup.createBackup();
      break;

    case 'restore':
      const backupPath = args[1];
      if (!backupPath) {
        console.error('Usage: npm run deps:restore <backup-file>');
        process.exit(1);
      }
      await cleanup.restoreBackup(backupPath);
      break;

    default:
      console.log('Production Dependency Cleanup');
      console.log('');
      console.log('Commands:');
      console.log('  cleanup    Clean up dependencies for production');
      console.log('  backup     Create backup of current package.json');
      console.log('  restore    Restore from backup file');
      console.log('');
      console.log('Examples:');
      console.log('  npm run deps:cleanup');
      console.log('  npm run deps:backup');
      console.log('  npm run deps:restore package.json.backup.2024-01-01');
      break;
  }
}

if (require.main === module) {
  main().catch(console.error);
}

export { DependencyCleanup };