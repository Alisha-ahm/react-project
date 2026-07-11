const rideService = require('../services/ride.service');
const { validationResult } = require('express-validator');
const mapService = require('../services/maps.service');
const { sendMessageToSocketId, sendMessageToUserId, sendMessageToRoom } = require('../socket');
const rideModel = require('../models/ride.model');
const captainModel = require('../models/captain.model');


module.exports.createRide = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { userId, pickup, destination, vehicleType } = req.body;

  try {
    const ride = await rideService.createRide({ user: req.user._id, pickup, destination, vehicleType });

    const pickupCoordinates = await mapService.getAddressCoordinate(pickup);
    const captainsInRadius = await mapService.getCaptainsInTheRadius(pickupCoordinates.lat, pickupCoordinates.lng, 2);

    ride.otp = "";
    const rideWithUser = await rideModel.findOne({ _id: ride._id }).populate('user').select('+otp');

    console.log('Found captains in radius', captainsInRadius.map(c => ({ id: c._id, socketId: c.socketId, location: c.location })));

    let notified = 0;
    for (const captain of captainsInRadius) {
      if (captain.socketId) {
        sendMessageToSocketId(captain.socketId, {
          event: 'new-ride',
          data: rideWithUser
        });
        notified++;
      }

      sendMessageToUserId(captain._id.toString(), {
        event: 'new-ride',
        data: rideWithUser
      });
    }

    if (notified === 0) {
      console.log('No connected captains found in radius by socketId, broadcasting to all connected captains in the captains room.');
      sendMessageToRoom('captains', {
        event: 'new-ride',
        data: rideWithUser
      });
    }

    return res.status(201).json(ride);
  } catch (err) {
    console.log(err);
    return res.status(500).json({ message: err.message });
  }

};

module.exports.getFare = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { pickup, destination } = req.query;

  try {
    const fare = await rideService.getFare(pickup, destination);
    return res.status(200).json(fare);
  } catch (err) {
    console.error('GET /rides/get-fare error', { pickup, destination, error: err.message });
    return res.status(500).json({ message: err.message });
  }
}

module.exports.confirmRide = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { rideId } = req.body;

  try {
    const ride = await rideService.confirmRide({ rideId, captain: req.captain });

    sendMessageToSocketId(ride.user.socketId, {
      event: 'ride-confirmed',
      data: ride
    })

    return res.status(200).json(ride);
  } catch (err) {

    console.log(err);
    return res.status(500).json({ message: err.message });
  }
}

module.exports.startRide = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { rideId, otp } = req.query;

  try {
    const ride = await rideService.startRide({ rideId, otp, captain: req.captain });

    console.log(ride);

    sendMessageToSocketId(ride.user.socketId, {
      event: 'ride-started',
      data: ride
    })

    return res.status(200).json(ride);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
}

module.exports.endRide = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { rideId } = req.body;

  try {
    const ride = await rideService.endRide({ rideId, captain: req.captain });

    sendMessageToSocketId(ride.user.socketId, {
      event: 'ride-ended',
      data: ride
    })



    return res.status(200).json(ride);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
}