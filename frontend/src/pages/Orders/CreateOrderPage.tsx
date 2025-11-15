import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  TextField,
  Grid,
  Stepper,
  Step,
  StepLabel,
  Paper,
  Divider,
  IconButton,
  Alert,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormHelperText,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/material';
import {
  ArrowBack,
  Save,
  PhotoCamera,
  Add,
  Remove,
  ExpandMore,
  Upload,
} from '@mui/icons-material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { customerApi } from '@/services/api';
import { toast } from 'react-hot-toast';
import { Customer } from '@/types';

const schema = yup.object().shape({
  vendorId: yup.string().required('Customer is required'),
  title: yup.string().required('Order title is required'),
  description: yup.string().optional(),
  estimatedQuantity: yup.number().min(1, 'Quantity must be at least 1').required('Estimated quantity is required'),
  targetDate: yup.date().required('Target date is required'),
  locationAddress: yup.object({
    street: yup.string().required('Street address is required'),
    city: yup.string().required('City is required'),
    state: yup.string().required('State is required'),
    zip: yup.string().required('ZIP code is required'),
    country: yup.string().required('Country is required'),
  }).required('Location address is required'),
});

interface OrderFormData {
  vendorId: string;
  title: string;
  description?: string;
  estimatedQuantity: number;
  targetDate: Date;
  locationAddress: {
    street: string;
    city: string;
    state: string;
    zip: string;
    country: string;
  };
  requirements: Record<string, any>;
  specifications: Record<string, any>;
}

const CreateOrderPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeStep, setActiveStep] = useState(0);
  const [requirements, setRequirements] = useState<Record<string, any>>({});
  const [specifications, setSpecifications] = useState<Record<string, any>>({});
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch,
  } = useForm<OrderFormData>({
    resolver: yupResolver(schema),
    defaultValues: {
      locationAddress: {
        street: '',
        city: '',
        state: '',
        zip: '',
        country: 'USA',
      },
      requirements: {},
      specifications: {},
    },
  });

  const { data: customersData, isLoading: customersLoading } = useQuery(
    'customers',
    () => customerApi.getCustomers({ type: 'VENDOR', isActive: true }),
    {
      select: (response) => response.data,
    }
  );

  const createOrderMutation = useMutation(
    (orderData: OrderFormData) => {
      return {
        url: '/api/orders',
        method: 'POST',
        data: {
          ...orderData,
          images: uploadedImages,
          requirements: requirements || {},
          specifications: specifications || {},
        },
      };
    },
    {
      onSuccess: () => {
        toast.success('Order created successfully!');
        queryClient.invalidateQueries('orders');
        navigate('/orders');
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.error || 'Failed to create order');
      },
    }
  );

  const steps = [
    'Basic Information',
    'Customer & Location',
    'Requirements & Specifications',
    'Review & Submit',
  ];

  const handleNext = () => {
    setActiveStep((prevStep) => prevStep + 1);
  };

  const handleBack = () => {
    setActiveStep((prevStep) => prevStep - 1);
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files) {
      // In a real app, you would upload these to a file storage service
      // For now, we'll just simulate the upload
      const newImages = Array.from(files).map((file, index) => ({
        url: URL.createObjectURL(file),
        name: file.name,
        id: Date.now() + index,
      }));
      setUploadedImages([...uploadedImages, ...newImages.map(img => img.url)]);
    }
  };

  const handleRemoveImage = (index: number) => {
    setUploadedImages(uploadedImages.filter((_, i) => i !== index));
  };

  const addRequirement = () => {
    const newKey = `requirement_${Date.now()}`;
    setRequirements({
      ...requirements,
      [newKey]: '',
    });
  };

  const updateRequirement = (key: string, value: string) => {
    setRequirements({
      ...requirements,
      [key]: value,
    });
  };

  const removeRequirement = (key: string) => {
    const newRequirements = { ...requirements };
    delete newRequirements[key];
    setRequirements(newRequirements);
  };

  const onSubmit = async (data: OrderFormData) => {
    try {
      await createOrderMutation.mutateAsync({
        ...data,
        requirements,
        specifications,
      });
    } catch (error) {
      // Error is handled in mutation
    }
  };

  const renderStepContent = (step: number) => {
    switch (step) {
      case 0:
        return (
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Order Title"
                {...control.register('title')}
                error={!!errors.title}
                helperText={errors.title?.message}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Description"
                multiline
                rows={4}
                {...control.register('description')}
                error={!!errors.description}
                helperText={errors.description?.message}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Estimated Quantity"
                type="number"
                {...control.register('estimatedQuantity', { valueAsNumber: true })}
                error={!!errors.estimatedQuantity}
                helperText={errors.estimatedQuantity?.message}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Controller
                control={control}
                name="targetDate"
                render={({ field, fieldState }) => (
                  <LocalizationProvider dateAdapter={AdapterDateFns}>
                    <DatePicker
                      label="Target Date"
                      value={field.value}
                      onChange={(date) => field.onChange(date)}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          fullWidth
                          error={!!fieldState.error}
                          helperText={fieldState.error?.message}
                        />
                      )}
                    />
                  </LocalizationProvider>
                )}
              />
            </Grid>
          </Grid>
        );

      case 1:
        return (
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <Controller
                control={control}
                name="vendorId"
                render={({ field, fieldState }) => (
                  <FormControl fullWidth error={!!fieldState.error}>
                    <InputLabel>Select Customer/Vendor</InputLabel>
                    <Select
                      {...field}
                      label="Select Customer/Vendor"
                      disabled={customersLoading}
                    >
                      {customersData?.customers?.map((customer: Customer) => (
                        <MenuItem key={customer.id} value={customer.id}>
                          <Box>
                            <Typography variant="body2" fontWeight="bold">
                              {customer.name}
                            </Typography>
                            {customer.contactPerson && (
                              <Typography variant="caption" color="textSecondary">
                                Contact: {customer.contactPerson}
                              </Typography>
                            )}
                          </Box>
                        </MenuItem>
                      ))}
                    </Select>
                    {fieldState.error && (
                      <FormHelperText>{fieldState.error.message}</FormHelperText>
                    )}
                  </FormControl>
                )}
              />
            </Grid>
            <Grid item xs={12}>
              <Typography variant="h6" gutterBottom>
                Location Address
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Street Address"
                    {...control.register('locationAddress.street')}
                    error={!!errors.locationAddress?.street}
                    helperText={errors.locationAddress?.street?.message}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="City"
                    {...control.register('locationAddress.city')}
                    error={!!errors.locationAddress?.city}
                    helperText={errors.locationAddress?.city?.message}
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    label="State"
                    {...control.register('locationAddress.state')}
                    error={!!errors.locationAddress?.state}
                    helperText={errors.locationAddress?.state?.message}
                  />
                </Grid>
                <Grid item xs={12} sm={2}>
                  <TextField
                    fullWidth
                    label="ZIP"
                    {...control.register('locationAddress.zip')}
                    error={!!errors.locationAddress?.zip}
                    helperText={errors.locationAddress?.zip?.message}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Country"
                    {...control.register('locationAddress.country')}
                    error={!!errors.locationAddress?.country}
                    helperText={errors.locationAddress?.country?.message}
                  />
                </Grid>
              </Grid>
            </Grid>
          </Grid>
        );

      case 2:
        return (
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6}>
              <Typography variant="h6" gutterBottom>
                Requirements
              </Typography>
              <Box>
                {Object.entries(requirements).map(([key, value]) => (
                  <Box key={key} display="flex" alignItems="center" gap={1} mb={2}>
                    <TextField
                      fullWidth
                      label="Requirement"
                      value={value}
                      onChange={(e) => updateRequirement(key, e.target.value)}
                      placeholder="Enter requirement..."
                    />
                    <IconButton
                      color="error"
                      onClick={() => removeRequirement(key)}
                    >
                      <Remove />
                    </IconButton>
                  </Box>
                ))}
                <Button
                  variant="outlined"
                  startIcon={<Add />}
                  onClick={addRequirement}
                  sx={{ mt: 1 }}
                >
                  Add Requirement
                </Button>
              </Box>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="h6" gutterBottom>
                Images
              </Typography>
              <Box>
                <input
                  accept="image/*"
                  multiple
                  id="image-upload"
                  type="file"
                  style={{ display: 'none' }}
                  onChange={handleImageUpload}
                />
                <label htmlFor="image-upload">
                  <Button
                    variant="outlined"
                    component="span"
                    startIcon={<Upload />}
                    sx={{ mb: 2 }}
                  >
                    Upload Images
                  </Button>
                </label>
                <Grid container spacing={2}>
                  {uploadedImages.map((image, index) => (
                    <Grid item xs={6} sm={4} key={index}>
                      <Box
                        sx={{
                          position: 'relative',
                          width: '100%',
                          pt: '75%',
                          backgroundColor: 'grey.200',
                          borderRadius: 1,
                          overflow: 'hidden',
                        }}
                      >
                        <img
                          src={image}
                          alt={`Upload ${index + 1}`}
                          style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                          }}
                        />
                        <IconButton
                          size="small"
                          color="error"
                          sx={{
                            position: 'absolute',
                            top: 4,
                            right: 4,
                            backgroundColor: 'rgba(255,255,255,0.8)',
                          }}
                          onClick={() => handleRemoveImage(index)}
                        >
                          <Remove />
                        </IconButton>
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              </Box>
            </Grid>
          </Grid>
        );

      case 3:
        const watchedValues = watch();
        return (
          <Box>
            <Typography variant="h6" gutterBottom>
              Order Summary
            </Typography>
            <Paper variant="outlined" sx={{ p: 3, mb: 3 }}>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="textSecondary">
                    Order Title
                  </Typography>
                  <Typography variant="body1">
                    {watchedValues.title}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="textSecondary">
                    Estimated Quantity
                  </Typography>
                  <Typography variant="body1">
                    {watchedValues.estimatedQuantity}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="textSecondary">
                    Target Date
                  </Typography>
                  <Typography variant="body1">
                    {watchedValues.targetDate instanceof Date
                      ? watchedValues.targetDate.toLocaleDateString()
                      : 'Not set'}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="textSecondary">
                    Customer
                  </Typography>
                  <Typography variant="body1">
                    {customersData?.customers?.find((c: Customer) => c.id === watchedValues.vendorId)?.name ||
                      'Not selected'}
                  </Typography>
                </Grid>
                {Object.keys(requirements).length > 0 && (
                  <Grid item xs={12}>
                    <Typography variant="subtitle2" color="textSecondary" gutterBottom>
                      Requirements
                    </Typography>
                    <Box>
                      {Object.entries(requirements).map(([key, value]) => (
                        <Chip
                          key={key}
                          label={value}
                          variant="outlined"
                          size="small"
                          sx={{ mr: 1, mb: 1 }}
                        />
                      ))}
                    </Box>
                  </Grid>
                )}
                {uploadedImages.length > 0 && (
                  <Grid item xs={12}>
                    <Typography variant="subtitle2" color="textSecondary">
                      Images Uploaded
                    </Typography>
                    <Typography variant="body1">
                      {uploadedImages.length} image(s)
                    </Typography>
                  </Grid>
                )}
              </Grid>
            </Paper>
            <Alert severity="info">
              Please review all information before submitting. Once submitted, the order will enter the approval workflow.
            </Alert>
          </Box>
        );

      default:
        return null;
    }
  };

  return (
    <Box>
      {/* Header */}
      <Box display="flex" alignItems="center" mb={3}>
        <IconButton onClick={() => navigate('/orders')} sx={{ mr: 2 }}>
          <ArrowBack />
        </IconButton>
        <Box>
          <Typography variant="h4" gutterBottom fontWeight="bold">
            Create New Order
          </Typography>
          <Typography variant="body1" color="textSecondary">
            Add a new custom order from a vendor
          </Typography>
        </Box>
      </Box>

      <Card elevation={2}>
        <CardContent sx={{ p: 4 }}>
          {/* Stepper */}
          <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>

          {/* Form Content */}
          <Box sx={{ mb: 4, minHeight: 400 }}>
            {renderStepContent(activeStep)}
          </Box>

          {/* Navigation Buttons */}
          <Box display="flex" justifyContent="space-between">
            <Button
              disabled={activeStep === 0}
              onClick={handleBack}
              variant="outlined"
            >
              Back
            </Button>
            <Box>
              {activeStep === steps.length - 1 ? (
                <Button
                  variant="contained"
                  onClick={handleSubmit(onSubmit)}
                  disabled={isSubmitting}
                  startIcon={<Save />}
                >
                  {isSubmitting ? 'Creating...' : 'Create Order'}
                </Button>
              ) : (
                <Button
                  variant="contained"
                  onClick={handleNext}
                >
                  Next
                </Button>
              )}
            </Box>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};

export default CreateOrderPage;