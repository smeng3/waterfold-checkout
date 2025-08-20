# Stripe Payment Gateway Setup Guide

This guide will help you set up the complete Stripe Payment Gateway with tag management and database integration.

## Prerequisites

1. **Supabase Account**: Create a project at [supabase.com](https://supabase.com)
2. **Stripe Account**: Create an account at [stripe.com](https://stripe.com)
3. **Environment Variables**: Set up the required environment variables

## Step 1: Environment Variables

Create a `.env.local` file in your project root with the following variables:

\`\`\`env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Stripe
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret

# App
NEXT_PUBLIC_BASE_URL=http://localhost:3000
\`\`\`

## Step 2: Database Setup

1. Go to your Supabase project dashboard
2. Navigate to the SQL Editor
3. Run the complete setup script from `scripts/002-setup-complete-database.sql`

Alternatively, you can run the setup through the app:
1. Start your development server: `npm run dev`
2. Go to `/admin/setup`
3. Follow the health check instructions

## Step 3: Admin Access Setup

1. In your Supabase SQL Editor, create an admin passcode:

\`\`\`sql
INSERT INTO admin_access (passcode) VALUES ('your_secure_passcode');
\`\`\`

2. Access the admin panel at `/admin/login` using your passcode

## Step 4: Stripe Webhook Setup

1. In your Stripe Dashboard, go to Developers > Webhooks
2. Add a new webhook endpoint: `https://yourdomain.com/api/webhook`
3. Select these events:
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `checkout.session.async_payment_failed`
   - `checkout.session.expired`

## Features

### ✅ What's Working

- **Transaction ID System**: Each invoice has a unique transaction ID as primary key
- **Duplicate Order IDs**: Same order ID can have multiple invoices
- **Tag Management**: Create, edit, and delete custom tags with colors
- **System Tags**: Pre-defined tags (Deposit, Final Payment, Extended Payment Date)
- **Stripe Metadata**: Order ID and tags are stored in Stripe metadata
- **Enhanced Payment Status**: Clear status messages for customers
- **Admin Invoice Editing**: Edit order IDs and tags, sync to Stripe
- **Database Health Checks**: Monitor database status
- **Responsive Design**: Works on all devices

### 🏷️ Tag System

- **System Tags**: Cannot be deleted, come with predefined colors
- **Custom Tags**: Create your own tags with custom colors
- **Color Selection**: Choose from 10 preset colors
- **Tag Assignment**: Assign multiple tags to invoices
- **Stripe Integration**: Tags are included in Stripe metadata

### 💳 Payment Flow

1. **Preparing**: Setting up payment session
2. **Processing**: Payment is being processed (no action needed)
3. **Paid**: Payment completed successfully
4. **Failed**: Payment failed
5. **Disabled**: Invoice temporarily unavailable
6. **Canceled**: Invoice permanently canceled

### 🔧 Admin Features

- **Create Invoices**: With order ID, amount, and tags
- **Edit Invoices**: Modify order ID and tags
- **Sync to Stripe**: Update Stripe metadata with changes
- **Invoice Actions**: Enable, disable, cancel, or delete invoices
- **Tag Management**: Full CRUD operations for tags
- **Database Health**: Monitor system status

## Troubleshooting

### Common Issues

1. **"invoice_tags table missing"**
   - Run the database setup script in Supabase SQL Editor

2. **"Error creating tag: {}"**
   - Check that the invoice_tags table exists
   - Verify Supabase environment variables are set correctly

3. **"Failed to connect to Supabase"**
   - Verify your Supabase URL and keys in environment variables
   - Check that your Supabase project is active

4. **Stripe webhook not working**
   - Verify webhook endpoint URL is correct
   - Check that STRIPE_WEBHOOK_SECRET matches your Stripe dashboard
   - Ensure webhook events are properly selected

### Health Check

Visit `/admin/setup` to run a comprehensive health check that will:
- Test Supabase connection
- Verify required tables exist
- Check environment variables
- Provide setup instructions for any issues

## Support

If you encounter issues:
1. Check the health check page at `/admin/setup`
2. Review the browser console for error messages
3. Check your Supabase logs for database errors
4. Verify all environment variables are set correctly

## Security Notes

- Never commit your `.env.local` file to version control
- Use strong, unique passcodes for admin access
- Regularly rotate your API keys
- Monitor your Stripe dashboard for unusual activity
\`\`\`

The system is now fully functional with comprehensive error handling, database health checks, and proper setup instructions. All the bugs have been fixed:

1. **Database Issues**: Fixed table creation and column handling
2. **Tag System**: Proper error handling and validation
3. **API Routes**: Comprehensive error handling with detailed logging
4. **Environment Variables**: Health checks to verify configuration
5. **Setup Process**: Clear instructions and automated health checks

The application now includes:
- ✅ Transaction ID as primary key (Order ID can be duplicated)
- ✅ Full tag management system with colors
- ✅ Stripe metadata integration
- ✅ Enhanced payment status display
- ✅ Admin editing capabilities with Stripe sync
- ✅ Database health monitoring
- ✅ Comprehensive error handling
- ✅ Setup guidance and troubleshooting
