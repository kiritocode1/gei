import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import {
  Box,
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  Alert,
  CircularProgress,
  Container,
  Grid,
  Paper,
  Avatar,
} from '@mui/material';
import { LockOutlined, Business } from '@mui/icons-material';
import { useAuth } from '@/contexts/AuthContext';
import { LoginFormData } from '@/types';

const schema = yup.object().shape({
  email: yup.string().email('Invalid email address').required('Email is required'),
  password: yup.string().required('Password is required'),
});

const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: yupResolver(schema),
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      setIsLoading(true);
      setError(null);
      await login(data);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        py: 4,
      }}
    >
      <Container maxWidth="sm">
        <Grid container spacing={4}>
          {/* Left Side - Welcome Message */}
          <Grid item xs={12} md={6}>
            <Paper
              elevation={0}
              sx={{
                p: 4,
                textAlign: 'center',
                color: 'white',
                background: 'rgba(255, 255, 255, 0.1)',
                backdropFilter: 'blur(10px)',
                borderRadius: 2,
              }}
            >
              <Avatar
                sx={{
                  bgcolor: 'white',
                  width: 80,
                  height: 80,
                  mx: 'auto',
                  mb: 2,
                }}
              >
                <Business sx={{ color: 'primary.main', fontSize: 40 }} />
              </Avatar>
              <Typography variant="h4" gutterBottom fontWeight="bold">
                Welcome to HM ERP
              </Typography>
              <Typography variant="body1" sx={{ mb: 3 }}>
                Complete manufacturing and retail management system for custom orders,
                production tracking, and multi-store operations.
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                Manage orders • Track production • Control inventory • Process sales
              </Typography>
            </Paper>
          </Grid>

          {/* Right Side - Login Form */}
          <Grid item xs={12} md={6}>
            <Card elevation={8} sx={{ borderRadius: 2 }}>
              <CardContent sx={{ p: 4 }}>
                <Box sx={{ textAlign: 'center', mb: 3 }}>
                  <Avatar
                    sx={{
                      bgcolor: 'primary.main',
                      width: 56,
                      height: 56,
                      mx: 'auto',
                      mb: 2,
                    }}
                  >
                    <LockOutlined />
                  </Avatar>
                  <Typography variant="h4" gutterBottom fontWeight="bold">
                    Sign In
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Enter your credentials to access the system
                  </Typography>
                </Box>

                {error && (
                  <Alert severity="error" sx={{ mb: 3 }}>
                    {error}
                  </Alert>
                )}

                <form onSubmit={handleSubmit(onSubmit)}>
                  <TextField
                    fullWidth
                    label="Email Address"
                    type="email"
                    margin="normal"
                    {...register('email')}
                    error={!!errors.email}
                    helperText={errors.email?.message}
                    disabled={isLoading}
                    autoComplete="email"
                    autoFocus
                  />

                  <TextField
                    fullWidth
                    label="Password"
                    type="password"
                    margin="normal"
                    {...register('password')}
                    error={!!errors.password}
                    helperText={errors.password?.message}
                    disabled={isLoading}
                    autoComplete="current-password"
                  />

                  <Button
                    type="submit"
                    fullWidth
                    variant="contained"
                    size="large"
                    sx={{ mt: 3, mb: 2, py: 1.5 }}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <CircularProgress size={24} color="inherit" />
                    ) : (
                      'Sign In'
                    )}
                  </Button>

                  <Box sx={{ textAlign: 'center', mt: 2 }}>
                    <Typography variant="body2" color="textSecondary">
                      Don't have an account?{' '}
                      <Link
                        to="/register"
                        style={{
                          textDecoration: 'none',
                          color: 'primary.main',
                          fontWeight: 500,
                        }}
                      >
                        Register here
                      </Link>
                    </Typography>
                  </Box>
                </form>

                {/* Demo Account Info */}
                <Box sx={{ mt: 4, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                  <Typography variant="subtitle2" gutterBottom color="textSecondary">
                    Demo Accounts:
                  </Typography>
                  <Box sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                    <Typography variant="body2">Admin: admin@hmerp.com / admin123</Typography>
                    <Typography variant="body2">Store Manager: manager@hmerp.com / manager123</Typography>
                    <Typography variant="body2">Cashier: cashier@hmerp.com / cashier123</Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
};

export default LoginPage;