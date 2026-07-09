# Task Management System - Comprehensive Walkthrough Guide

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Installation & Setup](#installation--setup)
3. [Running the Application](#running-the-application)
4. [Feature Verification](#feature-verification)
5. [User Guide](#user-guide)
6. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software
- **Node.js** (v18 or higher) - [Download here](https://nodejs.org/)
- **MongoDB** (v6.0 or higher) - [Download here](https://www.mongodb.com/try/download/community)
- **Git** (optional, for version control)

### MongoDB Installation (Windows)

#### Option 1: MongoDB Community Server
1. Download MongoDB Community Server from [official website](https://www.mongodb.com/try/download/community)
2. Run the installer with default settings
3. Install MongoDB Compass (GUI tool) - optional but recommended
4. Start MongoDB service:
   - Open Services (Win+R, type `services.msc`)
   - Find "MongoDB" service
   - Set startup type to "Automatic"
   - Start the service

#### Option 2: MongoDB Atlas (Cloud)
1. Create free account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a new cluster (free tier)
3. Get your connection string
4. Update `.env` file in server directory with your Atlas connection string

#### Option 3: Docker
```bash
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

### Verify MongoDB Installation
```bash
# Check MongoDB version
mongod --version

# Check if MongoDB service is running
# Windows: Check in Services or run:
netstat -ano | findstr :27017
```

---

## Installation & Setup

### 1. Clone/Download the Project
```bash
cd "c:/BACKUP/BACKUP D/TaskManagementSystem"
```

### 2. Install Server Dependencies
```bash
cd server
npm install
```

### 3. Configure Environment Variables
Create or edit `.env` file in the `server` directory:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/taskmanagement
# OR for MongoDB Atlas:
# MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/taskmanagement

# JWT Secret (generate a random string)
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production

# Email Configuration (Optional - for notifications)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
```

### 4. Install Client Dependencies
```bash
cd ../client
npm install
```

### 5. Verify Installation
```bash
# Server
cd server
npm list

# Client
cd client
npm list
```

---

## Running the Application

### Start MongoDB (if not running as service)
```bash
# Windows Service
net start MongoDB

# Or manually (if installed locally)
mongod --dbpath "C:\data\db"
```

### Start Backend Server
```bash
cd server
npm start
```
Expected output:
```
Created local uploads/ directory.
Server running in development mode on port 5000
Background Cron Scheduler initialized (Daily check at 00:00).
Running deadline checker cron job...
```

### Start Frontend Development Server
Open a new terminal:
```bash
cd client
npm run dev
```
Expected output:
```
VITE v5.3.1  ready in xxx ms

➜  Local:   http://localhost:5173/
➜  Network: use --host to expose
```

### Access the Application
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5000/api
- **API Health Check**: http://localhost:5000

---

## Feature Verification

### 1. Automatic Task Status Updates

The system automatically updates task status based on checklist progress:

**Logic Implemented in `server/models/Task.js`:**
- **0% progress** → Status: `Todo`
- **1-99% progress** → Status: `In Progress`
- **100% progress** → Status: `Completed` (sets completionDate)

**Verification Steps:**

1. **Create a Task with Checklist Items**
   - Login as Admin or Team Leader
   - Navigate to Tasks page
   - Click "Create Task"
   - Add title, due date, and multiple checklist items
   - Save the task

2. **Verify Initial Status**
   - Task should show status: "Todo"
   - Progress bar should show: 0%

3. **Complete Some Checklist Items**
   - Open task details
   - Check 1-2 checklist items
   - Status should automatically change to: "In Progress"
   - Progress bar should update to show percentage

4. **Complete All Checklist Items**
   - Check remaining checklist items
   - Status should automatically change to: "Completed"
   - Progress bar should show: 100%
   - Completion date should be set

5. **Verify Activity Log**
   - Check "Task Activities" section
   - Should see entries for status changes

**Manual Status Override:**
- Users can manually change status (Todo → In Progress → Review → Completed)
- When status is manually set to "Completed", progress becomes 100%
- When status is manually set to "Todo", progress becomes 0%

### 2. PDF/Excel Generation and File Uploads

#### File Upload Testing

1. **Upload File During Task Creation**
   - Create/Edit a task
   - In "Attachment URL or Local File Upload" section
   - Click "Upload" button
   - Select a file (.jpg, .png, .pdf, .doc, .docx, .xls, .xlsx, .zip)
   - File should upload successfully
   - Attachment link should be populated

2. **Verify File Storage**
   - Check `server/uploads/` directory
   - File should be present with timestamp

3. **Download Attachment**
   - Open task details
   - Click "Open / Download Attachment" link
   - File should open/download

#### Report Generation Testing

1. **Generate PDF Report**
   - Navigate to Tasks page
   - Apply any filters (optional)
   - Set report date range (optional)
   - Click "PDF" export button
   - PDF should download with filename: `tasks_report_[timestamp].pdf`
   - Open PDF to verify task data

2. **Generate Excel Report**
   - Click "Excel" export button
   - Excel file should download: `tasks_report_[timestamp].xlsx`
   - Open Excel to verify task data

3. **Generate CSV Report**
   - Click "CSV" export button
   - CSV file should download: `tasks_report_[timestamp].csv`
   - Open CSV to verify task data

**Report Features:**
- Filters by priority, status, date range
- Includes all task fields (title, description, assignees, due dates, etc.)
- Formatted for readability

### 3. API Integration Verification

Test API endpoints using Postman or curl:

```bash
# Health Check
curl http://localhost:5000

# Register User
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com","password":"password123","role":"Team Member"}'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# Get Tasks (requires token)
curl -X GET http://localhost:5000/api/tasks \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

## User Guide

### User Roles & Permissions

#### Admin
- Full access to all features
- Create, edit, delete tasks
- Manage users (reset passwords, view all users)
- View admin panel with analytics
- Create and manage teams
- Assign tasks to any user

#### Team Leader
- Create, edit, delete tasks
- Manage teams
- Assign tasks to team members
- View all tasks in their teams

#### Team Member
- View assigned tasks and tasks they created
- Edit task status and checklist
- Add comments
- Upload attachments
- Cannot delete tasks or change core task details

### Core Workflows

#### 1. User Registration & Login
1. Navigate to http://localhost:5173
2. Click "Register" on login page
3. Fill in username, email, password
4. Select role (default: Team Member)
5. Submit and login with credentials

#### 2. Creating a Task
1. Login as Admin or Team Leader
2. Navigate to "Tasks" page
3. Click "Create Task" button
4. Fill in required fields:
   - Title (required)
   - Due date (required)
   - Description
   - Priority (Low/Medium/High/Critical)
   - Category
   - Estimated hours
5. Add checklist items (optional)
6. Add tags (optional)
7. Upload attachment (optional)
8. Assign team members (optional)
9. Click "Save Task"

#### 3. Managing Task Progress
1. Open task from Tasks grid
2. Check/uncheck checklist items
3. Status auto-updates based on progress
4. Add comments for collaboration
5. View activity log for changes

#### 4. Team Management
1. Navigate to "Teams" page
2. Click "Create Team"
3. Enter team name and description
4. Add members from user list
5. Save team

#### 5. Viewing Analytics
1. Dashboard shows:
   - Total tasks, completed, in progress
   - High/critical priority tasks
   - Overdue tasks
   - Charts: Status distribution, Priority distribution
   - Weekly progress chart
   - Monthly completed chart
   - Recent activity feed
   - Upcoming deadlines

#### 6. Profile Management
1. Navigate to "Profile" page
2. Update username, email
3. Change password
4. Upload profile picture
5. View your task statistics

#### 7. Admin Panel
1. Navigate to "Admin Panel" (Admin only)
2. View all users
3. Reset user passwords
4. View system analytics
5. User management actions

### Dashboard Features

**Statistics Cards:**
- Total Tasks
- Completed (with completion rate %)
- In Progress
- High/Critical Priority
- Overdue Tasks

**Charts:**
- Tasks by Status (Pie chart)
- Tasks by Priority (Bar chart)
- Weekly Progress (Line chart)
- Monthly Completed (Bar chart)

**Activity Feed:**
- Recent task activities
- User avatars
- Timestamps

**Upcoming Deadlines:**
- Tasks due in next 7 days
- Sorted by proximity
- Quick access to task details

### Task Filtering & Sorting

**Filters Available:**
- Search (title, tags, description, category)
- Status (Todo, In Progress, Review, Completed)
- Priority (Low, Medium, High, Critical)
- Category
- Assigned User
- Specific Due Date
- Date Range (for reports)

**Sorting Options:**
- Latest (default)
- Oldest
- Due Date

**Pagination:**
- 8 tasks per page
- Navigation controls
- Page indicator

### Theme Customization

- Toggle between Light/Dark mode
- Click theme toggle in navbar
- Preference saved to localStorage
- Glassmorphism effects in both themes

---

## Troubleshooting

### MongoDB Connection Issues

**Error:** `connect ECONNREFUSED 127.0.0.1:27017`

**Solutions:**
1. Ensure MongoDB service is running:
   ```bash
   net start MongoDB
   ```
2. Check MongoDB is installed correctly
3. Verify connection string in `.env`
4. Try MongoDB Atlas if local installation fails

### Port Already in Use

**Error:** `EADDRINUSE: address already in use :::5000`

**Solutions:**
1. Find process using port:
   ```bash
   netstat -ano | findstr :5000
   ```
2. Kill the process:
   ```bash
   taskkill /PID <PID> /F
   ```
3. Or change PORT in `.env` file

### CORS Errors

**Error:** CORS policy blocking requests

**Solutions:**
1. Verify CORS is configured in `server.js`
2. Check frontend API base URL in `client/src/services/api.js`
3. Ensure both are running on allowed origins

### File Upload Issues

**Error:** File upload fails

**Solutions:**
1. Check `server/uploads/` directory exists
2. Verify multer configuration in `server/routes/uploadRoutes.js`
3. Check file size limits
4. Ensure file type is allowed

### PDF/Excel Generation Issues

**Error:** Report generation fails

**Solutions:**
1. Verify `pdfkit` and `xlsx` packages are installed
2. Check report controller logic
3. Ensure task data is properly formatted
4. Check browser download permissions

### Authentication Issues

**Error:** JWT token errors

**Solutions:**
1. Clear browser localStorage
2. Login again to get fresh token
3. Verify JWT_SECRET in `.env`
4. Check token expiration (default: 30 days)

### Frontend Build Issues

**Error:** Module not found or build errors

**Solutions:**
1. Delete `node_modules` and reinstall:
   ```bash
   cd client
   rmdir /s node_modules
   npm install
   ```
2. Clear Vite cache:
   ```bash
   npm run build -- --force
   ```
3. Check Node.js version (requires v18+)

### Database Schema Issues

**Error:** Schema validation errors

**Solutions:**
1. Check MongoDB collections
2. Verify field types match schema
3. Use MongoDB Compass to inspect data
4. Drop and recreate collections if needed (WARNING: data loss)

---

## Development Tips

### Adding New Features

1. **Backend:**
   - Add route in `routes/`
   - Add controller in `controllers/`
   - Add model if needed in `models/`
   - Update middleware if needed

2. **Frontend:**
   - Add component in `components/`
   - Add page in `pages/`
   - Update routing in `App.jsx`
   - Add API calls in `services/api.js`

### Code Structure

```
TaskManagementSystem/
├── server/
│   ├── config/
│   │   └── db.js           # Database connection
│   ├── controllers/        # Route handlers
│   ├── middleware/         # Auth middleware
│   ├── models/            # Mongoose schemas
│   ├── routes/            # API routes
│   ├── utils/             # Helper functions
│   ├── uploads/           # File storage
│   ├── .env               # Environment variables
│   └── server.js          # Entry point
├── client/
│   ├── src/
│   │   ├── components/    # Reusable components
│   │   ├── context/       # React Context providers
│   │   ├── pages/         # Page components
│   │   ├── services/      # API service
│   │   ├── assets/        # Static assets
│   │   ├── App.jsx        # Main app component
│   │   ├── main.jsx       # Entry point
│   │   └── index.css      # Global styles
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
└── WALKTHROUGH_GUIDE.md   # This file
```

### Environment Variables

**Server (.env):**
- `PORT` - Server port (default: 5000)
- `NODE_ENV` - Environment (development/production)
- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - JWT signing secret
- `EMAIL_HOST` - SMTP host (optional)
- `EMAIL_PORT` - SMTP port (optional)
- `EMAIL_USER` - SMTP username (optional)
- `EMAIL_PASS` - SMTP password (optional)

### Testing Checklist

Before deploying to production:

- [ ] MongoDB connection stable
- [ ] All API endpoints tested
- [ ] Authentication working correctly
- [ ] File uploads functional
- [ ] PDF/Excel generation working
- [ ] Automatic status updates verified
- [ ] Email notifications tested (if configured)
- [ ] Frontend builds without errors
- [ ] Responsive design tested on mobile
- [ ] Dark/Light theme working
- [ ] All user roles tested
- [ ] Permission checks verified
- [ ] Error handling tested
- [ ] Security headers configured
- [ ] CORS properly configured
- [ ] Environment variables secured

---

## Support & Contributing

For issues or questions:
1. Check this walkthrough guide
2. Review code comments
3. Check browser console for errors
4. Check server logs for backend errors
5. Verify MongoDB connection status

---

## License

This project is for educational and demonstration purposes.

---

**Last Updated:** July 2026
**Version:** 1.0.0
