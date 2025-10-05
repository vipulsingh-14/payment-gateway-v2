import React, { useState } from 'react';
import { Avatar, Box } from '@mui/material';
import { getGatewayLogoUrl, getGatewayInitials, getGatewayColor } from '../utils/gatewayLogos.js';

function GatewayLogo({ gatewayName, size = 32, sx = {} }) {
  const [imageError, setImageError] = useState(false);
  const logoUrl = getGatewayLogoUrl(gatewayName);
  const initials = getGatewayInitials(gatewayName);
  const colorClass = getGatewayColor(gatewayName);

  // Convert color class to actual color
  const getBackgroundColor = (colorClass) => {
    switch (colorClass) {
      case 'bg-blue-500': return '#3b82f6';
      case 'bg-green-500': return '#10b981';
      case 'bg-purple-500': return '#8b5cf6';
      case 'bg-orange-500': return '#f97316';
      case 'bg-red-500': return '#ef4444';
      case 'bg-indigo-500': return '#6366f1';
      case 'bg-pink-500': return '#ec4899';
      case 'bg-yellow-500': return '#eab308';
      default: return '#64748b';
    }
  };

  if (imageError) {
    return (
      <Avatar
        sx={{
          width: size,
          height: size,
          fontSize: size * 0.4,
          fontWeight: 600,
          bgcolor: getBackgroundColor(colorClass),
          color: 'white',
          ...sx
        }}
      >
        {initials}
      </Avatar>
    );
  }

  return (
    <Box sx={{ ...sx }}>
      <img
        src={logoUrl}
        alt={`${gatewayName} logo`}
        style={{
          width: size,
          height: size,
          borderRadius: '4px',
          objectFit: 'contain'
        }}
        onError={() => setImageError(true)}
      />
    </Box>
  );
}

export default GatewayLogo;
