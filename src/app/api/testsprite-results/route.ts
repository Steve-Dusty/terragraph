import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

/**
 * GET /api/testsprite-results
 * Reads test results, test plan, and individual test code files
 * from the testsprite_tests directory and returns them as JSON.
 */
export async function GET() {
  try {
    const baseDir = path.join(process.cwd(), 'testsprite_tests');
    const tmpDir = path.join(baseDir, 'tmp');

    // Read test results
    let testResults: any[] = [];
    const resultsPath = path.join(tmpDir, 'test_results.json');
    if (fs.existsSync(resultsPath)) {
      testResults = JSON.parse(fs.readFileSync(resultsPath, 'utf-8'));
    }

    // Read test plan
    let testPlan: any[] = [];
    const planPath = path.join(baseDir, 'testsprite_backend_test_plan.json');
    if (fs.existsSync(planPath)) {
      testPlan = JSON.parse(fs.readFileSync(planPath, 'utf-8'));
    }

    // Read PRD
    let prd: any = null;
    const prdPath = path.join(baseDir, 'standard_prd.json');
    if (fs.existsSync(prdPath)) {
      prd = JSON.parse(fs.readFileSync(prdPath, 'utf-8'));
    }

    // Read individual test code files
    const codeFiles: Record<string, string> = {};
    const allFiles = fs.existsSync(baseDir) ? fs.readdirSync(baseDir) : [];
    for (const file of allFiles) {
      if (file.endsWith('.py')) {
        codeFiles[file] = fs.readFileSync(path.join(baseDir, file), 'utf-8');
      }
    }

    // Read code summary
    let codeSummary = '';
    const summaryPath = path.join(tmpDir, 'code_summary.yaml');
    if (fs.existsSync(summaryPath)) {
      codeSummary = fs.readFileSync(summaryPath, 'utf-8');
    }

    // Read config
    let config: any = null;
    const configPath = path.join(tmpDir, 'config.json');
    if (fs.existsSync(configPath)) {
      config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    }

    // Compute stats
    const total = testResults.length;
    const passed = testResults.filter((t) => t.testStatus === 'PASSED').length;
    const failed = testResults.filter((t) => t.testStatus === 'FAILED').length;
    const passRate = total > 0 ? Math.round((passed / total) * 100) : 0;

    return NextResponse.json({
      stats: { total, passed, failed, passRate },
      testResults,
      testPlan,
      prd,
      codeFiles,
      codeSummary,
      config,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error reading TestSprite results:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to read test results' },
      { status: 500 },
    );
  }
}
