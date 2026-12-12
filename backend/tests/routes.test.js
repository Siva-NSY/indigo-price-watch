const request = require('supertest');
const { createApp } = require('../src/app');
const Route = require('../src/models/Route');

describe('Route API & Validation (Phase 2)', () => {
  const app = createApp();

  test('GET /api/health returns healthy status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.database).toBe('connected');
    expect(res.body.data.providerMode).toBe('MOCK_PROVIDER');
  });

  test('POST /api/routes creates a new route and prevents duplicates', async () => {
    const res1 = await request(app)
      .post('/api/routes')
      .send({ originCode: 'hyd', destinationCode: 'pat' });

    expect(res1.status).toBe(201);
    expect(res1.body.data.alreadyExists).toBe(false);
    expect(res1.body.data.route.originCode).toBe('HYD');
    expect(res1.body.data.route.destinationCode).toBe('PAT');

    // Submitting the same route again returns 200 with alreadyExists: true
    const res2 = await request(app)
      .post('/api/routes')
      .send({ originCode: 'HYD', destinationCode: 'PAT' });

    expect(res2.status).toBe(200);
    expect(res2.body.data.alreadyExists).toBe(true);
    expect(res2.body.data.route._id).toBe(res1.body.data.route._id);

    const count = await Route.countDocuments();
    expect(count).toBe(1);
  });

  test('POST /api/routes handles concurrent duplicate submissions safely', async () => {
    const requests = Array.from({ length: 8 }, () =>
      request(app).post('/api/routes').send({ originCode: 'DEL', destinationCode: 'BOM' })
    );

    const responses = await Promise.all(requests);
    const statuses = responses.map((r) => r.status);
    expect(statuses.every((s) => s === 200 || s === 201)).toBe(true);

    const uniqueIds = new Set(responses.map((r) => r.body.data.route._id));
    expect(uniqueIds.size).toBe(1);

    const count = await Route.countDocuments({ originCode: 'DEL', destinationCode: 'BOM' });
    expect(count).toBe(1);
  });

  test('POST /api/routes rejects identical origin and destination', async () => {
    const res = await request(app)
      .post('/api/routes')
      .send({ originCode: 'HYD', destinationCode: 'HYD' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/routes rejects invalid airport codes', async () => {
    const res = await request(app)
      .post('/api/routes')
      .send({ originCode: 'ZZZ', destinationCode: 'HYD' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('GET /api/routes/search supports city, IATA, and "A to B" queries without creating routes', async () => {
    await request(app).post('/api/routes').send({ originCode: 'HYD', destinationCode: 'PAT' });
    await request(app).post('/api/routes').send({ originCode: 'BLR', destinationCode: 'DEL' });

    const byCity = await request(app).get('/api/routes/search?q=Hyderabad');
    expect(byCity.status).toBe(200);
    expect(byCity.body.data.routes).toHaveLength(1);
    expect(byCity.body.data.routes[0].destinationCode).toBe('PAT');

    const byPair = await request(app).get('/api/routes/search?q=Hyderabad%20to%20Patna');
    expect(byPair.status).toBe(200);
    expect(byPair.body.data.routes).toHaveLength(1);

    const noMatch = await request(app).get('/api/routes/search?q=Mumbai%20to%20Goa');
    expect(noMatch.status).toBe(200);
    expect(noMatch.body.data.routes).toHaveLength(0);
    expect(await Route.countDocuments()).toBe(2);
  });
});
