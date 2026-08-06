#!/usr/bin/env tsx

/**
 * Phase 3: Context Engine Performance Optimization Validation Test
 * 
 * 이 스크립트는 Context Awareness Engine의 성능 최적화 기능들을 테스트합니다.
 */

import { contextAwarenessEngine } from '../app/lib/context-awareness-engine';

console.log('🚀 [PERFORMANCE_TEST] Starting Context Engine Performance Validation...\n');

// Test 1: Engine Initialization
console.log('📝 [TEST 1] Engine Initialization and Basic Setup');
try {
  // Initialize the engine with test data
  contextAwarenessEngine.initialize(
    'test-project-id',
    'test-document-id',
    (cardId, newState) => {
      console.log(`   📋 Card state changed: ${cardId} → ${newState.currentState}`);
    }
  );
  console.log('   ✅ Engine initialized successfully');
} catch (error) {
  console.log('   ❌ Engine initialization failed:', error);
}

// Test 2: Performance Metrics
console.log('\n📊 [TEST 2] Performance Metrics Collection');
try {
  const metrics = contextAwarenessEngine.getPerformanceMetrics();
  console.log('   📈 Current Performance Metrics:', {
    sessionDuration: `${Math.round(metrics.sessionDuration / 1000)}s`,
    memoryUsageKB: metrics.memoryUsage.estimatedKB,
    performanceScore: metrics.performanceScore.toFixed(2),
    optimization: metrics.optimization
  });
  console.log('   ✅ Performance metrics collection working');
} catch (error) {
  console.log('   ❌ Performance metrics collection failed:', error);
}

// Test 3: Keystroke Processing Performance
console.log('\n⌨️ [TEST 3] Keystroke Processing Performance Test');
const testText = "This is a test story about emotions and writing. The character felt overwhelmed by the sudden change in atmosphere.";

try {
  const startTime = performance.now();
  
  // Simulate typing behavior
  for (let i = 0; i < testText.length; i++) {
    const partialText = testText.substring(0, i + 1);
    contextAwarenessEngine.onKeystroke(partialText, i, 0, 0);
    
    // Add small delay to simulate realistic typing
    if (i % 10 === 0) {
      await new Promise(resolve => setTimeout(resolve, 1));
    }
  }
  
  const endTime = performance.now();
  const processingTime = endTime - startTime;
  
  console.log(`   ⚡ Processed ${testText.length} keystrokes in ${processingTime.toFixed(2)}ms`);
  console.log(`   📏 Average time per keystroke: ${(processingTime / testText.length).toFixed(4)}ms`);
  
  if (processingTime < 100) {
    console.log('   ✅ Keystroke processing performance is optimal');
  } else if (processingTime < 200) {
    console.log('   ⚠️ Keystroke processing performance is acceptable');
  } else {
    console.log('   ❌ Keystroke processing performance needs improvement');
  }
} catch (error) {
  console.log('   ❌ Keystroke processing test failed:', error);
}

// Test 4: Memory Management
console.log('\n🧹 [TEST 4] Memory Management Test');
try {
  const beforeMetrics = contextAwarenessEngine.getPerformanceMetrics();
  console.log(`   📊 Memory before optimization: ${beforeMetrics.memoryUsage.estimatedKB}KB`);
  
  // Force performance optimization
  contextAwarenessEngine.forcePerformanceOptimization();
  
  const afterMetrics = contextAwarenessEngine.getPerformanceMetrics();
  console.log(`   📊 Memory after optimization: ${afterMetrics.memoryUsage.estimatedKB}KB`);
  
  const memoryDiff = beforeMetrics.memoryUsage.estimatedKB - afterMetrics.memoryUsage.estimatedKB;
  console.log(`   📉 Memory difference: ${memoryDiff}KB`);
  
  console.log('   ✅ Memory management test completed');
} catch (error) {
  console.log('   ❌ Memory management test failed:', error);
}

// Test 5: Emotion Analysis Performance
console.log('\n🧠 [TEST 5] Emotion Analysis Performance Test');
try {
  const emotionTestStart = performance.now();
  
  // Force emotion analysis
  contextAwarenessEngine.forceEmotionUpdate();
  
  const emotionTestEnd = performance.now();
  const emotionAnalysisTime = emotionTestEnd - emotionTestStart;
  
  console.log(`   🔬 Emotion analysis completed in ${emotionAnalysisTime.toFixed(2)}ms`);
  
  const currentEmotion = contextAwarenessEngine.getCurrentEmotion();
  if (currentEmotion) {
    console.log(`   😊 Current emotion: ${currentEmotion.sentiment} (confidence: ${(currentEmotion.confidence * 100).toFixed(1)}%)`);
    console.log('   ✅ Emotion analysis is working');
  } else {
    console.log('   ℹ️ No emotion data available (requires more text)');
  }
} catch (error) {
  console.log('   ❌ Emotion analysis test failed:', error);
}

// Test 6: Cache Efficiency
console.log('\n💾 [TEST 6] Cache Efficiency Test');
try {
  const metrics = contextAwarenessEngine.getPerformanceMetrics();
  console.log(`   🔄 Cache hit rate: ${metrics.optimization.cacheHitRate}`);
  console.log(`   📊 Buffer optimized: ${metrics.optimization.bufferOptimized ? 'YES' : 'NO'}`);
  console.log(`   👁️ Tab visible: ${metrics.optimization.tabVisible ? 'YES' : 'NO'}`);
  console.log(`   🔥 Emotion fresh: ${metrics.optimization.emotionFresh ? 'YES' : 'NO'}`);
  console.log('   ✅ Cache efficiency test completed');
} catch (error) {
  console.log('   ❌ Cache efficiency test failed:', error);
}

// Final Summary
console.log('\n📋 [SUMMARY] Performance Validation Results');
try {
  const finalMetrics = contextAwarenessEngine.getPerformanceMetrics();
  console.log('🏆 Final Performance Score:', {
    score: `${finalMetrics.performanceScore.toFixed(2)}/100`,
    grade: finalMetrics.performanceScore >= 90 ? 'A+' : 
           finalMetrics.performanceScore >= 80 ? 'A' :
           finalMetrics.performanceScore >= 70 ? 'B' :
           finalMetrics.performanceScore >= 60 ? 'C' : 'F',
    status: finalMetrics.performanceScore >= 70 ? '✅ OPTIMAL' : 
            finalMetrics.performanceScore >= 50 ? '⚠️ ACCEPTABLE' : '❌ NEEDS IMPROVEMENT'
  });
  
  console.log('\n🎯 [RECOMMENDATIONS]');
  if (finalMetrics.performanceScore >= 80) {
    console.log('   🌟 Performance optimization is working excellently!');
    console.log('   🚀 All systems are running at optimal levels.');
  } else if (finalMetrics.performanceScore >= 60) {
    console.log('   📈 Performance is good but could be improved further.');
    console.log('   💡 Consider additional optimizations for better performance.');
  } else {
    console.log('   ⚠️ Performance needs attention.');
    console.log('   🔧 Review optimization settings and system resources.');
  }
  
} catch (error) {
  console.log('❌ Final summary failed:', error);
}

console.log('\n🏁 [COMPLETED] Context Engine Performance Validation Test Finished\n');