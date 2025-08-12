// Simple test script to verify your endpoints
// Run with: node test.js

const baseUrl = 'http://localhost:8080';

async function testEndpoint(url, description) {
  console.log(`\n🧪 Testing: ${description}`);
  console.log(`📡 URL: ${url}`);
  
  try {
    const response = await fetch(url);
    const data = await response.json();
    
    if (response.ok) {
      console.log('✅ Success:', response.status);
      console.log('📊 Response:', JSON.stringify(data, null, 2));
    } else {
      console.log('❌ Failed:', response.status);
      console.log('📊 Error:', JSON.stringify(data, null, 2));
    }
  } catch (error) {
    console.log('❌ Network Error:', error.message);
  }
}

async function runTests() {
  console.log('🚀 Starting API Tests...\n');
  
  // Test 1: Health check
  await testEndpoint(`${baseUrl}/health`, 'Health Check');
  
  // Test 2: Parser test
  await testEndpoint(`${baseUrl}/debug/parser`, 'Query Parser');
  
  // Test 3: Amadeus API test
  await testEndpoint(`${baseUrl}/debug/amadeus`, 'Amadeus API Integration');
  
  console.log('\n✨ Tests completed!\n');
}

// Run the tests
runTests().catch(console.error);