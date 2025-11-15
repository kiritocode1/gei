import React, { useState } from 'react';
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
  Grid,
  Avatar,
  LinearProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  Add,
  Visibility,
  Edit,
  MoreVert,
  Search,
  Warning,
  TrendingUp,
  TrendingDown,
  Inventory,
  AttachMoney,
} from '@mui/icons-material';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import { useQuery } from 'react-query';
import { materialApi } from '@/services/api';
import { Material } from '@/types';

const MaterialsListPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);
  const [stockUpdateDialog, setStockUpdateDialog] = useState(false);
  const [stockUpdateData, setStockUpdateData] = useState({
    currentStock: 0,
    operation: 'set',
    notes: '',
  });

  const { data: materialsData, isLoading, refetch } = useQuery(
    ['materials', searchTerm],
    () => materialApi.getMaterials({ search: searchTerm || undefined }),
    {
      select: (response) => response.data,
    }
  );

  const { data: lowStockData } = useQuery(
    'lowStockMaterials',
    materialApi.getLowStockMaterials,
    {
      select: (response) => response.data,
    }
  );

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, material: Material) => {
    setAnchorEl(event.currentTarget);
    setSelectedMaterial(material);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedMaterial(null);
  };

  const handleViewMaterial = () => {
    if (selectedMaterial) {
      navigate(`/materials/${selectedMaterial.id}`);
    }
    handleMenuClose();
  };

  const handleEditMaterial = () => {
    if (selectedMaterial) {
      navigate(`/materials/${selectedMaterial.id}/edit`);
    }
    handleMenuClose();
  };

  const handleStockUpdate = (material: Material) => {
    setSelectedMaterial(material);
    setStockUpdateData({
      currentStock: Number(material.currentStock),
      operation: 'set',
      notes: '',
    });
    setStockUpdateDialog(true);
  };

  const handleStockUpdateSubmit = async () => {
    if (selectedMaterial) {
      try {
        await materialApi.updateMaterialStock(selectedMaterial.id, stockUpdateData);
        refetch();
        setStockUpdateDialog(false);
        // Show success message
      } catch (error) {
        // Show error message
      }
    }
  };

  const columns: GridColDef[] = [
    {
      field: 'code',
      headerName: 'Code',
      width: 120,
      renderCell: (params) => (
        <Typography variant="body2" fontWeight="bold" fontFamily="monospace">
          {params.value}
        </Typography>
      ),
    },
    {
      field: 'name',
      headerName: 'Material Name',
      flex: 1,
      renderCell: (params) => (
        <Box>
          <Typography variant="body2" fontWeight="500">
            {params.value}
          </Typography>
          {params.row.category && (
            <Typography variant="caption" color="textSecondary">
              {params.row.category}
            </Typography>
          )}
        </Box>
      ),
    },
    {
      field: 'currentStock',
      headerName: 'Current Stock',
      width: 120,
      renderCell: (params) => (
        <Box>
          <Typography variant="body2" fontWeight="bold">
            {params.value}
          </Typography>
          <Typography variant="caption" color="textSecondary">
            {params.row.unitOfMeasure}
          </Typography>
        </Box>
      ),
    },
    {
      field: 'minimumStockLevel',
      headerName: 'Min Level',
      width: 100,
      renderCell: (params) => (
        <Typography variant="body2">
          {params.value} {params.row.unitOfMeasure}
        </Typography>
      ),
    },
    {
      field: 'stockStatus',
      headerName: 'Stock Status',
      width: 140,
      sortable: false,
      renderCell: (params) => {
        const currentStock = Number(params.row.currentStock);
        const minStock = Number(params.row.minimumStockLevel);
        const stockPercentage = (currentStock / minStock) * 100;

        let status: 'normal' | 'warning' | 'critical' = 'normal';
        let color: 'success' | 'warning' | 'error' = 'success';
        let label = 'In Stock';

        if (stockPercentage <= 25) {
          status = 'critical';
          color = 'error';
          label = 'Critical';
        } else if (stockPercentage <= 50) {
          status = 'warning';
          color = 'warning';
          label = 'Low';
        }

        return (
          <Box>
            <Chip
              label={label}
              color={color}
              size="small"
              variant="outlined"
            />
            <LinearProgress
              variant="determinate"
              value={Math.min(stockPercentage, 100)}
              color={color}
              sx={{ mt: 0.5, height: 4, borderRadius: 2 }}
            />
          </Box>
        );
      },
    },
    {
      field: 'unitCost',
      headerName: 'Unit Cost',
      width: 100,
      renderCell: (params) => (
        <Typography variant="body2">
          ${Number(params.value).toFixed(2)}
        </Typography>
      ),
    },
    {
      field: 'totalValue',
      headerName: 'Total Value',
      width: 120,
      renderCell: (params) => {
        const totalValue = Number(params.row.currentStock) * Number(params.row.unitCost);
        return (
          <Typography variant="body2" fontWeight="bold">
            ${totalValue.toFixed(2)}
          </Typography>
        );
      },
    },
    {
      field: 'storageLocation',
      headerName: 'Location',
      width: 120,
      renderCell: (params) => (
        <Typography variant="body2">
          {params.value || 'Not set'}
        </Typography>
      ),
    },
    {
      field: 'supplier',
      headerName: 'Supplier',
      width: 150,
      renderCell: (params) => (
        <Typography variant="body2">
          {params.row.supplier?.name || 'Not assigned'}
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
              onClick={() => navigate(`/materials/${params.row.id}`)}
            >
              <Visibility />
            </IconButton>
          </Tooltip>
          <Tooltip title="Update Stock">
            <IconButton
              size="small"
              onClick={() => handleStockUpdate(params.row)}
            >
              <Inventory />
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

  const totalValue = materialsData?.materials?.reduce(
    (sum: number, material: Material) =>
      sum + (Number(material.currentStock) * Number(material.unitCost)),
    0
  ) || 0;

  return (
    <Box>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Box>
          <Typography variant="h4" gutterBottom fontWeight="bold">
            Materials Management
          </Typography>
          <Typography variant="body1" color="textSecondary">
            Manage raw materials, inventory levels, and suppliers
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => navigate('/materials/new')}
        >
          Add Material
        </Button>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={3} mb={3}>
        <Grid item xs={12} sm={6} md={3}>
          <Card elevation={1}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h6" gutterBottom>
                    Total Materials
                  </Typography>
                  <Typography variant="h4" color="primary.main" fontWeight="bold">
                    {materialsData?.materials?.length || 0}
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
                    Low Stock Items
                  </Typography>
                  <Typography variant="h4" color="error.main" fontWeight="bold">
                    {lowStockData?.materials?.length || 0}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'error.main' }}>
                  <Warning />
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
                    Total Inventory Value
                  </Typography>
                  <Typography variant="h4" color="success.main" fontWeight="bold">
                    ${totalValue.toLocaleString()}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'success.main' }}>
                  <AttachMoney />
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
                    Categories
                  </Typography>
                  <Typography variant="h4" color="info.main" fontWeight="bold">
                    {new Set(materialsData?.materials?.map((m: Material) => m.category).filter(Boolean)).size || 0}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'info.main' }}>
                  <TrendingUp />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Low Stock Alert */}
      {lowStockData?.materials && lowStockData.materials.length > 0 && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          <Typography variant="subtitle2" gutterBottom>
            ⚠️ Low Stock Alert - {lowStockData.materials.length} items need restocking
          </Typography>
          <Box display="flex" flexWrap="wrap" gap={1}>
            {lowStockData.materials.slice(0, 5).map((material: Material) => (
              <Chip
                key={material.id}
                label={`${material.name}: ${material.currentStock} ${material.unitOfMeasure}`}
                size="small"
                variant="outlined"
              />
            ))}
            {lowStockData.materials.length > 5 && (
              <Chip
                label={`+${lowStockData.materials.length - 5} more`}
                size="small"
                variant="outlined"
              />
            )}
          </Box>
        </Alert>
      )}

      {/* Search and Filters */}
      <Card elevation={1} sx={{ mb: 3 }}>
        <CardContent>
          <Box display="flex" gap={2} alignItems="center" flexWrap="wrap">
            <TextField
              placeholder="Search materials..."
              variant="outlined"
              size="small"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: <Search />,
              }}
              sx={{ minWidth: 300 }}
            />
            <Button
              variant="outlined"
              startIcon={<FilterList />}
              onClick={() => refetch()}
            >
              Apply Filters
            </Button>
            <Button
              variant="outlined"
              startIcon={<TrendingUp />}
            >
              View Analytics
            </Button>
          </Box>
        </CardContent>
      </Card>

      {/* Materials Table */}
      <Card elevation={2}>
        <CardContent sx={{ p: 0 }}>
          <Box style={{ height: 600, width: '100%' }}>
            <DataGrid
              rows={materialsData?.materials || []}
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

      {/* Context Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
        PaperProps={{
          elevation: 3,
        }}
      >
        <MenuItem onClick={handleViewMaterial}>
          <Visibility sx={{ mr: 1 }} />
          View Details
        </MenuItem>
        <MenuItem onClick={handleEditMaterial}>
          <Edit sx={{ mr: 1 }} />
          Edit Material
        </MenuItem>
        <MenuItem onClick={() => selectedMaterial && handleStockUpdate(selectedMaterial)}>
          <Inventory sx={{ mr: 1 }} />
          Update Stock
        </MenuItem>
      </Menu>

      {/* Stock Update Dialog */}
      <Dialog open={stockUpdateDialog} onClose={() => setStockUpdateDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Update Stock</DialogTitle>
        <DialogContent>
          {selectedMaterial && (
            <Box>
              <Typography variant="subtitle2" gutterBottom>
                Material: {selectedMaterial.name} ({selectedMaterial.code})
              </Typography>
              <Typography variant="body2" color="textSecondary" gutterBottom>
                Current Stock: {selectedMaterial.currentStock} {selectedMaterial.unitOfMeasure}
              </Typography>

              <Grid container spacing={2} sx={{ mt: 2 }}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="New Stock Level"
                    type="number"
                    value={stockUpdateData.currentStock}
                    onChange={(e) => setStockUpdateData({
                      ...stockUpdateData,
                      currentStock: Number(e.target.value)
                    })}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Notes"
                    multiline
                    rows={3}
                    value={stockUpdateData.notes}
                    onChange={(e) => setStockUpdateData({
                      ...stockUpdateData,
                      notes: e.target.value
                    })}
                    placeholder="Reason for stock adjustment..."
                  />
                </Grid>
              </Grid>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setStockUpdateDialog(false)}>Cancel</Button>
          <Button onClick={handleStockUpdateSubmit} variant="contained">
            Update Stock
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default MaterialsListPage;