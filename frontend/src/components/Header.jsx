import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Paper,
  Toolbar,
  Typography,
  Box,
  Button,
  Menu,
  MenuItem,
} from '@mui/material';
import {
  AccountCircle as ProfileIcon,
  KeyboardArrowDown as ArrowDownIcon,
} from '@mui/icons-material';

function Header() {
  const [anchorEl, setAnchorEl] = useState(null);
  const location = useLocation();
  
  const handleMenuClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };
  
  // Helper to determine if a navigation item is active
  const isActive = (path) => {
    if (path === '/') {
      return location.pathname === '/' || location.pathname === '/dashboard';
    }
    return location.pathname.startsWith(path);
  };

  const navigationItems = [
    {
      id: 'gateway-overview',
      label: 'Gateways',
      path: '/'
    },
    {
      id: 'gateway-comparator', 
      label: 'Comparator',
      path: '/compare'
    },
    {
      id: 'payment-methods',
      label: 'Methods',
      path: '/payment-methods'
    },
    {
      id: 'regional-analysis',
      label: 'Regions',
      path: '/regions'
    }
  ];

  return (
    <Box sx={{ 
      px: { xs: 2, sm: 4, md: 6, lg: 8 }, 
      py: 1.5, 
      background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.02) 0%, rgba(59, 130, 246, 0.03) 50%, rgba(37, 99, 235, 0.01) 100%)'
    }}>
      <Paper 
        elevation={0}
        sx={{
          background: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #f1f5f9',
          boxShadow: '0 2px 10px rgba(0, 0, 0, 0.08)',
          maxWidth: '1400px',
          mx: 'auto'
        }}
      >
        <Toolbar sx={{ px: 4, py: 1, minHeight: '56px' }}>
          {/* Logo */}
          <Box sx={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
            <Box
              component="img"
              src="https://juspay.io/juspaylogo.svg"
              alt="Juspay Logo"
              sx={{
                width: 120,
                height: 'auto',
                objectFit: 'contain',
              }}
            />
          </Box>

          {/* Centered Navigation Items */}
          <Box sx={{ 
            position: 'absolute',
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex', 
            gap: 1
          }}>
            {navigationItems.map((item) => (
              <Button
                key={item.id}
                component={Link}
                to={item.path}
                sx={{
                  color: isActive(item.path) ? '#2563eb' : '#64748b',
                  background: isActive(item.path) ? 'rgba(37, 99, 235, 0.04)' : 'transparent',
                  borderRadius: '24px',
                  textTransform: 'none',
                  fontWeight: 500,
                  fontSize: '0.875rem',
                  px: 3.5,
                  py: 0.75,
                  minHeight: '36px',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    background: 'rgba(37, 99, 235, 0.04)',
                    color: '#2563eb'
                  }
                }}
              >
                {item.label}
              </Button>
            ))}
          </Box>

          {/* Right Side */}
          <Box sx={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: 2,
            ml: 'auto'
          }}>
            <Button
              onClick={handleMenuClick}
              startIcon={<ProfileIcon sx={{ fontSize: '16px' }} />}
              endIcon={<ArrowDownIcon sx={{ fontSize: '16px' }} />}
              sx={{
                color: '#64748b',
                textTransform: 'none',
                fontWeight: 500,
                fontSize: '0.875rem',
                px: 2,
                py: 0.75,
                borderRadius: '20px',
                minHeight: '36px',
                '&:hover': {
                  background: 'rgba(37, 99, 235, 0.04)',
                  color: '#2563eb'
                }
              }}
            >
              Global
            </Button>
            
            <Button
              variant="outlined"
              sx={{
                color: '#2563eb',
                borderColor: '#2563eb',
                textTransform: 'none',
                fontWeight: 600,
                fontSize: '0.875rem',
                px: 3,
                py: 0.75,
                borderRadius: '20px',
                minHeight: '36px',
                '&:hover': {
                  background: '#2563eb',
                  color: 'white',
                  borderColor: '#2563eb'
                }
              }}
            >
              Contact us →
            </Button>
            
            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleMenuClose}
              PaperProps={{
                sx: {
                  borderRadius: '12px',
                  mt: 1,
                  background: 'rgba(255,255,255,0.95)',
                  backdropFilter: 'blur(10px)',
                  minWidth: '180px',
                  boxShadow: '0 8px 20px rgba(0, 0, 0, 0.08)',
                  border: '1px solid #f1f5f9'
                }
              }}
            >
              <MenuItem onClick={handleMenuClose} sx={{ py: 1, fontSize: '0.875rem' }}>
                Settings
              </MenuItem>
              <MenuItem onClick={handleMenuClose} sx={{ py: 1, fontSize: '0.875rem' }}>
                Export Data
              </MenuItem>
              <MenuItem onClick={handleMenuClose} sx={{ py: 1, fontSize: '0.875rem' }}>
                Documentation
              </MenuItem>
            </Menu>
          </Box>
        </Toolbar>
      </Paper>
    </Box>
  );
}

export default Header;
