const request = require('supertest');
const { createApp } = require('../src/app');
const flightRepository = require('../src/repositories/flightRepository');
const { addDaysToDateString, getISTDateString } = require('../src/utils/time');

describe('Flight Instances & Route Dashboard API (Phase 3)', () => {
  const app = createApp();

  test('Distinct travel dates and connecting itineraries produce unique flight instances', async () => {
    const routeRes = await request(app)
      .post('/api/routes')
      .send({ originCode: 'HYD', destinationCode: 'PAT' });
    const routeId = routeRes.body.data.route._id;

    const d1 = addDaysToDateString(getISTDateString(), 5);
    const d2 = addDaysToDateString(getISTDateString(), 6);

    const f1 = await flightRepository.upsertFlightInstance(routeId, {
      flightNumber: '6E2134',
      travelDate: d1,
      departureTime: '08:15',
      arrivalTime: '10:25',
      departureTimestamp: new Date(`${d1}T08:15:00+05:30`),
      arrivalTimestamp: new Date(`${d1}T10:25:00+05:30`),
      originCode: 'HYD',
      destinationCode: 'PAT',
      stops: 0,
      durationMinutes: 130,
      segments: [
        {
          segmentOrder: 1,
          airlineCode: '6E',
          flightNumber: '6E2134',
          originCode: 'HYD',
          destinationCode: 'PAT',
          departureTime: '08:15',
          arrivalTime: '10:25',
          durationMinutes: 130,
        },
      ],
    });

    const f2 = await flightRepository.upsertFlightInstance(routeId, {
      flightNumber: '6E2134',
      travelDate: d2,
      departureTime: '08:15',
      arrivalTime: '10:25',
      departureTimestamp: new Date(`${d2}T08:15:00+05:30`),
      arrivalTimestamp: new Date(`${d2}T10:25:00+05:30`),
      originCode: 'HYD',
      destinationCode: 'PAT',
      stops: 0,
      durationMinutes: 130,
      segments: [
        {
          segmentOrder: 1,
          airlineCode: '6E',
          flightNumber: '6E2134',
          originCode: 'HYD',
          destinationCode: 'PAT',
          departureTime: '08:15',
          arrivalTime: '10:25',
          durationMinutes: 130,
        },
      ],
    });

    const fConnecting = await flightRepository.upsertFlightInstance(routeId, {
      flightNumber: '6E412/6E789',
      travelDate: d1,
      departureTime: '14:00',
      arrivalTime: '19:15',
      departureTimestamp: new Date(`${d1}T14:00:00+05:30`),
      arrivalTimestamp: new Date(`${d1}T19:15:00+05:30`),
      originCode: 'HYD',
      destinationCode: 'PAT',
      stops: 1,
      durationMinutes: 315,
      segments: [
        {
          segmentOrder: 1,
          airlineCode: '6E',
          flightNumber: '6E412',
          originCode: 'HYD',
          destinationCode: 'BLR',
          departureTime: '14:00',
          arrivalTime: '15:20',
          durationMinutes: 80,
        },
        {
          segmentOrder: 2,
          airlineCode: '6E',
          flightNumber: '6E789',
          originCode: 'BLR',
          destinationCode: 'PAT',
          departureTime: '16:40',
          arrivalTime: '19:15',
          durationMinutes: 155,
        },
      ],
    });

    expect(String(f1._id)).not.toBe(String(f2._id));
    expect(String(f1._id)).not.toBe(String(fConnecting._id));

    const listAll = await request(app).get(`/api/routes/${routeId}/flights`);
    expect(listAll.status).toBe(200);
    expect(listAll.body.data.flights).toHaveLength(3);
    expect(listAll.body.data.upcomingDates).toHaveLength(2);

    const nonstopOnly = await request(app).get(`/api/routes/${routeId}/flights?stops=nonstop`);
    expect(nonstopOnly.body.data.flights).toHaveLength(2);

    const byDate = await request(app).get(`/api/routes/${routeId}/flights?travelDate=${d1}`);
    expect(byDate.body.data.flights).toHaveLength(2);

    const detail = await request(app).get(`/api/flights/${fConnecting._id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.data.flight.segments).toHaveLength(2);
    expect(detail.body.data.route.originCode).toBe('HYD');
  });
});
