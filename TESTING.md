# EduManage - Manual Testing Report

## 1. Testing Objective

The objective of testing is to verify the functionality,
data integrity, authentication, authorization and database
integration of the Training Institute Management System.

## 2. Testing Environment

- Frontend: React.js and Vite
- Backend: Node.js and Express.js
- Database: MongoDB Atlas
- Database Verification: MongoDB Compass
- Frontend URL: http://localhost:5173
- Backend URL: http://localhost:5000
- Testing Method: Manual Functional Testing

## 3. Authentication Testing

| Test Case | Expected Result | Status |
|---|---|---|
| Admin login | Admin dashboard opens | Passed |
| Trainer login | Trainer dashboard opens | Passed |
| Student login | Student dashboard opens | Passed |
| Invalid login credentials | Login request rejected | Passed |

## 4. Admin Module Testing

| Test Case | Expected Result | Status |
|---|---|---|
| Student management | Manage student details | Passed |
| Trainer management | Manage trainer details | Passed |
| Course management | Manage course details | Passed |
| Batch management | Manage batches and trainers | Passed |
| Student enrollment | Enroll student in a batch | Passed |
| Attendance overview | Display attendance records and statistics | Passed |

## 5. Trainer Module Testing

| Test Case | Expected Result | Status |
|---|---|---|
| View assigned batches | Display assigned batches | Passed |
| View assigned courses | Display associated courses | Passed |
| View enrolled students | Display assigned students | Passed |
| Mark attendance | Save attendance records | Passed |
| Edit attendance | Update existing attendance | Passed |
| Duplicate attendance | Reject duplicate batch-date attendance | Passed |

## 6. Student Module Testing

| Test Case | Expected Result | Status |
|---|---|---|
| View dashboard | Display personal statistics | Passed |
| View courses | Display enrolled courses | Passed |
| View batches | Display enrolled batches | Passed |
| View attendance | Display personal attendance history | Passed |
| Attendance percentage | Calculate percentage correctly | Passed |

## 7. Role-Based Access Testing

The following API requests were tested using a student token.

| API Endpoint | Expected Status | Actual Status | Result |
|---|---|---|---|
| GET /api/users | 403 | 403 | Passed |
| GET /api/trainers/dashboard | 403 | 403 | Passed |
| GET /api/attendance | 403 | 403 | Passed |
| GET /api/students/dashboard | 200 | 200 | Passed |

## 8. Database Testing

- MongoDB connection verified successfully.
- User, course, batch and enrollment data verified.
- Attendance records verified using MongoDB Compass.
- Attendance creation and modification verified.
- Attendance migration preserved 14 existing student records.

### Attendance Validation Snapshot

The following results were observed after marking additional
attendance records during testing.

- Total student attendance records: 18
- Present: 13
- Absent: 5
- Overall attendance percentage: 72.2%

These values represent the database state during testing
and may change as new attendance is recorded.

## 9. Frontend Build Testing

Command:

```bash
npm run build
```

Result: Passed.

The frontend production build completed successfully.

## 10. Repository Verification

- Frontend and backend source code uploaded to GitHub.
- README documentation included.
- Environment configuration template included.
- Actual backend .env excluded from the repository.
- node_modules excluded from the repository.
- Public repository accessibility verified.

## 11. Conclusion

The tested application workflows operated successfully
in the local development environment.

This report documents manual testing and build verification.
It does not represent exhaustive automated testing or
production deployment testing.

## Developer

Nireeksha B V