const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { initializeSchema } = require('../models/schema');

const initialUsers = [
  {
    user_code: 'std1001',
    name: 'دانشجو احمدی',
    role: 'STUDENT',
    plainPassword: 'password123'
  },
  {
    user_code: 'std1002',
    name: 'دانشجو ثانی',
    role: 'STUDENT',
    plainPassword: 'password123'
  },
  {
    user_code: 'exp2001',
    name: 'کارشناس رضایی',
    role: 'SPECIALIST',
    plainPassword: 'password123'
  },
  {
    user_code: 'exp2002',
    name: 'کارشناس محمدی',
    role: 'SPECIALIST',
    plainPassword: 'password123'
  },
  {
    user_code: 'sup3001',
    name: 'سرپرست حسینی',
    role: 'SUPERVISOR',
    plainPassword: 'password123'
  },
  {
    user_code: 'adm4001',
    name: 'مدیر سیستم',
    role: 'ADMIN',
    plainPassword: 'password123'
  }
];

async function seedDatabase() {
  try {
    console.log('[Seed] Ensuring schema exists...');
    await initializeSchema();

    console.log('[Seed] Seeding demo users...');
    for (const userData of initialUsers) {
      const existingUser = await db('users').where({ user_code: userData.user_code }).first();
      const password_hash = await bcrypt.hash(userData.plainPassword, 10);

      if (!existingUser) {
        await db('users').insert({
          user_code: userData.user_code,
          name: userData.name,
          role: userData.role,
          password_hash
        });
        console.log(`[Seed] Created user: ${userData.user_code} (${userData.role})`);
      } else {
        // Update password hash to guarantee standard credentials
        await db('users').where({ user_code: userData.user_code }).update({
          name: userData.name,
          role: userData.role,
          password_hash
        });
        console.log(`[Seed] Updated user: ${userData.user_code} (${userData.role})`);
      }
    }

    console.log('[Seed] Database seeding completed successfully.');
  } catch (error) {
    console.error('[Seed Error] Failed to seed database:', error);
    throw error;
  }
}

if (require.main === module) {
  seedDatabase().then(() => {
    process.exit(0);
  }).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { seedDatabase };
