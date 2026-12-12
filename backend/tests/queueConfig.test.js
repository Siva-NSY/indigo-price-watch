const mockAdd = jest.fn().mockResolvedValue({ id: 'mocked-job-id' });
const mockClose = jest.fn().mockResolvedValue();

jest.mock('bullmq', () => ({
  Queue: jest.fn().mockImplementation((name) => ({
    name,
    add: mockAdd,
    close: mockClose,
    on: jest.fn(),
  })),
}));

const request = require('supertest');
const { createApp } = require('../src/app');
const { DEFAULT_JOB_OPTIONS, QUEUE_NAMES, enqueuePriceCollection } = require('../src/queues');

describe('BullMQ Queue Retry, Backoff & Schedule Configuration (Phase 8)', () => {
  beforeEach(() => {
    mockAdd.mockClear();
  });

  test('Queues configure exponential backoff retries and bounded retention', () => {
    expect(QUEUE_NAMES.ROUTE_DISCOVERY).toBe('route-discovery');
    expect(QUEUE_NAMES.PRICE_COLLECTION).toBe('price-collection');
    expect(QUEUE_NAMES.ANALYTICS_UPDATE).toBe('analytics-update');

    expect(DEFAULT_JOB_OPTIONS.attempts).toBe(5);
    expect(DEFAULT_JOB_OPTIONS.backoff).toEqual({
      type: 'exponential',
      delay: 5000,
    });
  });

  test('BullMQ queue enqueue passes deterministic jobId and backoff options to Queue.add', async () => {
    const app = createApp();
    const routeRes = await request(app)
      .post('/api/routes')
      .send({ originCode: 'HYD', destinationCode: 'BLR' });
    const routeId = routeRes.body.data.route._id;

    await enqueuePriceCollection(routeId, { reason: 'unit-test' });

    expect(mockAdd).toHaveBeenCalledWith(
      'collect-route-prices',
      expect.objectContaining({ routeId: String(routeId), reason: 'unit-test' }),
      expect.objectContaining({
        attempts: 5,
        backoff: { type: 'exponential', delay: 5000 },
        jobId: expect.stringMatching(new RegExp(`^collect-${routeId}-\\d{4}-\\d{2}-\\d{2}$`)),
      })
    );
  });
});
