#!/usr/bin/env node
/**
 * WNCORE Password Generator
 * Creates bcrypt hashes for admin passwords
 * 
 * Run: node scripts/generate-password.js "your_password"
 * Copy the hash output to Vercel environment variables as ADMIN_PASSWORD_HASH
 */

const bcrypt = require('bcryptjs');

async function generateHash() {
  const password = process.argv[2];

  if (!password) {
    console.error('Usage: node scripts/generate-password.js "<password>"');
    console.error('Example: node scripts/generate-password.js "MySecure123Pass"');
    process.exit(1);
  }

  if (password.length < 12) {
    console.error('❌ Password must be at least 12 characters');
    process.exit(1);
  }

  try {
    const hash = await bcrypt.hash(password, 12);
    
    console.log('\n✅ Password hash generated:\n');
    console.log('=' .repeat(60));
    console.log(hash);
    console.log('=' .repeat(60));
    console.log('\n📋 How to deploy:');
    console.log('1. Copy the hash above');
    console.log('2. Go to Vercel → Project Settings → Environment Variables');
    console.log('3. Create a new variable: ADMIN_PASSWORD_HASH');
    console.log('4. Paste the hash as the value');
    console.log('5. Redeploy: vercel --prod\n');
    
  } catch(e) {
    console.error('❌ Error:', e.message);
    process.exit(1);
  }
}

generateHash();
