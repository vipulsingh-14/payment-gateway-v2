# Payment Gateway Dashboard - Setup Guide

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose
- Your Juspay API credentials

### Step 1: Get Juspay API Credentials

1. Go to https://sandbox.portal.juspay.in/
2. Log in to your account
3. Open browser DevTools (F12) → Network tab
4. Make any API request on the portal
5. Find the request headers and copy:
   - `x-web-logintoken` → This is your `JUSPAY_API_KEY`
   - `x-tenant-id` → This is your `JUSPAY_MERCHANT_ID`

### Step 2: Configure Environment

```bash
# Copy environment template
cp .env.example .env

# Edit .env file
nano .env
```

Update these values:
```env
JUSPAY_API_KEY=your_x-web-logintoken_here
JUSPAY_MERCHANT_ID=your_x-tenant-id_here
```

### Step 3: Start Services

```bash
# Start all services (PostgreSQL, Redis, Backend, Cron, Frontend)
docker-compose up -d

# Check logs
docker-compose logs -f backend
```

### Step 4: Initialize Database

```bash
# Create database tables
docker-compose exec backend python scripts/init_db.py
```

### Step 5: Sync Gateway Data

```bash
# Trigger first data sync from Juspay
curl -X POST http://localhost:8000/api/admin/refresh

# Check sync status
curl http://localhost:8000/api/admin/refresh/status
```

### Step 6: Access the Dashboard

- **API Documentation**: http://localhost:8000/docs
- **API Health Check**: http://localhost:8000/health
- **Frontend** (when built): http://localhost:3000

## 📡 API Endpoints

### Regions
```bash
# List all regions
curl http://localhost:8000/api/regions

# Get gateways for a region
curl http://localhost:8000/api/regions/India
curl http://localhost:8000/api/regions/APAC
```

### Gateways
```bash
# List all gateways
curl http://localhost:8000/api/gateways

# Filter by region
curl "http://localhost:8000/api/gateways?regions=India&regions=APAC"

# Filter by payment method type
curl "http://localhost:8000/api/gateways?payment_method_types=UPI&payment_method_types=WALLET"

# Filter by currency
curl "http://localhost:8000/api/gateways?currencies=INR&currencies=USD"

# Search by name
curl "http://localhost:8000/api/gateways?search=ADYEN"

# Get gateway details
curl http://localhost:8000/api/gateways/ADYEN
```

### Admin
```bash
# Get dashboard stats
curl http://localhost:8000/api/admin/stats

# Get refresh history
curl http://localhost:8000/api/admin/refresh/history

# Get filter options
curl http://localhost:8000/api/gateways/filters/options
```

## 🔧 Development

### Run Backend Locally (without Docker)

```bash
cd backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Set up .env file
cp ../.env.example ../.env
# Edit ../.env with your credentials

# Start PostgreSQL and Redis (via Docker)
docker-compose up -d postgres redis

# Initialize database
python scripts/init_db.py

# Run backend
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Run Tests

```bash
# Test currency configuration
python backend/test_currency_config.py

# Run unit tests (when created)
pytest backend/tests/
```

## 📊 Architecture

```
┌─────────────┐
│   Frontend  │ (React + TypeScript)
│  Port 3000  │
└──────┬──────┘
       │
       ↓
┌─────────────┐
│   Backend   │ (FastAPI)
│  Port 8000  │
└──────┬──────┘
       │
       ├──→ PostgreSQL (Port 5432)
       ├──→ Redis (Port 6379)
       └──→ Juspay API
```

## 🔄 Data Refresh

### Automatic Refresh (Every 3 Days)
The cron service automatically refreshes data every 3 days.

### Manual Refresh
```bash
# Via API
curl -X POST http://localhost:8000/api/admin/refresh

# Via Docker
docker-compose exec cron python /app/scripts/cron_refresh.py
```

## 🐛 Troubleshooting

### Database Connection Error
```bash
# Check if PostgreSQL is running
docker-compose ps postgres

# View PostgreSQL logs
docker-compose logs postgres

# Restart PostgreSQL
docker-compose restart postgres
```

### Redis Connection Error
```bash
# Check if Redis is running
docker-compose ps redis

# Test Redis connection
docker-compose exec redis redis-cli ping
```

### Juspay API Error
```bash
# Verify credentials in .env
cat .env | grep JUSPAY

# Test API manually
curl -X POST https://sandbox.portal.juspay.in/api/ec/v2/gateway/scheme/list \
  -H "Content-Type: application/json" \
  -H "x-merchantid: YOUR_MERCHANT_ID" \
  -u "YOUR_API_KEY:"
```

### View Logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f postgres
docker-compose logs -f redis
```

## 📝 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `JUSPAY_API_KEY` | Your Juspay API token | Required |
| `JUSPAY_MERCHANT_ID` | Your Juspay merchant ID | Required |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://admin:password@postgres:5432/gateway_dashboard` |
| `REDIS_URL` | Redis connection string | `redis://redis:6379` |
| `AUTO_REFRESH_DAYS` | Days between auto-refresh | `3` |
| `CACHE_TTL_SECONDS` | Cache expiration time | `3600` (1 hour) |

## 🎯 Next Steps

1. ✅ Backend is running
2. ⏳ Build frontend (React dashboard)
3. ⏳ Add authentication
4. ⏳ Deploy to production

## 📚 Additional Resources

- [API Documentation](http://localhost:8000/docs)
- [Juspay API Docs](https://developer.juspay.in/)
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [Docker Compose Documentation](https://docs.docker.com/compose/)
