import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Paper,
  Typography,
  Button,
  Chip,
  Alert,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow
} from '@mui/material';
import {
  ArrowBack as BackIcon,
  Payment as PaymentIcon,
  MonetizationOn as CurrencyIcon,
  CheckCircle as CheckIcon,
  AccountTree as FlowIcon,
  Public as RegionIcon,
  Psychology as AIIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  LocationOn as LocationIcon,
  Assessment as EvidenceIcon
} from '@mui/icons-material';
import { apiService } from '../services/api';
import GatewayLogo from './GatewayLogo';

function GatewayDetail() {
  const { gatewayName } = useParams();
  const navigate = useNavigate();
  const [selectedPMT, setSelectedPMT] = useState('ALL');
  const [expandedCurrencies, setExpandedCurrencies] = useState(new Set());
  const [showAllGatewayCurrencies, setShowAllGatewayCurrencies] = useState(false);
  const [page, setPage] = useState(0);
  const [itemsPerPage] = useState(10);

  // Fetch detailed gateway data
  const { data: gatewayData, isLoading: gatewayLoading } = useQuery({
    queryKey: ['gateway', gatewayName],
    queryFn: () => apiService.getGateway(gatewayName),
    enabled: !!gatewayName,
    onSuccess: (data) => console.log('Gateway Data:', data)
  });

  // Fetch payment methods
  const { data: paymentMethods, isLoading: pmLoading } = useQuery({
    queryKey: ['paymentMethods', gatewayName],
    queryFn: () => apiService.getPaymentMethodsByGateway(gatewayName),
    enabled: !!gatewayName,
    onSuccess: (data) => {
      console.log('Payment Methods Data Structure:', JSON.stringify(data, null, 2));
    }
  });

  // Fetch payment flows
  const { data: paymentFlows, isLoading: flowsLoading } = useQuery({
    queryKey: ['paymentFlows', gatewayName],
    queryFn: () => apiService.getPaymentFlowsByGateway(gatewayName),
    enabled: !!gatewayName,
    onSuccess: (data) => {
      console.log('Payment Flows Data Structure:', JSON.stringify(data, null, 2));
    }
  });

  // Fetch AI Regional Analysis
  const [refreshingAnalysis, setRefreshingAnalysis] = useState(false);
  const { data: aiRegionalData, isLoading: aiLoading, refetch: refetchAnalysis } = useQuery({
    queryKey: ['aiRegionalAnalysis', gatewayName],
    queryFn: () => apiService.getAIRegionalAnalysis(gatewayName),
    enabled: !!gatewayName,
    onSuccess: (data) => {
      console.log('AI Regional Analysis:', data);
    }
  });
  
  // Function to manually trigger a fresh analysis
  const handleRefreshAnalysis = async () => {
    try {
      setRefreshingAnalysis(true);
      await apiService.triggerAIRegionalAnalysis(gatewayName, 'user');
      await refetchAnalysis();
    } catch (error) {
      console.error('Failed to refresh analysis:', error);
    } finally {
      setRefreshingAnalysis(false);
    }
  };

  if (!gatewayName) {
    return (
      <Paper sx={{ p: 4, textAlign: 'center' }}>
        <Typography variant="h6" color="text.secondary">
          No gateway selected
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Please select a gateway from the overview page
        </Typography>
        <Button 
          variant="contained" 
          onClick={() => navigate('/')} 
          sx={{ mt: 2 }}
          startIcon={<BackIcon />}
        >
          Back to Overview
        </Button>
      </Paper>
    );
  }

  const gateway = gatewayData?.gateway || { gateway_name: gatewayName };

  // Group payment methods by PMT
  const groupedPaymentMethods = {};
  if (paymentMethods) {
    paymentMethods.forEach(pm => {
      const pmt = pm.pmt || 'OTHER';
      if (!groupedPaymentMethods[pmt]) {
        groupedPaymentMethods[pmt] = [];
      }
      groupedPaymentMethods[pmt].push(pm);
    });
  }

  const handleCurrencyExpand = (methodIndex) => {
    const newExpanded = new Set(expandedCurrencies);
    if (newExpanded.has(methodIndex)) {
      newExpanded.delete(methodIndex);
    } else {
      newExpanded.add(methodIndex);
    }
    setExpandedCurrencies(newExpanded);
  };

  const isLoading = gatewayLoading || pmLoading || flowsLoading;

  return (
    <Box sx={{ minHeight: '100vh', background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.02) 0%, rgba(59, 130, 246, 0.03) 50%, rgba(37, 99, 235, 0.01) 100%)' }}>
      <Box sx={{ 
        px: { xs: 2, sm: 4, md: 6, lg: 8 }, 
        py: 2, 
        maxWidth: '1400px',
        mx: 'auto'
      }}>
        {/* Sleek Professional Header */}
        <Paper sx={{ 
          p: 2, 
          mb: 2, 
          borderRadius: '8px',
          background: 'rgba(255, 255, 255, 0.95)',
          border: '1px solid rgba(0, 0, 0, 0.05)',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Button 
              startIcon={<BackIcon sx={{ fontSize: 16 }} />} 
              onClick={() => navigate('/')}
              size="small"
              sx={{ 
                color: '#64748b',
                borderColor: '#e2e8f0',
                background: '#f8fafc',
                borderRadius: '6px',
                textTransform: 'none',
                fontWeight: 500,
                fontSize: '0.75rem',
                px: 1.5,
                py: 0.5,
                minHeight: '32px',
                '&:hover': {
                  backgroundColor: '#f1f5f9',
                  borderColor: '#cbd5e1',
                  color: '#475569'
                }
              }}
              variant="outlined"
            >
              Back
            </Button>
            <GatewayLogo
              gatewayName={gateway.gateway_name}
              size={32}
              sx={{ flexShrink: 0 }}
            />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="h5" sx={{ fontWeight: 600, mb: 0.5, fontSize: '1.4rem', color: '#1e293b' }}>
                {gatewayName}
              </Typography>
              <Typography variant="body2" sx={{ color: '#64748b', fontSize: '0.875rem' }}>
                Gateway Integration Details & Payment Capabilities
              </Typography>
            </Box>
          </Box>
        </Paper>

        {isLoading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
            <CircularProgress size={32} />
          </Box>
        )}

        {/* Compact Stats Grid like Gateway Overview */}
        <Box sx={{ display: 'flex', gap: 1.5, mb: 2, flexWrap: 'wrap' }}>
          <Chip 
            icon={<PaymentIcon sx={{ fontSize: '16px' }} />}
            label={`${paymentMethods?.length || 0} Methods`}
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
            label={`${(() => {
              if (gatewayData?.gateway?.gateway_currencies && Array.isArray(gatewayData.gateway.gateway_currencies) && gatewayData.gateway.gateway_currencies.length > 0) {
                return gatewayData.gateway.gateway_currencies.length;
              }
              return 1; // Default INR is shown when no currencies available
            })()} Currencies`}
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
            icon={<FlowIcon sx={{ fontSize: '16px' }} />}
            label={`${paymentFlows?.length || 0} Flows`}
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
            icon={<RegionIcon sx={{ fontSize: '16px' }} />}
            label={`${gatewayData?.regions?.length || 0} Regions`}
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

        {/* Professional Currency Section */}
        <Paper sx={{ 
          p: 2.5, 
          mb: 2.5, 
          borderRadius: '10px',
          background: 'rgba(255,255,255,0.95)',
          border: '1px solid rgba(0,0,0,0.05)',
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <CurrencyIcon sx={{ mr: 1.5, color: '#0f766e', fontSize: 24 }} />
            <Typography variant="h6" sx={{ fontWeight: 600, color: '#1e293b', fontSize: '1.2rem' }}>
              Gateway Infrastructure Currencies
            </Typography>
          </Box>
          
          <Box sx={{ display: 'flex', gap: 0.7, flexWrap: 'wrap', mb: 2 }}>
            {gatewayData?.gateway?.gateway_currencies && Array.isArray(gatewayData.gateway.gateway_currencies) && gatewayData.gateway.gateway_currencies.length > 0 ? (
              <>
                {(showAllGatewayCurrencies ? gatewayData.gateway.gateway_currencies : gatewayData.gateway.gateway_currencies.slice(0, 15)).map((currency, index) => (
                  <Chip 
                    key={index}
                    label={currency}
                    size="small"
                    sx={{ 
                      fontWeight: 500,
                      fontSize: '0.8rem',
                      height: '26px',
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      color: '#475569',
                      '&:hover': {
                        background: '#f1f5f9',
                        borderColor: '#cbd5e1'
                      }
                    }}
                  />
                ))}
                
                {gatewayData.gateway.gateway_currencies.length > 15 && (
                  <Button
                    size="small"
                    onClick={() => setShowAllGatewayCurrencies(!showAllGatewayCurrencies)}
                    sx={{
                      textTransform: 'none',
                      fontWeight: 500,
                      fontSize: '0.65rem',
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      color: '#64748b',
                      borderRadius: '12px',
                      minWidth: 'auto',
                      px: 1.5,
                      py: 0.25,
                      height: '24px',
                      minHeight: '24px',
                      '&:hover': {
                        background: '#f1f5f9',
                        borderColor: '#cbd5e1',
                        color: '#475569'
                      }
                    }}
                    endIcon={showAllGatewayCurrencies ? <ExpandLessIcon sx={{ fontSize: 14 }} /> : <ExpandMoreIcon sx={{ fontSize: 14 }} />}
                  >
                    {showAllGatewayCurrencies 
                      ? 'Show Less' 
                      : `+${gatewayData.gateway.gateway_currencies.length - 15} More`
                    }
                  </Button>
                )}
              </>
            ) : (
              <Typography 
                variant="body2" 
                sx={{ 
                  color: '#64748b',
                  fontStyle: 'italic',
                  fontSize: '0.85rem'
                }}
              >
                No gateway-level currency data available
              </Typography>
            )}
          </Box>
          
          <Typography variant="caption" color="text.secondary" sx={{ 
            fontSize: '0.75rem',
            display: 'block',
            background: '#f8fafc',
            p: 1.2,
            borderRadius: '6px',
            border: '1px solid #e2e8f0'
          }}>
            • Gateway infrastructure capability (not individual payment method configuration)
          </Typography>
        </Paper>

        {/* Professional Integration Status */}
        <Paper sx={{ 
          p: 2, 
          mb: 2.5, 
          borderRadius: '10px',
          background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.1) 0%, rgba(22, 163, 74, 0.05) 100%)',
          border: '1px solid rgba(34, 197, 94, 0.2)'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <CheckIcon sx={{ color: '#059669', fontSize: 20 }} />
            <Typography variant="body1" sx={{ fontWeight: 600, color: '#059669', fontSize: '0.9rem' }}>
              Integration Status: Active
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ ml: 'auto', fontSize: '0.75rem' }}>
              Last refresh: 9/28/2025
            </Typography>
          </Box>
        </Paper>


        {/* Payment Methods by Type Section */}
        <Paper sx={{ 
          p: 2, 
          mb: 2, 
          borderRadius: '8px',
          background: 'rgba(255, 255, 255, 0.95)',
          border: '1px solid rgba(0, 0, 0, 0.05)',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <PaymentIcon sx={{ mr: 1.5, color: '#64748b', fontSize: 20 }} />
            <Typography variant="h6" sx={{ fontWeight: 600, color: '#1e293b', fontSize: '1.1rem' }}>
              Payment Methods by Type
            </Typography>
            <Chip 
              label={`${paymentMethods?.length || 0} methods`}
              size="small"
              sx={{ 
                ml: 2,
                background: '#f8fafc', 
                border: '1px solid #e2e8f0',
                color: '#475569',
                fontSize: '0.7rem',
                fontWeight: 500
              }}
            />
          </Box>
          <Box>
            {Object.keys(groupedPaymentMethods).length > 0 ? (
              <Box>
                {/* Filter at Top */}
                <Box sx={{ mb: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Button
                    onClick={() => {setSelectedPMT('ALL'); setPage(0);}}
                    size="small"
                    sx={{
                      background: selectedPMT === 'ALL' ? '#e2e8f0' : '#f8fafc',
                      border: '1px solid #e2e8f0',
                      color: '#475569',
                      borderRadius: '6px',
                      textTransform: 'none',
                      fontSize: '0.7rem',
                      px: 1.5,
                      py: 0.5,
                      minHeight: '28px',
                      '&:hover': {
                        background: '#f1f5f9',
                        borderColor: '#cbd5e1'
                      }
                    }}
                  >
                    ALL ({paymentMethods?.length || 0})
                  </Button>
                  {Object.entries(groupedPaymentMethods).map(([pmt, methods]) => (
                    <Button
                      key={pmt}
                      onClick={() => {setSelectedPMT(pmt); setPage(0);}}
                      size="small"
                      sx={{
                        background: selectedPMT === pmt ? '#e2e8f0' : '#f8fafc',
                        border: '1px solid #e2e8f0',
                        color: '#475569',
                        borderRadius: '6px',
                        textTransform: 'none',
                        fontSize: '0.7rem',
                        px: 1.5,
                        py: 0.5,
                        minHeight: '28px',
                        '&:hover': {
                          background: '#f1f5f9',
                          borderColor: '#cbd5e1'
                        }
                      }}
                    >
                      {pmt} ({methods.length})
                    </Button>
                  ))}
                </Box>

                {/* Payment Methods Table */}
                <TableContainer sx={{ border: '1px solid #f1f5f9', borderRadius: '6px' }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ background: '#f8fafc' }}>
                        <TableCell sx={{ fontWeight: 600, color: '#475569', fontSize: '0.9rem' }}>Payment Method</TableCell>
                        <TableCell sx={{ fontWeight: 600, color: '#475569', fontSize: '0.9rem' }}>Type</TableCell>
                        <TableCell sx={{ fontWeight: 600, color: '#475569', fontSize: '0.9rem' }}>Currencies</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {(() => {
                        const filteredMethods = paymentMethods?.filter(method => selectedPMT === 'ALL' || method.pmt === selectedPMT) || [];
                        const startIndex = page * itemsPerPage;
                        const paginatedMethods = filteredMethods.slice(startIndex, startIndex + itemsPerPage);
                        
                        return paginatedMethods.map((method, index) => {
                          const uniqueKey = `method-${startIndex + index}`;
                          const isExpanded = expandedCurrencies.has(uniqueKey);
                          return (
                            <TableRow key={startIndex + index} sx={{ 
                              '&:hover': { background: '#f8fafc' },
                              '&:last-child td': { borderBottom: 0 }
                            }}>
                              <TableCell>
                                <Box>
                                  <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.95rem', color: '#1e293b' }}>
                                    {method.name}
                                  </Typography>
                                  <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.8rem' }}>
                                    {method.display_name || method.name}
                                  </Typography>
                                </Box>
                              </TableCell>
                              <TableCell>
                                <Chip 
                                  label={method.pmt || 'OTHER'}
                                  size="small"
                                  sx={{
                                    background: '#f8fafc',
                                    border: '1px solid #e2e8f0',
                                    color: '#475569',
                                    fontSize: '0.75rem',
                                    height: '24px',
                                    fontWeight: 500
                                  }}
                                />
                              </TableCell>
                              <TableCell>
                                {method.currencies && method.currencies.length > 0 ? (
                                  <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                                    {(isExpanded ? method.currencies : method.currencies?.slice(0, 3))?.map((currency, i) => (
                                      <Chip 
                                        key={i}
                                        label={currency} 
                                        size="small" 
                                        sx={{
                                          background: '#f8fafc',
                                          border: '1px solid #e2e8f0',
                                          color: '#475569',
                                          fontSize: '0.75rem',
                                          height: '24px',
                                          '&:hover': {
                                            background: '#f1f5f9',
                                            borderColor: '#cbd5e1'
                                          }
                                        }}
                                      />
                                    ))}
                                    {method.currencies?.length > 3 && (
                                      <Chip 
                                        label={isExpanded 
                                          ? "Less" 
                                          : `+${method.currencies.length - 3}`
                                        }
                                        size="small"
                                        onClick={() => handleCurrencyExpand(uniqueKey)}
                                        sx={{ 
                                          cursor: 'pointer',
                                          background: '#f1f5f9',
                                          border: '1px solid #cbd5e1',
                                          color: '#64748b',
                                          fontSize: '0.75rem',
                                          height: '24px',
                                          '&:hover': {
                                            background: '#e2e8f0',
                                            borderColor: '#94a3b8'
                                          }
                                        }}
                                      />
                                    )}
                                  </Box>
                                ) : (
                                  <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.8rem', fontStyle: 'italic' }}>
                                    No currencies
                                  </Typography>
                                )}
                              </TableCell>
                            </TableRow>
                          );
                        });
                      })()}
                    </TableBody>
                  </Table>
                </TableContainer>

                {/* Pagination Controls */}
                {(() => {
                  const filteredMethods = paymentMethods?.filter(method => selectedPMT === 'ALL' || method.pmt === selectedPMT) || [];
                  const totalPages = Math.ceil(filteredMethods.length / itemsPerPage);
                  
                  if (totalPages <= 1) return null;
                  
                  return (
                    <Box sx={{ mt: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.75rem' }}>
                        Showing {page * itemsPerPage + 1}-{Math.min((page + 1) * itemsPerPage, filteredMethods.length)} of {filteredMethods.length} methods
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Button
                          onClick={() => setPage(page - 1)}
                          disabled={page === 0}
                          size="small"
                          sx={{
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            color: '#475569',
                            borderRadius: '4px',
                            textTransform: 'none',
                            fontSize: '0.7rem',
                            px: 1,
                            py: 0.25,
                            minHeight: '24px',
                            '&:hover': {
                              background: '#f1f5f9',
                              borderColor: '#cbd5e1'
                            },
                            '&:disabled': {
                              background: '#f8fafc',
                              color: '#94a3b8'
                            }
                          }}
                        >
                          Previous
                        </Button>
                        <Button
                          onClick={() => setPage(page + 1)}
                          disabled={page >= totalPages - 1}
                          size="small"
                          sx={{
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            color: '#475569',
                            borderRadius: '4px',
                            textTransform: 'none',
                            fontSize: '0.7rem',
                            px: 1,
                            py: 0.25,
                            minHeight: '24px',
                            '&:hover': {
                              background: '#f1f5f9',
                              borderColor: '#cbd5e1'
                            },
                            '&:disabled': {
                              background: '#f8fafc',
                              color: '#94a3b8'
                            }
                          }}
                        >
                          Next
                        </Button>
                      </Box>
                    </Box>
                  );
                })()}
              </Box>
            ) : (
              <Alert severity="info">
                No payment methods data available for this gateway
              </Alert>
            )}
          </Box>
        </Paper>

        {/* Payment Flows Section */}
        <Paper sx={{ 
          p: 2, 
          mb: 2, 
          borderRadius: '8px',
          background: 'rgba(255, 255, 255, 0.95)',
          border: '1px solid rgba(0, 0, 0, 0.05)',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <FlowIcon sx={{ mr: 1.5, color: '#64748b', fontSize: 20 }} />
            <Typography variant="h6" sx={{ fontWeight: 600, color: '#1e293b', fontSize: '1.1rem' }}>
              Payment Flows
            </Typography>
            <Chip 
              label={`${paymentFlows?.length || 0} flows`}
              size="small"
              sx={{ 
                ml: 2,
                background: '#f8fafc', 
                border: '1px solid #e2e8f0',
                color: '#475569',
                fontSize: '0.7rem',
                fontWeight: 500
              }}
            />
          </Box>
          {paymentFlows && Array.isArray(paymentFlows) && paymentFlows.length > 0 ? (
            <TableContainer sx={{ border: '1px solid #f1f5f9', borderRadius: '6px' }}>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ background: '#f8fafc' }}>
                    <TableCell sx={{ fontWeight: 600, color: '#475569', fontSize: '0.9rem' }}>Flow Name</TableCell>
                    <TableCell sx={{ fontWeight: 600, color: '#475569', fontSize: '0.9rem' }}>Payment Method</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {paymentFlows.map((flow, index) => (
                    <TableRow key={index} sx={{ 
                      '&:hover': { background: '#f8fafc' },
                      '&:last-child td': { borderBottom: 0 }
                    }}>
                      <TableCell>
                        <Typography variant="body2" fontWeight="bold" sx={{ fontSize: '0.95rem' }}>
                          {flow.flow_name || flow.name || flow.flow_name || "Unknown Flow"}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={flow.payment_method || "ANY"}
                          size="small"
                          sx={{
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            color: '#475569',
                            fontSize: '0.75rem',
                            height: '24px',
                            fontWeight: 500
                          }}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <Alert severity="info" sx={{ fontSize: '0.85rem' }}>
              No payment flows data available for this gateway
            </Alert>
          )}
        </Paper>

            {/* AI Regional Analysis */}
            <Paper sx={{ 
              p: 2, 
              mb: 2, 
              borderRadius: '8px',
              background: 'rgba(255, 255, 255, 0.95)',
              border: '1px solid rgba(0, 0, 0, 0.05)',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)'
            }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2, justifyContent: 'space-between' }}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <AIIcon sx={{ mr: 1.5, color: '#64748b', fontSize: 20 }} />
                  <Typography variant="h6" sx={{ fontWeight: 600, color: '#1e293b', fontSize: '1.1rem' }}>
                    AI Regional Analysis
                  </Typography>
                  
                  {/* Show confidence score if available */}
                  {!aiLoading && !refreshingAnalysis && aiRegionalData && (
                    <Chip
                      label={`Confidence: ${aiRegionalData.confidence_score || aiRegionalData.analysis_data?.confidence_score || 0}%`}
                      size="small"
                      sx={{
                        ml: 1.5,
                        background: '#f0fdf4',
                        border: '1px solid #dcfce7',
                        color: '#16a34a',
                        fontSize: '0.75rem',
                        height: '24px',
                        fontWeight: 600
                      }}
                    />
                  )}
                </Box>
                {!aiLoading && !refreshingAnalysis && (
                  <Button
                    onClick={handleRefreshAnalysis}
                    size="small"
                    variant="outlined"
                    startIcon={<ExpandLessIcon sx={{ fontSize: 14, transform: 'rotate(45deg)' }} />}
                    sx={{
                      textTransform: 'none',
                      fontWeight: 500,
                      fontSize: '0.7rem',
                      border: '1px solid #e2e8f0',
                      color: '#475569',
                      padding: '4px 8px',
                      '&:hover': {
                        borderColor: '#cbd5e1',
                        background: '#f1f5f9'
                      }
                    }}
                  >
                    Refresh Analysis
                  </Button>
                )}
              </Box>
          
          {(aiLoading || refreshingAnalysis) ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 3, justifyContent: 'center' }}>
              <CircularProgress size={20} />
              <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.85rem' }}>
                {refreshingAnalysis ? 'Refreshing analysis...' : 'Analyzing regional coverage...'}
              </Typography>
            </Box>
          ) : aiRegionalData && !aiRegionalData.error ? (
            <Box>
              {/* Summary and Confidence Score */}
              {(aiRegionalData.analysis_summary || aiRegionalData.analysis_data?.summary) && (
                <Box sx={{ mb: 3, p: 2, background: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                  <Typography variant="body1" sx={{ mb: 1.5, fontSize: '0.95rem', color: '#1e293b', fontWeight: 600 }}>
                    Summary
                  </Typography>
                  <Typography variant="body2" sx={{ fontSize: '0.85rem', color: '#475569', mb: 2, lineHeight: 1.5 }}>
                    {aiRegionalData.analysis_data?.summary || aiRegionalData.analysis_summary}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', mt: 1, flexWrap: 'wrap' }}>
                    <Chip
                      label={`Confidence: ${aiRegionalData.confidence_score || aiRegionalData.analysis_data?.confidence_score || 0}%`}
                      size="small"
                      sx={{
                        background: '#f0fdf4',
                        border: '1px solid #dcfce7',
                        color: '#16a34a',
                        fontWeight: 500
                      }}
                    />
                    {aiRegionalData.updated_at && (
                      <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.7rem' }}>
                        Last analyzed: {new Date(aiRegionalData.updated_at).toLocaleString()}
                      </Typography>
                    )}
                    {aiRegionalData.is_cached && (
                      <Chip
                        label="Cached"
                        size="small"
                        sx={{
                          background: '#eff6ff',
                          border: '1px solid #dbeafe',
                          color: '#3b82f6',
                          fontSize: '0.65rem',
                          height: '18px'
                        }}
                      />
                    )}
                  </Box>
                </Box>
              )}
              
              {/* Regional Presence Sections */}
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
                {/* Check for the new JSON format first */}
                {aiRegionalData.analysis_data?.regional_presence ? (
                  // New format - regional_presence object
                  <>
                    {/* SEA Countries */}
                    {aiRegionalData.analysis_data.regional_presence.SEA?.presence && 
                     aiRegionalData.analysis_data.regional_presence.SEA.countries?.length > 0 && (
                      <Box sx={{ p: 2, border: '1px solid #e2e8f0', borderRadius: '6px' }}>
                        <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center' }}>
                          <LocationIcon sx={{ mr: 1, fontSize: 16, color: '#64748b' }} />
                          Southeast Asia
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                          {aiRegionalData.analysis_data.regional_presence.SEA.countries.map((country, idx) => (
                            <Chip
                              key={idx}
                              label={country.country}
                              size="small"
                              sx={{
                                background: '#f1f5f9',
                                color: '#334155',
                                fontSize: '0.75rem',
                                height: '24px'
                              }}
                              title={country.evidence}
                            />
                          ))}
                        </Box>
                        {aiRegionalData.analysis_data.regional_presence.SEA.note && (
                          <Typography variant="caption" sx={{ mt: 1, display: 'block', fontSize: '0.75rem', color: '#64748b' }}>
                            {aiRegionalData.analysis_data.regional_presence.SEA.note}
                          </Typography>
                        )}
                      </Box>
                    )}
                    
                    {/* MENA Countries */}
                    {aiRegionalData.analysis_data.regional_presence.MENA?.presence && 
                     aiRegionalData.analysis_data.regional_presence.MENA.countries?.length > 0 && (
                      <Box sx={{ p: 2, border: '1px solid #e2e8f0', borderRadius: '6px' }}>
                        <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center' }}>
                          <LocationIcon sx={{ mr: 1, fontSize: 16, color: '#64748b' }} />
                          Middle East & North Africa
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                          {aiRegionalData.analysis_data.regional_presence.MENA.countries.map((country, idx) => (
                            <Chip
                              key={idx}
                              label={country.country}
                              size="small"
                              sx={{
                                background: '#f1f5f9',
                                color: '#334155',
                                fontSize: '0.75rem',
                                height: '24px'
                              }}
                              title={country.evidence}
                            />
                          ))}
                        </Box>
                        {aiRegionalData.analysis_data.regional_presence.MENA.note && (
                          <Typography variant="caption" sx={{ mt: 1, display: 'block', fontSize: '0.75rem', color: '#64748b' }}>
                            {aiRegionalData.analysis_data.regional_presence.MENA.note}
                          </Typography>
                        )}
                      </Box>
                    )}
                    
                    {/* APAC Countries */}
                    {aiRegionalData.analysis_data.regional_presence.APAC?.presence && 
                     aiRegionalData.analysis_data.regional_presence.APAC.countries?.length > 0 && (
                      <Box sx={{ p: 2, border: '1px solid #e2e8f0', borderRadius: '6px' }}>
                        <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center' }}>
                          <LocationIcon sx={{ mr: 1, fontSize: 16, color: '#64748b' }} />
                          Asia-Pacific
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                          {aiRegionalData.analysis_data.regional_presence.APAC.countries.map((country, idx) => (
                            <Chip
                              key={idx}
                              label={country.country}
                              size="small"
                              sx={{
                                background: '#f1f5f9',
                                color: '#334155',
                                fontSize: '0.75rem',
                                height: '24px'
                              }}
                              title={country.evidence}
                            />
                          ))}
                        </Box>
                        {aiRegionalData.analysis_data.regional_presence.APAC.note && (
                          <Typography variant="caption" sx={{ mt: 1, display: 'block', fontSize: '0.75rem', color: '#64748b' }}>
                            {aiRegionalData.analysis_data.regional_presence.APAC.note}
                          </Typography>
                        )}
                      </Box>
                    )}
                    
                    {/* India */}
                    {aiRegionalData.analysis_data.regional_presence.India?.presence && 
                     aiRegionalData.analysis_data.regional_presence.India.countries?.length > 0 && (
                      <Box sx={{ p: 2, border: '1px solid #e2e8f0', borderRadius: '6px' }}>
                        <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center' }}>
                          <LocationIcon sx={{ mr: 1, fontSize: 16, color: '#64748b' }} />
                          India
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                          {aiRegionalData.analysis_data.regional_presence.India.countries.map((country, idx) => (
                            <Chip
                              key={idx}
                              label={country.country}
                              size="small"
                              sx={{
                                background: '#f0fdf4',
                                color: '#16a34a',
                                border: '1px solid #dcfce7',
                                fontSize: '0.75rem',
                                height: '24px',
                                fontWeight: 500
                              }}
                              title={country.evidence}
                            />
                          ))}
                        </Box>
                        {aiRegionalData.analysis_data.regional_presence.India.note && (
                          <Typography variant="caption" sx={{ mt: 1, display: 'block', fontSize: '0.75rem', color: '#64748b' }}>
                            {aiRegionalData.analysis_data.regional_presence.India.note}
                          </Typography>
                        )}
                      </Box>
                    )}
                    
                    {/* LATAM Countries */}
                    {aiRegionalData.analysis_data.regional_presence.LATAM?.presence && 
                     aiRegionalData.analysis_data.regional_presence.LATAM.countries?.length > 0 && (
                      <Box sx={{ p: 2, border: '1px solid #e2e8f0', borderRadius: '6px' }}>
                        <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center' }}>
                          <LocationIcon sx={{ mr: 1, fontSize: 16, color: '#64748b' }} />
                          Latin America
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                          {aiRegionalData.analysis_data.regional_presence.LATAM.countries.map((country, idx) => (
                            <Chip
                              key={idx}
                              label={country.country}
                              size="small"
                              sx={{
                                background: '#f1f5f9',
                                color: '#334155',
                                fontSize: '0.75rem',
                                height: '24px'
                              }}
                              title={country.evidence}
                            />
                          ))}
                        </Box>
                        {aiRegionalData.analysis_data.regional_presence.LATAM.note && (
                          <Typography variant="caption" sx={{ mt: 1, display: 'block', fontSize: '0.75rem', color: '#64748b' }}>
                            {aiRegionalData.analysis_data.regional_presence.LATAM.note}
                          </Typography>
                        )}
                      </Box>
                    )}
                    
                    {/* Europe Countries */}
                    {aiRegionalData.analysis_data.regional_presence.Europe?.presence && 
                     aiRegionalData.analysis_data.regional_presence.Europe.countries?.length > 0 && (
                      <Box sx={{ p: 2, border: '1px solid #e2e8f0', borderRadius: '6px' }}>
                        <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center' }}>
                          <LocationIcon sx={{ mr: 1, fontSize: 16, color: '#64748b' }} />
                          Europe
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                          {aiRegionalData.analysis_data.regional_presence.Europe.countries.map((country, idx) => (
                            <Chip
                              key={idx}
                              label={country.country}
                              size="small"
                              sx={{
                                background: '#f1f5f9',
                                color: '#334155',
                                fontSize: '0.75rem',
                                height: '24px'
                              }}
                              title={country.evidence}
                            />
                          ))}
                        </Box>
                        {aiRegionalData.analysis_data.regional_presence.Europe.note && (
                          <Typography variant="caption" sx={{ mt: 1, display: 'block', fontSize: '0.75rem', color: '#64748b' }}>
                            {aiRegionalData.analysis_data.regional_presence.Europe.note}
                          </Typography>
                        )}
                      </Box>
                    )}
                  </>
                ) : (
                  // Old format with sea_countries, mena_countries, etc.
                  <>
                    {/* SEA Countries */}
                    {aiRegionalData.sea_countries && aiRegionalData.sea_countries.length > 0 && (
                      <Box sx={{ p: 2, border: '1px solid #e2e8f0', borderRadius: '6px' }}>
                        <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center' }}>
                          <LocationIcon sx={{ mr: 1, fontSize: 16, color: '#64748b' }} />
                          Southeast Asia
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                          {aiRegionalData.sea_countries.map((country, idx) => (
                            <Chip
                              key={idx}
                              label={country.country}
                              size="small"
                              sx={{
                                background: '#f1f5f9',
                                color: '#334155',
                                fontSize: '0.75rem',
                                height: '24px'
                              }}
                              title={country.details}
                            />
                          ))}
                        </Box>
                      </Box>
                    )}
                    
                    {/* MENA Countries */}
                    {aiRegionalData.mena_countries && aiRegionalData.mena_countries.length > 0 && (
                      <Box sx={{ p: 2, border: '1px solid #e2e8f0', borderRadius: '6px' }}>
                        <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center' }}>
                          <LocationIcon sx={{ mr: 1, fontSize: 16, color: '#64748b' }} />
                          Middle East & North Africa
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                          {aiRegionalData.mena_countries.map((country, idx) => (
                            <Chip
                              key={idx}
                              label={country.country}
                              size="small"
                              sx={{
                                background: '#f1f5f9',
                                color: '#334155',
                                fontSize: '0.75rem',
                                height: '24px'
                              }}
                              title={country.details}
                            />
                          ))}
                        </Box>
                      </Box>
                    )}
                    
                    {/* APAC Countries */}
                    {aiRegionalData.apac_countries && aiRegionalData.apac_countries.length > 0 && (
                      <Box sx={{ p: 2, border: '1px solid #e2e8f0', borderRadius: '6px' }}>
                        <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center' }}>
                          <LocationIcon sx={{ mr: 1, fontSize: 16, color: '#64748b' }} />
                          Asia-Pacific
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                          {aiRegionalData.apac_countries.map((country, idx) => (
                            <Chip
                              key={idx}
                              label={country.country}
                              size="small"
                              sx={{
                                background: '#f1f5f9',
                                color: '#334155',
                                fontSize: '0.75rem',
                                height: '24px'
                              }}
                              title={country.details}
                            />
                          ))}
                        </Box>
                      </Box>
                    )}
                    
                    {/* India */}
                    {aiRegionalData.india_presence && aiRegionalData.india_presence.present && (
                      <Box sx={{ p: 2, border: '1px solid #e2e8f0', borderRadius: '6px' }}>
                        <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center' }}>
                          <LocationIcon sx={{ mr: 1, fontSize: 16, color: '#64748b' }} />
                          India
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                          <Chip
                            label="India"
                            size="small"
                            sx={{
                              background: '#f0fdf4',
                              color: '#16a34a',
                              border: '1px solid #dcfce7',
                              fontSize: '0.75rem',
                              height: '24px',
                              fontWeight: 500
                            }}
                            title={aiRegionalData.india_presence.details}
                          />
                        </Box>
                        {aiRegionalData.india_presence.details && (
                          <Typography variant="caption" sx={{ mt: 1, display: 'block', fontSize: '0.75rem', color: '#64748b' }}>
                            {aiRegionalData.india_presence.details}
                          </Typography>
                        )}
                      </Box>
                    )}
                    
                    {/* LATAM Countries */}
                    {aiRegionalData.latam_countries && aiRegionalData.latam_countries.length > 0 && (
                      <Box sx={{ p: 2, border: '1px solid #e2e8f0', borderRadius: '6px' }}>
                        <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center' }}>
                          <LocationIcon sx={{ mr: 1, fontSize: 16, color: '#64748b' }} />
                          Latin America
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                          {aiRegionalData.latam_countries.map((country, idx) => (
                            <Chip
                              key={idx}
                              label={country.country}
                              size="small"
                              sx={{
                                background: '#f1f5f9',
                                color: '#334155',
                                fontSize: '0.75rem',
                                height: '24px'
                              }}
                              title={country.details}
                            />
                          ))}
                        </Box>
                      </Box>
                    )}
                    
                    {/* Europe Countries */}
                    {aiRegionalData.europe_countries && aiRegionalData.europe_countries.length > 0 && (
                      <Box sx={{ p: 2, border: '1px solid #e2e8f0', borderRadius: '6px' }}>
                        <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center' }}>
                          <LocationIcon sx={{ mr: 1, fontSize: 16, color: '#64748b' }} />
                          Europe
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                          {aiRegionalData.europe_countries.map((country, idx) => (
                            <Chip
                              key={idx}
                              label={country.country}
                              size="small"
                              sx={{
                                background: '#f1f5f9',
                                color: '#334155',
                                fontSize: '0.75rem',
                                height: '24px'
                              }}
                              title={country.details}
                            />
                          ))}
                        </Box>
                      </Box>
                    )}
                    
                    {/* Other Regions */}
                    {aiRegionalData.other_regions && aiRegionalData.other_regions.length > 0 && (
                      <Box sx={{ p: 2, border: '1px solid #e2e8f0', borderRadius: '6px' }}>
                        <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center' }}>
                          <LocationIcon sx={{ mr: 1, fontSize: 16, color: '#64748b' }} />
                          Other Regions
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                          {aiRegionalData.other_regions.map((region, idx) => (
                            <Chip
                              key={idx}
                              label={region}
                              size="small"
                              sx={{
                                background: '#f1f5f9',
                                color: '#334155',
                                fontSize: '0.75rem',
                                height: '24px'
                              }}
                            />
                          ))}
                        </Box>
                      </Box>
                    )}
                  </>
                )}
              </Box>
              
              {/* No Regions Found */}
              {(!aiRegionalData.sea_countries || aiRegionalData.sea_countries.length === 0) && 
               (!aiRegionalData.mena_countries || aiRegionalData.mena_countries.length === 0) &&
               (!aiRegionalData.apac_countries || aiRegionalData.apac_countries.length === 0) &&
               (!aiRegionalData.india_presence || !aiRegionalData.india_presence.present) &&
               (!aiRegionalData.latam_countries || aiRegionalData.latam_countries.length === 0) &&
               (!aiRegionalData.europe_countries || aiRegionalData.europe_countries.length === 0) &&
               (!aiRegionalData.other_regions || aiRegionalData.other_regions.length === 0) && (
                <Box sx={{ mt: 2, p: 2, background: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                  <Typography variant="body2" sx={{ color: '#64748b', fontSize: '0.85rem', fontStyle: 'italic' }}>
                    No specific regional presence detected. This gateway may not have sufficient currency data or payment methods to determine regional coverage.
                  </Typography>
                </Box>
              )}
            </Box>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, p: 3 }}>
              <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.85rem', fontStyle: 'italic' }}>
                {aiRegionalData?.error || 'No AI regional analysis available'}
              </Typography>
              <Button
                onClick={handleRefreshAnalysis}
                size="small"
                variant="contained"
                disabled={refreshingAnalysis}
                sx={{
                  textTransform: 'none',
                  fontWeight: 500,
                  fontSize: '0.75rem',
                  py: 0.5
                }}
              >
                Generate Analysis
              </Button>
            </Box>
          )}
        </Paper> 
        
        {/* Regions Section */}
        <Paper sx={{ 
          p: 2, 
          mb: 2.5, 
          borderRadius: '8px',
          background: 'rgba(255, 255, 255, 0.95)',
          border: '1px solid rgba(0, 0, 0, 0.05)',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <RegionIcon sx={{ mr: 1.5, color: '#64748b', fontSize: 20 }} />
            <Typography variant="h6" sx={{ fontWeight: 600, color: '#1e293b', fontSize: '1.1rem' }}>
              Gateway Regions
            </Typography>
            <Chip 
              label={`${gatewayData?.regions?.length || 0} regions`}
              size="small"
              sx={{ 
                ml: 2,
                background: '#f8fafc', 
                border: '1px solid #e2e8f0',
                color: '#475569',
                fontSize: '0.7rem',
                fontWeight: 500
              }}
            />
            
            {/* Add confidence score from regional analysis to this section too */}
            {aiRegionalData && !aiLoading && (
              <Chip 
                label={`Confidence: ${aiRegionalData.confidence_score || aiRegionalData.analysis_data?.confidence_score || 0}%`}
                size="small"
                sx={{ 
                  ml: 1,
                  background: '#f0fdf4',
                  border: '1px solid #dcfce7',
                  color: '#16a34a',
                  fontSize: '0.7rem',
                  height: '24px',
                  fontWeight: 600
                }}
              />
            )}
          </Box>
          
          {gatewayData?.regions && gatewayData.regions.length > 0 ? (
            <TableContainer sx={{ border: '1px solid #f1f5f9', borderRadius: '6px' }}>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ background: '#f8fafc' }}>
                    <TableCell sx={{ fontWeight: 600, color: '#475569', fontSize: '0.9rem' }}>Region</TableCell>
                    <TableCell sx={{ fontWeight: 600, color: '#475569', fontSize: '0.9rem' }}>Status</TableCell>
                    <TableCell sx={{ fontWeight: 600, color: '#475569', fontSize: '0.9rem' }}>Evidence</TableCell>
                    <TableCell sx={{ fontWeight: 600, color: '#475569', fontSize: '0.9rem' }}>Currencies</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {gatewayData.regions.map((region, index) => (
                    <TableRow key={index} sx={{ 
                      '&:hover': { background: '#f8fafc' },
                      '&:last-child td': { borderBottom: 0 }
                    }}>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                          <LocationIcon sx={{ mr: 1, fontSize: 16, color: '#64748b' }} />
                          <Typography variant="body2" sx={{ fontWeight: 500, fontSize: '0.9rem' }}>
                            {region.region}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={region.status} 
                          size="small"
                          sx={{
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            color: '#64748b',
                            fontSize: '0.75rem',
                            height: '24px',
                            fontWeight: 500
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                          <EvidenceIcon sx={{ mr: 1, fontSize: 16, color: '#64748b' }} />
                          <Typography variant="body2" sx={{ fontSize: '0.85rem', color: '#475569' }}>
                            {region.reason || 'Not specified'}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                          {region.all_currencies && region.all_currencies.slice(0, 3).map((currency, i) => (
                            <Chip 
                              key={i}
                              label={currency} 
                              size="small" 
                              sx={{
                                background: '#f8fafc',
                                border: '1px solid #e2e8f0',
                                color: '#475569',
                                fontSize: '0.75rem',
                                height: '24px',
                                fontWeight: 400,
                                '&:hover': {
                                  background: '#f1f5f9',
                                  borderColor: '#cbd5e1'
                                }
                              }}
                            />
                          ))}
                          {region.all_currencies && region.all_currencies.length > 3 && (
                            <Chip 
                              label={`+${region.all_currencies.length - 3}`}
                              size="small"
                              variant="outlined"
                              sx={{
                                fontSize: '0.7rem',
                                height: '24px',
                                borderColor: '#e2e8f0',
                                color: '#94a3b8'
                              }}
                            />
                          )}
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <Alert severity="info" sx={{ fontSize: '0.85rem' }}>
              No regional data available for this gateway
            </Alert>
          )}
        </Paper>


       
      </Box>
    </Box>
  );
}

export default GatewayDetail;
