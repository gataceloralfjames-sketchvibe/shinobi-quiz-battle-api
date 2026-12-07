'use strict';

const admin = {
  school_id: '2099-9900',
  full_name: 'Demo Administrator',
  email: 'demo.admin@example.test',
  role: 'ADMIN',
  password_hash: null,
};

/** @type {import('sequelize-cli').Seeder} */
module.exports = {
  async up(queryInterface) {
    if (process.env.NODE_ENV === 'production') return;
    await queryInterface.bulkInsert('users', [admin]);
  },

  async down(queryInterface) {
    if (process.env.NODE_ENV === 'production') return;
    await queryInterface.bulkDelete('users', { school_id: admin.school_id });
  },
};
