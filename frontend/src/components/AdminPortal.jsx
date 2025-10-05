import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Alert,
  CircularProgress,
  Card,
  CardContent,
  Grid,
  Chip,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  Lock as LockIcon,
  Refresh as RefreshIcon,
  Psychology as AIIcon,
  ClearAll as ClearIcon,
  History as HistoryIcon,
  CheckCircle as SuccessIcon,
  Error as ErrorIcon,
  Schedule as PendingIcon,
  AdminPanelSettings as AdminIcon,
  Storage as DatabaseIcon,
  Speed as CacheIcon,
} from '@mui/icons-material';
import { adminApi } from '../services/api';

function AdminPortal() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({});
  const [refreshHistory, setRefreshHistory] = useState([]);
  const [operations, setOperations] = useState({
    dbRefresh: { loading: false, message: '' },
    aiRefresh: { loading: false, message: '' },
    cacheClean: { loading: false, message: '' }
  });
  const [confirmDialog, setConfirmDialog] = useState({ open: false, action: '', title: '', message: '' });

  // Check if already authenticated on component mount
  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    if (token) {
      setIsAuthenticated(true);
      loadAdminData();
    }
  }, []);

  const handleLogin = async () => {
    setLoading(true);
    setAuthError('');

    // Simple client-side password check for now
    const adminPassword = 'admin'; // This should match the .env ADMIN_PASSWORD
    
    if (password === adminPassword) {
      localStorage.setItem('adminToken', password);
      setIsAuthenticated(true);
      setPassword('');
      loadAdminData();
    } else {
      setAuthError('Invalid admin password');
    }
    
    setLoading(false);
  };

  const loadAdminData = async () => {
    try {
      // Load stats
      const statsData = await adminApi.getStats();
      setStats(statsData);

      // Load refresh history
      const historyData = await adminApi.getRefreshHistory(5);
      setRefreshHistory(historyData.history || []);
    } catch (error) {
      console.error('Error loading admin data:', error);
    }
  };

  const handleOperation = async (operationType) => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      setIsAuthenticated(false);
      return;
    }

    setOperations(prev => ({
      ...prev,
      [operationType]: { loading: true, message: '' }
    }));

    try {
      let data;
      
      switch (operationType) {
        case 'dbRefresh':
          data = await adminApi.triggerRefresh(token);
          break;
        case 'aiRefresh':
          data = await adminApi.triggerAIRefresh(token);
          break;
        case 'cacheClean':
          data = await adminApi.clearCache(token);
          break;
        default:
          throw new Error('Unknown operation');
      }

      setOperations(prev => ({
        ...prev,
        [operationType]: { 
          loading: false, 
          message: data.message || 'Operation completed successfully' 
        }
      }));
      
      // Reload data after operation
      setTimeout(() => {
        loadAdminData();
        setOperations(prev => ({
          ...prev,
          [operationType]: { loading: false, message: '' }
        }));
      }, 3000);

    } catch (error) {
      console.error(`${operationType} operation failed:`, error);
      setOperations(prev => ({
        ...prev,
        [operationType]: { 
          loading: false, 
          message: `Error: ${error.response?.data?.detail || error.message || 'Operation failed'}` 
        }
      }));
    }

    setConfirmDialog({ open: false, action: '', title: '', message: '' });
  };

  const confirmOperation = (action, title, message) => {
    setConfirmDialog({ open: true, action, title, message });
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    setIsAuthenticated(false);
    setPassword('');
    setStats({});
    setRefreshHistory([]);
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'SUCCESS':
      case 'COMPLETED':
        return <SuccessIcon sx={{ color: '#10b981' }} />;
      case 'FAILED':
      case 'ERROR':
        return <ErrorIcon sx={{ color: '#ef4444' }} />;
      case 'PROCESSING':
      case 'RUNNING':
        return <PendingIcon sx={{ color: '#f59e0b' }} />;
      default:
        return <PendingIcon sx={{ color: '#6b7280' }} />;
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString();
  };

  if (!isAuthenticated) {
    return (
      <Box sx={{ 
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.1) 0%, rgba(59, 130, 246, 0.05) 100%)',
      }}>
        <Paper sx={{ 
          p: 4, 
          maxWidth: 400, 
          width: '100%',
          mx: 2,
          borderRadius: '12px',
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)'
        }}>
          <Box sx={{ textAlign: 'center', mb: 3 }}>
            <AdminIcon sx={{ fontSize: 48, color: '#2563eb', mb: 2 }} />
            <Typography variant="h5" sx={{ fontWeight: 600, color: '#1e293b', mb: 1 }}>
              Admin Portal
            </Typography>
            <Typography variant="body2" sx={{ color: '#64748b' }}>
              Enter admin password to access the control panel
            </Typography>
          </Box>

          {authError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {authError}
            </Alert>
          )}

          <TextField
            fullWidth
            type="password"
            label="Admin Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
            sx={{ mb: 3 }}
            InputProps={{
              startAdornment: <LockIcon sx={{ mr: 1, color: '#64748b' }} />
            }}
          />

          <Button
            fullWidth
            variant="contained"
            onClick={handleLogin}
            disabled={loading || !password}
            sx={{
              py: 1.5,
              background: '#2563eb',
              '&:hover': { background: '#1d4ed8' },
              borderRadius: '8px',
              textTransform: 'none',
              fontWeight: 600
            }}
          >
            {loading ? <CircularProgress size={24} color="inherit" /> : 'Login'}
          </Button>
        </Paper>
      </Box>
    );
  }

  return (
    <Box sx={{ 
      minHeight: '100vh',
      background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.02) 0%, rgba(59, 130, 246, 0.03) 50%, rgba(37, 99, 235, 0.01) 100%)',
      p: 3
    }}>
      <Box sx={{ maxWidth: '1200px', mx: 'auto' }}>
        {/* Header */}
        <Paper sx={{ p: 3, mb: 3, borderRadius: '12px' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <AdminIcon sx={{ fontSize: 32, color: '#2563eb', mr: 2 }} />
              <Box>
                <Typography variant="h4" sx={{ fontWeight: 600, color: '#1e293b' }}>
                  Admin Portal
                </Typography>
                <Typography variant="body2" sx={{ color: '#64748b' }}>
                  System administration and maintenance
                </Typography>
              </Box>
            </Box>
            <Button
              variant="outlined"
              onClick={handleLogout}
              sx={{ borderRadius: '8px', textTransform: 'none' }}
            >
              Logout
            </Button>
          </Box>
        </Paper>

        {/* Stats Cards */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography variant="h4" sx={{ fontWeight: 600, color: '#1e293b' }}>
                      {stats.total_gateways || 0}
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#64748b' }}>
                      Total Gateways
                    </Typography>
                  </Box>
                  <DatabaseIcon sx={{ fontSize: 32, color: '#10b981' }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography variant="h4" sx={{ fontWeight: 600, color: '#1e293b' }}>
                      {stats.total_regions || 0}
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#64748b' }}>
                      Regions
                    </Typography>
                  </Box>
                  <DatabaseIcon sx={{ fontSize: 32, color: '#3b82f6' }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography variant="h4" sx={{ fontWeight: 600, color: '#1e293b' }}>
                      {stats.total_payment_method_types || 0}
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#64748b' }}>
                      Payment Types
                    </Typography>
                  </Box>
                  <DatabaseIcon sx={{ fontSize: 32, color: '#8b5cf6' }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography variant="body2" sx={{ color: '#64748b', mb: 0.5 }}>
                      Last Refresh
                    </Typography>
                    <Chip 
                      label={stats.last_refresh?.status || 'Never'}
                      size="small"
                      color={stats.last_refresh?.status === 'SUCCESS' ? 'success' : 'default'}
                    />
                  </Box>
                  <HistoryIcon sx={{ fontSize: 32, color: '#f59e0b' }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Grid container spacing={3}>
          {/* Operations Panel */}
          <Grid item xs={12} md={8}>
            <Paper sx={{ p: 3, borderRadius: '12px' }}>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 3, color: '#1e293b' }}>
                System Operations
              </Typography>

              <Grid container spacing={2}>
                {/* Database Refresh */}
                <Grid item xs={12} sm={6}>
                  <Card sx={{ 
                    border: '1px solid #e2e8f0', 
                    borderRadius: '8px',
                    '&:hover': { boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)' }
                  }}>
                    <CardContent>
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                        <RefreshIcon sx={{ color: '#10b981', mr: 1 }} />
                        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                          Database Refresh
                        </Typography>
                      </Box>
                      <Typography variant="body2" sx={{ color: '#64748b', mb: 2 }}>
                        Sync all gateway data from Juspay API
                      </Typography>
                      <Button
                        fullWidth
                        variant="contained"
                        onClick={() => confirmOperation('dbRefresh', 'Refresh Database', 'This will fetch the latest gateway data from Juspay API and update the database. This may take several minutes.')}
                        disabled={operations.dbRefresh.loading}
                        sx={{
                          background: '#10b981',
                          '&:hover': { background: '#059669' },
                          textTransform: 'none'
                        }}
                      >
                        {operations.dbRefresh.loading ? (
                          <CircularProgress size={20} color="inherit" />
                        ) : (
                          'Refresh Database'
                        )}
                      </Button>
                      {operations.dbRefresh.message && (
                        <Alert 
                          severity={operations.dbRefresh.message.includes('Error') ? 'error' : 'success'} 
                          sx={{ mt: 1, fontSize: '0.8rem' }}
                        >
                          {operations.dbRefresh.message}
                        </Alert>
                      )}
                    </CardContent>
                  </Card>
                </Grid>

                {/* AI Analysis Refresh */}
                <Grid item xs={12} sm={6}>
                  <Card sx={{ 
                    border: '1px solid #e2e8f0', 
                    borderRadius: '8px',
                    '&:hover': { boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)' }
                  }}>
                    <CardContent>
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                        <AIIcon sx={{ color: '#8b5cf6', mr: 1 }} />
                        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                          AI Analysis Refresh
                        </Typography>
                      </Box>
                      <Typography variant="body2" sx={{ color: '#64748b', mb: 2 }}>
                        Re-analyze all gateways using AI
                      </Typography>
                      <Button
                        fullWidth
                        variant="contained"
                        onClick={() => confirmOperation('aiRefresh', 'Refresh AI Analysis', 'This will re-analyze all gateways using AI to update regional intelligence data. This may take several minutes.')}
                        disabled={operations.aiRefresh.loading}
                        sx={{
                          background: '#8b5cf6',
                          '&:hover': { background: '#7c3aed' },
                          textTransform: 'none'
                        }}
                      >
                        {operations.aiRefresh.loading ? (
                          <CircularProgress size={20} color="inherit" />
                        ) : (
                          'Refresh AI Analysis'
                        )}
                      </Button>
                      {operations.aiRefresh.message && (
                        <Alert 
                          severity={operations.aiRefresh.message.includes('Error') ? 'error' : 'success'} 
                          sx={{ mt: 1, fontSize: '0.8rem' }}
                        >
                          {operations.aiRefresh.message}
                        </Alert>
                      )}
                    </CardContent>
                  </Card>
                </Grid>

                {/* Cache Clear */}
                <Grid item xs={12} sm={6}>
                  <Card sx={{ 
                    border: '1px solid #e2e8f0', 
                    borderRadius: '8px',
                    '&:hover': { boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)' }
                  }}>
                    <CardContent>
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                        <CacheIcon sx={{ color: '#f59e0b', mr: 1 }} />
                        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                          Clear Cache
                        </Typography>
                      </Box>
                      <Typography variant="body2" sx={{ color: '#64748b', mb: 2 }}>
                        Clear all Redis cache data
                      </Typography>
                      <Button
                        fullWidth
                        variant="contained"
                        onClick={() => confirmOperation('cacheClean', 'Clear Cache', 'This will clear all cached data from Redis. Users may experience slower response times until cache is rebuilt.')}
                        disabled={operations.cacheClean.loading}
                        sx={{
                          background: '#f59e0b',
                          '&:hover': { background: '#d97706' },
                          textTransform: 'none'
                        }}
                      >
                        {operations.cacheClean.loading ? (
                          <CircularProgress size={20} color="inherit" />
                        ) : (
                          'Clear Cache'
                        )}
                      </Button>
                      {operations.cacheClean.message && (
                        <Alert 
                          severity={operations.cacheClean.message.includes('Error') ? 'error' : 'success'} 
                          sx={{ mt: 1, fontSize: '0.8rem' }}
                        >
                          {operations.cacheClean.message}
                        </Alert>
                      )}
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>
            </Paper>
          </Grid>

          {/* Refresh History */}
          <Grid item xs={12} md={4}>
            <Paper sx={{ p: 3, borderRadius: '12px' }}>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, color: '#1e293b' }}>
                Recent Activity
              </Typography>
              <List sx={{ p: 0 }}>
                {refreshHistory.length > 0 ? (
                  refreshHistory.map((item, index) => (
                    <React.Fragment key={item.id}>
                      <ListItem sx={{ px: 0, py: 1 }}>
                        <ListItemIcon sx={{ minWidth: 36 }}>
                          {getStatusIcon(item.status)}
                        </ListItemIcon>
                        <ListItemText
                          primary={
                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                              {item.refresh_type} Refresh
                            </Typography>
                          }
                          secondary={
                            <Box>
                              <Typography variant="caption" sx={{ color: '#64748b' }}>
                                {formatDate(item.started_at)}
                              </Typography>
                              {item.gateways_processed && (
                                <Typography variant="caption" sx={{ display: 'block', color: '#64748b' }}>
                                  {item.gateways_processed} gateways processed
                                </Typography>
                              )}
                            </Box>
                          }
                        />
                      </ListItem>
                      {index < refreshHistory.length - 1 && <Divider />}
                    </React.Fragment>
                  ))
                ) : (
                  <ListItem sx={{ px: 0 }}>
                    <ListItemText
                      primary={
                        <Typography variant="body2" sx={{ color: '#64748b', textAlign: 'center' }}>
                          No recent activity
                        </Typography>
                      }
                    />
                  </ListItem>
                )}
              </List>
            </Paper>
          </Grid>
        </Grid>

        {/* Confirmation Dialog */}
        <Dialog open={confirmDialog.open} onClose={() => setConfirmDialog({ open: false, action: '', title: '', message: '' })}>
          <DialogTitle>{confirmDialog.title}</DialogTitle>
          <DialogContent>
            <Typography>{confirmDialog.message}</Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setConfirmDialog({ open: false, action: '', title: '', message: '' })}>
              Cancel
            </Button>
            <Button 
              onClick={() => handleOperation(confirmDialog.action)} 
              variant="contained"
              color="primary"
            >
              Confirm
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Box>
  );
}

export default AdminPortal;
