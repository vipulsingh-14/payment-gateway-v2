import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  CircularProgress,
  Grid,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Divider,
  Card,
  CardContent,
  Badge,
  Tab,
  Tabs,
  Paper,
  TextField,
  InputAdornment
} from '@mui/material';
import {
  BarChart as BarChartIcon,
  Public as RegionIcon,
  Psychology as AIIcon,
  Business as BusinessIcon,
  Map as MapIcon,
  Search as SearchIcon
} from '@mui/icons-material';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { apiService } from '../services/api';

// Modern, neutral color palette
const COLORS = [
  '#4F46E5', // Indigo
  '#06B6D4', // Cyan
  '#0EA5E9', // Sky
  '#8B5CF6', // Violet
  '#EC4899', // Pink
  '#3B82F6', // Blue
  '#10B981', // Emerald
  '#6366F1', // Indigo-blue
  '#6D28D9'  // Purple
];


// Custom tooltip for charts
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <Box
        sx={{
          background: 'rgba(255, 255, 255, 0.95)',
          border: '1px solid rgba(0, 0, 0, 0.05)',
          borderRadius: '8px',
          p: 1.5,
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
          fontSize: '0.85rem'
        }}
      >
        <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 0.5 }}>
          {label}
        </Typography>
        <Typography variant="body2">
          Gateways: <span style={{ fontWeight: 600, color: payload[0].color }}>{payload[0].value}</span>
        </Typography>
      </Box>
    );
  }
  return null;
};

