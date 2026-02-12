const axios = require('axios');
const API_URL = 'http://localhost:3000/api';

const testAPI = async () => {
  try {
    // Test health endpoint
    console.log('1️⃣ Testing health endpoint...');
    const health = await axios.get(`${API_URL}/health`);
    console.log('✅ Health check:', health.data);
    console.log();

    // Test registration
    console.log('2️⃣ Testing registration...');
    const testEmail = `test${Date.now()}@example.com`;
    const registerData = {
      fullName: 'Test User',
      email: testEmail,
      contactNumber: '1234567890',
      dateOfBirth: '1990-01-01',
      password: 'password123',
      confirmPassword: 'password123'
    };
    
    const register = await axios.post(`${API_URL}/auth/register`, registerData);
    console.log('✅ Registration:', register.data);
    console.log('📧 Check email for OTP');
    
  } catch (error) {
    console.error('❌ Test failed:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
      console.error('Headers:', error.response.headers);
    } else if (error.request) {
      console.error('No response received');
      console.error('Request:', error.request);
    } else {
      console.error('Error:', error.message);
    }
  }
};

testAPI();