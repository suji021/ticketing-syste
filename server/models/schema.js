const db = require('../config/db');

async function initializeSchema() {
  // 1. users table
  const hasUsers = await db.schema.hasTable('users');
  if (!hasUsers) {
    await db.schema.createTable('users', (table) => {
      table.increments('id').primary();
      table.string('user_code', 50).notNullable().unique();
      table.string('name', 100).notNullable();
      table.string('role', 20).notNullable();
      table.text('password_hash').notNullable();
      table.timestamp('created_at').defaultTo(db.fn.now());
    });
    console.log('[DB Schema] Created table: users');
  }

  // 2. tickets table
  const hasTickets = await db.schema.hasTable('tickets');
  if (!hasTickets) {
    await db.schema.createTable('tickets', (table) => {
      table.increments('id').primary();
      table.string('tracking_code', 50).notNullable().unique();
      table.string('title', 255).notNullable();
      table.text('description').notNullable();
      table.string('category', 100).notNullable();
      table.string('priority', 50).notNullable();
      table.string('status', 50).notNullable().defaultTo('جدید');
      table.string('attachment_url', 500).nullable();
      table.integer('student_id').unsigned().notNullable().references('id').inTable('users');
      table.integer('assigned_specialist_id').unsigned().nullable().references('id').inTable('users');
      table.timestamp('created_at').defaultTo(db.fn.now());
      table.timestamp('updated_at').defaultTo(db.fn.now());
    });
    console.log('[DB Schema] Created table: tickets');
  } else {
    const hasAttachmentUrl = await db.schema.hasColumn('tickets', 'attachment_url');
    if (!hasAttachmentUrl) {
      await db.schema.table('tickets', (table) => {
        table.string('attachment_url', 500).nullable();
      });
      console.log('[DB Schema] Added column attachment_url to tickets');
    }
  }

  // 3. messages table
  const hasMessages = await db.schema.hasTable('messages');
  if (!hasMessages) {
    await db.schema.createTable('messages', (table) => {
      table.increments('id').primary();
      table.integer('ticket_id').unsigned().notNullable().references('id').inTable('tickets').onDelete('CASCADE');
      table.integer('sender_id').unsigned().notNullable().references('id').inTable('users');
      table.text('content').notNullable();
      table.string('attachment_url', 500).nullable();
      table.timestamp('created_at').defaultTo(db.fn.now());
    });
    console.log('[DB Schema] Created table: messages');
  }

  // 4. notifications table
  const hasNotifications = await db.schema.hasTable('notifications');
  if (!hasNotifications) {
    await db.schema.createTable('notifications', (table) => {
      table.increments('id').primary();
      table.integer('user_id').unsigned().notNullable().references('id').inTable('users');
      table.integer('ticket_id').unsigned().nullable().references('id').inTable('tickets');
      table.string('title', 255).notNullable();
      table.text('message').notNullable();
      table.boolean('is_read').defaultTo(false);
      table.timestamp('created_at').defaultTo(db.fn.now());
    });
    console.log('[DB Schema] Created table: notifications');
  }
}

module.exports = { initializeSchema };
