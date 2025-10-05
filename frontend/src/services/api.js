import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    console.log(`API Response: ${response.status} ${response.config.url}`);
    return response;
  },
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// Gateway API endpoints
export const gatewayApi = {
  // Get all gateways with optional filters
  getGateways: async (filters = {}) => {
    const params = new URLSearchParams();
    
    if (filters.search) {
      params.append('search', filters.search);
    }
    if (filters.regions && filters.regions !== 'All Regions') {
      params.append('regions', filters.regions);
    }
    if (filters.currencies && filters.currencies !== 'All Currencies') {
      params.append('currencies', filters.currencies);
    }
    if (filters.pmts && filters.pmts !== 'All Pmts') {
      params.append('payment_method_types', filters.pmts);
    }
    if (filters.paymentMethods && filters.paymentMethods !== 'All Payment_methods') {
      params.append('payment_methods', filters.paymentMethods);
    }
    
    const response = await api.get(`/gateways?${params.toString()}`);
    return response.data;
  },

  // Get gateway by name
  getGatewayByName: async (name) => {
    const response = await api.get(`/gateways/${name}`);
    return response.data;
  },

  // Get gateway statistics
  getGatewayStats: async () => {
    const response = await api.get('/gateways/stats');
    return response.data;
  },

  // Get payment methods by gateway
  getPaymentMethodsByGateway: async (gatewayId) => {
    const response = await api.get(`/gateways/${gatewayId}/payment-methods`);
    return response.data;
  },

  // Get payment flows by gateway
  getPaymentFlowsByGateway: async (gatewayId) => {
    const response = await api.get(`/gateways/${gatewayId}/payment-flows`);
    return response.data;
  },

  // Get AI regional analysis from cache or generate new if not exists
  getAIRegionalAnalysis: async (gatewayName, forceRefresh = false) => {
    const response = await api.get(`/gateways/${gatewayName}/ai-regional-analysis`, {
      params: { force_refresh: forceRefresh },
      timeout: forceRefresh ? 60000 : 15000 // 60 seconds timeout when forcing refresh, 15 seconds otherwise
    });
    return response.data;
  },
  
  // Explicitly trigger a fresh AI analysis
  triggerAIRegionalAnalysis: async (gatewayName, triggeredBy = 'user') => {
    // Use a longer timeout for AI analysis operations
    const response = await api.post('/gateways/ai-regional/analyze/gateway', 
      {
        gateway_name: gatewayName,
        triggered_by: triggeredBy,
        force_refresh: true
      },
      {
        timeout: 60000 // 60 seconds timeout for AI operations
      }
    );
    return response.data;
  },
  
  // Admin endpoint to refresh all gateway analyses
  refreshAllAIAnalyses: async (triggeredBy = 'admin') => {
    const response = await api.post('/gateways/ai-regional/refresh-all', 
      {
        triggered_by: triggeredBy
      },
      {
        timeout: 120000 // 120 seconds timeout for batch operations
      }
    );
    return response.data;
  },
  
  // Compare multiple gateways
  compareGateways: async (gatewayNames) => {
    if (!gatewayNames || !Array.isArray(gatewayNames) || gatewayNames.length < 2) {
      throw new Error('At least 2 gateway names are required for comparison');
    }
    
    try {
      const response = await api.post('/gateways/compare', 
        { gateway_names: gatewayNames },
        { timeout: 120000 } // 120 second (2 minute) timeout for comparison operations
      );
      return response.data;
    } catch (error) {
      console.error('Gateway comparison failed:', error);
      throw error;
    }
  }
};

