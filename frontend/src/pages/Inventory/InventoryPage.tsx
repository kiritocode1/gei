import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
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
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Avatar,
  LinearProgress,
  Tooltip,
} from '@mui/material';
import {
  Search,
  LocalShipping,
  Inventory,
  TrendingUp,
  Warning,
  Add,
  Visibility,
  SwapHoriz,
  Store,
} from '@mui/icons-material';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import { useQuery } from 'react-query';
import { inventoryApi } from '@/services/api';

const InventoryPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('all');
  const [transferDialog, setTransferDialog] = useState(false);

  // Mock data - in real app, this would come from API
  const { data: inventoryData, isLoading } = useQuery(
    ['inventory', searchTerm, selectedLocation],
    () => inventoryApi.getInventory({
      search: searchTerm || undefined,
      locationId: selectedLocation === 'all' ? undefined : selectedLocation,
    }),
    {
      select: (response) => response.data,
    }
  );

  const { data: transfersData } = useQuery(
    'stockTransfers',
    () => inventoryApi.getStockTransfers({ status: 'PENDING' }),
    {
      select: (response) => response.data,
    }
  );

  const locations = [
    { id: 'all', name: 'All Locations' },
    { id: 'warehouse-1', name: 'Main Warehouse' },
    { id: 'store-1', name: 'Downtown Store' },
    { id: 'store-2', name: 'Mall Store' },
    { id: 'store-3', name: 'Airport Store' },
  ];

  const columns: GridColDef[] = [
    {
      field: 'product',
      headerName: 'Product',
      flex: 1,
      renderCell: (params) => (
        <Box display="flex" alignItems="center" gap={2}>
          {params.row.product?.images?.length > 0 ? (
            <img
              src={params.row.product.images[0]}
              alt={params.row.product.productName}
              style={{
                width: 40,
                height: 40,
                objectFit: 'cover',
                borderRadius: 4,
              }}
            />
          ) : (
            <Avatar sx={{ width: 40, height: 40, bgcolor: 'grey.200' }}>
              <Inventory />
            </Avatar>
          )}
          <Box>
            <Typography variant="body2" fontWeight="bold">
              {params.row.product?.productName}
            </Typography>
            <Typography variant="caption" color="textSecondary">
              SKU: {params.row.product?.sku}
            </Typography>
          </Box>
        </Box>
      ),
    },
    {
      field: 'location',
      headerName: 'Location',
      width: 150,
      renderCell: (params) => (
        <Box>
          <Typography variant="body2">
            {params.row.location?.name}
          </Typography>
          <Chip
            label={params.row.location?.type}
            size="small"
            variant="outlined"
            color={
              params.row.location?.type === 'WAREHOUSE' ? 'primary' :
              params.row.location?.type === 'STORE' ? 'success' : 'default'
            }
          />
        </Box>
      ),
    },
    {
      field: 'quantity',
      headerName: 'Available',
      width: 120,
      renderCell: (params) => {
        const available = params.row.quantity - params.row.quantityReserved;
        return (
          <Box>
            <Typography variant="body2" fontWeight="bold">
              {available}
            </Typography>
            <Typography variant="caption" color="textSecondary">
              {params.row.quantity} total
            </Typography>
          </Box>
        );
      },
    },
    {
      field: 'reserved',
      headerName: 'Reserved',
      width: 100,
      renderCell: (params) => (
        <Typography variant="body2">
          {params.row.quantityReserved}
        </Typography>
      ),
    },
    {
      field: 'value',
      headerName: 'Value',
      width: 120,
      renderCell: (params) => {
        const value = (params.row.quantity - params.row.quantityReserved) * (params.row.product?.sellingPrice || 0);
        return (
          <Typography variant="body2" fontWeight="bold">
            ${value.toFixed(2)}
          </Typography>
        );
      },
    },
    {
      field: 'lastUpdated',
      headerName: 'Last Updated',
      width: 140,
      renderCell: (params) => (
        <Typography variant="body2">
          {new Date(params.row.lastUpdated).toLocaleDateString()}
        </Typography>
      ),
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 120,
      sortable: false,
      renderCell: (params) => (
        <Box>
          <Tooltip title="View Details">
            <IconButton
              size="small"
              onClick={() => navigate(`/inventory/${params.row.id}`)}
            >
              <Visibility />
            </IconButton>
          </Tooltip>
          <Tooltip title="Transfer Stock">
            <IconButton
              size="small"
              onClick={() => {
                // Set transfer dialog state with current item
                setTransferDialog(true);
              }}
            >
              <SwapHoriz />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ];

  const totalInventoryValue = inventoryData?.inventory?.reduce(
    (sum: number, item: any) => {
      const available = item.quantity - item.quantityReserved;
      return sum + (available * (item.product?.sellingPrice || 0));
    },
    0
  ) || 0;

  return (
    <Box>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Box>
          <Typography variant="h4" gutterBottom fontWeight="bold">
            Inventory Management
          </Typography>
          <Typography variant="body1" color="textSecondary">
            Multi-location inventory tracking and stock management
          </Typography>
        </Box>
        <Box display="flex" gap={2}>
          <Button
            variant="outlined"
            startIcon={<LocalShipping />}
            onClick={() => navigate('/inventory/transfers')}
          >
            Stock Transfers
          </Button>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => navigate('/inventory/products')}
          >
            Add Product
          </Button>
        </Box>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={3} mb={3}>
        <Grid item xs={12} sm={6} md={3}>
          <Card elevation={1}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h6" gutterBottom>
                    Total Products
                  </Typography>
                  <Typography variant="h4" color="primary.main" fontWeight="bold">
                    {inventoryData?.pagination?.total || 0}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'primary.main' }}>
                  <Inventory />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card elevation={1}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h6" gutterBottom>
                    Total Value
                  </Typography>
                  <Typography variant="h4" color="success.main" fontWeight="bold">
                    ${totalInventoryValue.toLocaleString()}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'success.main' }}>
                  <TrendingUp />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card elevation={1}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h6" gutterBottom>
                    Pending Transfers
                  </Typography>
                  <Typography variant="h4" color="warning.main" fontWeight="bold">
                    {transfersData?.transfers?.length || 0}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'warning.main' }}>
                  <LocalShipping />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card elevation={1}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h6" gutterBottom>
                    Low Stock Items
                  </Typography>
                  <Typography variant="h4" color="error.main" fontWeight="bold">
                    {inventoryData?.inventory?.filter((item: any) =>
                      (item.quantity - item.quantityReserved) <= 5
                    ).length || 0}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'error.main' }}>
                  <Warning />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filters and Search */}
      <Card elevation={1} sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                placeholder="Search products by name or SKU..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: <Search sx={{ mr: 1 }} />,
                }}
              />
            </Grid>
            <Grid item xs={12} md={3}>
              <FormControl fullWidth>
                <InputLabel>Location</InputLabel>
                <Select
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                  label="Location"
                >
                  {locations.map((location) => (
                    <MenuItem key={location.id} value={location.id}>
                      {location.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={5}>
              <Box display="flex" gap={2}>
                <Button
                  variant="outlined"
                  startIcon={<Store />}
                  onClick={() => navigate('/locations')}
                >
                  Manage Locations
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<SwapHoriz />}
                  onClick={() => navigate('/inventory/transfers')}
                >
                  View Transfers
                </Button>
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Inventory Table */}
      <Card elevation={2}>
        <CardContent sx={{ p: 0 }}>
          <Box style={{ height: 600, width: '100%' }}>
            <DataGrid
              rows={inventoryData?.inventory || []}
              columns={columns}
              pagination
              pageSize={25}
              rowsPerPageOptions={[10, 25, 50, 100]}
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

      {/* Transfer Dialog */}
      <Dialog open={transferDialog} onClose={() => setTransferDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Transfer Stock</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="textSecondary" gutterBottom>
            Select destination location and quantity to transfer.
          </Typography>
          <Grid container spacing={2} sx={{ mt: 2 }}>
            <Grid item xs={12}>
              <FormControl fullWidth>
                <InputLabel>Destination Location</InputLabel>
                <Select label="Destination Location" defaultValue="">
                  <MenuItem value="">Select location...</MenuItem>
                  {locations.filter(l => l.id !== 'all').map((location) => (
                    <MenuItem key={location.id} value={location.id}>
                      {location.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Quantity"
                type="number"
                placeholder="Enter quantity to transfer"
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Notes"
                multiline
                rows={3}
                placeholder="Transfer notes (optional)"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTransferDialog(false)}>Cancel</Button>
          <Button onClick={() => setTransferDialog(false)} variant="contained">
            Create Transfer
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default InventoryPage;