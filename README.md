# Lead Management System - Backend

A comprehensive backend API for the Automated Lead Management System built with Node.js, Express.js, and MySQL.

## 🚀 Features

- **RESTful API** for lead management (CRUD operations)
- **Real-time updates** via WebSocket (Socket.io)
- **Multi-source integration** (Website, Meta/Facebook, Google Ads)
- **Automated lead fetching** with cron jobs
- **Email & SMS notifications** for new leads
- **Report generation** (Excel & PDF export)
- **Security features** (CORS, Helmet, Rate limiting)
- **Database ORM** with Sequelize
- **Comprehensive error handling**

## 📋 Prerequisites

- Node.js (v16 or higher)
- MySQL (v8.0 or higher)
- npm or yarn package manager

## 🛠️ Installation

1. **Clone the repository and navigate to backend folder:**
   ```bash
   cd backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Set up environment variables:**
   ```bash
   cp env.example .env
   ```
   
   Edit `.env` file with your configuration:
   ```env
   # Database Configuration
   DB_HOST=localhost
   DB_PORT=3306
   DB_NAME=lead_management
   DB_USER=root
   DB_PASSWORD=your_mysql_password

   # Server Configuration
   PORT=5000
   NODE_ENV=development

   # Add other required environment variables...
   ```

4. **Set up MySQL database:**
   ```sql
   CREATE DATABASE lead_management;
   ```

5. **Run database migrations:**
   ```bash
   npm run migrate
   ```

6. **Start the server:**
   ```bash
   # Development mode
   npm run dev

   # Production mode
   npm start
   ```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DB_HOST` | MySQL host | Yes |
| `DB_PORT` | MySQL port | Yes |
| `DB_NAME` | Database name | Yes |
| `DB_USER` | Database username | Yes |
| `DB_PASSWORD` | Database password | Yes |
| `PORT` | Server port | No (default: 5000) |
| `NODE_ENV` | Environment | No (default: development) |
| `JWT_SECRET` | JWT secret key | Yes |
| `META_ACCESS_TOKEN` | Meta API access token | No |
| `META_PAGE_ID` | Meta page ID | No |
| `GOOGLE_ADS_DEVELOPER_TOKEN` | Google Ads developer token | No |
| `GOOGLE_ADS_CLIENT_ID` | Google Ads client ID | No |
| `GOOGLE_ADS_CLIENT_SECRET` | Google Ads client secret | No |
| `GOOGLE_ADS_REFRESH_TOKEN` | Google Ads refresh token | No |
| `GOOGLE_ADS_CUSTOMER_ID` | Google Ads customer ID | No |
| `SMTP_HOST` | SMTP host for emails | No |
| `SMTP_PORT` | SMTP port | No |
| `SMTP_USER` | SMTP username | No |
| `SMTP_PASS` | SMTP password | No |
| `FROM_EMAIL` | From email address | No |
| `FROM_NAME` | From name | No |
| `TWILIO_ACCOUNT_SID` | Twilio account SID | No |
| `TWILIO_AUTH_TOKEN` | Twilio auth token | No |
| `TWILIO_PHONE_NUMBER` | Twilio phone number | No |
| `ADMIN_EMAIL` | Admin email for notifications | No |
| `ADMIN_PHONE` | Admin phone for notifications | No |
| `CORS_ORIGIN` | CORS origin | No (default: http://localhost:3000) |

## 📚 API Endpoints

### Leads Management

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/leads` | Get all leads (with filtering, pagination) |
| GET | `/api/leads/:id` | Get lead by ID |
| POST | `/api/leads` | Create new lead |
| PUT | `/api/leads/:id` | Update lead |
| DELETE | `/api/leads/:id` | Delete lead |
| GET | `/api/leads/stats/overview` | Get lead statistics |

### Reports

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/reports/download/excel` | Download leads as Excel file |
| GET | `/api/reports/download/pdf` | Download leads as PDF file |

### Webhooks

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/webhooks/website` | Website form submission |
| POST | `/api/webhooks/meta` | Meta/Facebook leads |
| POST | `/api/webhooks/google-ads` | Google Ads leads |

### Health Check

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Server health status |

## 🔌 WebSocket Events

### Client → Server
- `join-dashboard` - Join dashboard room for real-time updates

### Server → Client
- `new-lead` - New lead created
- `lead-updated` - Lead updated
- `lead-deleted` - Lead deleted
- `leads-synced` - Lead sync completed
- `daily-stats` - Daily statistics update
- `health-check` - Health check results

## 🗄️ Database Schema

### Leads Table

| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER | Primary key, auto-increment |
| name | VARCHAR(255) | Lead name |
| contact | VARCHAR(20) | Contact number |
| email | VARCHAR(255) | Email address (unique) |
| source | ENUM | Lead source (Website, Meta, Google) |
| campaign | VARCHAR(255) | Campaign name |
| service | VARCHAR(255) | Service interest |
| status | ENUM | Lead status (New, Contacted, Qualified, Converted, Lost) |
| notes | TEXT | Additional notes |
| external_id | VARCHAR(255) | External platform ID |
| metadata | JSON | Additional metadata |
| created_at | TIMESTAMP | Creation timestamp |
| updated_at | TIMESTAMP | Last update timestamp |

## 🔄 Cron Jobs

- **Lead Fetching**: Every 5 minutes - Fetches new leads from Meta and Google Ads
- **Daily Stats**: 9 AM daily - Generates daily statistics
- **Health Check**: Every hour - Performs system health checks

## 📧 Notifications

### Email Notifications
- New lead alerts sent to admin email
- HTML formatted email templates
- Configurable SMTP settings

### SMS Notifications
- New lead alerts sent to admin phone
- Twilio integration
- Configurable phone numbers

## 🔒 Security Features

- **CORS** protection
- **Helmet** security headers
- **Rate limiting** (100 requests per 15 minutes)
- **Input validation** with Joi
- **SQL injection** protection via Sequelize ORM
- **XSS** protection
- **CSRF** protection

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage
```

## 📊 Monitoring

- Health check endpoint: `/health`
- Real-time WebSocket monitoring
- Comprehensive error logging
- Performance metrics

## 🚀 Deployment

### Production Checklist

1. Set `NODE_ENV=production`
2. Configure production database
3. Set up SSL certificates
4. Configure reverse proxy (nginx)
5. Set up process manager (PM2)
6. Configure monitoring and logging
7. Set up backup strategy

### Docker Deployment

```bash
# Build Docker image
docker build -t lead-management-backend .

# Run container
docker run -p 5000:5000 --env-file .env lead-management-backend
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Contact the development team
- Check the documentation

## 🔄 Changelog

### v1.0.0
- Initial release
- Complete lead management system
- Multi-source integration
- Real-time updates
- Notification system
- Report generation