// Simplified API service object for compatibility with sample code
export const apiService = {
  getGateways: (filters = {}) => {
    console.log('Getting gateway list with filters:', filters);
    return gatewayApi.getGateways(filters)
      .then(data => {
        console.log('Gateway list data:', data);
        return data;
      });
  },
  getGateway: (name) => {
    console.log('Getting gateway data for:', name);
    return gatewayApi.getGatewayByName(name);
  },
  getPaymentMethodsByGateway: (id) => {
    console.log('Getting payment methods for:', id);
    return gatewayApi.getPaymentMethodsByGateway(id)
      .then(data => {
        console.log('Raw payment methods data:', data);
        // The backend is already returning 'currencies' correctly, so we don't need any transformation
        return data;
      });
  },
  getPaymentFlowsByGateway: (id) => {
    console.log('Getting payment flows for:', id);
    return gatewayApi.getPaymentFlowsByGateway(id)
      .then(data => {
        console.log('Raw payment flows data:', data);
        if (Array.isArray(data)) {
          return data.map(flow => ({
            ...flow,
            // If flow_name doesn't exist, use the regular name or a default
            flow_name: flow.flow_name || flow.name || 'Flow ' + (flow.id || ''),
            // Use existing currencies or convert from supported_currencies if available
            currencies: flow.currencies || flow.supported_currencies || []
          }));
        }
        return data;
      });
  },
  getAIRegionalAnalysis: (name, forceRefresh = false) => gatewayApi.getAIRegionalAnalysis(name, forceRefresh),
  triggerAIRegionalAnalysis: (name, triggeredBy) => gatewayApi.triggerAIRegionalAnalysis(name, triggeredBy),
  refreshAllAIAnalyses: (triggeredBy) => gatewayApi.refreshAllAIAnalyses(triggeredBy),
  compareGateways: (gatewayNames) => gatewayApi.compareGateways(gatewayNames),
  
  // Export gateways data
  exportGateways: (filters = {}, format = 'csv') => {
    const params = new URLSearchParams();
    
    if (format) {
      params.append('format', format);
    }
    if (filters.search) {
      params.append('search', filters.search);
    }
    if (filters.regions && filters.regions.length > 0) {
      filters.regions.forEach(region => params.append('regions', region));
    }
    if (filters.currencies && filters.currencies.length > 0) {
      filters.currencies.forEach(currency => params.append('currencies', currency));
    }
    if (filters.pmts && filters.pmts.length > 0) {
      filters.pmts.forEach(pmt => params.append('payment_method_types', pmt));
    }
    if (filters.payment_methods && filters.payment_methods.length > 0) {
      filters.payment_methods.forEach(method => params.append('payment_methods', method));
    }
    
    // Return the URL for the export endpoint
    return `${API_BASE_URL}/gateways/export?${params.toString()}`;
  },
  
  // Get all regions
  getRegions: () => regionApi.getRegions(),
  
  // Get region by ID
  getRegionById: (id) => regionApi.getRegionById(id),
  
  // Get regional analytics data
  getRegionalAnalytics: () => regionApi.getRegionalAnalytics(),
  
  // Get gateways by region with confidence scores
  getGatewaysByRegion: (region) => regionApi.getGatewaysByRegion(region),
  
  // Get all AI regional analyses for all gateways
  getAllRegionalAnalyses: () => regionApi.getAllRegionalAnalyses(),
};

// Region API endpoints
export const regionApi = {
  // Get all regions with gateway counts
  getRegions: async () => {
    const response = await api.get('/regions');
    return response.data;
  },

  // Get region by ID with all gateways in that region
  getRegionById: async (id) => {
    const response = await api.get(`/regions/${id}`);
    return response.data;
  },
  
  // Get all AI regional analysis data for all gateways
  getRegionalAnalytics: async () => {
    // We'll use a custom endpoint that combines region data with AI analysis
    const response = await api.get('/regions/analytics', {
      timeout: 30000 // 30 second timeout for analytics operations
    });
    return response.data;
  },
  
  // Get gateways by region with AI confidence scores
  getGatewaysByRegion: async (region) => {
    const response = await api.get(`/regions/${region}/gateways`, {
      timeout: 20000 // 20 second timeout
    });
    return response.data;
  },
  
  // Get all AI regional analyses for all gateways (for charts and visualizations)
  getAllRegionalAnalyses: async () => {
    // This is a custom endpoint that will return all AI analyses in a format suitable for charts
    const response = await api.get('/gateways/ai-regional/all-analyses', {
      timeout: 30000 // 30 second timeout for batch operations
    });
    return response.data;
  }
};

// Admin API endpoints
export const adminApi = {
  // Admin login
  login: async (password) => {
    const response = await api.post('/admin/login', { password });
    return response.data;
  },

  // Trigger database refresh
  triggerRefresh: async (token) => {
    const response = await api.post('/admin/refresh', {}, {
      headers: {
        'Authorization': `Bearer ${token}`
      },
      timeout: 300000 // 5 minute timeout for refresh operations
    });
    return response.data;
  },

  // Trigger AI analysis refresh
  triggerAIRefresh: async (token) => {
    const response = await api.post('/admin/ai-analysis/refresh', {}, {
      headers: {
        'Authorization': `Bearer ${token}`
      },
      timeout: 300000 // 5 minute timeout for AI refresh operations
    });
    return response.data;
  },

  // Clear cache
  clearCache: async (token) => {
    const response = await api.post('/admin/cache/clear', {}, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    return response.data;
  },

  // Get refresh status
  getRefreshStatus: async () => {
    const response = await api.get('/admin/refresh/status');
    return response.data;
  },

  // Get refresh history
  getRefreshHistory: async (limit = 5) => {
    const response = await api.get(`/admin/refresh/history?limit=${limit}`);
    return response.data;
  },

  // Get admin stats
  getStats: async () => {
    const response = await api.get('/admin/stats');
    return response.data;
  }
};

// Export the main api instance for custom requests
export default api;
