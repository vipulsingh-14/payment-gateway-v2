import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Autocomplete,
  TextField,
  Chip,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Alert,
  CircularProgress,
  Tooltip,
  Divider,
  InputAdornment
} from '@mui/material';
import {
  Compare as CompareIcon,
  Clear as ClearIcon,
  Download as DownloadIcon,
  CheckCircle as CheckIcon,
  Cancel as CancelIcon,
  Help as HelpIcon,
  Search as SearchIcon,
  Business as BusinessIcon,
  Payment as PaymentIcon,
  MonetizationOn as CurrencyIcon,
  AccountTree as FlowIcon,
  Public as RegionIcon
} from '@mui/icons-material';
import { useQuery } from '@tanstack/react-query';
import { apiService } from '../services/api';
import GatewayLogo from './GatewayLogo';

// API functions
const fetchGateways = async () => {
  try {
    console.log('Fetching gateways from API...');
    const response = await apiService.getGateways({ limit: 500 });
    console.log('Raw API response:', response);
    
    // Handle different possible response formats
    if (response?.gateways) {
      console.log('Found gateways array in response');
      return {
        ...response,
        gateways: response.gateways.map(gateway => ({
          name: gateway.gateway_name, // Map gateway_name to name for component compatibility
          gateway_name: gateway.gateway_name,
          total_payment_methods: gateway.payment_method_count || gateway.payment_methods?.length || 0,
          total_currencies: gateway.currency_count || gateway.supported_currencies?.length || 0,
          ...gateway
        }))
      };
    } else if (Array.isArray(response)) {
      // If the API returns an array directly
      console.log('Response is an array, converting to expected format');
      return {
        gateways: response.map(gateway => ({
          name: gateway.gateway_name, // Map gateway_name to name for component compatibility
          gateway_name: gateway.gateway_name,
          total_payment_methods: gateway.payment_method_count || gateway.payment_methods?.length || 0,
          total_currencies: gateway.currency_count || gateway.supported_currencies?.length || 0,
          ...gateway
        }))
      };
    } else if (response?.count && response?.gateways === undefined) {
      // If API returns objects without gateways property
      console.log('Response has count but no gateways array, checking for gateway list');
      // Try to find gateway list in response object
      const possibleGatewayLists = Object.entries(response)
        .filter(([key, value]) => Array.isArray(value))
        .map(([key, value]) => value);
        
      if (possibleGatewayLists.length > 0) {
        const gateways = possibleGatewayLists[0];
        console.log('Found array in response:', gateways.length, 'items');
        return {
          gateways: gateways.map(gateway => ({
            name: gateway.gateway_name || gateway.name, 
            gateway_name: gateway.gateway_name || gateway.name,
            total_payment_methods: gateway.payment_method_count || gateway.payment_methods?.length || 0,
            total_currencies: gateway.currency_count || gateway.supported_currencies?.length || 0,
            ...gateway
          }))
        };
      }
    }
    
    // API returned unexpected format - return empty array and log
    console.error('Could not find gateways in response', response);
    throw new Error('API returned invalid or empty data. Please contact system administrator.');
  } catch (error) {
    console.error('Error fetching gateways:', error);
    throw error;
  }
};

const fetchComparison = async (gatewayNames) => {
  if (!gatewayNames || gatewayNames.length < 2) return null;
  
  // Get comparison data from the API - no fallbacks
  const data = await apiService.compareGateways(gatewayNames);
  return data;
};

