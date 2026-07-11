import React, { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'

// Fix broken default marker icons in React + Leaflet
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
})

// Helper component to move map camera when position changes
const RecenterMap = ({ position }) => {
    const map = useMap()
    useEffect(() => {
        if (position) {
            map.setView(position, map.getZoom())
        }
    }, [position, map])
    return null
}

const LiveMap = ({ height = '100%' }) => {
    // Default center: Karachi, Pakistan
    const [position, setPosition] = useState([24.8607, 67.0011])
    const [locationReady, setLocationReady] = useState(false)

    useEffect(() => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    setPosition([pos.coords.latitude, pos.coords.longitude])
                    setLocationReady(true)
                },
                () => {
                    // Fallback to Karachi if user denies location
                    setLocationReady(true)
                }
            )
        } else {
            setLocationReady(true)
        }
    }, [])

    if (!locationReady) {
        return (
            <div style={{ height, width: '100%' }}
                className="flex items-center justify-center bg-gray-100">
                <p className="text-gray-500 text-sm">Loading map...</p>
            </div>
        )
    }

    return (
        <MapContainer
            center={position}
            zoom={15}
            style={{ height, width: '100%' }}
            zoomControl={true}
            scrollWheelZoom={true}
        >
            <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <RecenterMap position={position} />
            <Marker position={position}>
                <Popup>You are here</Popup>
            </Marker>
        </MapContainer>
    )
}

export default LiveMap
