const axios = require('axios');
const captainModel = require('../models/captain.model');

module.exports.getAddressCoordinate = async (address) => {
    try {
        const apiKey = process.env.OPENCAGE_API_KEY;
        const url = `https://api.opencagedata.com/geocode/v1/json?q=${encodeURIComponent(address)}&key=${apiKey}`;
        const response = await axios.get(url);

        if (!response.data) {
            throw new Error('No response data from geocoding service');
        }

        if (response.data.status && response.data.status.code !== 200) {
            throw new Error(`Geocoding error: ${response.data.status.message || response.data.status.code}`);
        }

        if (response.data.results && response.data.results.length > 0) {
            const geometry = response.data.results[0].geometry;
            const lat = geometry.lat;
            const lng = geometry.lng;

            if (typeof lat !== 'number' || typeof lng !== 'number') {
                throw new Error(`Invalid coordinate types from geocoding service: lat=${lat} lng=${lng}`);
            }
            if (Math.abs(lat) > 90 || Math.abs(lng) > 180) {
                throw new Error(`Invalid coordinates from geocoding service: lat=${lat} lng=${lng}`);
            }

            return { lat, lng };
        }

        throw new Error('Unable to fetch coordinates');
    } catch (error) {
        console.error('getAddressCoordinate error', { address, message: error.message });
        throw error;
    }
}

const validateCoordinates = (coords, label) => {
    if (typeof coords.lat !== 'number' || typeof coords.lng !== 'number') {
        throw new Error(`${label} coordinates are invalid`);
    }
    if (Math.abs(coords.lat) > 90 || Math.abs(coords.lng) > 180) {
        throw new Error(`${label} coordinates are out of bounds, lat: ${coords.lat} lng: ${coords.lng}`);
    }
}

module.exports.getDistanceTime = async (origin, destination) => {
    if (!origin || !destination) {
        throw new Error('Origin and destination are required');
    }

    try {
        // First get coordinates for origin and destination
        const originCoords = await module.exports.getAddressCoordinate(origin);
        const destCoords = await module.exports.getAddressCoordinate(destination);

        validateCoordinates(originCoords, 'Origin');
        validateCoordinates(destCoords, 'Destination');

        // Use free OSRM API for distance and time
        const url = `http://router.project-osrm.org/route/v1/driving/${originCoords.lng},${originCoords.lat};${destCoords.lng},${destCoords.lat}?overview=false`;
        const response = await axios.get(url);

        if (response.data && response.data.code === 'Ok' && response.data.routes.length > 0) {
            const route = response.data.routes[0];
            return {
                distance: { 
                    text: (route.distance / 1000).toFixed(1) + ' km', 
                    value: route.distance // distance in meters
                },
                duration: { 
                    text: Math.round(route.duration / 60) + ' mins', 
                    value: route.duration // duration in seconds
                }
            };
        }

        const errorMessage = response.data && response.data.message
            ? response.data.message
            : `Unable to fetch distance and time (OSRM code: ${response.data?.code || 'unknown'})`;
        throw new Error(errorMessage);
    } catch (err) {
        console.error('getDistanceTime failed', { origin, destination, error: err.message });
        throw new Error(`Failed to fetch distance/time for route: ${err.message}`);
    }
}

module.exports.getAutoCompleteSuggestions = async (input) => {
    if (!input) {
        throw new Error('query is required');
    }

    try {
        const apiKey = process.env.OPENCAGE_API_KEY;
        const url = `https://api.opencagedata.com/geocode/v1/json?q=${encodeURIComponent(input)}&key=${apiKey}&limit=5`;
        const response = await axios.get(url);

        if (response.data && response.data.results) {
            return response.data.results.map(item => item.formatted).filter((value, index, self) => self.indexOf(value) === index);
        } else {
            throw new Error('Unable to fetch suggestions');
        }
    } catch (err) {
        console.error(err);
        throw err;
    }
}

const toRadians = (degrees) => degrees * (Math.PI / 180);

const haversineDistance = (lat1, lng1, lat2, lng2) => {
    const earthRadiusKm = 6371;
    const dLat = toRadians(lat2 - lat1);
    const dLng = toRadians(lng2 - lng1);

    const a = Math.sin(dLat / 2) ** 2
        + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2))
        * Math.sin(dLng / 2) ** 2;

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return earthRadiusKm * c;
}

module.exports.getCaptainsInTheRadius = async (lat, lng, radius) => {
    const captains = await captainModel.find({
        'location.ltd': { $exists: true },
        'location.lng': { $exists: true }
    });

    return captains.filter(captain => {
        const captainLat = captain.location.ltd;
        const captainLng = captain.location.lng;
        const distanceKm = haversineDistance(lat, lng, captainLat, captainLng);
        return distanceKm <= radius;
    });
}