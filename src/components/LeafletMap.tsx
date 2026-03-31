import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Navigation, Gift, Clock, User, Phone, Filter, Crosshair } from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { geocodeAddressSync, formatDistance, calculateDistance, openGoogleMapsNavigation } from '../utils/geocoding';

// Leaflet types and functions
declare global {
  interface Window {
    L: any;
  }
}

interface Donation {
  id: string;
  donorId: string;
  donorName: string;
  title: string;
  description: string;
  category: string;
  quantity: string;
  expiryTime: string;
  location: string;
  contact: string;
  status: 'available' | 'claimed' | 'pending';
  createdAt: string;
  coordinates?: { lat: number; lng: number };
}

interface LeafletMapProps {
  donations: Donation[];
  userLocation?: { lat: number; lng: number };
  onMarkerClick?: (donation: Donation) => void;
  className?: string;
  height?: string;
}

export default function LeafletMap({ 
  donations, 
  userLocation, 
  onMarkerClick,
  className = "w-full",
  height = "400px"
}: LeafletMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const markerClusterGroupRef = useRef<any>(null);
  const userMarkerRef = useRef<any>(null);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [isClusterLoaded, setIsClusterLoaded] = useState(false);
  const [geocodedLocations, setGeocodedLocations] = useState<Map<string, { lat: number; lng: number }>>(new Map());
  const [filterStatus, setFilterStatus] = useState<'all' | 'available' | 'claimed' | 'expired'>('all');

  // Load Leaflet CSS, JS, and MarkerCluster
  useEffect(() => {
    const loadLeaflet = async () => {
      // Load Leaflet CSS
      if (!document.querySelector('link[href*="leaflet.css"]')) {
        const cssLink = document.createElement('link');
        cssLink.rel = 'stylesheet';
        cssLink.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        cssLink.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
        cssLink.crossOrigin = '';
        document.head.appendChild(cssLink);
      }

      // Load MarkerCluster CSS
      if (!document.querySelector('link[href*="MarkerCluster"]')) {
        const clusterCssLink = document.createElement('link');
        clusterCssLink.rel = 'stylesheet';
        clusterCssLink.href = 'https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.css';
        document.head.appendChild(clusterCssLink);

        const clusterDefaultCssLink = document.createElement('link');
        clusterDefaultCssLink.rel = 'stylesheet';
        clusterDefaultCssLink.href = 'https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.Default.css';
        document.head.appendChild(clusterDefaultCssLink);
      }

      // Load Leaflet JS
      if (!window.L) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
          script.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
          script.crossOrigin = '';
          script.onload = () => resolve(window.L);
          script.onerror = reject;
          document.head.appendChild(script);
        });
      }

      // Load MarkerCluster JS
      if (!window.L.markerClusterGroup) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://unpkg.com/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js';
          script.onload = () => {
            setIsClusterLoaded(true);
            resolve(true);
          };
          script.onerror = reject;
          document.head.appendChild(script);
        });
      } else {
        setIsClusterLoaded(true);
      }

      return window.L;
    };

    loadLeaflet().then(() => {
      setIsMapLoaded(true);
    }).catch(error => {
      console.error('Failed to load Leaflet:', error);
    });
  }, []);

  // Initialize map
  useEffect(() => {
    if (!isMapLoaded || !mapRef.current || mapInstanceRef.current) return;

    const L = window.L;
    
    // Default center (India) with zoom level 5
    const defaultCenter: [number, number] = [20.5937, 78.9629]; // India
    const defaultZoom = 5;

    // Initialize map
    const map = L.map(mapRef.current, {
      zoomControl: false, // We'll add custom controls
      scrollWheelZoom: true,
      dragging: true,
      tap: true,
      touchZoom: true,
      doubleClickZoom: true,
      boxZoom: true,
      keyboard: true,
      zoomAnimation: true,
      zoomAnimationThreshold: 4,
      fadeAnimation: true,
      markerZoomAnimation: true
    }).setView(defaultCenter, defaultZoom);

    // Add zoom control to top-left
    L.control.zoom({
      position: 'topleft'
    }).addTo(map);

    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19
    }).addTo(map);

    mapInstanceRef.current = map;

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [isMapLoaded]);

  // Pre-geocode donation locations
  useEffect(() => {
    const geocodeLocations = async () => {
      const newGeocodedLocations = new Map(geocodedLocations);
      
      for (const donation of donations) {
        if (!donation.coordinates && !newGeocodedLocations.has(donation.location)) {
          const result = await geocodeAddressSync(donation.location);
          if (result) {
            newGeocodedLocations.set(donation.location, { lat: result.lat, lng: result.lng });
          }
          // Add small delay to avoid hitting API rate limits
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }
      
      setGeocodedLocations(newGeocodedLocations);
    };
    
    if (donations.length > 0) {
      geocodeLocations();
    }
  }, [donations]);

  // Helper function to create custom SVG marker
  const createCustomMarker = (status: string, diffHours: number) => {
    const L = window.L;
    
    // Determine color based on status and expiry
    let markerColor = '#10b981'; // green - available
    let statusIcon = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="white" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm0 18c-4.418 0-8-3.582-8-8s3.582-8 8-8 8 3.582 8 8-3.582 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z"/>
      </svg>
    `;

    if (status === 'claimed') {
      markerColor = '#3b82f6'; // blue - claimed
      statusIcon = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="white" xmlns="http://www.w3.org/2000/svg">
          <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/>
        </svg>
      `;
    } else if (diffHours < 0) {
      markerColor = '#ef4444'; // red - expired
      statusIcon = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="white" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 2C6.47 2 2 6.47 2 12s4.47 10 10 10 10-4.47 10-10S17.53 2 12 2zm5 13.59L15.59 17 12 13.41 8.41 17 7 15.59 10.59 12 7 8.41 8.41 7 12 10.59 15.59 7 17 8.41 13.41 12 17 15.59z"/>
        </svg>
      `;
    } else if (status === 'pending') {
      markerColor = '#eab308'; // yellow - pending
      statusIcon = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="white" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.5-13H11v6l5.2 3.2.8-1.3-4.5-2.7V7z"/>
        </svg>
      `;
    } else if (diffHours < 6) {
      markerColor = '#ef4444'; // red - urgent
    } else if (diffHours < 24) {
      markerColor = '#f59e0b'; // orange - soon
    }

    const markerIcon = L.divIcon({
      className: 'custom-donation-marker',
      html: `
        <div style="
          width: 36px; 
          height: 36px; 
          background: ${markerColor}; 
          border: 3px solid white; 
          border-radius: 50%; 
          box-shadow: 0 3px 8px rgba(0,0,0,0.3);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.3s ease;
        " 
        onmouseover="this.style.transform='scale(1.2)'; this.style.boxShadow='0 4px 12px rgba(0,0,0,0.4)';"
        onmouseout="this.style.transform='scale(1)'; this.style.boxShadow='0 3px 8px rgba(0,0,0,0.3)';"
        >
          ${statusIcon}
        </div>
      `,
      iconSize: [36, 36],
      iconAnchor: [18, 18],
      popupAnchor: [0, -18]
    });

    return markerIcon;
  };

  // Helper function to check if donation matches filter
  const matchesFilter = (donation: Donation) => {
    if (filterStatus === 'all') return true;
    
    const now = new Date();
    const expiry = new Date(donation.expiryTime);
    const isExpired = expiry < now;
    
    if (filterStatus === 'expired') return isExpired;
    if (filterStatus === 'available') return donation.status === 'available' && !isExpired;
    if (filterStatus === 'claimed') return donation.status === 'claimed';
    
    return true;
  };

  // Add donation markers with clustering
  useEffect(() => {
    if (!mapInstanceRef.current || !isMapLoaded || !isClusterLoaded) return;

    const L = window.L;
    const map = mapInstanceRef.current;

    // Clear existing marker cluster group
    if (markerClusterGroupRef.current) {
      map.removeLayer(markerClusterGroupRef.current);
    }

    // Create new marker cluster group with custom options
    const markerClusterGroup = L.markerClusterGroup({
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      zoomToBoundsOnClick: true,
      maxClusterRadius: 80,
      iconCreateFunction: function(cluster: any) {
        const count = cluster.getChildCount();
        let size = 'small';
        if (count > 10) size = 'large';
        else if (count > 5) size = 'medium';
        
        const sizeMap = {
          small: { width: 40, fontSize: 12 },
          medium: { width: 50, fontSize: 14 },
          large: { width: 60, fontSize: 16 }
        };
        
        return L.divIcon({
          html: `
            <div style="
              width: ${sizeMap[size as keyof typeof sizeMap].width}px;
              height: ${sizeMap[size as keyof typeof sizeMap].width}px;
              background: linear-gradient(135deg, #10b981 0%, #059669 100%);
              border: 4px solid white;
              border-radius: 50%;
              box-shadow: 0 4px 12px rgba(0,0,0,0.3);
              display: flex;
              align-items: center;
              justify-content: center;
              color: white;
              font-weight: bold;
              font-size: ${sizeMap[size as keyof typeof sizeMap].fontSize}px;
              transition: all 0.3s ease;
            "
            onmouseover="this.style.transform='scale(1.1)'"
            onmouseout="this.style.transform='scale(1)'"
            >
              ${count}
            </div>
          `,
          className: 'marker-cluster-custom',
          iconSize: [sizeMap[size as keyof typeof sizeMap].width, sizeMap[size as keyof typeof sizeMap].width]
        });
      }
    });

    // Filter donations based on selected filter
    const filteredDonations = donations.filter(matchesFilter);

    // Add donation markers
    filteredDonations.forEach(donation => {
      // Get coordinates - use donation coordinates, geocoded cache, or generate on the fly
      let coordinates = donation.coordinates || geocodedLocations.get(donation.location);
      
      // If no coordinates available, use sync geocoding
      if (!coordinates) {
        const result = geocodeAddressSync(donation.location);
        coordinates = { lat: result.lat, lng: result.lng };
      }
      
      // Skip if coordinates are still undefined (shouldn't happen with fallback)
      if (!coordinates || !coordinates.lat || !coordinates.lng) {
        console.warn(`Invalid coordinates for donation: ${donation.location}`);
        return;
      }
      
      // Calculate urgency for marker color
      const now = new Date();
      const expiry = new Date(donation.expiryTime);
      const diffHours = Math.floor((expiry.getTime() - now.getTime()) / (1000 * 60 * 60));

      // Create custom marker icon
      const markerIcon = createCustomMarker(donation.status, diffHours);

      // Format expiry time
      const formatExpiry = () => {
        if (diffHours < 0) return '<span style="color: #ef4444; font-weight: 600;">Expired</span>';
        if (diffHours < 6) return `<span style="color: #ef4444; font-weight: 600;">${diffHours}h left ⚡</span>`;
        if (diffHours < 24) return `<span style="color: #f59e0b; font-weight: 600;">${diffHours}h left</span>`;
        const diffDays = Math.floor(diffHours / 24);
        return `<span style="color: #10b981; font-weight: 600;">${diffDays}d left</span>`;
      };

      // Get status badge color
      const getStatusBadgeColor = () => {
        if (donation.status === 'claimed') return { bg: '#dbeafe', color: '#1e40af' };
        if (donation.status === 'pending') return { bg: '#fef3c7', color: '#92400e' };
        if (diffHours < 0) return { bg: '#fee2e2', color: '#991b1b' };
        return { bg: '#d1fae5', color: '#065f46' };
      };

      const statusColors = getStatusBadgeColor();

      // Create styled popup content
      const popupContent = `
        <div class="custom-popup-content" style="
          min-width: 280px; 
          font-family: system-ui, -apple-system, sans-serif;
          padding: 4px;
        ">
          <div style="margin-bottom: 16px;">
            <h3 style="
              margin: 0 0 8px 0; 
              font-size: 18px; 
              font-weight: 700; 
              color: #111827;
              line-height: 1.3;
            ">
              ${donation.title}
            </h3>
            <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
              <span style="
                background: #f3f4f6; 
                color: #374151; 
                padding: 4px 10px; 
                border-radius: 9999px; 
                font-size: 11px; 
                font-weight: 600;
                text-transform: uppercase;
                letter-spacing: 0.5px;
              ">
                ${donation.category}
              </span>
              <span style="
                background: ${statusColors.bg}; 
                color: ${statusColors.color}; 
                padding: 4px 10px; 
                border-radius: 9999px; 
                font-size: 11px; 
                font-weight: 600;
                text-transform: uppercase;
                letter-spacing: 0.5px;
              ">
                ${donation.status}
              </span>
            </div>
          </div>
          
          <div style="
            margin-bottom: 16px; 
            color: #6b7280; 
            font-size: 14px;
            line-height: 1.5;
          ">
            ${donation.description}
          </div>
          
          <div style="
            background: #f9fafb;
            border-radius: 8px;
            padding: 12px;
            margin-bottom: 16px;
          ">
            <div style="
              display: flex; 
              align-items: flex-start; 
              gap: 8px; 
              color: #374151; 
              font-size: 13px; 
              margin-bottom: 8px;
            ">
              <span style="font-size: 16px;">📍</span>
              <span style="flex: 1; line-height: 1.4;">${donation.location}</span>
            </div>
            <div style="
              display: flex; 
              align-items: center; 
              gap: 8px; 
              color: #374151; 
              font-size: 13px; 
              margin-bottom: 8px;
            ">
              <span style="font-size: 16px;">🍽️</span>
              <span>${donation.quantity}</span>
            </div>
            <div style="
              display: flex; 
              align-items: center; 
              gap: 8px; 
              color: #374151; 
              font-size: 13px; 
              margin-bottom: 8px;
            ">
              <span style="font-size: 16px;">⏰</span>
              <span>${formatExpiry()}</span>
            </div>
            <div style="
              display: flex; 
              align-items: center; 
              gap: 8px; 
              color: #374151; 
              font-size: 13px;
            ">
              <span style="font-size: 16px;">👤</span>
              <span>${donation.donorName}</span>
            </div>
          </div>
          
          <div style="display: flex; gap: 8px;">
            <button 
              onclick="window.dispatchEvent(new CustomEvent('donationMarkerClick', { detail: '${donation.id}' }))"
              style="
                flex: 1;
                background: linear-gradient(135deg, #10b981 0%, #059669 100%);
                color: white; 
                border: none; 
                padding: 10px 16px; 
                border-radius: 8px; 
                font-size: 13px; 
                font-weight: 600;
                cursor: pointer;
                transition: all 0.2s;
                box-shadow: 0 2px 4px rgba(16, 185, 129, 0.3);
              "
              onmouseover="this.style.transform='translateY(-1px)'; this.style.boxShadow='0 4px 8px rgba(16, 185, 129, 0.4)';"
              onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 2px 4px rgba(16, 185, 129, 0.3)';"
            >
              View Details
            </button>
            <button 
              onclick="window.open('https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(donation.location)}', '_blank')"
              style="
                background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
                color: white; 
                border: none; 
                padding: 10px 12px; 
                border-radius: 8px; 
                font-size: 13px; 
                font-weight: 600;
                cursor: pointer;
                transition: all 0.2s;
                box-shadow: 0 2px 4px rgba(59, 130, 246, 0.3);
              "
              onmouseover="this.style.transform='translateY(-1px)'; this.style.boxShadow='0 4px 8px rgba(59, 130, 246, 0.4)';"
              onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 2px 4px rgba(59, 130, 246, 0.3)';"
            >
              🗺️
            </button>
          </div>
        </div>
      `;

      // Create marker
      const marker = L.marker([coordinates.lat, coordinates.lng], { icon: markerIcon })
        .bindPopup(popupContent, {
          maxWidth: 320,
          className: 'custom-donation-popup'
        });

      // Add marker to cluster group
      markerClusterGroup.addLayer(marker);
      markersRef.current.push(marker);
    });

    // Add cluster group to map
    map.addLayer(markerClusterGroup);
    markerClusterGroupRef.current = markerClusterGroup;

    // Listen for custom marker click events
    const handleMarkerClick = (event: any) => {
      const donationId = event.detail;
      const donation = donations.find(d => d.id === donationId);
      if (donation && onMarkerClick) {
        onMarkerClick(donation);
      }
    };

    window.addEventListener('donationMarkerClick', handleMarkerClick);

    return () => {
      window.removeEventListener('donationMarkerClick', handleMarkerClick);
    };
  }, [donations, geocodedLocations, isMapLoaded, isClusterLoaded, onMarkerClick, filterStatus]);

  // Add user location marker (separate from clustering)
  useEffect(() => {
    if (!mapInstanceRef.current || !userLocation || !isMapLoaded) return;

    const L = window.L;
    const map = mapInstanceRef.current;

    // Remove previous user marker if exists
    if (userMarkerRef.current) {
      map.removeLayer(userMarkerRef.current);
    }

    // Create custom user location icon with blue color
    const userIcon = L.divIcon({
      className: 'user-location-marker',
      html: `
        <div style="
          width: 24px; 
          height: 24px; 
          background: #3b82f6; 
          border: 4px solid white; 
          border-radius: 50%; 
          box-shadow: 0 3px 8px rgba(59, 130, 246, 0.5);
          position: relative;
          animation: pulse 2s infinite;
        ">
          <div style="
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 10px;
            height: 10px;
            background: white;
            border-radius: 50%;
          "></div>
        </div>
      `,
      iconSize: [24, 24],
      iconAnchor: [12, 12]
    });

    // Add user marker
    const userMarker = L.marker([userLocation.lat, userLocation.lng], { icon: userIcon })
      .addTo(map)
      .bindPopup(`
        <div style="text-align: center; padding: 4px; font-family: system-ui;">
          <div style="font-weight: 700; color: #3b82f6; margin-bottom: 4px;">📍 You are here</div>
          <div style="font-size: 11px; color: #6b7280;">Your current location</div>
        </div>
      `);

    // Center map on user location with smooth animation
    map.flyTo([userLocation.lat, userLocation.lng], 13, {
      duration: 1.5,
      easeLinearity: 0.25
    });

    userMarkerRef.current = userMarker;

    return () => {
      if (userMarkerRef.current) {
        map.removeLayer(userMarkerRef.current);
        userMarkerRef.current = null;
      }
    };
  }, [userLocation, isMapLoaded]);

  // Use My Location button handler
  const useMyLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        
        if (mapInstanceRef.current) {
          const L = window.L;
          const map = mapInstanceRef.current;

          // Remove previous user marker if exists
          if (userMarkerRef.current) {
            map.removeLayer(userMarkerRef.current);
          }

          // Create blue user marker
          const userIcon = L.divIcon({
            className: 'user-location-marker',
            html: `
              <div style="
                width: 24px; 
                height: 24px; 
                background: #3b82f6; 
                border: 4px solid white; 
                border-radius: 50%; 
                box-shadow: 0 3px 8px rgba(59, 130, 246, 0.5);
                position: relative;
              ">
                <div style="
                  position: absolute;
                  top: 50%;
                  left: 50%;
                  transform: translate(-50%, -50%);
                  width: 10px;
                  height: 10px;
                  background: white;
                  border-radius: 50%;
                "></div>
              </div>
            `,
            iconSize: [24, 24],
            iconAnchor: [12, 12]
          });

          // Add user marker
          const userMarker = L.marker([latitude, longitude], { icon: userIcon })
            .addTo(map)
            .bindPopup(`
              <div style="text-align: center; padding: 4px; font-family: system-ui;">
                <div style="font-weight: 700; color: #3b82f6; margin-bottom: 4px;">📍 You are here</div>
                <div style="font-size: 11px; color: #6b7280;">Your current location</div>
              </div>
            `)
            .openPopup();

          userMarkerRef.current = userMarker;

          // Fly to user location with smooth animation
          map.flyTo([latitude, longitude], 14, {
            duration: 1.5,
            easeLinearity: 0.25
          });
        }
      },
      (error) => {
        // Only show alert for critical errors, not permission denial
        if (error.code !== error.PERMISSION_DENIED) {
          let errorMessage = 'Unable to retrieve your location';
          switch(error.code) {
            case error.POSITION_UNAVAILABLE:
              errorMessage = 'Location information unavailable';
              break;
            case error.TIMEOUT:
              errorMessage = 'Location request timed out';
              break;
          }
          alert(errorMessage);
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000
      }
    );
  };

  if (!isMapLoaded || !isClusterLoaded) {
    return (
      <div 
        className={`${className} bg-gradient-to-br from-green-50 to-blue-50 rounded-lg flex items-center justify-center`}
        style={{ height }}
      >
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto mb-2"></div>
          <p className="text-gray-600 text-sm">Loading interactive map...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`${className} space-y-3`}>
      {/* Filter Dropdown */}
      <div className="flex items-center gap-2 bg-white rounded-lg shadow-sm p-3 border border-gray-200">
        <Filter className="w-4 h-4 text-gray-600" />
        <label className="text-sm font-medium text-gray-700">Filter:</label>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as any)}
          className="flex-1 text-sm border border-gray-300 rounded-md px-3 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent cursor-pointer"
        >
          <option value="all">Show All Donations</option>
          <option value="available">Available Only</option>
          <option value="claimed">Claimed Only</option>
          <option value="expired">Expired Only</option>
        </select>
        <Badge variant="secondary" className="text-xs">
          {donations.filter(matchesFilter).length} items
        </Badge>
      </div>

      {/* Map Container */}
      <div className="relative" style={{ height }}>
        <div ref={mapRef} className="w-full h-full rounded-lg overflow-hidden shadow-md" />
        
        {/* Use My Location Button - Top Right */}
        <div className="absolute top-4 right-4 z-[1000]">
          <Button
            onClick={useMyLocation}
            size="sm"
            className="bg-white text-gray-700 shadow-lg hover:bg-gray-50 hover:shadow-xl transition-all duration-200 border border-gray-200"
            title="Use My Location"
          >
            <Crosshair className="w-4 h-4 mr-1.5" />
            <span className="text-xs font-medium">My Location</span>
          </Button>
        </div>

        {/* Map Legend - Bottom Left */}
        <div className="absolute bottom-4 left-4 z-[1000] bg-white rounded-lg shadow-lg p-3 text-xs border border-gray-200">
          <div className="font-semibold text-gray-800 mb-2 text-sm">Legend</div>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-green-500 rounded-full border-2 border-white shadow-sm"></div>
              <span className="text-gray-600">Available</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-blue-500 rounded-full border-2 border-white shadow-sm"></div>
              <span className="text-gray-600">Claimed</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-yellow-500 rounded-full border-2 border-white shadow-sm"></div>
              <span className="text-gray-600">Pending</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-red-500 rounded-full border-2 border-white shadow-sm"></div>
              <span className="text-gray-600">Expired</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-blue-500 rounded-full border-2 border-white shadow-sm"></div>
              <span className="text-gray-600">Your location</span>
            </div>
          </div>
        </div>

        {/* Custom CSS for animations and styling */}
        <style>{`
          @keyframes pulse {
            0%, 100% {
              box-shadow: 0 3px 8px rgba(59, 130, 246, 0.5);
            }
            50% {
              box-shadow: 0 3px 8px rgba(59, 130, 246, 0.5), 0 0 0 10px rgba(59, 130, 246, 0.1);
            }
          }

          .custom-donation-popup .leaflet-popup-content-wrapper {
            border-radius: 12px;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
            padding: 0;
          }
          
          .custom-donation-popup .leaflet-popup-content {
            margin: 0;
          }
          
          .custom-donation-popup .leaflet-popup-tip {
            background: white;
          }

          .marker-cluster-custom {
            transition: all 0.3s ease;
          }

          .leaflet-container {
            font-family: system-ui, -apple-system, sans-serif;
          }

          .custom-donation-marker {
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          }
        `}</style>
      </div>
    </div>
  );
}
