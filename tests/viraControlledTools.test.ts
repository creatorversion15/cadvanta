/**
 * Unit Tests for the VIRA Controlled Engineering Tool Framework
 * Focuses on the retrieve_design tool's integration with the CADVANTA
 * Design Registry (src/data/designRegistry.ts), verifying relevance-ranked
 * search and category filtering.
 */

import {
  searchDesignRegistry,
  executeControlledTool,
} from '../src/server/viraControlledTools';

let passed = 0;
let failed = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  if (condition) {
    passed++;
    console.log(`  ✅ PASS: ${testName}`);
  } else {
    failed++;
    console.error(`  ❌ FAIL: ${testName}${detail ? ` - ${detail}` : ''}`);
  }
}

async function runTestSuite() {
  console.log('================================================================');
  console.log('🤖 VIRA CONTROLLED TOOLS - retrieve_design REGISTRY SEARCH TESTS');
  console.log('================================================================\n');

  // ---------------------------------------------------------------------------
  // 1. Exact ID match ranks first
  // ---------------------------------------------------------------------------
  console.log('📦 1. Search Ranking & Exact Match Tests:');

  const exact = searchDesignRegistry('stepped_shaft');
  assert(exact.length > 0, 'Exact ID query returns results');
  assert(exact[0].id === 'stepped_shaft', 'Exact ID match ranks first', `got ${exact[0]?.id}`);

  const planetary = searchDesignRegistry('planetary');
  assert(
    planetary.some((d) => d.id === 'planetary_gear_system'),
    'Keyword query surfaces planetary gear system'
  );

  // ---------------------------------------------------------------------------
  // 2. Case-insensitivity
  // ---------------------------------------------------------------------------
  console.log('\n🔤 2. Case-Insensitivity Tests:');

  const lower = searchDesignRegistry('shaft');
  const upper = searchDesignRegistry('SHAFT');
  assert(
    lower.length > 0 && lower.map((d) => d.id).join('|') === upper.map((d) => d.id).join('|'),
    'Search is case-insensitive'
  );

  // ---------------------------------------------------------------------------
  // 3. Category filtering
  // ---------------------------------------------------------------------------
  console.log('\n🏷️ 3. Category Filtering Tests:');

  const gearCategory = searchDesignRegistry('', 'gear');
  assert(gearCategory.length > 0, 'Category-only query returns results');
  assert(
    gearCategory.every((d) => d.category.toLowerCase().includes('gear') || d.partType.includes('gear')),
    'Category filter "gear" returns only gear designs'
  );

  const flangeQuery = searchDesignRegistry('flange');
  assert(flangeQuery.length > 0, 'Keyword "flange" returns flange designs');
  assert(
    flangeQuery.some((d) => d.id.includes('flange') || d.partType === 'flange'),
    'Flange search includes flange-typed designs'
  );

  // ---------------------------------------------------------------------------
  // 4. No-match and empty-input behaviour
  // ---------------------------------------------------------------------------
  console.log('\n🚫 4. No-Match & Empty-Input Tests:');

  assert(searchDesignRegistry('definitely_not_a_real_part_xyz').length === 0, 'Unknown query returns empty array');
  assert(searchDesignRegistry('').length === 0, 'Empty query with no category returns empty array');
  assert(searchDesignRegistry('', '') .length === 0, 'Empty query and empty category returns empty array');

  // ---------------------------------------------------------------------------
  // 5. Result limit
  // ---------------------------------------------------------------------------
  console.log('\n🔢 5. Result Limit Tests:');

  assert(searchDesignRegistry('shaft').length <= 5, 'Results are capped at 5');

  // ---------------------------------------------------------------------------
  // 6. executeControlledTool integration
  // ---------------------------------------------------------------------------
  console.log('\n🔌 6. executeControlledTool (retrieve_design) Integration Tests:');

  const hit = executeControlledTool('retrieve_design', { query: 'stepped_shaft' });
  assert(hit.toolCalled === 'retrieve_design', 'Tool name recorded correctly');
  assert(hit.result.found === true, 'Matching query reports found=true');
  assert(hit.result.count > 0, 'Matching query reports non-zero count');
  assert(Array.isArray(hit.result.results) && hit.result.results.length > 0, 'Returns structured results array');
  assert(
    hit.result.results[0].id === 'stepped_shaft',
    'Top result is the exact design'
  );
  assert(hit.result.source === 'cadvanta_design_registry', 'Reports registry as source');
  assert(hit.userSummary.includes('stepped_shaft'), 'User summary mentions the matched design');

  const miss = executeControlledTool('retrieve_design', { query: 'no_such_component_999' });
  assert(miss.result.found === false, 'Non-matching query reports found=false');
  assert(miss.result.count === 0, 'Non-matching query reports count=0');
  assert(miss.result.results.length === 0, 'Non-matching query returns empty results');

  // ---------------------------------------------------------------------------
  // Summary
  // ---------------------------------------------------------------------------
  console.log('\n================================================================');
  console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runTestSuite().catch((err) => {
  console.error('Test suite failed with unhandled error:', err);
  process.exit(1);
});
