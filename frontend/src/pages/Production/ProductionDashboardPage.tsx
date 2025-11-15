import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Avatar,
  LinearProgress,
  Chip,
  IconButton,
  Menu,
  MenuItem,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Paper,
  Tabs,
  Tab,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
} from '@mui/material';
import {
  Factory,
  Assignment,
  Schedule,
  Warning,
  TrendingUp,
  People,
  CheckCircle,
  RadioButtonUnchecked,
  PlayArrow,
  Pause,
  MoreVert,
  Visibility,
  Edit,
  Timer,
} from '@mui/icons-material';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { useTheme } from '@mui/material/styles';
import { useQuery } from 'react-query';
import { productionApi } from '@/services/api';
import { TaskStatus } from '@/types';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

const TabPanel: React.FC<TabPanelProps> = ({ children, value, index }) => (
  <div hidden={value !== index}>
    {value === index && <Box>{children}</Box>}
  </div>
);

const ProductionDashboardPage: React.FC = () => {
  const theme = useTheme();
  const [tabValue, setTabValue] = useState(0);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  // Mock data - in real app, this would come from API
  const { data: dashboardData, isLoading } = useQuery(
    'productionDashboard',
    () => productionApi.getProductionDashboard(),
    {
      select: (response) => response.data,
    }
  );

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, task: any) => {
    setAnchorEl(event.currentTarget);
    setSelectedTask(task);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedTask(null);
  };

  const handleViewDetails = () => {
    setDetailsOpen(true);
    handleMenuClose();
  };

  const productionData = {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [
      {
        label: 'Completed Tasks',
        data: [12, 19, 15, 25, 22, 18, 20],
        borderColor: theme.palette.success.main,
        backgroundColor: theme.palette.success.main,
        fill: false,
      },
      {
        label: 'New Tasks',
        data: [8, 12, 10, 14, 16, 11, 13],
        borderColor: theme.palette.primary.main,
        backgroundColor: theme.palette.primary.main,
        fill: false,
      },
    ],
  };

  const stagePerformanceData = {
    labels: ['Cutting', 'Assembly', 'Finishing', 'Painting', 'Packaging', 'QC'],
    datasets: [
      {
        label: 'Efficiency %',
        data: [95, 87, 92, 78, 96, 89],
        backgroundColor: [
          theme.palette.success.main,
          theme.palette.info.main,
          theme.palette.success.main,
          theme.palette.warning.main,
          theme.palette.success.main,
          theme.palette.info.main,
        ],
      },
    ],
  };

  const workerProductivityData = {
    labels: ['John Smith', 'Sarah Johnson', 'Mike Wilson', 'Lisa Chen', 'Tom Brown'],
    datasets: [
      {
        label: 'Tasks Completed',
        data: [24, 18, 22, 19, 16],
        backgroundColor: theme.palette.primary.main,
      },
    ],
  };

  const activeTasks = [
    {
      id: 'TASK-001',
      orderId: 'ORD2024110001',
      orderTitle: 'Custom Shelving Unit',
      stage: 'Assembly',
      assignedTo: 'John Smith',
      status: TaskStatus.IN_PROGRESS,
      startTime: '2024-11-14T09:00:00',
      estimatedDuration: 120,
      actualDuration: 85,
      completionPercentage: 70,
    },
    {
      id: 'TASK-002',
      orderId: 'ORD2024110002',
      orderTitle: 'Metal Cabinet',
      stage: 'Cutting',
      assignedTo: 'Sarah Johnson',
      status: TaskStatus.IN_PROGRESS,
      startTime: '2024-11-14T10:30:00',
      estimatedDuration: 60,
      actualDuration: 35,
      completionPercentage: 58,
    },
    {
      id: 'TASK-003',
      orderId: 'ORD2024110003',
      orderTitle: 'Wooden Desk',
      stage: 'Finishing',
      assignedTo: 'Mike Wilson',
      status: TaskStatus.PENDING,
      startTime: null,
      estimatedDuration: 90,
      actualDuration: 0,
      completionPercentage: 0,
    },
    {
      id: 'TASK-004',
      orderId: 'ORD2024110004',
      orderTitle: 'Storage Rack',
      stage: 'Painting',
      assignedTo: 'Lisa Chen',
      status: TaskStatus.ON_HOLD,
      startTime: '2024-11-13T14:00:00',
      estimatedDuration: 45,
      actualDuration: 30,
      completionPercentage: 66,
    },
  ];

  const getTaskStatusColor = (status: TaskStatus) => {
    switch (status) {
      case TaskStatus.COMPLETED:
        return 'success';
      case TaskStatus.IN_PROGRESS:
        return 'primary';
      case TaskStatus.PENDING:
        return 'warning';
      case TaskStatus.ON_HOLD:
        return 'error';
      default:
        return 'default';
    }
  };

  const getTaskStatusIcon = (status: TaskStatus) => {
    switch (status) {
      case TaskStatus.COMPLETED:
        return <CheckCircle />;
      case TaskStatus.IN_PROGRESS:
        return <PlayArrow />;
      case TaskStatus.PENDING:
        return <RadioButtonUnchecked />;
      case TaskStatus.ON_HOLD:
        return <Pause />;
      default:
        return <RadioButtonUnchecked />;
    }
  };

  const StatCard: React.FC<{
    title: string;
    value: string | number;
    subtitle?: string;
    icon: React.ReactNode;
    color: 'primary' | 'secondary' | 'success' | 'warning' | 'error';
  }> = ({ title, value, subtitle, icon, color }) => (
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
      {/* Header */}
      <Box mb={4}>
        <Typography variant="h4" gutterBottom fontWeight="bold">
          Production Dashboard
        </Typography>
        <Typography variant="body1" color="textSecondary">
          Real-time production monitoring and task management
        </Typography>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Active Tasks"
            value={27}
            subtitle="Currently in progress"
            icon={<Assignment />}
            color="primary"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Completed Today"
            value={14}
            subtitle="+20% from yesterday"
            icon={<CheckCircle />}
            color="success"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Workers Active"
            value={12}
            subtitle="3 on break"
            icon={<People />}
            color="info"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Efficiency Rate"
            value="89%"
            subtitle="Above target"
            icon={<TrendingUp />}
            color="warning"
          />
        </Grid>
      </Grid>

      {/* Main Content Tabs */}
      <Card elevation={2}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={tabValue} onChange={(_, newValue) => setTabValue(newValue)}>
            <Tab label="Active Tasks" />
            <Tab label="Performance" />
            <Tab label="Workers" />
          </Tabs>
        </Box>

        <CardContent>
          <TabPanel value={tabValue} index={0}>
            {/* Active Tasks */}
            <Grid container spacing={3}>
              <Grid item xs={12} md={7}>
                <Typography variant="h6" gutterBottom fontWeight="bold">
                  Active Production Tasks
                </Typography>
                <Paper variant="outlined">
                  <List>
                    {activeTasks.map((task) => (
                      <ListItem key={task.id} divider>
                        <ListItemIcon>
                          <Avatar
                            sx={{
                              bgcolor: `${getTaskStatusColor(task.status)}.main`,
                              width: 40,
                              height: 40,
                            }}
                          >
                            {getTaskStatusIcon(task.status)}
                          </Avatar>
                        </ListItemIcon>
                        <ListItemText
                          primary={
                            <Box display="flex" justifyContent="space-between" alignItems="center">
                              <Box>
                                <Typography variant="subtitle2" fontWeight="bold">
                                  {task.id}
                                </Typography>
                                <Typography variant="body2" color="textSecondary">
                                  {task.orderTitle}
                                </Typography>
                              </Box>
                              <Box display="flex" alignItems="center" gap={1}>
                                <Chip
                                  label={task.status}
                                  color={getTaskStatusColor(task.status) as any}
                                  size="small"
                                />
                                <IconButton
                                  size="small"
                                  onClick={(e) => handleMenuOpen(e, task)}
                                >
                                  <MoreVert />
                                </IconButton>
                              </Box>
                            </Box>
                          }
                          secondary={
                            <Box mt={1}>
                              <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                                <Typography variant="body2" color="textSecondary">
                                  Stage: {task.stage} | Assigned to: {task.assignedTo}
                                </Typography>
                                <Typography variant="body2" color="textSecondary">
                                  {task.completionPercentage}% Complete
                                </Typography>
                              </Box>
                              <LinearProgress
                                variant="determinate"
                                value={task.completionPercentage}
                                sx={{ height: 6, borderRadius: 3 }}
                              />
                            </Box>
                          }
                        />
                      </ListItem>
                    ))}
                  </List>
                </Paper>
              </Grid>

              <Grid item xs={12} md={5}>
                <Typography variant="h6" gutterBottom fontWeight="bold">
                  Task Status Summary
                </Typography>
                <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
                  <Box height={250}>
                    <Doughnut
                      data={{
                        labels: ['In Progress', 'Pending', 'On Hold', 'Completed'],
                        datasets: [
                          {
                            data: [15, 6, 4, 25],
                            backgroundColor: [
                              theme.palette.primary.main,
                              theme.palette.warning.main,
                              theme.palette.error.main,
                              theme.palette.success.main,
                            ],
                          },
                        ],
                      }}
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
                </Paper>

                <Typography variant="h6" gutterBottom fontWeight="bold">
                  Alerts
                </Typography>
                <Paper variant="outlined">
                  <List>
                    <ListItem>
                      <ListItemIcon>
                        <Warning color="error" />
                      </ListItemIcon>
                      <ListItemText
                        primary="Task TASK-004 on hold"
                        secondary="Painting stage - Waiting for materials"
                      />
                    </ListItem>
                    <ListItem>
                      <ListItemIcon>
                        <Warning color="warning" />
                      </ListItemIcon>
                      <ListItemText
                        primary="Worker efficiency below target"
                        secondary="Lisa Chen - Paint department"
                      />
                    </ListItem>
                  </List>
                </Paper>
              </Grid>
            </Grid>
          </TabPanel>

          <TabPanel value={tabValue} index={1}>
            {/* Performance Metrics */}
            <Grid container spacing={3}>
              <Grid item xs={12} md={8}>
                <Typography variant="h6" gutterBottom fontWeight="bold">
                  Weekly Production Performance
                </Typography>
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Box height={300}>
                    <Line
                      data={productionData}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                          legend: {
                            position: 'top',
                          },
                        },
                      }}
                    />
                  </Box>
                </Paper>
              </Grid>
              <Grid item xs={12} md={4}>
                <Typography variant="h6" gutterBottom fontWeight="bold">
                  Stage Efficiency
                </Typography>
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Box height={300}>
                    <Bar
                      data={stagePerformanceData}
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
                </Paper>
              </Grid>
            </Grid>
          </TabPanel>

          <TabPanel value={tabValue} index={2}>
            {/* Worker Productivity */}
            <Typography variant="h6" gutterBottom fontWeight="bold">
              Worker Performance Analysis
            </Typography>
            <Grid container spacing={3}>
              <Grid item xs={12} md={8}>
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Box height={350}>
                    <Bar
                      data={workerProductivityData}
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
                </Paper>
              </Grid>
              <Grid item xs={12} md={4}>
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Typography variant="h6" gutterBottom>
                    Top Performers
                  </Typography>
                  <List>
                    <ListItem>
                      <ListItemIcon>
                        <Avatar sx={{ bgcolor: 'success.main' }}>1</Avatar>
                      </ListItemIcon>
                      <ListItemText
                        primary="John Smith"
                        secondary="24 tasks completed"
                      />
                    </ListItem>
                    <ListItem>
                      <ListItemIcon>
                        <Avatar sx={{ bgcolor: 'primary.main' }}>2</Avatar>
                      </ListItemIcon>
                      <ListItemText
                        primary="Mike Wilson"
                        secondary="22 tasks completed"
                      />
                    </ListItem>
                    <ListItem>
                      <ListItemIcon>
                        <Avatar sx={{ bgcolor: 'warning.main' }}>3</Avatar>
                      </ListItemIcon>
                      <ListItemText
                        primary="Lisa Chen"
                        secondary="19 tasks completed"
                      />
                    </ListItem>
                  </List>
                </Paper>
              </Grid>
            </Grid>
          </TabPanel>
        </CardContent>
      </Card>

      {/* Task Details Dialog */}
      <Dialog open={detailsOpen} onClose={() => setDetailsOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Task Details</DialogTitle>
        <DialogContent>
          {selectedTask && (
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Task ID"
                  value={selectedTask.id}
                  disabled
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Order ID"
                  value={selectedTask.orderId}
                  disabled
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Stage"
                  value={selectedTask.stage}
                  disabled
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Assigned To"
                  value={selectedTask.assignedTo}
                  disabled
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Order Title"
                  value={selectedTask.orderTitle}
                  disabled
                />
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailsOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Context Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={handleViewDetails}>
          <Visibility sx={{ mr: 1 }} />
          View Details
        </MenuItem>
        <MenuItem>
          <Edit sx={{ mr: 1 }} />
          Edit Task
        </MenuItem>
      </Menu>
    </Box>
  );
};

export default ProductionDashboardPage;