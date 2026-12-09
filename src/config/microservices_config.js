require("dotenv").config();

const { flightService, bookingService, FLIGHT_SERVICE_HOSTPORT, BOOKING_SERVICE_HOSTPORT } = process.env;

module.exports = {
  flight_service: flightService || (FLIGHT_SERVICE_HOSTPORT && "http://" + FLIGHT_SERVICE_HOSTPORT),
  booking_service: bookingService || (BOOKING_SERVICE_HOSTPORT && "http://" + BOOKING_SERVICE_HOSTPORT),
};
