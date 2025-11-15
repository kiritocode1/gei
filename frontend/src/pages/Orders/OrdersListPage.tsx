import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  TextField,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  IconButton,
  Tooltip,
  Menu,
  MenuItem,
  Pagination,
  FormControl,
  InputLabel,
  Select,
} from '@mui/material';
import {
  Add,
  Visibility,
  Edit,
  MoreVert,
  Search,
  FilterList,
  Download,
} from '@mui/icons-material';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import { format } from 'date-fns';
import { useQuery } from 'react-query';
import { orderApi } from '@/services/api';
import { CustomOrder, OrderStatus } from '@/types';

const OrdersListPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [selectedOrder, setSelectedOrder] = useState<CustomOrder | null>(null);

  const { data: ordersData, isLoading, refetch } = useQuery(
    ['orders', page, pageSize, searchTerm, statusFilter],
    () =>
      orderApi.getOrders({
        page,
        limit: pageSize,
        search: searchTerm || undefined,
        status: statusFilter || undefined,
      }),
    {
      select: (response) => response.data,
    }
  );

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, order: CustomOrder) => {
    setAnchorEl(event.currentTarget);
    setSelectedOrder(order);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedOrder(null);
  };

  const handleViewOrder = () => {
    if (selectedOrder) {
      navigate(`/orders/${selectedOrder.id}`);
    }
    handleMenuClose();
  };

  const handleEditOrder = () => {
    if (selectedOrder) {
      navigate(`/orders/${selectedOrder.id}/edit`);
    }
    handleMenuClose();
  };

  const getStatusColor = (status: OrderStatus) => {
    switch (status) {
      case OrderStatus.DRAFT:
        return 'default';
      case OrderStatus.SUBMITTED:
        return 'info';
      case OrderStatus.APPROVED:
        return 'success';
      case OrderStatus.ASSIGNED:
        return 'primary';
      case OrderStatus.IN_PRODUCTION:
        return 'warning';
      case OrderStatus.COMPLETED:
        return 'success';
      case OrderStatus.CANCELLED:
        return 'error';
      default:
        return 'default';
    }
  };

  const columns: GridColDef[] = [
    {
      field: 'orderNumber',
      headerName: 'Order #',
      width: 150,
      renderCell: (params) => (
        <Typography variant="body2" fontWeight="bold">
          {params.value}
        </Typography>
      ),
    },
    {
      field: 'title',
      headerName: 'Title',
      flex: 1,
      renderCell: (params) => (
        <Typography variant="body2" noWrap>
          {params.value}
        </Typography>
      ),
    },
    {
      field: 'vendor',
      headerName: 'Customer',
      width: 180,
      renderCell: (params) => (
        <Typography variant="body2">
          {params.row.vendor?.name || 'N/A'}
        </Typography>
      ),
    },
    {
      field: 'estimatedQuantity',
      headerName: 'Quantity',
      width: 120,
      align: 'right',
      renderCell: (params) => (
        <Typography variant="body2">
          {params.value?.toLocaleString() || 'N/A'}
        </Typography>
      ),
    },
    {
      field: 'totalEstimatedCost',
      headerName: 'Est. Cost',
      width: 140,
      align: 'right',
      renderCell: (params) => (
        <Typography variant="body2">
          {params.value ? `$${params.value.toLocaleString()}` : 'N/A'}
        </Typography>
      ),
    },
    {
      field: 'targetDate',
      headerName: 'Target Date',
      width: 140,
      renderCell: (params) => (
        <Typography variant="body2">
          {params.value ? format(new Date(params.value), 'MMM dd, yyyy') : 'N/A'}
        </Typography>
      ),
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 140,
      renderCell: (params) => (
        <Chip
          label={params.value}
          color={getStatusColor(params.value) as any}
          size="small"
          variant="outlined"
        />
      ),
    },
    {
      field: 'createdAt',
      headerName: 'Created',
      width: 140,
      renderCell: (params) => (
        <Typography variant="body2">
          {format(new Date(params.value), 'MMM dd, yyyy')}
        </Typography>
      ),
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 100,
      sortable: false,
      renderCell: (params) => (
        <Box>
          <Tooltip title="View Order">
            <IconButton
              size="small"
              onClick={() => navigate(`/orders/${params.row.id}`)}
            >
              <Visibility />
            </IconButton>
          </Tooltip>
          <Tooltip title="More Options">
            <IconButton
              size="small"
              onClick={(e) => handleMenuOpen(e, params.row)}
            >
              <MoreVert />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ];

  return (
    <Box>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Box>
          <Typography variant="h4" gutterBottom fontWeight="bold">
            Orders Management
          </Typography>
          <Typography variant="body1" color="textSecondary">
            Manage custom orders from vendors through production to delivery
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => navigate('/orders/new')}
        >
          Create Order
        </Button>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={3} mb={3}>
        <Grid item xs={12} sm={6} md={3}>
          <Card elevation={1}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Total Orders
              </Typography>
              <Typography variant="h4" color="primary.main" fontWeight="bold">
                {ordersData?.pagination?.total || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card elevation={1}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                In Production
              </Typography>
              <Typography variant="h4" color="warning.main" fontWeight="bold">
                {ordersData?.orders?.filter((o: CustomOrder) => o.status === 'IN_PRODUCTION').length || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card elevation={1}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Pending Approval
              </Typography>
              <Typography variant="h4" color="info.main" fontWeight="bold">
                {ordersData?.orders?.filter((o: CustomOrder) => o.status === 'SUBMITTED').length || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card elevation={1}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Completed
              </Typography>
              <Typography variant="h4" color="success.main" fontWeight="bold">
                {ordersData?.orders?.filter((o: CustomOrder) => o.status === 'COMPLETED').length || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filters and Search */}
      <Card elevation={1} sx={{ mb: 3 }}>
        <CardContent>
          <Box display="flex" gap={2} alignItems="center" flexWrap="wrap">
            <TextField
              placeholder="Search orders..."
              variant="outlined"
              size="small"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: <Search />,
              }}
              sx={{ minWidth: 250 }}
            />
            <FormControl variant="outlined" size="small" sx={{ minWidth: 150 }}>
              <InputLabel>Status</InputLabel>
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as OrderStatus | '')}
                label="Status"
              >
                <MenuItem value="">All Statuses</MenuItem>
                <MenuItem value={OrderStatus.DRAFT}>Draft</MenuItem>
                <MenuItem value={OrderStatus.SUBMITTED}>Submitted</MenuItem>
                <MenuItem value={OrderStatus.APPROVED}>Approved</MenuItem>
                <MenuItem value={OrderStatus.ASSIGNED}>Assigned</MenuItem>
                <MenuItem value={OrderStatus.IN_PRODUCTION}>In Production</MenuItem>
                <MenuItem value={OrderStatus.COMPLETED}>Completed</MenuItem>
                <MenuItem value={OrderStatus.CANCELLED}>Cancelled</MenuItem>
              </Select>
            </FormControl>
            <Button
              variant="outlined"
              startIcon={<FilterList />}
              onClick={() => refetch()}
            >
              Apply Filters
            </Button>
            <Button
              variant="outlined"
              startIcon={<Download />}
            >
              Export
            </Button>
          </Box>
        </CardContent>
      </Card>

      {/* Orders Table */}
      <Card elevation={2}>
        <CardContent sx={{ p: 0 }}>
          <Box style={{ height: 600, width: '100%' }}>
            <DataGrid
              rows={ordersData?.orders || []}
              columns={columns}
              pagination
              paginationMode="server"
              rowCount={ordersData?.pagination?.total || 0}
              page={page - 1}
              pageSize={pageSize}
              onPageChange={(newPage) => setPage(newPage + 1)}
              onPageSizeChange={(newPageSize) => {
                setPageSize(newPageSize);
                setPage(1);
              }}
              rowsPerPageOptions={[10, 20, 50, 100]}
              loading={isLoading}
              disableSelectionOnClick
              getRowId={(row) => row.id}
              sx={{
                '& .MuiDataGrid-columnHeaders': {
                  backgroundColor: 'grey.50',
                  fontWeight: 600,
                },
                '& .MuiDataGrid-root': {
                  border: 'none',
                },
              }}
            />
          </Box>
        </CardContent>
      </Card>

      {/* Context Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
        PaperProps={{
          elevation: 3,
        }}
      >
        <MenuItem onClick={handleViewOrder}>
          <Visibility sx={{ mr: 1 }} />
          View Details
        </MenuItem>
        <MenuItem onClick={handleEditOrder}>
          <Edit sx={{ mr: 1 }} />
          Edit Order
        </MenuItem>
      </Menu>
    </Box>
  );
};

export default OrdersListPage;