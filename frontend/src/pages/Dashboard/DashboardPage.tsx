import React from 'react';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Avatar,
  LinearProgress,
  Chip,
  IconButton,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Paper,
  useTheme,
} from '@mui/material';
import {
  ShoppingCart,
  Factory,
  Inventory,
  TrendingUp,
  Warning,
  People,
  Assignment,
  LocalShipping,
  AttachMoney,
  ArrowUpward,
  ArrowDownward,
  MoreVert,
} from '@mui/icons-material';
import { useAuth } from '@/contexts/AuthContext';
import { Bar, Pie, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
} from 'chart.js';
import { UserRole } from '@/types';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement
);

const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const theme = useTheme();

  // Mock data - in real app, this would come from API
  const stats = {
    totalOrders: 156,
    ordersInProgress: 42,
    completedOrders: 89,
    totalRevenue: 45782.50,
    lowStockItems: 8,
    pendingTransfers: 3,
    activeProductionTasks: 27,
    overdueTasks: 2,
  };

  const salesData = {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [
      {
        label: 'Sales',
        data: [1200, 1900, 1500, 2100, 2400, 1800, 2200],
        backgroundColor: theme.palette.primary.main,
        borderColor: theme.palette.primary.main,
        borderWidth: 1,
      },
    ],
  };

  const productionData = {
    labels: ['Cutting', 'Assembly', 'Finishing', 'Packaging', 'QC'],
    datasets: [
      {
        label: 'Tasks by Stage',
        data: [12, 19, 8, 5, 3],
        backgroundColor: [
          theme.palette.primary.main,
          theme.palette.secondary.main,
          theme.palette.success.main,
          theme.palette.warning.main,
          theme.palette.error.main,
        ],
      },
    ],
  };

  const recentOrders = [
    {
      id: 'ORD2024110001',
      customer: 'ABC Manufacturing',
      status: 'In Production',
      value: 2500,
      date: '2024-11-14',
    },
    {
      id: 'ORD2024110002',
      customer: 'XYZ Retail',
      status: 'Pending',
      value: 1800,
      date: '2024-11-14',
    },
    {
      id: 'ORD2024110003',
      customer: 'Tech Solutions',
      status: 'Completed',
      value: 3200,
      date: '2024-11-13',
    },
    {
      id: 'ORD2024110004',
      customer: 'Global Traders',
      status: 'Approved',
      value: 4100,
      date: '2024-11-13',
    },
  ];

  const lowStockItems = [
    { name: 'Steel Sheets', current: 25, minimum: 100, unit: 'sheets' },
    { name: 'Plastic Pellets', current: 45, minimum: 200, unit: 'kg' },
    { name: 'Packaging Boxes', current: 12, minimum: 50, unit: 'boxes' },
    { name: 'Fasteners', current: 150, minimum: 500, unit: 'pieces' },
  ];

  const StatCard: React.FC<{
    title: string;
    value: string | number;
    subtitle?: string;
    icon: React.ReactNode;
    color: 'primary' | 'secondary' | 'success' | 'warning' | 'error';
    trend?: { value: number; isPositive: boolean };
  }> = ({ title, value, subtitle, icon, color, trend }) => (
    <Card elevation={2} sx={{ height: '100%' }}>
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Box>
            <Typography color="textSecondary" variant="overline" display="block">
              {title}
            </Typography>
            <Typography variant="h4" component="div" fontWeight="bold">
              {value}
            </Typography>
            {subtitle && (
              <Typography variant="body2" color="textSecondary">
                {subtitle}
              </Typography>
            )}
            {trend && (
              <Box display="flex" alignItems="center" mt={1}>
                {trend.isPositive ? (
                  <ArrowUpward color="success" fontSize="small" />
                ) : (
                  <ArrowDownward color="error" fontSize="small" />
                )}
                <Typography
                  variant="body2"
                  color={trend.isPositive ? 'success.main' : 'error.main'}
                  sx={{ ml: 0.5 }}
                >
                  {Math.abs(trend.value)}%
                </Typography>
              </Box>
            )}
          </Box>
          <Avatar
            sx={{
              bgcolor: `${color}.main`,
              width: 56,
              height: 56,
            }}
          >
            {icon}
          </Avatar>
        </Box>
      </CardContent>
    </Card>
  );

  return (
    <Box>
      {/* Welcome Header */}
      <Box mb={4}>
        <Typography variant="h3" gutterBottom fontWeight="bold">
          Welcome back, {user?.firstName}! 👋
        </Typography>
        <Typography variant="body1" color="textSecondary">
          Here's what's happening with your {user?.role?.toLowerCase()?.replace('_', ' ')} operations today.
        </Typography>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Orders"
            value={stats.totalOrders}
            subtitle={stats.ordersInProgress + ' in progress'}
            icon={<ShoppingCart />}
            color="primary"
            trend={{ value: 12, isPositive: true }}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Active Production"
            value={stats.activeProductionTasks}
            subtitle={stats.overdueTasks + ' overdue'}
            icon={<Factory />}
            color="warning"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Low Stock Alerts"
            value={stats.lowStockItems}
            subtitle="Items need restocking"
            icon={<Inventory />}
            color="error"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Revenue"
            value={`$${stats.totalRevenue.toLocaleString()}`}
            subtitle="This month"
            icon={<AttachMoney />}
            color="success"
            trend={{ value: 8, isPositive: true }}
          />
        </Grid>
      </Grid>

      {/* Charts and Lists */}
      <Grid container spacing={3}>
        {/* Sales Chart */}
        <Grid item xs={12} md={8}>
          <Card elevation={2}>
            <CardContent>
              <Typography variant="h6" gutterBottom fontWeight="bold">
                Weekly Sales Performance
              </Typography>
              <Box height={300}>
                <Bar
                  data={salesData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        display: false,
                      },
                    },
                  }}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Production Stages */}
        <Grid item xs={12} md={4}>
          <Card elevation={2}>
            <CardContent>
              <Typography variant="h6" gutterBottom fontWeight="bold">
                Production by Stage
              </Typography>
              <Box height={300}>
                <Pie
                  data={productionData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        position: 'bottom',
                      },
                    },
                  }}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Recent Orders */}
        <Grid item xs={12} md={6}>
          <Card elevation={2}>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h6" gutterBottom fontWeight="bold" sx={{ mb: 0 }}>
                  Recent Orders
                </Typography>
                <IconButton size="small">
                  <MoreVert />
                </IconButton>
              </Box>
              <List>
                {recentOrders.map((order, index) => (
                  <ListItem key={order.id} divider={index < recentOrders.length - 1}>
                    <ListItemIcon>
                      <ShoppingCart color="primary" />
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <Box display="flex" justifyContent="space-between" alignItems="center">
                          <Typography variant="subtitle2">{order.id}</Typography>
                          <Typography variant="body2" fontWeight="bold">
                            ${order.value.toLocaleString()}
                          </Typography>
                        </Box>
                      }
                      secondary={
                        <Box display="flex" justifyContent="space-between" alignItems="center" mt={0.5}>
                          <Typography variant="body2" color="textSecondary">
                            {order.customer}
                          </Typography>
                          <Chip
                            label={order.status}
                            size="small"
                            color={
                              order.status === 'Completed' ? 'success' :
                              order.status === 'In Production' ? 'warning' :
                              order.status === 'Pending' ? 'error' : 'default'
                            }
                          />
                        </Box>
                      }
                    />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* Low Stock Items */}
        <Grid item xs={12} md={6}>
          <Card elevation={2}>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h6" gutterBottom fontWeight="bold" sx={{ mb: 0 }}>
                  Low Stock Alerts
                </Typography>
                <Chip
                  icon={<Warning />}
                  label={lowStockItems.length + ' items'}
                  color="error"
                  size="small"
                />
              </Box>
              <List>
                {lowStockItems.map((item, index) => {
                  const percentage = (item.current / item.minimum) * 100;
                  const isCritical = percentage < 30;

                  return (
                    <ListItem key={item.name} divider={index < lowStockItems.length - 1}>
                      <ListItemText
                        primary={
                          <Box display="flex" justifyContent="space-between" alignItems="center">
                            <Typography variant="subtitle2">{item.name}</Typography>
                            <Typography variant="body2" color={isCritical ? 'error.main' : 'warning.main'}>
                              {item.current} / {item.minimum} {item.unit}
                            </Typography>
                          </Box>
                        }
                        secondary={
                          <LinearProgress
                            variant="determinate"
                            value={percentage}
                            color={isCritical ? 'error' : 'warning'}
                            sx={{ mt: 1, height: 6, borderRadius: 3 }}
                          />
                        }
                      />
                    </ListItem>
                  );
                })}
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default DashboardPage;