/**
 * Smart Gateway Logo Handler
 * Automatically handles new gateways with fallback strategy
 */

import { GATEWAY_DOMAINS } from './gatewayDomains';

/**
 * Get logo URL for a gateway
 * 
 * Strategy:
 * 1. Check if gateway is in our mapping (GATEWAY_DOMAINS)
 * 2. If not, try auto-generated domain (gatewayname.com)
 * 3. If logo fails to load, component will show initials
 * 
 * This means NEW gateways are automatically handled!
 */
export const getGatewayLogoUrl = (gatewayName: string): string => {
  // Check if we have a known domain mapping
  const domain = GATEWAY_DOMAINS[gatewayName];
  
  if (domain) {
    return `https://logo.clearbit.com/${domain}`;
  }
  
  // Auto-generate domain for new gateways
  // Examples:
  // - "NEWGATEWAY" → "newgateway.com"
  // - "SOME_GATEWAY" → "some.com" (takes first part)
  const cleanName = gatewayName.split('_')[0].toLowerCase();
  return `https://logo.clearbit.com/${cleanName}.com`;
};

/**
 * Get initials for a gateway (fallback when logo not found)
 */
export const getGatewayInitials = (gatewayName: string): string => {
  // Take first 2 characters
  return gatewayName.substring(0, 2).toUpperCase();
};

/**
 * Get color for gateway initials (consistent color per gateway)
 */
export const getGatewayColor = (gatewayName: string): string => {
  const colors = [
    'bg-blue-100 text-blue-700',
    'bg-green-100 text-green-700',
    'bg-purple-100 text-purple-700',
    'bg-pink-100 text-pink-700',
    'bg-yellow-100 text-yellow-700',
    'bg-indigo-100 text-indigo-700',
    'bg-red-100 text-red-700',
    'bg-teal-100 text-teal-700',
  ];
  
  // Generate consistent color based on gateway name
  const hash = gatewayName.split('').reduce((acc, char) => {
    return acc + char.charCodeAt(0);
  }, 0);
  
  return colors[hash % colors.length];
};

/**
 * Check if a gateway logo exists (optional - for pre-checking)
 */
export const checkLogoExists = async (gatewayName: string): Promise<boolean> => {
  const url = getGatewayLogoUrl(gatewayName);
  
  try {
    const response = await fetch(url, { method: 'HEAD' });
    return response.ok;
  } catch {
    return false;
  }
};