function GatewayComparator() {
  const [selectedGateways, setSelectedGateways] = useState([]);
  const [comparisonData, setComparisonData] = useState(null);
  const [loading, setLoading] = useState(false);

  // Fetch all gateways for selection
  const { data: gatewaysData, isLoading: gatewaysLoading } = useQuery({
    queryKey: ['gateways-list'],
    queryFn: fetchGateways,
  });

  // State to track error messages
  const [errorMessage, setErrorMessage] = useState(null);

  // Get comparison data when gateways are selected
  useEffect(() => {
    const fetchComparisonData = async () => {
      if (selectedGateways.length >= 2) {
        setLoading(true);
        setErrorMessage(null); // Clear any previous errors
        try {
          console.log("Comparing gateways:", selectedGateways.map(g => g.name));
          const data = await fetchComparison(selectedGateways.map(g => g.name));
          setComparisonData(data);
        } catch (error) {
          console.error('Comparison failed:', error);
          
          // Handle different error types
          if (error.code === 'ECONNABORTED') {
            setErrorMessage('The comparison request timed out. This might happen with complex comparisons. Please try with fewer gateways or try again later.');
          } else if (error.response) {
            setErrorMessage(`Server error: ${error.response.status} - ${error.response.data?.detail || 'Unknown error'}`);
          } else {
            setErrorMessage(`Error: ${error.message || 'Unknown error occurred'}`);
          }
          
          setComparisonData(null);
        } finally {
          setLoading(false);
        }
      } else {
        setComparisonData(null);
        setErrorMessage(null);
      }
    };

    fetchComparisonData();
  }, [selectedGateways]);

  const handleGatewayAdd = (gateway) => {
    if (selectedGateways.length < 5 && !selectedGateways.find(g => g.name === gateway.name)) {
      setSelectedGateways([...selectedGateways, gateway]);
    }
  };

  const handleGatewayRemove = (gatewayName) => {
    setSelectedGateways(selectedGateways.filter(g => g.name !== gatewayName));
  };

  const clearAll = () => {
    setSelectedGateways([]);
    setComparisonData(null);
  };

  const exportComparison = () => {
    if (!comparisonData) return;
    
    const csvContent = generateCSV(comparisonData);
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gateway-comparison-${Date.now()}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const generateCSV = (data) => {
    if (!data?.comparison) return '';
    
    const headers = ['Metric', ...data.comparison.map(g => g.name)];
    const rows = [
      ['Payment Methods', ...data.comparison.map(g => g.total_payment_methods)],
      ['Currencies', ...data.comparison.map(g => g.total_currencies)],
      ['Payment Flows', ...data.comparison.map(g => g.total_flows)],
      ['Regional Support', ...data.comparison.map(g => g.regional_support?.total_regions || 0)],
      ['No Cost EMI', ...data.comparison.map(g => g.features?.no_cost_emi_supported ? 'Yes' : 'No')],
      ['DOTP Enable', ...data.comparison.map(g => g.features?.dotp_enable_flag ? 'Yes' : 'No')],
      ['Access Control', ...data.comparison.map(g => g.features?.access_control_allowed ? 'Yes' : 'No')]
    ];
    
    return [headers, ...rows].map(row => row.join(',')).join('\n');
  };

  const renderFeatureComparison = (feature, values, icon) => {
    const max = Math.max(...values.filter(v => typeof v === 'number'));
    
    return (
      <TableRow key={feature}>
        <TableCell sx={{ background: '#f8fafc', borderRight: '1px solid #e2e8f0' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {icon}
            <Typography variant="body2" sx={{ fontWeight: 600, color: '#475569', fontSize: '0.875rem' }}>
              {feature}
            </Typography>
          </Box>
        </TableCell>
        {values.map((value, index) => (
          <TableCell 
            key={index} 
            align="center"
            sx={{ 
              fontSize: '0.875rem',
              borderRight: '1px solid #f1f5f9'
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
              {typeof value === 'number' ? (
                <>
                  <Typography 
                    variant="body2" 
                    sx={{ 
                      fontWeight: value === max ? 600 : 400,
                      color: value === max ? '#059669' : '#475569',
                      fontSize: '0.875rem'
                    }}
                  >
                    {value}
                  </Typography>
                  {value === max && (
                    <CheckIcon sx={{ fontSize: 16, color: '#059669' }} />
                  )}
                </>
              ) : typeof value === 'boolean' ? (
                value ? (
                  <CheckIcon sx={{ fontSize: 18, color: '#059669' }} />
                ) : (
                  <CancelIcon sx={{ fontSize: 18, color: '#ef4444' }} />
                )
              ) : (
                <Typography variant="body2" sx={{ fontSize: '0.875rem', color: '#475569' }}>
                  {value}
                </Typography>
              )}
            </Box>
          </TableCell>
        ))}
      </TableRow>
    );
  };

  if (gatewaysLoading) {
    return (
      <Box sx={{ 
        minHeight: '100vh',
        background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.02) 0%, rgba(59, 130, 246, 0.03) 50%, rgba(37, 99, 235, 0.01) 100%)',
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center' 
      }}>
        <CircularProgress />
      </Box>
    );
  }

  // Log gateway options (not in a hook to avoid hook ordering issues)
  const gatewayOptions = gatewaysData?.gateways || [];
  
  console.log("Available gateway options:", gatewayOptions.length, 
    gatewayOptions.length > 0 ? gatewayOptions.slice(0, 3) : []);
  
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
        {/* Professional Header */}
        <Paper sx={{ 
          p: 2, 
          mb: 2, 
          borderRadius: '8px',
          background: 'rgba(255, 255, 255, 0.95)',
          border: '1px solid rgba(0, 0, 0, 0.05)',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <CompareIcon sx={{ color: '#64748b', fontSize: 24 }} />
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 600, color: '#1e293b', fontSize: '1.4rem', mb: 0.5 }}>
                Gateway Comparator
              </Typography>
              <Typography variant="body2" sx={{ color: '#64748b', fontSize: '0.875rem' }}>
                Compare up to 5 payment gateways side-by-side to analyze capabilities and features
              </Typography>
            </Box>
          </Box>
        </Paper>

        {/* Gateway Selection */}
        <Paper sx={{ 
          p: 2, 
          mb: 2, 
          borderRadius: '8px',
          background: 'rgba(255, 255, 255, 0.95)',
          border: '1px solid rgba(0, 0, 0, 0.05)',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
            <SearchIcon sx={{ color: '#64748b', fontSize: 20 }} />
            <Typography variant="h6" sx={{ fontWeight: 600, color: '#1e293b', fontSize: '1.1rem' }}>
              Select Gateways
            </Typography>
          </Box>
          
          <Box sx={{ mb: 2 }}>
            <Autocomplete
              options={gatewayOptions}
              getOptionLabel={(option) => option.name}
              filterSelectedOptions
              value={null}
              onChange={(event, newValue) => {
                if (newValue) handleGatewayAdd(newValue);
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  placeholder="Search and select gateways to compare..."
                  variant="outlined"
                  size="small"
                  disabled={selectedGateways.length >= 5}
                  InputProps={{
                    ...params.InputProps,
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon sx={{ fontSize: 18, color: '#64748b' }} />
                      </InputAdornment>
                    ),
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '8px',
                      backgroundColor: '#f8fafc',
                      fontSize: '0.875rem'
                    }
                  }}
                />
              )}
              renderOption={(props, option) => {
                const { key, ...otherProps } = props;
                return (
                  <Box component="li" key={key} {...otherProps} sx={{ p: 1.5 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, width: '100%' }}>
                      <GatewayLogo gatewayName={option.name} size={24} />
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.875rem', color: '#1e293b' }}>
                          {option.name}
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.75rem' }}>
                          {option.total_payment_methods} methods • {option.total_currencies} currencies
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                );
              }}
            />
          </Box>

          {/* Action Buttons */}
          <Box sx={{ display: 'flex', gap: 1.5, mb: 2 }}>
            <Button
              variant="outlined"
              onClick={clearAll}
              startIcon={<ClearIcon sx={{ fontSize: 16 }} />}
              disabled={selectedGateways.length === 0}
              size="small"
              sx={{
                borderColor: '#e2e8f0',
                color: '#64748b',
                background: '#f8fafc',
                borderRadius: '6px',
                textTransform: 'none',
                fontWeight: 500,
                fontSize: '0.75rem',
                px: 1.5,
                py: 0.5,
                '&:hover': {
                  backgroundColor: '#f1f5f9',
                  borderColor: '#cbd5e1',
                  color: '#475569'
                }
              }}
            >
              Clear All
            </Button>
            <Button
              variant="outlined"
              onClick={exportComparison}
              startIcon={<DownloadIcon sx={{ fontSize: 16 }} />}
              disabled={!comparisonData}
              size="small"
              sx={{
                borderColor: '#0f766e',
                color: '#0f766e',
                background: '#f8fafc',
                borderRadius: '6px',
                textTransform: 'none',
                fontWeight: 500,
                fontSize: '0.75rem',
                px: 1.5,
                py: 0.5,
                '&:hover': {
                  backgroundColor: 'rgba(15, 118, 110, 0.1)',
                  borderColor: '#0d9488'
                }
              }}
            >
              Export CSV
            </Button>
          </Box>

          {/* Selected Gateways */}
          {selectedGateways.length > 0 && (
            <Box>
              <Typography variant="body2" sx={{ color: '#64748b', mb: 1, fontSize: '0.875rem' }}>
                Selected ({selectedGateways.length}/5):
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {selectedGateways.map((gateway) => (
                  <Chip
                    key={gateway.name}
                    label={gateway.name}
                    onDelete={() => handleGatewayRemove(gateway.name)}
                    size="small"
                    sx={{
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      color: '#475569',
                      fontSize: '0.75rem',
                      height: '28px',
                      '& .MuiChip-deleteIcon': {
                        fontSize: 16,
                        color: '#64748b'
                      }
                    }}
                  />
                ))}
              </Box>
            </Box>
          )}

          {selectedGateways.length < 2 && (
            <Alert 
              severity="info" 
              sx={{ 
                mt: 2, 
                background: '#f0f9ff',
                border: '1px solid #0ea5e9',
                color: '#0369a1',
                fontSize: '0.875rem',
                '& .MuiAlert-icon': {
                  fontSize: 18
                }
              }}
            >
              Select at least 2 gateways to start comparison
            </Alert>
          )}
        </Paper>

        {/* Comparison Results */}
        {loading && (
          <Paper sx={{ 
            p: 4, 
            borderRadius: '8px',
            background: 'rgba(255, 255, 255, 0.95)',
            border: '1px solid rgba(0, 0, 0, 0.05)',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
            textAlign: 'center'
          }}>
            <CircularProgress />
            <Typography variant="body2" sx={{ mt: 2, color: '#64748b' }}>
              Analyzing gateway comparison... (this might take up to 2 minutes for complex comparisons)
            </Typography>
          </Paper>
        )}
        
        {!loading && errorMessage && (
          <Paper sx={{ 
            p: 4, 
            borderRadius: '8px',
            background: 'rgba(255, 255, 255, 0.95)',
            border: '1px solid #fee2e2',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
            mb: 2
          }}>
            <Alert 
              severity="error"
              sx={{ 
                '& .MuiAlert-icon': { alignItems: 'center' } 
              }}
            >
              <AlertTitle>Error</AlertTitle>
              {errorMessage}
            </Alert>
            <Box sx={{ mt: 2, display: 'flex', justifyContent: 'center' }}>
              <Button 
                variant="outlined"
                color="error"
                onClick={() => {
                  // Retry the same comparison
                  setErrorMessage(null);
                  const fetchComparisonData = async () => {
                    setLoading(true);
                    try {
                      const data = await fetchComparison(selectedGateways.map(g => g.name));
                      setComparisonData(data);
                      setErrorMessage(null);
                    } catch (error) {
                      console.error('Retry comparison failed:', error);
                      setErrorMessage(`Retry failed: ${error.message || 'Unknown error'}`);
                    } finally {
                      setLoading(false);
                    }
                  };
                  fetchComparisonData();
                }}
                sx={{ mr: 1 }}
              >
                Retry Comparison
              </Button>
              <Button 
                variant="text"
                onClick={() => setSelectedGateways([])}
                sx={{ color: '#64748b' }}
              >
                Clear Selection
              </Button>
            </Box>
          </Paper>
        )}

        {comparisonData?.comparison && !loading && (
          <>
            {/* Main Comparison Table */}
            <Paper sx={{ 
              p: 2, 
              mb: 2, 
              borderRadius: '8px',
              background: 'rgba(255, 255, 255, 0.95)',
              border: '1px solid rgba(0, 0, 0, 0.05)',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)'
            }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <CompareIcon sx={{ color: '#64748b', fontSize: 20 }} />
                <Typography variant="h6" sx={{ fontWeight: 600, color: '#1e293b', fontSize: '1.1rem' }}>
                  Comparison Results
                </Typography>
                <Tooltip title="Green checkmarks indicate the best value for each metric">
                  <HelpIcon sx={{ color: '#94a3b8', fontSize: 16 }} />
                </Tooltip>
              </Box>

              <TableContainer sx={{ border: '1px solid #f1f5f9', borderRadius: '6px' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ background: '#f8fafc' }}>
                      <TableCell sx={{ 
                        fontWeight: 600, 
                        color: '#475569', 
                        fontSize: '0.875rem',
                        background: '#f8fafc',
                        borderRight: '1px solid #e2e8f0'
                      }}>
                        Feature
                      </TableCell>
                      {comparisonData.comparison.map((gateway) => (
                        <TableCell 
                          key={gateway.name} 
                          align="center"
                          sx={{ 
                            fontWeight: 600,
                            color: '#475569',
                            fontSize: '0.875rem',
                            background: '#f8fafc',
                            borderRight: '1px solid #f1f5f9'
                          }}
                        >
                          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                            <GatewayLogo gatewayName={gateway.name} size={20} />
                            <span>{gateway.name}</span>
                          </Box>
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {renderFeatureComparison(
                      'Payment Methods',
                      comparisonData.comparison.map(g => g.total_payment_methods),
                      <PaymentIcon sx={{ fontSize: 16, color: '#64748b' }} />
                    )}
                    {renderFeatureComparison(
                      'Currencies',
                      comparisonData.comparison.map(g => g.total_currencies),
                      <CurrencyIcon sx={{ fontSize: 16, color: '#64748b' }} />
                    )}
                    {renderFeatureComparison(
                      'Payment Flows',
                      comparisonData.comparison.map(g => g.total_flows),
                      <FlowIcon sx={{ fontSize: 16, color: '#64748b' }} />
                    )}
                    {renderFeatureComparison(
                      'Regional Coverage',
                      comparisonData.comparison.map(g => g.regional_support?.total_regions || 0),
                      <RegionIcon sx={{ fontSize: 16, color: '#64748b' }} />
                    )}
                    <TableRow>
                      <TableCell colSpan={comparisonData.comparison.length + 1} sx={{ background: '#f8fafc' }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: '#64748b', fontSize: '0.8rem' }}>
                          FEATURES
                        </Typography>
                      </TableCell>
                    </TableRow>
                    {renderFeatureComparison(
                      'No Cost EMI',
                      comparisonData.comparison.map(g => g.features?.no_cost_emi_supported || false),
                      <CheckIcon sx={{ fontSize: 16, color: '#64748b' }} />
                    )}
                    {renderFeatureComparison(
                      'DOTP Enabled',
                      comparisonData.comparison.map(g => g.features?.dotp_enable_flag || false),
                      <CheckIcon sx={{ fontSize: 16, color: '#64748b' }} />
                    )}
                    {renderFeatureComparison(
                      'Access Control',
                      comparisonData.comparison.map(g => g.features?.access_control_allowed || false),
                      <CheckIcon sx={{ fontSize: 16, color: '#64748b' }} />
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>

            {/* PMT Breakdown */}
            <Paper sx={{ 
              p: 2, 
              mb: 2, 
              borderRadius: '8px',
              background: 'rgba(255, 255, 255, 0.95)',
              border: '1px solid rgba(0, 0, 0, 0.05)',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)'
            }}>
              <Typography variant="h6" sx={{ fontWeight: 600, color: '#1e293b', fontSize: '1.1rem', mb: 2 }}>
                Payment Method Types Breakdown
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                {comparisonData.comparison.map((gateway) => (
                  <Box 
                    key={gateway.name}
                    sx={{
                      flex: '1 1 250px',
                      minWidth: 250,
                      border: '1px solid #e2e8f0',
                      borderRadius: '6px',
                      p: 2,
                      background: '#f8fafc'
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                      <GatewayLogo gatewayName={gateway.name} size={20} />
                      <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#1e293b', fontSize: '0.9rem' }}>
                        {gateway.name}
                      </Typography>
                    </Box>
                    {Object.entries(gateway.pmt_breakdown || {}).map(([pmt, count]) => (
                      <Box key={pmt} sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2" sx={{ fontSize: '0.8rem', color: '#475569' }}>
                          {pmt}
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.8rem', color: '#1e293b' }}>
                          {count}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                ))}
              </Box>
            </Paper>

            {/* Payment Methods Comparison */}
            <Paper sx={{ 
              p: 2, 
              mb: 2, 
              borderRadius: '8px',
              background: 'rgba(255, 255, 255, 0.95)',
              border: '1px solid rgba(0, 0, 0, 0.05)',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)'
            }}>
              <Typography variant="h6" sx={{ fontWeight: 600, color: '#1e293b', fontSize: '1.1rem', mb: 2 }}>
                Payment Methods Comparison
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {comparisonData.comparison.map((gateway) => (
                  <Box 
                    key={gateway.name}
                    sx={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '6px',
                      p: 2,
                      background: '#f8fafc'
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                      <GatewayLogo gatewayName={gateway.name} size={20} />
                      <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#1e293b', fontSize: '0.9rem' }}>
                        {gateway.name}
                      </Typography>
                      <Chip 
                        label={`${gateway.total_payment_methods || 0} methods`}
                        size="small"
                        sx={{
                          background: '#f0f9ff',
                          border: '1px solid #0ea5e9',
                          color: '#0369a1',
                          fontSize: '0.7rem',
                          height: '20px'
                        }}
                      />
                    </Box>
                    {gateway.payment_methods_list && gateway.payment_methods_list.length > 0 ? (
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {gateway.payment_methods_list.slice(0, 15).map((method, index) => (
                          <Chip
                            key={index}
                            label={method.name}
                            size="small"
                            sx={{
                              background: '#f8fafc',
                              border: '1px solid #e2e8f0',
                              color: '#475569',
                              fontSize: '0.7rem',
                              height: '24px'
                            }}
                          />
                        ))}
                        {gateway.total_payment_methods > 15 && (
                          <Chip
                            label={`+${gateway.total_payment_methods - 15} more`}
                            size="small"
                            sx={{
                              background: '#f1f5f9',
                              border: '1px solid #cbd5e1',
                              color: '#64748b',
                              fontSize: '0.7rem',
                              height: '24px'
                            }}
                          />
                        )}
                      </Box>
                    ) : (
                      <Typography variant="body2" sx={{ color: '#94a3b8', fontSize: '0.8rem', fontStyle: 'italic' }}>
                        No payment methods data available
                      </Typography>
                    )}
                  </Box>
                ))}
              </Box>
            </Paper>

            
            {/* Regional Coverage Analysis */}
            <Paper sx={{ 
              p: 2, 
              borderRadius: '8px',
              background: 'rgba(255, 255, 255, 0.95)',
              border: '1px solid rgba(0, 0, 0, 0.05)',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)'
            }}>
              <Typography variant="h6" sx={{ fontWeight: 600, color: '#1e293b', fontSize: '1.1rem', mb: 2 }}>
                Regional Coverage Analysis
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {comparisonData.comparison.map((gateway) => (
                  <Box 
                    key={gateway.name}
                    sx={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '6px',
                      p: 2,
                      background: '#f8fafc'
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                      <GatewayLogo gatewayName={gateway.name} size={20} />
                      <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#1e293b', fontSize: '0.9rem' }}>
                        {gateway.name}
                      </Typography>
                      <Chip 
                        label={`${gateway.regional_support?.total_regions || 0} regions`}
                        size="small"
                        sx={{
                          background: '#f0f9ff',
                          border: '1px solid #0ea5e9',
                          color: '#0369a1',
                          fontSize: '0.7rem',
                          height: '20px'
                        }}
                      />
                    </Box>
                    {gateway.regional_support?.regions_list && gateway.regional_support.regions_list.length > 0 ? (
                      <>
                        <Box sx={{ mb: 1.5 }}>
                          <Typography variant="body2" sx={{ fontSize: '0.8rem', color: '#475569', mb: 0.5 }}>
                            <strong>Primary Region:</strong> {gateway.regional_support.strongest_region || 'N/A'}
                          </Typography>
                          <Typography variant="body2" sx={{ fontSize: '0.8rem', color: '#475569' }}>
                            <strong>Overall Confidence:</strong> {gateway.regional_support.overall_confidence || 0}%
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                          {gateway.regional_support.regions_list.slice(0, 10).map((region) => (
                            <Chip
                              key={region}
                              label={region}
                              size="small"
                              sx={{
                                background: '#f8fafc',
                                border: '1px solid #e2e8f0',
                                color: '#475569',
                                fontSize: '0.7rem',
                                height: '28px',
                                fontWeight: 500
                              }}
                            />
                          ))}
                          {gateway.regional_support.total_regions > 10 && (
                            <Chip
                              label={`+${gateway.regional_support.total_regions - 10} more`}
                              size="small"
                              sx={{
                                background: '#f1f5f9',
                                border: '1px solid #cbd5e1',
                                color: '#64748b',
                                fontSize: '0.7rem',
                                height: '24px'
                              }}
                            />
                          )}
                        </Box>
                        {/* Regional Analysis Note */}
                        <Typography variant="caption" sx={{ 
                          display: 'block',
                          mt: 1.5,
                          color: '#64748b',
                          fontSize: '0.7rem',
                          background: '#f8fafc',
                          p: 1,
                          borderRadius: '4px',
                          border: '1px solid #e2e8f0'
                        }}>
                          Regional analysis is based on AI processing of payment method patterns, currency support, and documented regional presence.
                        </Typography>
                      </>
                    ) : (
                      <Typography variant="body2" sx={{ color: '#94a3b8', fontSize: '0.8rem', fontStyle: 'italic' }}>
                        No regional coverage data available in comparison
                      </Typography>
                    )}
                  </Box>
                ))}
              </Box>
            </Paper>
          </>
        )}
      </Box>
    </Box>
  );
}

export default GatewayComparator;