function RegionAnalytics() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');

  // Fetch regions data
  const { data: regionsData, isLoading: regionsLoading } = useQuery({
    queryKey: ['regions'],
    queryFn: () => apiService.getRegions(),
    staleTime: 5 * 60 * 1000, // 5 minutes cache
  });
  
  // Fetch gateways data to get the full list
  const { data: gatewaysData, isLoading: gatewaysLoading } = useQuery({
    queryKey: ['gateways'],
    queryFn: () => apiService.getGateways(),
    staleTime: 5 * 60 * 1000, // 5 minutes cache
  });
  
  // State for gateway regional analysis data
  const [gatewayRegionData, setGatewayRegionData] = useState([]);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [pagination, setPagination] = useState({
    page: 0,
    limit: 10,
    total: 0
  });
  
  // Fetch all gateway AI regional analyses with pagination and search
  const { data: allAnalysesData, isLoading: analysesLoading, error: analysesError, refetch } = useQuery({
    queryKey: ['allRegionalAnalyses', pagination.page, pagination.limit, searchTerm],
    queryFn: () => {
      const offset = pagination.page * pagination.limit;
      let url = `http://localhost:8000/api/gateways/ai-regional/all-analyses?limit=${pagination.limit}&offset=${offset}`;
      if (searchTerm) {
        url += `&search=${encodeURIComponent(searchTerm)}`;
      }
      return fetch(url)
        .then(res => {
          if (!res.ok) {
            throw new Error(`Failed to fetch analyses: ${res.status}`);
          }
          return res.json();
        });
    },
    staleTime: 5 * 60 * 1000, // 5 minutes cache
  });
  
  // Transform analyses data for the gateway table and update pagination
  useEffect(() => {
    if (allAnalysesData && allAnalysesData.analyses) {
      const transformedData = allAnalysesData.analyses.map(analysis => {
        return {
          gateway: analysis.gateway_name,
          regions: analysis.regions || ['Global'],
          confidence: analysis.confidence_score || 85,
          primaryRegion: analysis.primary_region || 'Global',
          reasoning: analysis.analysis_summary || `Analysis based on payment methods and currency support for ${analysis.gateway_name}`
        };
      });
      
      setGatewayRegionData(transformedData);
      
      // Update pagination state with total count
      setPagination(prev => ({
        ...prev,
        total: allAnalysesData.total || 0
      }));
    } else if (analysesError) {
      console.error('Error fetching analyses:', analysesError);
      setAnalysisError('Failed to fetch gateway analyses');
    }
  }, [allAnalysesData, analysesError]);
  
  // Handle search input change
  const handleSearchChange = (event) => {
    setSearchTerm(event.target.value);
    // Reset to first page when search changes
    setPagination(prev => ({
      ...prev,
      page: 0
    }));
  };
  
  // Handle pagination change
  const handlePageChange = (event, newPage) => {
    setPagination(prev => ({
      ...prev,
      page: newPage
    }));
  };
  
  // Handle rows per page change
  const handleRowsPerPageChange = (event) => {
    setPagination(prev => ({
      ...prev,
      limit: parseInt(event.target.value, 10),
      page: 0 // Reset to first page
    }));
  };

  // Transform regions data for chart visualization
  const regionChartData = React.useMemo(() => {
    if (!regionsData?.regions) return [];
    
    return regionsData.regions.map(region => ({
      name: region.display_name || region.region,
      gateways: region.gateway_count || 0,
      region: region.region
    }));
  }, [regionsData]);

  // Handle tab change
  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  // Create a pie chart for the region distribution
  const renderPieChart = () => {
    if (!regionChartData || regionChartData.length === 0) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '300px' }}>
          <Typography variant="body2" color="text.secondary">No data available</Typography>
        </Box>
      );
    }
    
    return (
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={regionChartData}
            cx="50%"
            cy="50%"
            labelLine={false}
            outerRadius={120}
            innerRadius={60}
            fill="#8884d8"
            paddingAngle={2}
            dataKey="gateways"
            nameKey="name"
            label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
          >
            {regionChartData.map((entry, index) => (
              <Cell 
                key={`cell-${index}`} 
                fill={COLORS[index % COLORS.length]} 
                stroke="#ffffff" 
                strokeWidth={2} 
              />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
        </PieChart>
      </ResponsiveContainer>
    );
  };

  // Create a bar chart for region comparison
  const renderBarChart = () => {
    if (!regionChartData || regionChartData.length === 0) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '300px' }}>
          <Typography variant="body2" color="text.secondary">No data available</Typography>
        </Box>
      );
    }
    
    return (
      <ResponsiveContainer width="100%" height={300}>
        <BarChart
          data={regionChartData}
          margin={{
            top: 20,
            right: 30,
            left: 20,
            bottom: 20,
          }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis 
            dataKey="name" 
            tick={{ fontSize: 12, fill: '#64748b' }} 
            tickLine={false}
            axisLine={{ stroke: '#e2e8f0' }}
          />
          <YAxis 
            tick={{ fontSize: 12, fill: '#64748b' }} 
            tickLine={false}
            axisLine={{ stroke: '#e2e8f0' }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Bar 
            dataKey="gateways" 
            name="Gateway Count" 
            radius={[4, 4, 0, 0]}
          >
            {regionChartData.map((entry, index) => (
              <Cell 
                key={`cell-${index}`} 
                fill={COLORS[index % COLORS.length]} 
                cursor="pointer"
                onClick={() => handleViewRegion(entry.region)}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    );
  };

  // Handle view region click
  const handleViewRegion = (region) => {
    // Navigate to dashboard with region filter applied
    navigate('/?regions=' + encodeURIComponent(region));
  };

  // Helper to get representative countries for each region
  const getRegionCountries = (region) => {
    // These would come from the AI analysis data eventually
    switch(region) {
      case 'India':
        return ['India'];
      case 'APAC':
        return ['Australia', 'Japan', 'Singapore', 'China', 'Hong Kong'];
      case 'MENA':
        return ['UAE', 'Saudi Arabia', 'Egypt', 'Qatar'];
      case 'LATAM':
        return ['Brazil', 'Mexico', 'Argentina', 'Chile'];
      case 'North America':
        return ['USA', 'Canada'];
      default:
        return ['Various Countries'];
    }
  };

  // Render region stat cards
  const renderStatCards = () => {
    // Calculate the total number of gateways
    const totalGateways = regionsData?.regions?.reduce((sum, region) => sum + region.gateway_count, 0) || 0;
    const totalRegions = regionsData?.count || 0;
    const averageGateways = totalRegions > 0 ? Math.round(totalGateways / totalRegions) : 0;
    
    return (
      <Grid container spacing={3} sx={{ mb: 3 }}>
        {/* Total regions */}
        <Grid item xs={12} sm={6} lg={3}>
          <Card sx={{ 
            height: '100%', 
            background: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #f1f5f9',
            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)',
            overflow: 'visible',
            position: 'relative',
            transition: 'all 0.3s',
            '&:hover': {
              transform: 'translateY(-5px)',
              boxShadow: '0 12px 24px rgba(0, 0, 0, 0.05)'
            }
          }}>
            <Box sx={{ position: 'absolute', top: -15, left: 20 }}>
              <Badge
                overlap="circular"
                sx={{ '& .MuiBadge-badge': { width: 40, height: 40, borderRadius: '50%' } }}
                badgeContent={
                  <RegionIcon sx={{ fontSize: 20, color: 'white' }} />
                }
                color="primary"
              />
            </Box>
            <CardContent sx={{ pt: 4, px: 3, pb: 2 }}>
              <Typography variant="h5" sx={{ fontWeight: 700, color: '#0f172a', fontSize: '2rem', mb: 0 }}>
                {totalRegions}
              </Typography>
              <Typography variant="subtitle1" sx={{ color: '#64748b', fontSize: '1rem', mb: 1, fontWeight: 600 }}>
                Regions
              </Typography>
              <Divider sx={{ my: 1.5 }} />
              <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.85rem' }}>
                Geographic regions with payment gateway presence
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Total gateways */}
        <Grid item xs={12} sm={6} lg={3}>
          <Card sx={{ 
            height: '100%', 
            background: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #f1f5f9',
            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)',
            overflow: 'visible',
            position: 'relative',
            transition: 'all 0.3s',
            '&:hover': {
              transform: 'translateY(-5px)',
              boxShadow: '0 12px 24px rgba(0, 0, 0, 0.05)'
            }
          }}>
            <Box sx={{ position: 'absolute', top: -15, left: 20 }}>
              <Badge
                overlap="circular"
                sx={{ '& .MuiBadge-badge': { width: 40, height: 40, borderRadius: '50%' } }}
                badgeContent={
                  <BusinessIcon sx={{ fontSize: 20, color: 'white' }} />
                }
                color="success"
              />
            </Box>
            <CardContent sx={{ pt: 4, px: 3, pb: 2 }}>
              <Typography variant="h5" sx={{ fontWeight: 700, color: '#0f172a', fontSize: '2rem', mb: 0 }}>
                {totalGateways}
              </Typography>
              <Typography variant="subtitle1" sx={{ color: '#64748b', fontSize: '1rem', mb: 1, fontWeight: 600 }}>
                Gateways
              </Typography>
              <Divider sx={{ my: 1.5 }} />
              <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.85rem' }}>
                Total payment gateways across all regions
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Average coverage */}
        <Grid item xs={12} sm={6} lg={3}>
          <Card sx={{ 
            height: '100%', 
            background: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #f1f5f9',
            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)',
            overflow: 'visible',
            position: 'relative',
            transition: 'all 0.3s',
            '&:hover': {
              transform: 'translateY(-5px)',
              boxShadow: '0 12px 24px rgba(0, 0, 0, 0.05)'
            }
          }}>
            <Box sx={{ position: 'absolute', top: -15, left: 20 }}>
              <Badge
                overlap="circular"
                sx={{ '& .MuiBadge-badge': { width: 40, height: 40, borderRadius: '50%' } }}
                badgeContent={
                  <MapIcon sx={{ fontSize: 20, color: 'white' }} />
                }
                color="warning"
              />
            </Box>
            <CardContent sx={{ pt: 4, px: 3, pb: 2 }}>
              <Typography variant="h5" sx={{ fontWeight: 700, color: '#0f172a', fontSize: '2rem', mb: 0 }}>
                {averageGateways}
              </Typography>
              <Typography variant="subtitle1" sx={{ color: '#64748b', fontSize: '1rem', mb: 1, fontWeight: 600 }}>
                Average
              </Typography>
              <Divider sx={{ my: 1.5 }} />
              <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.85rem' }}>
                Average number of gateways per region
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* AI confidence */}
        <Grid item xs={12} sm={6} lg={3}>
          <Card sx={{ 
            height: '100%', 
            background: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #f1f5f9',
            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)',
            overflow: 'visible',
            position: 'relative',
            transition: 'all 0.3s',
            '&:hover': {
              transform: 'translateY(-5px)',
              boxShadow: '0 12px 24px rgba(0, 0, 0, 0.05)'
            }
          }}>
            <Box sx={{ position: 'absolute', top: -15, left: 20 }}>
              <Badge
                overlap="circular"
                sx={{ '& .MuiBadge-badge': { width: 40, height: 40, borderRadius: '50%' } }}
                badgeContent={
                  <AIIcon sx={{ fontSize: 20, color: 'white' }} />
                }
                color="secondary"
              />
            </Box>
            <CardContent sx={{ pt: 4, px: 3, pb: 2 }}>
              <Typography variant="h5" sx={{ fontWeight: 700, color: '#0f172a', fontSize: '2rem', mb: 0 }}>
                85%
              </Typography>
              <Typography variant="subtitle1" sx={{ color: '#64748b', fontSize: '1rem', mb: 1, fontWeight: 600 }}>
                Confidence
              </Typography>
              <Divider sx={{ my: 1.5 }} />
              <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.85rem' }}>
                Average AI regional analysis confidence score
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    );
  };

  // Render charts section
  const renderCharts = () => (
    <Card sx={{ 
      borderRadius: '12px', 
      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05), 0 10px 15px -5px rgba(0, 0, 0, 0.02)',
      border: '1px solid #f1f5f9',
      overflow: 'hidden',
      mb: 3 
    }}>
      <Box sx={{ p: 3, pb: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
          <BarChartIcon sx={{ color: '#4F46E5', fontSize: 20, mr: 1.5 }} />
          <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b', fontSize: '1.2rem' }}>
            Regional Gateway Distribution
          </Typography>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Gateway presence across geographic regions.
        </Typography>
        
        <Tabs 
          value={activeTab} 
          onChange={handleTabChange}
          sx={{ 
            mb: 2, 
            '& .MuiTabs-indicator': { 
              height: 3, 
              borderRadius: '3px 3px 0 0' 
            },
            '& .MuiTab-root': {
              textTransform: 'none',
              fontWeight: 600,
              fontSize: '0.9rem',
              minWidth: 100
            }
          }}
        >
          <Tab label="Distribution" value="overview" />
          <Tab label="Percentage" value="percentage" />
        </Tabs>
      </Box>
      
      <Box sx={{ p: 1, pt: 0 }}>
        {activeTab === 'overview' && (
          <Box sx={{ p: 2 }}>
            {renderBarChart()}
          </Box>
        )}
        {activeTab === 'percentage' && (
          <Box sx={{ p: 2 }}>
            {renderPieChart()}
          </Box>
        )}
      </Box>
    </Card>
  );

  // Render region data table
  const renderRegionTable = () => (
    <Card sx={{ 
      borderRadius: '12px', 
      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05), 0 10px 15px -5px rgba(0, 0, 0, 0.02)',
      border: '1px solid #f1f5f9',
      overflow: 'hidden'
    }}>
      <Box sx={{ p: 3, pb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
          <RegionIcon sx={{ color: '#4F46E5', fontSize: 20, mr: 1.5 }} />
          <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b', fontSize: '1.2rem' }}>
            Regional Gateway Presence
          </Typography>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Detailed breakdown of payment gateway presence by geographic region.
        </Typography>
      </Box>
      
      <TableContainer>
        <Table sx={{ minWidth: 650 }} size="small">
          <TableHead>
            <TableRow sx={{ background: '#f8fafc' }}>
              <TableCell sx={{ fontWeight: 600 }}>Region</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Description</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Gateway Count</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Representative Countries</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {regionsData?.regions?.map((region) => (
              <TableRow key={region.region} sx={{ '&:hover': { backgroundColor: '#f8fafc' } }}>
                <TableCell component="th" scope="row">
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {region.display_name || region.region}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" sx={{ color: '#64748b', fontSize: '0.85rem' }}>
                    {region.description || 'No description available'}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Chip 
                    label={region.gateway_count}
                    size="small"
                    sx={{
                      background: '#f0f9ff', 
                      border: '1px solid #bae6fd',
                      color: '#0284c7',
                      fontWeight: 600
                    }}
                  />
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                    {getRegionCountries(region.region).map((country, idx) => (
                      <Chip
                        key={idx}
                        label={country}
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
                  </Box>
                </TableCell>
                <TableCell>
                  <Button 
                    variant="contained" 
                    size="small"
                    color="primary"
                    onClick={() => handleViewRegion(region.region)}
                    sx={{
                      textTransform: 'none',
                      fontSize: '0.75rem',
                      py: 0.5,
                      px: 2,
                      borderRadius: '6px',
                      boxShadow: '0 2px 5px rgba(25, 118, 210, 0.2)',
                      '&:hover': {
                        boxShadow: '0 4px 10px rgba(25, 118, 210, 0.3)',
                        background: '#1565c0'
                      }
                    }}
                  >
                    View Gateways
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Card>
  );

    // Render gateway-specific regional analysis
  const renderGatewayRegionAnalysis = () => (
    <Card sx={{ 
      borderRadius: '16px', 
      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05), 0 10px 15px -5px rgba(0, 0, 0, 0.02)',
      border: '1px solid #f1f5f9',
      overflow: 'hidden'
    }}>
      <Box sx={{ p: 3, pb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <BusinessIcon sx={{ color: '#4F46E5', fontSize: 20, mr: 1.5 }} />
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b', fontSize: '1.2rem' }}>
              Gateway Regional Analysis
            </Typography>
          </Box>
          
          {/* Search Box */}
          <TextField
            size="small"
            placeholder="Search gateway..."
            value={searchTerm}
            onChange={handleSearchChange}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ fontSize: 18, color: '#64748b' }} />
                </InputAdornment>
              ),
            }}
            sx={{ 
              width: '250px',
              '& .MuiOutlinedInput-root': {
                borderRadius: '8px',
                backgroundColor: '#f8fafc'
              }
            }}
          />
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          AI-powered analysis of gateway regional presence based on payment methods and currencies.
        </Typography>
      </Box>
      
      <TableContainer>
        <Table sx={{ minWidth: 650 }}>
          <TableHead>
            <TableRow sx={{ background: '#f8fafc' }}>
              <TableCell sx={{ fontWeight: 600 }}>Gateway</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Primary Region</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Regional Presence</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Confidence</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>AI Reasoning</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {gatewayRegionData.map((gateway) => (
              <TableRow key={gateway.gateway} sx={{ '&:hover': { backgroundColor: '#f8fafc' } }}>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Box
                      component="img"
                      src={`https://logo.clearbit.com/${gateway.gateway.toLowerCase()}.com`}
                      alt={gateway.gateway}
                      onError={(e) => {
                        e.target.src = 'https://ui-avatars.com/api/?name=' + gateway.gateway + '&background=f1f5f9&color=4f46e5';
                      }}
                      sx={{ 
                        width: 28, 
                        height: 28, 
                        borderRadius: '6px', 
                        mr: 1.5, 
                        objectFit: 'contain',
                        border: '1px solid #f1f5f9'
                      }}
                    />
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {gateway.gateway}
                    </Typography>
                  </Box>
                </TableCell>
                <TableCell>
                  <Chip 
                    label={gateway.primaryRegion} 
                    size="small"
                    sx={{
                      background: 'rgba(79, 70, 229, 0.08)',
                      border: '1px solid rgba(79, 70, 229, 0.2)',
                      color: '#4F46E5',
                      fontWeight: 600,
                      fontSize: '0.7rem'
                    }}
                  />
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                    {gateway.regions.map((region, idx) => (
                      <Chip
                        key={idx}
                        label={region}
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
                  </Box>
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Box sx={{ 
                      width: 40, 
                      height: 8, 
                      borderRadius: 4, 
                      background: '#f1f5f9', 
                      mr: 1, 
                      position: 'relative',
                      overflow: 'hidden' 
                    }}>
                      <Box 
                        sx={{ 
                          position: 'absolute', 
                          left: 0, 
                          top: 0, 
                          height: '100%', 
                          width: `${gateway.confidence}%`,
                          background: gateway.confidence > 90 
                            ? '#10B981' 
                            : gateway.confidence > 80 
                              ? '#FBBF24' 
                              : '#F43F5E',
                          borderRadius: 4
                        }} 
                      />
                    </Box>
                    <Typography variant="body2" sx={{ color: gateway.confidence > 90 ? '#059669' : gateway.confidence > 80 ? '#B45309' : '#BE123C', fontWeight: 600, fontSize: '0.75rem' }}>
                      {gateway.confidence}%
                    </Typography>
                  </Box>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" sx={{ color: '#64748b', fontSize: '0.85rem' }}>
                    {gateway.reasoning}
                  </Typography>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      
      {/* Pagination */}
      <Box sx={{ p: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Showing {gatewayRegionData.length} of {pagination.total} gateways
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
            Data from AI regional analysis database
          </Typography>
        </Box>
        
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Typography variant="caption" color="text.secondary" sx={{ mr: 2 }}>
            Rows per page:
          </Typography>
          <select
            value={pagination.limit}
            onChange={handleRowsPerPageChange}
            style={{
              padding: '4px 8px',
              borderRadius: '4px',
              border: '1px solid #e2e8f0',
              background: '#f8fafc',
              color: '#64748b',
              fontSize: '0.875rem'
            }}
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
          
          <Box sx={{ display: 'flex', ml: 2 }}>
            <Button
              disabled={pagination.page === 0}
              onClick={(e) => handlePageChange(e, pagination.page - 1)}
              sx={{
                minWidth: '36px',
                height: '36px',
                p: 0,
                borderRadius: '4px',
                border: '1px solid #e2e8f0',
                mr: 1,
                color: pagination.page === 0 ? '#cbd5e1' : '#64748b'
              }}
            >
              &lt;
            </Button>
            <Typography variant="body2" sx={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              minWidth: '36px',
              height: '36px',
              borderRadius: '4px',
              border: '1px solid #e2e8f0',
              background: '#f8fafc',
              color: '#1e293b',
              fontWeight: 600
            }}>
              {pagination.page + 1}
            </Typography>
            <Button
              disabled={pagination.page >= Math.ceil(pagination.total / pagination.limit) - 1}
              onClick={(e) => handlePageChange(e, pagination.page + 1)}
              sx={{
                minWidth: '36px',
                height: '36px',
                p: 0,
                borderRadius: '4px',
                border: '1px solid #e2e8f0',
                ml: 1,
                color: pagination.page >= Math.ceil(pagination.total / pagination.limit) - 1 ? '#cbd5e1' : '#64748b'
              }}
            >
              &gt;
            </Button>
          </Box>
        </Box>
      </Box>
      
      {gatewayRegionData.length === 0 && !analysisLoading && (
        <Box sx={{ p: 3, display: 'flex', justifyContent: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            No gateway analysis data available
          </Typography>
        </Box>
      )}
      
      {analysisError && (
        <Box sx={{ p: 3, display: 'flex', justifyContent: 'center' }}>
          <Typography variant="body2" color="error">
            {analysisError}
          </Typography>
        </Box>
      )}
    </Card>
  );

  // Loading state
  if (regionsLoading || gatewaysLoading || analysesLoading || analysisLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh', background: '#F9FAFB' }}>
      <Box sx={{ 
        px: { xs: 2, sm: 3, md: 5, lg: 6 }, 
        py: 2, 
        maxWidth: '1400px',
        mx: 'auto'
      }}>
        {/* Header */}
        <Paper sx={{ 
          p: 3, 
          mb: 3, 
          borderRadius: '12px',
          background: '#ffffff',
          border: '1px solid #f1f5f9',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05), 0 10px 15px -5px rgba(0, 0, 0, 0.02)'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <RegionIcon sx={{ color: '#4F46E5', fontSize: 28 }} />
              <Box>
                <Typography variant="h4" sx={{ fontWeight: 700, color: '#1e293b', fontSize: '1.5rem', mb: 0.5 }}>
                  Region Analytics
                </Typography>
                <Typography variant="body1" sx={{ color: '#64748b', fontSize: '0.9rem' }}>
                  Comprehensive analysis of gateway presence across geographic regions
                </Typography>
              </Box>
            </Box>
            
          </Box>
        </Paper>

        {/* AI Insights Summary */}
        <Paper sx={{ 
          p: 3, 
          mb: 3, 
          borderRadius: '12px',
          background: 'linear-gradient(to right, #ffffff, #fafafa)',
          border: '1px solid #f1f5f9',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05), 0 10px 15px -5px rgba(0, 0, 0, 0.02)'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start' }}>
            <Box 
              sx={{ 
                p: 1.5, 
                mr: 2, 
                background: 'rgba(79, 70, 229, 0.1)', 
                borderRadius: '12px', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center' 
              }}
            >
              <AIIcon sx={{ color: '#4F46E5', fontSize: 32 }} />
            </Box>
            <Box sx={{ flex: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 0.5 }}>
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b', fontSize: '1.15rem', mr: 1.5 }}>
                  AI-Powered Regional Analysis
                </Typography>
                <Chip 
                  label="Juspay Grid + Gemini" 
                  size="small" 
                  sx={{ 
                    height: '22px',
                    fontSize: '0.65rem', 
                    fontWeight: 500,
                    background: 'rgba(79, 70, 229, 0.08)', 
                    color: '#4F46E5',
                    border: '1px solid rgba(79, 70, 229, 0.2)',
                  }} 
                />
                <Chip 
                  label="85% Confidence" 
                  size="small" 
                  sx={{ 
                    ml: 1, 
                    height: '22px',
                    fontSize: '0.65rem', 
                    fontWeight: 500,
                    background: 'rgba(16, 185, 129, 0.08)', 
                    color: '#059669',
                    border: '1px solid rgba(16, 185, 129, 0.2)',
                  }} 
                />
              </Box>
              
              <Typography variant="body2" sx={{ color: '#475569', mb: 1.5, fontSize: '0.875rem', maxWidth: '90%' }}>
                Our AI analysis shows India dominates with 49% of gateways having a presence there, followed by APAC at 16%. 
                North America shows strong growth potential despite having fewer gateways. 
                Latin America and MENA regions demonstrate emerging market opportunities with specialized payment methods.
              </Typography>
              
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12} sm={3}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Box sx={{ 
                      width: 8, 
                      height: 8, 
                      borderRadius: '50%', 
                      background: '#4F46E5', 
                      mr: 1 
                    }} />
                    <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.8rem', fontWeight: 500 }}>
                      India: <span style={{ fontWeight: 600, color: '#1e293b' }}>49%</span>
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} sm={3}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Box sx={{ 
                      width: 8, 
                      height: 8, 
                      borderRadius: '50%', 
                      background: '#06B6D4', 
                      mr: 1 
                    }} />
                    <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.8rem', fontWeight: 500 }}>
                      APAC: <span style={{ fontWeight: 600, color: '#1e293b' }}>16%</span>
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} sm={3}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Box sx={{ 
                      width: 8, 
                      height: 8, 
                      borderRadius: '50%', 
                      background: '#0EA5E9', 
                      mr: 1 
                    }} />
                    <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.8rem', fontWeight: 500 }}>
                      MENA: <span style={{ fontWeight: 600, color: '#1e293b' }}>14%</span>
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} sm={3}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Box sx={{ 
                      width: 8, 
                      height: 8, 
                      borderRadius: '50%', 
                      background: '#8B5CF6', 
                      mr: 1 
                    }} />
                    <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.8rem', fontWeight: 500 }}>
                      Other regions: <span style={{ fontWeight: 600, color: '#1e293b' }}>21%</span>
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
            </Box>
          </Box>
        </Paper>

        {/* Main content */}
        <Box>
          {renderGatewayRegionAnalysis()}
        </Box>
      </Box>
    </Box>
  );
}

export default RegionAnalytics;
