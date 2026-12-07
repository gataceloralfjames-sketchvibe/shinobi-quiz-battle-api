'use strict';

const password = require('../../src/security/password');

const DEMO_PASSWORD = 'Ninja-Quiz-2026!';
const DEMO_SCHOOL_IDS = [
  '24179712',
  '24179333',
  '24179723',
  '24179795',
  '24179111',
  '24179221',
  '2099-9900',
];

/** @type {import('sequelize-cli').Seeder} */
module.exports = {
  async up(queryInterface) {
    const hash = await password.hash(DEMO_PASSWORD);
    await queryInterface.bulkUpdate('users', { password_hash: hash }, { password_hash: null });
  },

  async down(queryInterface) {
    await queryInterface.bulkUpdate(
      'users',
      { password_hash: null },
      { school_id: DEMO_SCHOOL_IDS },
    );
  },
};
