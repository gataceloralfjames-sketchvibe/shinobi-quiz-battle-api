jest.mock('../../src/repositories/health.repository');

const healthRepository = require('../../src/repositories/health.repository');
const healthService = require('../../src/services/health.service');

test('reports the database as up when ping succeeds', async () => {
  healthRepository.ping.mockResolvedValue();
  await expect(healthService.checkDatabase()).resolves.toBe('up');
});

test('reports the database as down when ping fails', async () => {
  healthRepository.ping.mockRejectedValue(new Error('database unavailable'));
  await expect(healthService.checkDatabase()).resolves.toBe('down');
});
