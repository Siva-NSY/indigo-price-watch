const crypto = require('crypto');
const FlightDataProvider = require('./FlightDataProvider');
const { addDaysToDateString, getISTDateString } = require('../../utils/time');

const HUB_AIRPORTS = ['DEL', 'BOM', 'BLR', 'HYD', 'CCU'];

function deterministicHash(input) {
  return crypto.createHash('sha256').update(input).digest();
}

function hashToInt(input, min, max) {
  const buf = deterministicHash(input);
  const num = buf.readUInt32BE(0);
  return min + (num % (max - min + 1));
}

function formatHHMM(totalMinutes) {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Development & Automated Test Simulator for IndiGo (6E).
 * Generates deterministic daily schedules and realistic fluctuating INR fares
 * without accessing or scraping any unauthorized consumer website.
 */
class MockFlightProvider extends FlightDataProvider {
  constructor({ maxBookableDays = 90, observationDateOverride = null } = {}) {
    super();
    this.maxBookableDays = maxBookableDays;
    this.observationDateOverride = observationDateOverride;
  }

  getProviderName() {
    return 'MockIndigoDevProvider';
  }

  getSourceType() {
    return 'MOCK_PROVIDER';
  }

  async getAvailableTravelDates(_origin, _destination, options = {}) {
    const startDate = options.fromDate || getISTDateString();
    const horizon = options.maxDays
      ? Math.min(options.maxDays, this.maxBookableDays)
      : this.maxBookableDays;

    const dates = [];
    // Start from tomorrow (+1) through horizon days out
    for (let i = 1; i <= horizon; i += 1) {
      dates.push(addDaysToDateString(startDate, i));
    }
    return dates;
  }

  _buildRouteScheduleTemplate(origin, destination) {
    const pairKey = `${origin}-${destination}`;
    const baseFlightNum = hashToInt(pairKey, 100, 899);
    const baseNonstopDuration = hashToInt(`${pairKey}:dur`, 75, 165);

    const morningDep = hashToInt(`${pairKey}:morn`, 360, 510); // 06:00 - 08:30
    const afternoonDep = hashToInt(`${pairKey}:aft`, 750, 930); // 12:30 - 15:30
    const eveningDep = hashToInt(`${pairKey}:eve`, 1050, 1230); // 17:30 - 20:30

    const hubCandidates = HUB_AIRPORTS.filter((h) => h !== origin && h !== destination);
    const hub = hubCandidates[hashToInt(`${pairKey}:hub`, 0, hubCandidates.length - 1)];

    const leg1Dur = Math.round(baseNonstopDuration * 0.65);
    const layover = 75;
    const leg2Dur = Math.round(baseNonstopDuration * 0.75);
    const connDep = hashToInt(`${pairKey}:conn`, 540, 720);

    return [
      {
        flightNumber: `6E${2000 + baseFlightNum}`,
        depMinutes: morningDep,
        durationMinutes: baseNonstopDuration,
        stops: 0,
        baseFare: hashToInt(`${pairKey}:f1`, 3800, 6200),
        fareType: 'Saver',
        segments: (travelDate) => {
          const depTime = formatHHMM(morningDep);
          const arrTime = formatHHMM(morningDep + baseNonstopDuration);
          return [
            {
              segmentOrder: 1,
              airlineCode: '6E',
              flightNumber: `6E${2000 + baseFlightNum}`,
              originCode: origin,
              destinationCode: destination,
              departureTime: depTime,
              arrivalTime: arrTime,
              durationMinutes: baseNonstopDuration,
              aircraft: 'A320neo',
              travelDate,
            },
          ];
        },
      },
      {
        flightNumber: `6E${5000 + baseFlightNum}`,
        depMinutes: afternoonDep,
        durationMinutes: baseNonstopDuration + 10,
        stops: 0,
        baseFare: hashToInt(`${pairKey}:f2`, 4100, 6700),
        fareType: 'Saver',
        segments: (travelDate) => {
          const depTime = formatHHMM(afternoonDep);
          const arrTime = formatHHMM(afternoonDep + baseNonstopDuration + 10);
          return [
            {
              segmentOrder: 1,
              airlineCode: '6E',
              flightNumber: `6E${5000 + baseFlightNum}`,
              originCode: origin,
              destinationCode: destination,
              departureTime: depTime,
              arrivalTime: arrTime,
              durationMinutes: baseNonstopDuration + 10,
              aircraft: 'A321neo',
              travelDate,
            },
          ];
        },
      },
      {
        flightNumber: `6E${6000 + baseFlightNum}`,
        depMinutes: eveningDep,
        durationMinutes: baseNonstopDuration + 5,
        stops: 0,
        baseFare: hashToInt(`${pairKey}:f3`, 4400, 7200),
        fareType: 'Saver',
        segments: (travelDate) => {
          const depTime = formatHHMM(eveningDep);
          const arrTime = formatHHMM(eveningDep + baseNonstopDuration + 5);
          return [
            {
              segmentOrder: 1,
              airlineCode: '6E',
              flightNumber: `6E${6000 + baseFlightNum}`,
              originCode: origin,
              destinationCode: destination,
              departureTime: depTime,
              arrivalTime: arrTime,
              durationMinutes: baseNonstopDuration + 5,
              aircraft: 'A320neo',
              travelDate,
            },
          ];
        },
      },
      {
        flightNumber: `6E${300 + (baseFlightNum % 600)}/6E${700 + (baseFlightNum % 250)}`,
        depMinutes: connDep,
        durationMinutes: leg1Dur + layover + leg2Dur,
        stops: 1,
        baseFare: hashToInt(`${pairKey}:f4`, 5200, 8900),
        fareType: 'Saver',
        segments: (travelDate) => {
          const l1Dep = formatHHMM(connDep);
          const l1Arr = formatHHMM(connDep + leg1Dur);
          const l2Dep = formatHHMM(connDep + leg1Dur + layover);
          const l2Arr = formatHHMM(connDep + leg1Dur + layover + leg2Dur);
          return [
            {
              segmentOrder: 1,
              airlineCode: '6E',
              flightNumber: `6E${300 + (baseFlightNum % 600)}`,
              originCode: origin,
              destinationCode: hub,
              departureTime: l1Dep,
              arrivalTime: l1Arr,
              durationMinutes: leg1Dur,
              aircraft: 'A320neo',
              travelDate,
            },
            {
              segmentOrder: 2,
              airlineCode: '6E',
              flightNumber: `6E${700 + (baseFlightNum % 250)}`,
              originCode: hub,
              destinationCode: destination,
              departureTime: l2Dep,
              arrivalTime: l2Arr,
              durationMinutes: leg2Dur,
              aircraft: 'A320neo',
              travelDate,
            },
          ];
        },
      },
    ];
  }

  _computeSimulatedFare(baseFare, flightNumber, travelDate, observationDate) {
    const obsMs = new Date(`${observationDate}T00:00:00Z`).getTime();
    const trvMs = new Date(`${travelDate}T00:00:00Z`).getTime();
    const daysOut = Math.max(0, Math.round((trvMs - obsMs) / 86400000));

    // Advance-purchase demand curve + weekend uplift + deterministic daily yield jitter
    let multiplier = 1.0;
    if (daysOut <= 3) multiplier += 0.35;
    else if (daysOut <= 7) multiplier += 0.2;
    else if (daysOut <= 14) multiplier += 0.08;
    else if (daysOut >= 45) multiplier -= 0.1;

    const travelDow = new Date(`${travelDate}T00:00:00Z`).getUTCDay();
    if (travelDow === 5 || travelDow === 0) multiplier += 0.12; // Fri/Sun peak

    const dailySwingPct = hashToInt(
      `${flightNumber}:${travelDate}:${observationDate}`,
      -9,
      11
    );
    const rawPrice = baseFare * multiplier * (1 + dailySwingPct / 100);
    return Math.round(rawPrice / 10) * 10;
  }

  async searchFlights(origin, destination, travelDate) {
    const orig = origin.toUpperCase();
    const dest = destination.toUpperCase();
    const observationDate = this.observationDateOverride || getISTDateString();

    const templates = this._buildRouteScheduleTemplate(orig, dest);

    return templates.map((tpl) => {
      const segments = tpl.segments(travelDate);
      const depTime = segments[0].departureTime;
      const arrTime = segments[segments.length - 1].arrivalTime;

      const departureTimestamp = new Date(`${travelDate}T${depTime}:00+05:30`);
      const arrivalTimestamp = new Date(departureTimestamp.getTime() + tpl.durationMinutes * 60000);

      const price = this._computeSimulatedFare(
        tpl.baseFare,
        tpl.flightNumber,
        travelDate,
        observationDate
      );

      return {
        airlineCode: '6E',
        airlineName: 'IndiGo',
        flightNumber: tpl.flightNumber,
        travelDate,
        originCode: orig,
        destinationCode: dest,
        departureTime: depTime,
        arrivalTime: arrTime,
        departureTimestamp,
        arrivalTimestamp,
        stops: tpl.stops,
        durationMinutes: tpl.durationMinutes,
        segments,
        currentAvailabilityStatus: 'available',
        sourceType: this.getSourceType(),
        quote: {
          price,
          currency: 'INR',
          fareType: tpl.fareType,
          passengerCount: 1,
          taxIncluded: true,
          availabilityStatus: 'available',
          source: this.getSourceType(),
        },
      };
    });
  }

  async getFlightDetails(flightIdentifier) {
    const list = await this.searchFlights(
      flightIdentifier.originCode,
      flightIdentifier.destinationCode,
      flightIdentifier.travelDate
    );
    return list.find((f) => f.flightNumber === flightIdentifier.flightNumber) || null;
  }

  async getFlightPrices(flightIdentifier) {
    const details = await this.getFlightDetails(flightIdentifier);
    return details ? details.quote : null;
  }
}

module.exports = MockFlightProvider;
