import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Chip,
  Alert,
  CircularProgress,
  InputAdornment,
  Menu,
  Checkbox,
  ListItemText,
  MenuItem,
} from '@mui/material';
import {
  Search as SearchIcon,
  Business as BusinessIcon,
  Payment as PaymentIcon,
  Public as PublicIcon,
  MonetizationOn as CurrencyIcon,
  GetApp as ExportIcon,
  KeyboardArrowDown as ArrowDownIcon,
} from '@mui/icons-material';
import GatewayLogo from './GatewayLogo';
import { apiService } from '../services/api';

function Dashboard() {
  const navigate = useNavigate();
  // Load filters from localStorage or use defaults
  const [filters, setFilters] = useState(() => {
    try {
      const savedFilters = localStorage.getItem('dashboardFilters');
      return savedFilters ? JSON.parse(savedFilters) : {
        search: '',
        regions: [],
        currencies: [],
        pmts: [],
        payment_methods: []
      };
    } catch (e) {
      console.error('Error loading saved filters:', e);
      return {
        search: '',
        regions: [],
        currencies: [],
        pmts: [],
        payment_methods: []
      };
    }
  });

  const [filterOptions, setFilterOptions] = useState({
    regions: [],
    currencies: [],
    payment_method_types: [],
    payment_methods: []
  });

  const [gateways, setGateways] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Menu anchors for dropdown filters
  const [menuAnchors, setMenuAnchors] = useState({
    regions: null,
    currencies: null,
    pmts: null,
    payment_methods: null
  });

  // Load filter options from API
  useEffect(() => {
    const loadFilterOptions = async () => {
      try {
        const response = await fetch('http://localhost:8000/api/gateways/filters/options');
        
        if (response.ok) {
          const options = await response.json();
          
          // Filter out "OTHER" payment method types
          const filteredOptions = {
            ...options,
            payment_method_types: options.payment_method_types.filter(type => type !== 'OTHER')
          };
          
          console.log('✅ Loaded filter options:', {
            regions: filteredOptions.regions?.length || 0,
            currencies: filteredOptions.currencies?.length || 0,
            payment_method_types: filteredOptions.payment_method_types?.length || 0,
            payment_methods: filteredOptions.payment_methods?.length || 0
          });
          setFilterOptions(filteredOptions);
        }
      } catch (error) {
        console.error('Error loading filter options:', error);
      }
    };

    loadFilterOptions();
  }, []);

  // Load gateways and stats
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        
        // Build query params
        const params = new URLSearchParams();
        if (filters.search) params.append('search', filters.search);
        if (filters.regions.length > 0) {
          filters.regions.forEach(region => params.append('regions', region));
        }
        if (filters.currencies.length > 0) {
          filters.currencies.forEach(currency => params.append('currencies', currency));
        }
        if (filters.pmts.length > 0) {
          filters.pmts.forEach(pmt => params.append('payment_method_types', pmt));
        }
        if (filters.payment_methods.length > 0) {
          filters.payment_methods.forEach(method => params.append('payment_methods', method));
        }

        // Fetch gateways
        const gatewaysResponse = await fetch(`http://localhost:8000/api/gateways?${params}`);
        const gatewaysData = await gatewaysResponse.json();
        
        // Fetch stats
        const statsResponse = await fetch('http://localhost:8000/api/gateways/stats');
        const statsData = await statsResponse.json();

        // Handle both formats: array directly or object with gateways property
        if (Array.isArray(gatewaysData)) {
          setGateways(gatewaysData);
        } else {
          setGateways(gatewaysData.gateways || []);
        }
        setStats(statsData);
        setError(null);
      } catch (err) {
        console.error('Failed to load data:', err);
        setError('Failed to load gateway data');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [filters]);

  const handleFilterChange = (field, value) => {
    // Update filters in state
    const updatedFilters = {
      ...filters,
      [field]: value
    };
    
    // Save to state
    setFilters(updatedFilters);
    
    // Persist to localStorage
    try {
      localStorage.setItem('dashboardFilters', JSON.stringify(updatedFilters));
    } catch (e) {
      console.error('Error saving filters:', e);
    }
  };

  const handleMultiSelectChange = (field, value) => {
    setFilters(prev => {
      const currentValues = prev[field] || [];
      const newValues = currentValues.includes(value)
        ? currentValues.filter(v => v !== value)
        : [...currentValues, value];
      
      const updatedFilters = {
        ...prev,
        [field]: newValues
      };
      
      // Persist to localStorage
      try {
        localStorage.setItem('dashboardFilters', JSON.stringify(updatedFilters));
      } catch (e) {
        console.error('Error saving filters:', e);
      }
      
      return updatedFilters;
    });
  };

  const handleMenuClick = (field, event) => {
    setMenuAnchors(prev => ({
      ...prev,
      [field]: event.currentTarget
    }));
  };

  const handleMenuClose = (field) => {
    setMenuAnchors(prev => ({
      ...prev,
      [field]: null
    }));
  };

  const clearFilters = () => {
    const emptyFilters = {
      search: '',
      regions: [],
      currencies: [],
      pmts: [],
      payment_methods: []
    };
    
    // Update state
    setFilters(emptyFilters);
    
    // Clear from localStorage
    try {
      localStorage.setItem('dashboardFilters', JSON.stringify(emptyFilters));
    } catch (e) {
      console.error('Error clearing filters:', e);
    }
  };

  const getFilterLabel = (field, options) => {
    const selected = filters[field] || [];
    if (selected.length === 0) return `All ${field.charAt(0).toUpperCase() + field.slice(1)}`;
    if (selected.length === 1) return selected[0];
    return `${selected.length} selected`;
  };

  const hasActiveFilters = () => {
    return filters.search || 
           filters.regions.length > 0 || 
           filters.currencies.length > 0 || 
           filters.pmts.length > 0 || 
           filters.payment_methods.length > 0;
  };

  const handleExport = async () => {
    try {
      setLoading(true);
      
      // Build query params
      const params = new URLSearchParams();
      if (filters.search) params.append('search', filters.search);
      if (filters.regions.length > 0) {
        filters.regions.forEach(region => params.append('regions', region));
      }
      if (filters.currencies.length > 0) {
        filters.currencies.forEach(currency => params.append('currencies', currency));
      }
      if (filters.pmts.length > 0) {
        filters.pmts.forEach(pmt => params.append('payment_method_types', pmt));
      }
      if (filters.payment_methods.length > 0) {
        filters.payment_methods.forEach(method => params.append('payment_methods', method));
      }

      // Fetch gateways
      const gatewaysResponse = await fetch(`http://localhost:8000/api/gateways?${params}`);
      const gatewaysData = await gatewaysResponse.json();
      
      // Convert to CSV
      const csvContent = convertToCSV(gatewaysData.gateways || []);
      
      // Create a blob and download
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'juspay-gateways-filtered.csv';
      a.click();
      URL.revokeObjectURL(url);
      
      setLoading(false);
    } catch (error) {
      console.error('Export failed:', error);
      setLoading(false);
    }
  };
  
  // Helper function to convert gateway data to CSV
  const convertToCSV = (gateways) => {
    // Define CSV header
    const header = [
      'Gateway Name',
      'Payment Method Count',
      'Currency Count',
      'Regions Count',
      'Payment Method Types',
      'Last Updated'
    ];
    
    // Convert each gateway to a CSV row
    const rows = gateways.map(gateway => [
      gateway.gateway_name || '',
      gateway.payment_method_count || 0,
      gateway.currency_count || (gateway.supported_currencies ? gateway.supported_currencies.length : 0),
      gateway.regions ? gateway.regions.length : 0,
      (gateway.payment_method_types || []).join(', '),
      gateway.last_updated || ''
    ]);
    
    // Combine header and rows
    const csvArray = [header, ...rows];
    
    // Convert to CSV string
    return csvArray.map(row => row.join(',')).join('\n');
  };

  if (error) {
    return (
      <Alert severity="error">
        Failed to load gateway data: {error}
      </Alert>
    );
  }

  return (
    <Box sx={{ 
      minHeight: '100vh',
      background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.02) 0%, rgba(59, 130, 246, 0.03) 50%, rgba(37, 99, 235, 0.01) 100%)',
    }}>
      <Box sx={{ 
        px: { xs: 2, sm: 4, md: 6, lg: 8 }, 
        py: 2, 
        maxWidth: '1400px',
        mx: 'auto'
      }}>
        {/* Compact Professional Header */}
        <Paper sx={{ 
          p: 2, 
          mb: 2, 
          borderRadius: '8px',
          background: 'rgba(255, 255, 255, 0.95)',
          border: '1px solid rgba(0, 0, 0, 0.05)',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Typography variant="h5" sx={{ fontWeight: 600, color: '#1e293b', fontSize: '1.4rem', mr: 1 }}>
                Payment Gateway Dashboard
              </Typography>
              <Chip 
                label={`${stats.total_gateways || 194} Total Gateways`} 
                size="small" 
                sx={{ 
                  background: '#10b981', 
                  color: 'white', 
                  fontSize: '0.7rem',
                  fontWeight: 500
                }} 
              />
            </Box>
            <Typography variant="body2" sx={{ color: '#64748b', fontSize: '0.9rem' }}>
              AI-Powered Regional Intelligence
            </Typography>
          </Box>
        </Paper>

        {/* Compact Stats Chips */}
        <Box sx={{ display: 'flex', gap: 1.5, mb: 2, flexWrap: 'wrap' }}>
          <Chip 
            icon={<BusinessIcon sx={{ fontSize: '16px' }} />}
            label={`${stats.total_gateways || 0} Gateways`}
            sx={{ 
              background: '#f8fafc', 
              border: '1px solid #e2e8f0',
              color: '#475569',
              fontSize: '0.8rem',
              fontWeight: 500,
              '&:hover': { background: '#f1f5f9' }
            }} 
          />
          <Chip 
            icon={<PaymentIcon sx={{ fontSize: '16px' }} />}
            label={`${stats.total_payment_method_types || 0} Methods`}
            sx={{ 
              background: '#f8fafc', 
              border: '1px solid #e2e8f0',
              color: '#475569',
              fontSize: '0.8rem',
              fontWeight: 500,
              '&:hover': { background: '#f1f5f9' }
            }} 
          />
          <Chip 
            icon={<CurrencyIcon sx={{ fontSize: '16px' }} />}
            label={`${stats.total_currencies || 0} Currencies`}
            sx={{ 
              background: '#f8fafc', 
              border: '1px solid #e2e8f0',
              color: '#475569',
              fontSize: '0.8rem',
              fontWeight: 500,
              '&:hover': { background: '#f1f5f9' }
            }} 
          />
          <Chip 
            icon={<PublicIcon sx={{ fontSize: '16px' }} />}
            label={`${stats.total_regions || 0} Regions`}
            sx={{ 
              background: '#f8fafc', 
              border: '1px solid #e2e8f0',
              color: '#475569',
              fontSize: '0.8rem',
              fontWeight: 500,
              '&:hover': { background: '#f1f5f9' }
            }} 
          />
        </Box>

        {/* Compact Search & Filters */}
        <Paper sx={{ 
          p: 2, 
          mb: 2, 
          borderRadius: '8px',
          background: 'rgba(255,255,255,0.95)',
          border: '1px solid rgba(0,0,0,0.05)',
          boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <SearchIcon sx={{ mr: 1, color: '#0f766e', fontSize: 20 }} />
              <Typography variant="subtitle1" sx={{ fontWeight: 500, color: '#1e293b', fontSize: '1rem' }}>
                Filters
              </Typography>
            </Box>
            <Button
              variant="outlined"
              size="small"
              startIcon={<ExportIcon sx={{ fontSize: 16 }} />}
              onClick={handleExport}
              sx={{
                borderColor: '#0f766e',
                color: '#0f766e',
                fontSize: '0.75rem',
                py: 0.5,
                px: 1.5,
                '&:hover': {
                  backgroundColor: 'rgba(15, 118, 110, 0.1)',
                  borderColor: '#0d9488'
                }
              }}
            >
              Export
            </Button>
          </Box>
          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
            {/* Search Input */}
            <TextField
              size="small"
              placeholder="Search by Keyword"
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              sx={{ 
                minWidth: 250,
                '& .MuiOutlinedInput-root': {
                  borderRadius: '8px',
                  backgroundColor: '#f8fafc'
                }
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ fontSize: 18, color: '#64748b' }} />
                  </InputAdornment>
                ),
              }}
            />

            {/* Regions Filter */}
            <Button
              onClick={(e) => handleMenuClick('regions', e)}
              endIcon={<ArrowDownIcon sx={{ fontSize: 16 }} />}
              sx={{
                color: '#64748b',
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                textTransform: 'none',
                fontWeight: 500,
                fontSize: '0.875rem',
                px: 2,
                py: 1,
                minHeight: '40px',
                '&:hover': {
                  backgroundColor: '#f1f5f9',
                  borderColor: '#cbd5e1'
                }
              }}
            >
              {getFilterLabel('regions')}
            </Button>

            {/* Currencies Filter */}
            <Button
              onClick={(e) => handleMenuClick('currencies', e)}
              endIcon={<ArrowDownIcon sx={{ fontSize: 16 }} />}
              sx={{
                color: '#64748b',
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                textTransform: 'none',
                fontWeight: 500,
                fontSize: '0.875rem',
                px: 2,
                py: 1,
                minHeight: '40px',
                '&:hover': {
                  backgroundColor: '#f1f5f9',
                  borderColor: '#cbd5e1'
                }
              }}
            >
              {getFilterLabel('currencies')}
            </Button>

            {/* Payment Types Filter */}
            <Button
              onClick={(e) => handleMenuClick('pmts', e)}
              endIcon={<ArrowDownIcon sx={{ fontSize: 16 }} />}
              sx={{
                color: '#64748b',
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                textTransform: 'none',
                fontWeight: 500,
                fontSize: '0.875rem',
                px: 2,
                py: 1,
                minHeight: '40px',
                '&:hover': {
                  backgroundColor: '#f1f5f9',
                  borderColor: '#cbd5e1'
                }
              }}
            >
              {getFilterLabel('pmts')}
            </Button>

            {/* Payment Methods Filter */}
            <Button
              onClick={(e) => handleMenuClick('payment_methods', e)}
              endIcon={<ArrowDownIcon sx={{ fontSize: 16 }} />}
              sx={{
                color: '#64748b',
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                textTransform: 'none',
                fontWeight: 500,
                fontSize: '0.875rem',
                px: 2,
                py: 1,
                minHeight: '40px',
                '&:hover': {
                  backgroundColor: '#f1f5f9',
                  borderColor: '#cbd5e1'
                }
              }}
            >
              {getFilterLabel('payment_methods')}
            </Button>

            {/* Clear Filters */}
            {hasActiveFilters() && (
              <Button
                onClick={clearFilters}
                sx={{
                  color: '#64748b',
                  textTransform: 'none',
                  fontSize: '0.875rem',
                  '&:hover': {
                    color: '#2563eb'
                  }
                }}
              >
                Clear Filters
              </Button>
            )}
          </Box>

          {/* Multi-Select Menus */}
          {/* Regions Menu */}
          <Menu
            anchorEl={menuAnchors.regions}
            open={Boolean(menuAnchors.regions)}
            onClose={() => handleMenuClose('regions')}
            PaperProps={{
              sx: {
                borderRadius: '8px',
                mt: 1,
                boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
                border: '1px solid #f1f5f9',
                minWidth: '200px',
                maxHeight: '300px'
              }
            }}
          >
            {filterOptions.regions.map((region) => (
              <MenuItem 
                key={region}
                onClick={() => handleMultiSelectChange('regions', region)}
                sx={{ py: 0.5 }}
              >
                <Checkbox 
                  checked={filters.regions.includes(region)}
                  size="small"
                  sx={{ mr: 1 }}
                />
                <ListItemText primary={region} />
              </MenuItem>
            ))}
          </Menu>

          {/* Currencies Menu */}
          <Menu
            anchorEl={menuAnchors.currencies}
            open={Boolean(menuAnchors.currencies)}
            onClose={() => handleMenuClose('currencies')}
            PaperProps={{
              sx: {
                borderRadius: '8px',
                mt: 1,
                boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
                border: '1px solid #f1f5f9',
                minWidth: '200px',
                maxHeight: '300px'
              }
            }}
          >
            {filterOptions.currencies.map((currency) => (
              <MenuItem 
                key={currency}
                onClick={() => handleMultiSelectChange('currencies', currency)}
                sx={{ py: 0.5 }}
              >
                <Checkbox 
                  checked={filters.currencies.includes(currency)}
                  size="small"
                  sx={{ mr: 1 }}
                />
                <ListItemText primary={currency} />
              </MenuItem>
            ))}
          </Menu>

          {/* PMTs Menu */}
          <Menu
            anchorEl={menuAnchors.pmts}
            open={Boolean(menuAnchors.pmts)}
            onClose={() => handleMenuClose('pmts')}
            PaperProps={{
              sx: {
                borderRadius: '8px',
                mt: 1,
                boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
                border: '1px solid #f1f5f9',
                minWidth: '200px',
                maxHeight: '300px'
              }
            }}
          >
            {filterOptions.payment_method_types.map((pmt) => (
              <MenuItem 
                key={pmt}
                onClick={() => handleMultiSelectChange('pmts', pmt)}
                sx={{ py: 0.5 }}
              >
                <Checkbox 
                  checked={filters.pmts.includes(pmt)}
                  size="small"
                  sx={{ mr: 1 }}
                />
                <ListItemText primary={pmt} />
              </MenuItem>
            ))}
          </Menu>

          {/* Payment Methods Menu */}
          <Menu
            anchorEl={menuAnchors.payment_methods}
            open={Boolean(menuAnchors.payment_methods)}
            onClose={() => handleMenuClose('payment_methods')}
            PaperProps={{
              sx: {
                borderRadius: '8px',
                mt: 1,
                boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
                border: '1px solid #f1f5f9',
                minWidth: '200px',
                maxHeight: '300px'
              }
            }}
          >
            {filterOptions.payment_methods.map((method) => (
              <MenuItem 
                key={method}
                onClick={() => handleMultiSelectChange('payment_methods', method)}
                sx={{ py: 0.5 }}
              >
                <Checkbox 
                  checked={filters.payment_methods.includes(method)}
                  size="small"
                  sx={{ mr: 1 }}
                />
                <ListItemText primary={method} />
              </MenuItem>
            ))}
          </Menu>
        </Paper>

        {/* Professional Gateway Table */}
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : (
          <Paper sx={{ 
            borderRadius: '8px',
            overflow: 'hidden',
            background: 'rgba(255,255,255,0.95)',
            border: '1px solid rgba(0,0,0,0.05)',
            boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
          }}>
            <Box sx={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ 
                      padding: '8px 12px', 
                      textAlign: 'left', 
                      fontWeight: 600, 
                      fontSize: '0.75rem',
                      color: '#475569',
                      borderBottom: '1px solid #e2e8f0'
                    }}>
                      Gateway
                    </th>
                    <th style={{ 
                      padding: '8px 12px', 
                      textAlign: 'center', 
                      fontWeight: 600, 
                      fontSize: '0.75rem',
                      color: '#475569',
                      borderBottom: '1px solid #e2e8f0'
                    }}>
                      Methods
                    </th>
                    <th style={{ 
                      padding: '8px 12px', 
                      textAlign: 'center', 
                      fontWeight: 600, 
                      fontSize: '0.75rem',
                      color: '#475569',
                      borderBottom: '1px solid #e2e8f0'
                    }}>
                      Currencies
                    </th>
                    <th style={{ 
                      padding: '8px 12px', 
                      textAlign: 'center', 
                      fontWeight: 600, 
                      fontSize: '0.75rem',
                      color: '#475569',
                      borderBottom: '1px solid #e2e8f0'
                    }}>
                      Flows
                    </th>
                    <th style={{ 
                      padding: '8px 12px', 
                      textAlign: 'left', 
                      fontWeight: 600, 
                      fontSize: '0.75rem',
                      color: '#475569',
                      borderBottom: '1px solid #e2e8f0'
                    }}>
                      Payment Types
                    </th>
                    <th style={{ 
                      padding: '8px 12px', 
                      textAlign: 'center', 
                      fontWeight: 600, 
                      fontSize: '0.75rem',
                      color: '#475569',
                      borderBottom: '1px solid #e2e8f0'
                    }}>
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {gateways.map((gateway, index) => (
                    <tr 
                      key={gateway.gateway_name || index}
                      style={{ 
                        borderBottom: '1px solid #f1f5f9',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                      onClick={() => navigate(`/gateways/${gateway.gateway_name}`)}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = '#f8fafc';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'transparent';
                      }}
                    >
                      {/* Gateway Info */}
                      <td style={{ padding: '8px 12px' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                          <GatewayLogo
                            gatewayName={gateway.gateway_name}
                            size={32}
                            sx={{ mr: 2 }}
                          />
                          <Box>
                            <Typography 
                              variant="subtitle2"
                              sx={{ 
                                fontWeight: 600,
                                color: '#1e293b',
                                fontSize: '0.85rem',
                                lineHeight: 1.2
                              }}
                            >
                              {gateway.gateway_name}
                            </Typography>
                            <Typography 
                              variant="caption" 
                              sx={{ 
                                color: '#64748b',
                                fontSize: '0.7rem'
                              }}
                            >
                              Updated: {gateway.last_updated ? new Date(gateway.last_updated).toLocaleDateString() : 'Recently'}
                            </Typography>
                          </Box>
                        </Box>
                      </td>

                      {/* Methods Count */}
                      <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                        <Chip 
                          label={gateway.payment_method_count || 0}
                          size="small"
                          sx={{
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            color: '#475569',
                            fontSize: '0.7rem',
                            fontWeight: 500,
                            minWidth: '40px'
                          }}
                        />
                      </td>

                      {/* Currencies Count */}
                      <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                        <Chip 
                          label={gateway.currency_count || (gateway.supported_currencies ? gateway.supported_currencies.length : 0)}
                          size="small"
                          sx={{
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            color: '#475569',
                            fontSize: '0.7rem',
                            fontWeight: 500,
                            minWidth: '40px'
                          }}
                        />
                      </td>

                      {/* Flows Count */}
                      <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                        <Chip 
                          label={gateway.regions ? gateway.regions.length : 0}
                          size="small"
                          sx={{
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            color: '#475569',
                            fontSize: '0.7rem',
                            fontWeight: 500,
                            minWidth: '40px'
                          }}
                        />
                      </td>

                      {/* Payment Types */}
                      <td style={{ padding: '8px 12px' }}>
                        {gateway.payment_method_types && gateway.payment_method_types.length > 0 ? (
                          <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                            {gateway.payment_method_types.filter(type => type !== 'OTHER').slice(0, 2).map((pmt, pmtIndex) => (
                              <Chip 
                                key={pmtIndex}
                                label={pmt}
                                size="small"
                                sx={{
                                  background: '#f8fafc',
                                  border: '1px solid #e2e8f0',
                                  color: '#475569',
                                  fontSize: '0.65rem',
                                  height: '22px',
                                  fontWeight: 400
                                }}
                              />
                            ))}
                            {gateway.payment_method_types.filter(type => type !== 'OTHER').length > 2 && (
                              <Chip 
                                label={`+${gateway.payment_method_types.filter(type => type !== 'OTHER').length - 2}`}
                                size="small"
                                variant="outlined"
                                sx={{
                                  fontSize: '0.65rem',
                                  height: '22px',
                                  borderColor: '#e2e8f0',
                                  color: '#94a3b8',
                                  fontWeight: 400
                                }}
                              />
                            )}
                          </Box>
                        ) : (
                          <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.7rem' }}>
                            No PMTs
                          </Typography>
                        )}
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                        <Button 
                          size="small" 
                          variant="outlined"
                          onClick={(e) => {
                            e.stopPropagation(); // Prevent row click event from triggering
                            navigate(`/gateways/${gateway.gateway_name}`);
                          }}
                          sx={{
                            borderColor: '#e2e8f0',
                            color: '#64748b',
                            background: '#f8fafc',
                            borderRadius: '4px',
                            textTransform: 'none',
                            fontWeight: 500,
                            fontSize: '0.7rem',
                            py: 0.4,
                            px: 1.5,
                            minWidth: 'auto',
                            '&:hover': {
                              background: '#f1f5f9',
                              borderColor: '#cbd5e1',
                              color: '#475569'
                            }
                          }}
                        >
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Box>
          </Paper>
        )}

        {gateways.length === 0 && !loading && (
          <Paper sx={{ p: 4, textAlign: 'center' }}>
            <Typography variant="h6" color="text.secondary">
              No gateways found matching your filters
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Try adjusting your search criteria
            </Typography>
          </Paper>
        )}
      </Box>
    </Box>
  );
}

export default Dashboard;
