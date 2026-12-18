# EduManage – Training Institute Management System

EduManage is a full-stack web application developed using
the MERN stack to simplify the management of training
institutes.

The application provides separate workspaces for
Administrators, Trainers and Students with secure
authentication, role-based access control and centralized
data management.

## Features

### Administrator

- Dashboard with institute summary statistics
- Student and trainer management
- Course management
- Batch management and trainer assignments
- Student enrollment management
- Duplicate enrollment prevention
- Read-only attendance monitoring
- Search, filtering and data validation

### Trainer

- Personalized trainer dashboard
- View assigned courses and batches
- View enrolled students
- Mark batch-wise daily attendance
- Update existing attendance records
- Prevent duplicate attendance for the same batch and date
- Access restricted to assigned batches

### Student

- Personalized student dashboard
- View enrolled courses
- View batch schedules and assigned trainers
- View personal attendance history
- Track overall attendance percentage
- View personal profile

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite, HTML, CSS, JavaScript |
| Navigation | React Router |
| API Communication | Axios |
| Icons | Lucide React |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Authentication | JSON Web Token (JWT) |
| Password Security | bcrypt |
| Configuration | dotenv |
| Database Tool | MongoDB Compass |

## System Architecture

```text
React Frontend
      |
      | REST APIs / Axios
      |
Node.js + Express.js Backend
      |
      | Mongoose
      |
MongoDB Atlas Database
```

## Database Collections

| Collection | Description |
|---|---|
| users | Administrator, trainer and student accounts |
| courses | Training course information |
| batches | Batch schedules and trainer assignments |
| enrollments | Student-to-batch relationships |
| attendance | Batch-wise daily attendance records |

Attendance is stored as one document per batch and date
with an embedded array of student attendance records.

A compound unique index prevents duplicate attendance
for the same batch and date. Duplicate student
enrollments within a batch are also prevented.

## Project Structure

```text
Training-Institute-Management-System/
├── backend/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── createAdmin.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── styles/
│   └── package.json
├── .gitignore
└── README.md
```

## Installation and Setup

### Prerequisites

- Node.js compatible with the project's Vite version
- npm
- MongoDB Atlas account or a MongoDB instance
- Git

### 1. Configure the Backend

From the project root:

```bash
cd backend
npm ci
```

Create a `.env` file using `.env.example` as a template.

For Windows PowerShell, on a fresh installation:

```powershell
Copy-Item .env.example .env
```

Configure the following environment variables:

```dotenv
PORT=5000
MONGO_URI=your_mongodb_connection_string
ADMIN_EMAIL=your_admin_email
ADMIN_PASSWORD=your_admin_password
JWT_SECRET=your_random_secret
FRONTEND_URL=http://localhost:5173
```

Use your own database credentials and allow the
appropriate network access in MongoDB Atlas.

### 2. Create the Administrator Account

Run:

```bash
node createAdmin.js
```

This creates the initial administrator account using
the configured email and password.

### 3. Start the Backend

```bash
node server.js
```

Backend URL:

http://localhost:5000

### 4. Configure and Start the Frontend

Open a separate terminal from the project root:

```bash
cd frontend
npm ci
npm run dev
```

Frontend URL:

http://localhost:5173

### 5. Create the Production Build

Inside the frontend folder:

```bash
npm run build
```

## Main API Endpoints

| Endpoint | Purpose |
|---|---|
| POST /api/auth/login | User authentication |
| /api/users | Student and trainer management |
| /api/courses | Course management |
| /api/batches | Batch management |
| /api/enrollments | Enrollment management |
| /api/attendance | Attendance management |
| GET /api/trainers/dashboard | Trainer dashboard |
| GET /api/students/dashboard | Student dashboard |

Access to protected endpoints depends on the
authenticated user's role.

## Security Implementation

- JWT-based authentication
- Password hashing using bcrypt
- Protected frontend routes
- Backend authentication and authorization middleware
- Role-based API access restrictions
- Trainer-specific and student-specific data access
- Environment variables for sensitive configuration
- Database validation and duplicate prevention

Actual passwords, JWT secrets and database credentials
are excluded from version control.

## Testing

The application has been manually tested for:

- Admin, Trainer and Student login workflows
- Student, trainer, course and batch management
- Student enrollment and duplicate prevention
- Batch-wise attendance creation
- Attendance modification
- Duplicate attendance prevention
- Attendance percentage calculations
- Student-specific attendance history
- Unauthorized API access returning 403
- Frontend production build

## Demonstration Workflow

1. Log in as Administrator.
2. Create a course, trainer and student.
3. Create a batch and assign the course and trainer.
4. Enroll the student in the batch.
5. Log in as Trainer and mark attendance.
6. Log in as Student and view attendance history.
7. Verify attendance from the Administrator dashboard.

## Project Status

Completed MERN stack MVP, configured for local
development and live demonstration using MongoDB Atlas.

## Developer

Nireeksha B V