#!/usr/bin/env node

require('dotenv').config();
const { testConnection } = require('../config/database');
const metaService = require('../services/metaService');
const googleAdsService = require('../services/googleAdsService');
const notificationService = require('../services/notificationService');

async function testAllConnections() {
  console.log('🔍 Testing all service connections...\n');

  // Test database connection
  console.log('1. Testing database connection...');
  try {
    await testConnection();
    console.log('✅ Database connection successful\n');
  } catch (error) {
    console.log('❌ Database connection failed:', error.message, '\n');
  }

  // Test Meta API connection
  console.log('2. Testing Meta API connection...');
  try {
    const metaTest = await metaService.testConnection();
    if (metaTest.success) {
      console.log('✅ Meta API connection successful');
      console.log(`   Page: ${metaTest.data.name} (ID: ${metaTest.data.id})\n`);
    } else {
      console.log('❌ Meta API connection failed:', metaTest.error, '\n');
    }
  } catch (error) {
    console.log('❌ Meta API connection failed:', error.message, '\n');
  }

  // Test Google Ads API connection
  console.log('3. Testing Google Ads API connection...');
  try {
    const googleTest = await googleAdsService.testConnection();
    if (googleTest.success) {
      console.log('✅ Google Ads API connection successful');
      console.log(`   Account: ${googleTest.data.descriptive_name} (ID: ${googleTest.data.id})\n`);
    } else {
      console.log('❌ Google Ads API connection failed:', googleTest.error, '\n');
    }
  } catch (error) {
    console.log('❌ Google Ads API connection failed:', error.message, '\n');
  }

  // Test email configuration
  console.log('4. Testing email configuration...');
  try {
    const emailTest = await notificationService.testEmail();
    if (emailTest.success) {
      console.log('✅ Email configuration successful\n');
    } else {
      console.log('❌ Email configuration failed:', emailTest.error, '\n');
    }
  } catch (error) {
    console.log('❌ Email configuration failed:', error.message, '\n');
  }

  // SMS test removed (SMS disabled)

  console.log('🏁 Connection testing completed!');
}

// Run the test
testAllConnections().catch(console.error);
