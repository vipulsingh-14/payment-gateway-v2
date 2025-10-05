import React, { useState, useEffect } from 'react';
import { getGatewayLogoUrl, getGatewayInitials, getGatewayColor } from '../utils/gatewayLogos.js';
import { gatewayApi } from '../services/api.js';

const GatewayLogo = ({ gatewayName }) => {
  const [imageError, setImageError] = useState(false);
  const logoUrl = getGatewayLogoUrl(gatewayName);
  const initials = getGatewayInitials(gatewayName);
  const colorClass = getGatewayColor(gatewayName);

  if (imageError) {
    return (
      <div className={`gateway-initials ${colorClass}`}>
        {initials}
      </div>
    );
  }

  return (
    <img
      src={logoUrl}
      alt={`${gatewayName} logo`}
      className="gateway-logo"
      onError={() => setImageError(true)}
    />
  );
};

const PaymentTypeBadge = ({ type }) => {
  const getBadgeStyle = (type) => {
    switch (type) {
      case 'CARD':
        return 'badge badge-blue';
      case 'CONSUMER_FINANCE':
        return 'badge badge-orange';
      case 'WALLET':
        return 'badge badge-green';
      case 'NB':
      case 'NET_BANKING':
        return 'badge badge-purple';
      case 'UPI':
        return 'badge badge-green';
      default:
        return 'badge badge-gray';
    }
  };

  return (
    <span className={getBadgeStyle(type)}>
      {type}
    </span>
  );
};

const GatewayTable = ({ filters }) => {
  const [gateways, setGateways] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch gateways from API
  const fetchGateways = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await gatewayApi.getGateways(filters);
      
      // Handle the correct API response format: {count, gateways}
      const gatewayArray = data?.gateways || [];
      setGateways(gatewayArray);
    } catch (err) {
      console.error('Failed to fetch gateways:', err);
      setError('Failed to load gateways. Using sample data.');
      
      // Fallback to sample data if API fails
      const sampleData = [
        {
          id: 1,
          name: 'ADYEN',
          updated: '9/28/2025',
          methods: 27,
          currencies: 32,
          flows: 5,
          paymentTypes: ['CARD', 'CONSUMER_FINANCE'],
          hasMore: true
        },
        {
          id: 2,
          name: 'AIRPAY',
          updated: '9/28/2025',
          methods: 57,
          currencies: 1,
          flows: 1,
          paymentTypes: ['CARD', 'NB'],
          hasMore: true
        },
        {
          id: 3,
          name: 'AIRTELMONEY',
          updated: '9/28/2025',
          methods: 1,
          currencies: 1,
          flows: 1,
          paymentTypes: ['WALLET'],
          hasMore: false
        },
        {
          id: 4,
          name: 'AIRWALLEX',
          updated: '9/28/2025',
          methods: 37,
          currencies: 156,
          flows: 3,
          paymentTypes: ['CARD', 'NB'],
          hasMore: true
        },
        {
          id: 5,
          name: 'AMAZONPAY',
          updated: '9/28/2025',
          methods: 2,
          currencies: 1,
          flows: 3,
          paymentTypes: ['CONSUMER_FINANCE', 'WALLET'],
          hasMore: false
        },
        {
          id: 6,
          name: 'AMEX',
          updated: '9/28/2025',
          methods: 1,
          currencies: 5,
          flows: 4,
          paymentTypes: ['CARD'],
          hasMore: false
        },
        {
          id: 7,
          name: 'AMEX_DI',
          updated: '9/28/2025',
          methods: 1,
          currencies: 6,
          flows: 0,
          paymentTypes: ['CARD'],
          hasMore: false
        },
        {
          id: 8,
          name: 'AMPS',
          updated: '9/28/2025',
          methods: 5,
          currencies: 1,
          flows: 1,
          paymentTypes: ['NB'],
          hasMore: false
        },
        {
          id: 9,
          name: 'ANTOM',
          updated: '9/28/2025',
          methods: 4,
          currencies: 24,
          flows: 0,
          paymentTypes: ['CARD'],
          hasMore: false
        },
        {
          id: 10,
          name: 'ATOM',
          updated: '9/28/2025',
          methods: 52,
          currencies: 1,
          flows: 1,
          paymentTypes: ['CARD', 'NB'],
          hasMore: true
        }
      ];
      setGateways(sampleData);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGateways();
  }, [filters]);

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-8 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-500">Loading gateways...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-8 text-center">
          <div className="text-red-500 text-lg mb-2">⚠️</div>
          <p className="text-gray-600">{error}</p>
          <button 
            onClick={fetchGateways}
            className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      {/* Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Gateway
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Methods
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Currencies
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Flows
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Payment Types
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {Array.isArray(gateways) && gateways.map((gateway, index) => (
              <tr key={gateway.id || gateway.gateway_name || index} className="hover:bg-gray-50 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 mr-3">
                      <GatewayLogo gatewayName={gateway.gateway_name || gateway.name} />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {gateway.gateway_name || gateway.name}
                      </div>
                      <div className="text-sm text-gray-500">
                        Updated: {gateway.last_updated || gateway.updated || 'N/A'}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900">{gateway.payment_method_count || gateway.methods || 0}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900">{gateway.currency_count || gateway.currencies || (gateway.supported_currencies ? gateway.supported_currencies.length : 0)}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900">{gateway.regions ? gateway.regions.length : (gateway.flows || 0)}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex flex-wrap gap-1">
                    {(gateway.payment_method_types || gateway.paymentTypes || gateway.payment_methods || []).map((type, typeIndex) => (
                      <PaymentTypeBadge key={`${gateway.gateway_name || gateway.id || index}-${typeIndex}`} type={type} />
                    ))}
                    {(gateway.payment_method_types && gateway.payment_method_types.length > 2) && (
                      <span className="badge badge-gray">+{gateway.payment_method_types.length - 2}</span>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <button className="text-blue-600 hover:text-blue-900 font-medium">
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination or Load More */}
      {Array.isArray(gateways) && gateways.length === 0 && !loading && (
        <div className="p-8 text-center">
          <p className="text-gray-500">No gateways found matching your filters.</p>
        </div>
      )}
    </div>
  );
};

export default GatewayTable;
