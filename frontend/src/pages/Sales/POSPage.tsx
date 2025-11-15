import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Button,
  TextField,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Avatar,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Divider,
  Alert,
  Tooltip,
} from '@mui/material';
import {
  Search,
  ShoppingCart,
  Delete,
  Add,
  Remove,
  PointOfSale,
  CreditCard,
  Payments,
  AccountBalanceWallet,
  Receipt,
  Person,
  Barcode,
  Clear,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { inventoryApi, salesApi } from '@/services/api';
import { toast } from 'react-hot-toast';
import { Inventory, FinishedProduct } from '@/types';

interface CartItem {
  id: string;
  product: FinishedProduct;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  inventoryId: string;
}

const POSPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [checkoutDialog, setCheckoutDialog] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);

  // Mock current user - in real app, this would come from auth context
  const currentUser = {
    id: 'user-1',
    name: 'John Doe',
    storeLocationId: 'store-1',
  };

  // Get inventory for current store
  const { data: inventoryData, isLoading: inventoryLoading } = useQuery(
    ['storeInventory', currentUser.storeLocationId],
    () => inventoryApi.getInventoryByLocation(currentUser.storeLocationId),
    {
      select: (response) => response.data,
    }
  );

  const createSaleMutation = useMutation(
    (saleData: any) => salesApi.createSale(saleData),
    {
      onSuccess: () => {
        toast.success('Sale completed successfully!');
        setCart([]);
        setSelectedCustomer(null);
        setCheckoutDialog(false);
        queryClient.invalidateQueries(['storeInventory']);
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.error || 'Failed to process sale');
        setProcessingPayment(false);
      },
    }
  );

  // Filter available products
  const availableProducts = inventoryData?.inventory?.filter(
    (item: Inventory) => item.quantity > 0 && item.product?.productName?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const addToCart = (item: Inventory) => {
    const existingItem = cart.find(cartItem => cartItem.productId === item.productId);

    if (existingItem) {
      if (existingItem.quantity < item.quantity) {
        setCart(cart.map(cartItem =>
          cartItem.productId === item.productId
            ? {
                ...cartItem,
                quantity: cartItem.quantity + 1,
                lineTotal: (cartItem.quantity + 1) * cartItem.unitPrice,
              }
            : cartItem
        ));
      } else {
        toast.error('Insufficient stock available');
      }
    } else {
      const cartItem: CartItem = {
        id: `cart-${Date.now()}`,
        productId: item.productId,
        product: item.product!,
        quantity: 1,
        unitPrice: Number(item.product?.sellingPrice || 0),
        lineTotal: Number(item.product?.sellingPrice || 0),
        inventoryId: item.id,
      };
      setCart([...cart, cartItem]);
    }
  };

  const removeFromCart = (itemId: string) => {
    setCart(cart.filter(item => item.id !== itemId));
  };

  const updateQuantity = (itemId: string, newQuantity: number) => {
    const item = cart.find(cartItem => cartItem.id === itemId);
    const inventoryItem = inventoryData?.inventory?.find(inv => inv.id === item?.inventoryId);

    if (newQuantity <= 0) {
      removeFromCart(itemId);
    } else if (inventoryItem && newQuantity <= inventoryItem.quantity) {
      setCart(cart.map(cartItem =>
        cartItem.id === itemId
          ? {
              ...cartItem,
              quantity: newQuantity,
              lineTotal: newQuantity * cartItem.unitPrice,
            }
          : cartItem
      ));
    } else {
      toast.error('Insufficient stock available');
    }
  };

  const calculateTotals = () => {
    const subtotal = cart.reduce((sum, item) => sum + item.lineTotal, 0);
    const tax = subtotal * 0.08; // 8% tax
    const total = subtotal + tax;

    return { subtotal, tax, total };
  };

  const handleCheckout = () => {
    if (cart.length === 0) {
      toast.error('Cart is empty');
      return;
    }

    setCheckoutDialog(true);
  };

  const processPayment = async () => {
    setProcessingPayment(true);

    const { subtotal, tax, total } = calculateTotals();

    const saleData = {
      storeLocationId: currentUser.storeLocationId,
      customerId: selectedCustomer?.id || null,
      items: cart.map(item => ({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        batchId: null, // Would need to implement batch tracking
      })),
      subtotal,
      taxAmount: tax,
      discountAmount: 0,
      totalAmount: total,
      paymentMethod,
      paymentStatus: 'PAID',
    };

    try {
      await createSaleMutation.mutateAsync(saleData);
    } catch (error) {
      // Error handled in mutation
    }
  };

  const paymentMethods = [
    { value: 'CASH', label: 'Cash', icon: <AccountBalanceWallet /> },
    { value: 'CARD', label: 'Card', icon: <CreditCard /> },
    { value: 'MOBILE', label: 'Mobile', icon: <Payments /> },
  ];

  const { subtotal, tax, total } = calculateTotals();

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Box sx={{ p: 2, backgroundColor: 'primary.main', color: 'white' }}>
        <Grid container alignItems="center" justifyContent="space-between">
          <Grid item>
            <Typography variant="h4" fontWeight="bold" display="flex" alignItems="center" gap={2}>
              <PointOfSale />
              Point of Sale
            </Typography>
            <Typography variant="body2">
              Store: Main Store | Cashier: {currentUser.name}
            </Typography>
          </Grid>
          <Grid item>
            <Typography variant="h6">
              {new Date().toLocaleDateString()} {new Date().toLocaleTimeString()}
            </Typography>
          </Grid>
        </Grid>
      </Box>

      <Grid container sx={{ flex: 1, overflow: 'hidden' }}>
        {/* Left Side - Product Selection */}
        <Grid item xs={12} md={7} sx={{ height: '100%', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
            <TextField
              fullWidth
              placeholder="Search products by name or SKU..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: <Search sx={{ mr: 1 }} />,
                endAdornment: (
                  <Tooltip title="Scan barcode">
                    <IconButton>
                      <Barcode />
                    </IconButton>
                  </Tooltip>
                ),
              }}
            />
          </Box>

          <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
            <Grid container spacing={2}>
              {availableProducts.map((item: Inventory) => (
                <Grid item xs={12} sm={6} md={4} key={item.id}>
                  <Card
                    elevation={2}
                    sx={{
                      cursor: 'pointer',
                      transition: 'transform 0.2s',
                      '&:hover': {
                        transform: 'translateY(-2px)',
                      },
                    }}
                    onClick={() => addToCart(item)}
                  >
                    <CardContent>
                      <Box display="flex" alignItems="flex-start" gap={2}>
                        {item.product?.images?.length > 0 ? (
                          <img
                            src={item.product.images[0]}
                            alt={item.product.productName}
                            style={{
                              width: 60,
                              height: 60,
                              objectFit: 'cover',
                              borderRadius: 4,
                            }}
                          />
                        ) : (
                          <Avatar sx={{ width: 60, height: 60, bgcolor: 'grey.200' }}>
                            <ShoppingCart />
                          </Avatar>
                        )}
                        <Box sx={{ flex: 1 }}>
                          <Typography variant="subtitle2" fontWeight="bold" noWrap>
                            {item.product?.productName}
                          </Typography>
                          <Typography variant="caption" color="textSecondary">
                            SKU: {item.product?.sku}
                          </Typography>
                          <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                            Stock: {item.quantity}
                          </Typography>
                          <Typography variant="h6" color="primary.main" fontWeight="bold">
                            ${item.product?.sellingPrice}
                          </Typography>
                        </Box>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Box>
        </Grid>

        {/* Right Side - Cart and Checkout */}
        <Grid item xs={12} md={5} sx={{ height: '100%', display: 'flex', flexDirection: 'column', borderLeft: 1, borderColor: 'divider' }}>
          <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
            <Typography variant="h6" fontWeight="bold">
              Shopping Cart ({cart.length} items)
            </Typography>
          </Box>

          {/* Cart Items */}
          <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
            {cart.length === 0 ? (
              <Box textAlign="center" py={4}>
                <ShoppingCart sx={{ fontSize: 64, color: 'textSecondary' }} />
                <Typography variant="h6" color="textSecondary" gutterBottom>
                  Cart is empty
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  Add products from the left panel
                </Typography>
              </Box>
            ) : (
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Product</TableCell>
                      <TableCell align="center">Qty</TableCell>
                      <TableCell align="right">Price</TableCell>
                      <TableCell align="right">Total</TableCell>
                      <TableCell align="center"></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {cart.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <Box>
                            <Typography variant="body2" fontWeight="bold">
                              {item.product.productName}
                            </Typography>
                            <Typography variant="caption" color="textSecondary">
                              {item.product.sku}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell align="center">
                          <Box display="flex" alignItems="center" justifyContent="center" gap={1}>
                            <IconButton
                              size="small"
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            >
                              <Remove fontSize="small" />
                            </IconButton>
                            <Typography variant="body2" sx={{ minWidth: 30, textAlign: 'center' }}>
                              {item.quantity}
                            </Typography>
                            <IconButton
                              size="small"
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            >
                              <Add fontSize="small" />
                            </IconButton>
                          </Box>
                        </TableCell>
                        <TableCell align="right">
                          ${item.unitPrice.toFixed(2)}
                        </TableCell>
                        <TableCell align="right">
                          <Typography variant="body2" fontWeight="bold">
                            ${item.lineTotal.toFixed(2)}
                          </Typography>
                        </TableCell>
                        <TableCell align="center">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => removeFromCart(item.id)}
                          >
                            <Delete fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            {/* Customer Selection */}
            <Box sx={{ mt: 3 }}>
              <Typography variant="subtitle2" gutterBottom>
                Customer (Optional)
              </Typography>
              <TextField
                fullWidth
                size="small"
                placeholder="Search or enter customer name/phone"
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                InputProps={{
                  startAdornment: <Person sx={{ mr: 1 }} />,
                  endAdornment: customerSearch && (
                    <IconButton size="small" onClick={() => setCustomerSearch('')}>
                      <Clear />
                    </IconButton>
                  ),
                }}
              />
            </Box>
          </Box>

          {/* Summary and Checkout */}
          <Box sx={{ p: 2, borderTop: 2, borderColor: 'primary.main' }}>
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <Typography variant="body2" color="textSecondary">
                  Subtotal
                </Typography>
                <Typography variant="h6">
                  ${subtotal.toFixed(2)}
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="body2" color="textSecondary">
                  Tax (8%)
                </Typography>
                <Typography variant="h6">
                  ${tax.toFixed(2)}
                </Typography>
              </Grid>
              <Grid item xs={12}>
                <Divider sx={{ my: 1 }} />
                <Typography variant="body2" color="textSecondary">
                  Total
                </Typography>
                <Typography variant="h4" color="primary.main" fontWeight="bold">
                  ${total.toFixed(2)}
                </Typography>
              </Grid>
            </Grid>

            <Button
              fullWidth
              variant="contained"
              size="large"
              startIcon={<PointOfSale />}
              onClick={handleCheckout}
              disabled={cart.length === 0}
              sx={{ mt: 2, py: 1.5 }}
            >
              Proceed to Checkout
            </Button>
          </Box>
        </Grid>
      </Grid>

      {/* Checkout Dialog */}
      <Dialog open={checkoutDialog} onClose={() => setCheckoutDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Checkout</DialogTitle>
        <DialogContent>
          <Box sx={{ mb: 3 }}>
            <Typography variant="h6" gutterBottom>
              Order Summary
            </Typography>
            <Typography variant="body2" color="textSecondary">
              {cart.length} items • ${total.toFixed(2)}
            </Typography>
          </Box>

          <FormControl fullWidth sx={{ mb: 3 }}>
            <InputLabel>Payment Method</InputLabel>
            <Select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              label="Payment Method"
            >
              {paymentMethods.map((method) => (
                <MenuItem key={method.value} value={method.value}>
                  <Box display="flex" alignItems="center" gap={2}>
                    {method.icon}
                    {method.label}
                  </Box>
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <Alert severity="info">
            Please confirm the payment method and complete the transaction.
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCheckoutDialog(false)}>Cancel</Button>
          <Button
            onClick={processPayment}
            variant="contained"
            disabled={processingPayment}
            startIcon={processingPayment ? null : <Receipt />}
          >
            {processingPayment ? 'Processing...' : 'Complete Payment'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default POSPage;