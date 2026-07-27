/**
 * Test Suite Configuration for University Web Ticketing System E2E Tests
 */

const args = process.argv.slice(2);
let customUrl = null;
for (let i = 0; i < args.length; i++) {
  if (args[i].startsWith('--url=')) {
    customUrl = args[i].split('=')[1];
  } else if (args[i] === '--url' && args[i + 1]) {
    customUrl = args[i + 1];
  }
}

const config = {
  baseUrl: customUrl || process.env.API_BASE_URL || 'http://localhost:5000',
  timeoutMs: 10000,
  
  // Standard Test Users based on SSO Specification
  users: {
    student: {
      user_code: 'std1001',
      password: 'password123',
      expectedRole: 'STUDENT',
      name: 'دانشجو نمونه'
    },
    student2: {
      user_code: 'std1002',
      password: 'password123',
      expectedRole: 'STUDENT',
      name: 'دانشجو ثانی'
    },
    specialist: {
      user_code: 'exp2001',
      password: 'password123',
      expectedRole: 'SPECIALIST',
      name: 'کارشناس آموزش'
    },
    specialist2: {
      user_code: 'exp2002',
      password: 'password123',
      expectedRole: 'SPECIALIST',
      name: 'کارشناس ثانی'
    },
    supervisor: {
      user_code: 'sup3001',
      password: 'password123',
      expectedRole: 'SUPERVISOR',
      name: 'سرپرست آموزش'
    },
    admin: {
      user_code: 'adm4001',
      password: 'password123',
      expectedRole: 'ADMIN',
      name: 'مدیر سیستم'
    }
  },

  // Category to Priority mappings according to R3 & PROJECT.md
  categories: {
    EXAMS: { name: 'امتحانات', priority: 'بسیار بالا' },
    SCHEDULE: { name: 'برنامه و زمانبندی تحصیلی', priority: 'بالا' },
    ACADEMIC: { name: 'امور تحصیلی', priority: 'متوسط' },
    OTHER: { name: 'سایر', priority: 'متوسط' },
    COMPLAINTS: { name: 'شکایات و پیشنهادات', priority: 'پایین' }
  },

  // Ticket Status values
  statuses: {
    NEW: 'جدید',
    IN_PROGRESS: 'در حال بررسی',
    ANSWERED: 'پاسخ داده شده',
    RESOLVED: 'حل شده',
    CLOSED: 'بسته شده'
  }
};

module.exports = config;
