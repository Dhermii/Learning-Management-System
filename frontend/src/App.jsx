
import { useState } from 'react';
import './App.css';

import {
  apiRequest,
  clearCredentials,
  setCredentials,
} from './api';

import DashboardLayout from './components/DashboardLayout';

// Director pages
import DirectorDashboard from './pages/director/DirectorDashboard';
import DirectorManageUsers from './pages/director/ManageUsers';
import DirectorManageCourses from './pages/director/ManageCourses';
import DirectorProfile from './pages/director/DirectorProfile';

// Teacher pages
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import TeacherMyCourses from './pages/teacher/MyCourses';
import TeacherManageCourses from './pages/teacher/ManageCourses';
import ManageAssignments from './pages/teacher/ManageAssignments';
import GradeAssignments from './pages/teacher/GradeAssignments';
import TeacherProfile from './pages/teacher/TeacherProfile';

// Student pages
import StudentDashboard from './pages/student/StudentDashboard';
import StudentMyCourses from './pages/student/MyCourses';
import BrowseCourses from './pages/student/BrowseCourses';
import StudentAssignments from './pages/student/Assignments';
import StudentLearningMaterials from './pages/student/LearningMaterials';
import StudentProfile from './pages/student/StudentProfile';

function asRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value
    : {};
}

function asList(value) {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.content)) return value.content;
  if (Array.isArray(value?.data)) return value.data;
  return [];
}

function firstText(record, keys, fallback = '') {
  for (const key of keys) {
    const value = record?.[key];

    if (typeof value === 'string' && value.trim()) {
      return value;
    }

    if (typeof value === 'number') {
      return String(value);
    }
  }

  return fallback;
}

function firstId(record, keys) {
  for (const key of keys) {
    const value = record?.[key];

    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }

    if (
      typeof value === 'string' &&
      value.trim() &&
      !Number.isNaN(Number(value))
    ) {
      return Number(value);
    }
  }

  return 0;
}

function toCourse(value) {
  const item = asRecord(value);

  return {
    ...item,
    id: firstId(item, ['id', 'courseId']),
    title: firstText(
      item,
      ['courseTitle', 'title', 'name'],
      'Untitled course'
    ),
    code: firstText(
      item,
      ['courseCode', 'code'],
      'No course code'
    ),
    teacher: firstText(
      item,
      ['teacherName', 'instructorName', 'teacher', 'instructor'],
      'Course instructor'
    ),
  };
}

function getErrorMessage(error, fallback = 'Something went wrong.') {
  return error instanceof Error ? error.message : fallback;
}

function App() {
  // Login form
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Authenticated user and navigation
  const [user, setUser] = useState(null);
  const [activePage, setActivePage] = useState('Dashboard');

  // Data used by the application
  const [courses, setCourses] = useState([]);
  const [catalogCourses, setCatalogCourses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [pendingGradeCount, setPendingGradeCount] = useState(0);

  // Loading and error states
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(false);
  const [error, setError] = useState('');

  // --------------------------------------------------
  // LOAD STUDENT DATA
  // --------------------------------------------------

  async function loadStudentData() {
    setPageLoading(true);
    setError('');

    try {
      // Load the courses in which the current student is enrolled.
      const enrollmentResponse = await apiRequest('/api/enrollments/my');
      const enrollments = asList(enrollmentResponse);

      const studentCourses = enrollments.map((enrollment) => ({
        id: firstId(enrollment, ['courseId', 'id']),
        title: firstText(
          enrollment,
          ['courseTitle', 'title', 'name'],
          'Untitled course'
        ),
        code: firstText(
          enrollment,
          ['courseCode', 'code'],
          'No course code'
        ),
        teacher: 'Enrolled course',
      }));

      setCourses(studentCourses);

      // Load the course catalog separately for Browse Courses.
      const catalogResponse = await apiRequest('/api/courses');
      setCatalogCourses(asList(catalogResponse).map(toCourse));

      // Load assignments belonging to the student's enrolled courses.
      const courseAssignmentGroups = await Promise.all(
        studentCourses.map(async (course) => {
          if (!course.id) return [];

          try {
            const moduleResponse = await apiRequest(
              `/api/courses/${course.id}/modules`
            );

            const modules = asList(moduleResponse);

            const moduleAssignmentGroups = await Promise.all(
              modules.map(async (moduleValue) => {
                const module = asRecord(moduleValue);
                const moduleId = firstId(module, ['id', 'moduleId']);

                if (!moduleId) return [];

                try {
                  const response = await apiRequest(
                    `/api/modules/${moduleId}/assignments`
                  );

                  return asList(response).map((assignmentValue) => ({
                    assignment: asRecord(assignmentValue),
                    courseTitle: course.title,
                  }));
                } catch {
                  return [];
                }
              })
            );

            return moduleAssignmentGroups.flat();
          } catch {
            return [];
          }
        })
      );

      const assignmentItems = courseAssignmentGroups.flat();

      // Load the current student's submission, grade, and feedback.
      const assignmentResults = await Promise.all(
        assignmentItems.map(async ({ assignment, courseTitle }) => {
          const assignmentId = firstId(assignment, [
            'id',
            'assignmentId',
          ]);

          if (!assignmentId) return null;

          let submitted = false;
          let grade = null;
          let teacherFeedback = '';
          let submissionStatus = 'Not submitted';

          try {
            const response = await apiRequest(
              `/api/assignments/${assignmentId}/submissions/my`
            );

            const submission = Array.isArray(response)
              ? asRecord(response[0])
              : asRecord(response);

            const hasSubmission = Array.isArray(response)
              ? response.length > 0
              : response !== null &&
                response !== undefined &&
                Object.keys(submission).length > 0;

            if (hasSubmission) {
              submitted = true;

              const gradeValue = submission.grade;

              grade =
                gradeValue !== null &&
                gradeValue !== undefined &&
                gradeValue !== ''
                  ? gradeValue
                  : null;

              teacherFeedback = firstText(
                submission,
                ['teacherFeedback', 'feedback'],
                ''
              );

              submissionStatus =
                grade !== null
                  ? 'Graded'
                  : 'Submitted — awaiting grade';
            }
          } catch {
            // If the student has no submission, keep the default status.
          }

          return {
            id: assignmentId,
            title: firstText(
              assignment,
              ['title', 'assignmentTitle', 'name'],
              'Untitled assignment'
            ),
            description: firstText(
              assignment,
              ['description', 'instructions'],
              'No description provided.'
            ),
            courseTitle,
            dueDate: firstText(
              assignment,
              ['dueDate', 'deadline', 'dueAt'],
              ''
            ),
            submitted,
            grade,
            teacherFeedback,
            submissionStatus,
          };
        })
      );

      setAssignments(assignmentResults.filter(Boolean));
    } catch (err) {
      setError(
        getErrorMessage(err, 'Could not load student data.')
      );
    } finally {
      setPageLoading(false);
    }
  }

  // --------------------------------------------------
  // LOAD TEACHER OR DIRECTOR DATA
  // --------------------------------------------------

  async function loadStaffCourses() {
    setPageLoading(true);
    setError('');

    try {
      const response = await apiRequest('/api/courses');
      const staffCourses = asList(response).map(toCourse);

      setCourses(staffCourses);

      // Find assignments in staff courses so we can count submissions
      // awaiting grading.
      const courseModuleGroups = await Promise.all(
        staffCourses.map(async (course) => {
          if (!course.id) return [];

          try {
            return asList(
              await apiRequest(`/api/courses/${course.id}/modules`)
            );
          } catch {
            return [];
          }
        })
      );

      const modules = courseModuleGroups.flat();

      const moduleAssignmentGroups = await Promise.all(
        modules.map(async (moduleValue) => {
          const module = asRecord(moduleValue);
          const moduleId = firstId(module, ['id', 'moduleId']);

          if (!moduleId) return [];

          try {
            return asList(
              await apiRequest(`/api/modules/${moduleId}/assignments`)
            );
          } catch {
            return [];
          }
        })
      );

      const allAssignments = moduleAssignmentGroups.flat();

      const submissionCounts = await Promise.all(
        allAssignments.map(async (assignmentValue) => {
          const assignment = asRecord(assignmentValue);
          const assignmentId = firstId(assignment, [
            'id',
            'assignmentId',
          ]);

          if (!assignmentId) return 0;

          try {
            const response = await apiRequest(
              `/api/assignments/${assignmentId}/submissions`
            );

            return asList(response).filter((submissionValue) => {
              const submission = asRecord(submissionValue);

              return (
                submission.grade === null ||
                submission.grade === undefined ||
                submission.grade === ''
              );
            }).length;
          } catch {
            // Some assignments may not have submissions or may not
            // be accessible to this account.
            return 0;
          }
        })
      );

      setPendingGradeCount(
        submissionCounts.reduce((total, count) => total + count, 0)
      );
    } catch (err) {
      setError(
        getErrorMessage(err, 'Could not load courses.')
      );
    } finally {
      setPageLoading(false);
    }
  }

  // --------------------------------------------------
  // ENROLL IN A COURSE
  // --------------------------------------------------

  async function handleEnroll(courseId) {
    if (!courseId) {
      setError('This course does not have a valid ID.');
      return;
    }

    setError('');
    setPageLoading(true);

    try {
      // This is the enrollment route used by your existing application.
      await apiRequest(`/api/enrollments/${courseId}`, {
        method: 'POST',
      });

      await loadStudentData();
      setActivePage('My Courses');
    } catch (err) {
      setError(
        getErrorMessage(err, 'Could not enroll in this course.')
      );
    } finally {
      setPageLoading(false);
    }
  }

  // --------------------------------------------------
  // LOGIN
  // --------------------------------------------------

  async function handleLogin(event) {
    event.preventDefault();

    setError('');
    setLoading(true);

    try {
      // Store credentials for the existing API helper.
      setCredentials(email.trim(), password);

      // Ask the backend to authenticate and return the current user.
      const authenticatedUser = await apiRequest('/api/auth/me');

      if (!authenticatedUser?.email || !authenticatedUser?.role) {
        throw new Error(
          'The backend did not return a valid user and role.'
        );
      }

      const normalizedRole = String(authenticatedUser.role).toUpperCase();

      if (!['DIRECTOR', 'TEACHER', 'STUDENT'].includes(normalizedRole)) {
        throw new Error('This account has an unsupported role.');
      }

      const currentUser = {
        ...authenticatedUser,
        role: normalizedRole,
      };

      setUser(currentUser);
      setActivePage('Dashboard');

      if (normalizedRole === 'STUDENT') {
        await loadStudentData();
      } else {
        await loadStaffCourses();
      }

      setPassword('');
    } catch (err) {
      clearCredentials();

      setUser(null);
      setCourses([]);
      setCatalogCourses([]);
      setAssignments([]);
      setPendingGradeCount(0);

      setError(
        getErrorMessage(err, 'Login failed. Please try again.')
      );
    } finally {
      setLoading(false);
    }
  }

  // --------------------------------------------------
  // LOGOUT
  // --------------------------------------------------

  function handleLogout() {
    clearCredentials();

    setUser(null);
    setCourses([]);
    setCatalogCourses([]);
    setAssignments([]);
    setPendingGradeCount(0);

    setEmail('');
    setPassword('');
    setShowPassword(false);
    setError('');
    setActivePage('Dashboard');
  }

  // --------------------------------------------------
  // PAGE RENDERING
  // --------------------------------------------------

  function renderDirectorPage() {
    switch (activePage) {
      case 'Dashboard':
        return (
          <DirectorDashboard
            user={user}
            onNavigate={setActivePage}
          />
        );

      case 'Manage Users':
        return <DirectorManageUsers />;

      case 'Manage Courses':
        return <DirectorManageCourses />;

      case 'My Profile':
        return <DirectorProfile user={user} />;

      default:
        return (
          <DirectorDashboard
            user={user}
            onNavigate={setActivePage}
          />
        );
    }
  }

  function renderTeacherPage() {
    switch (activePage) {
      case 'Dashboard':
        return (
          <TeacherDashboard
            user={user}
            onNavigate={setActivePage}
          />
        );

      case 'My Courses':
        return (
          <TeacherMyCourses onNavigate={setActivePage} />
        );

      case 'Manage Courses':
        return <TeacherManageCourses />;

      case 'Manage Assignments':
        return <ManageAssignments />;

      case 'Grade Assignments':
        return <GradeAssignments />;

      case 'My Profile':
        return <TeacherProfile user={user} />;

      default:
        return (
          <TeacherDashboard
            user={user}
            onNavigate={setActivePage}
          />
        );
    }
  }

  function renderStudentPage() {
    switch (activePage) {
      case 'Dashboard':
        return (
          <StudentDashboard
            user={user}
            onNavigate={setActivePage}
          />
        );

      case 'My Courses':
        return (
          <StudentMyCourses onNavigate={setActivePage} />
        );

      case 'Browse Courses':
        return <BrowseCourses />;

      case 'Assignments':
        return <StudentAssignments />;

      case 'Learning Materials':
        return <StudentLearningMaterials courses={courses} />;

      case 'My Profile':
        return <StudentProfile user={user} />;

      default:
        return (
          <StudentDashboard
            user={user}
            onNavigate={setActivePage}
          />
        );
    }
  }

  // --------------------------------------------------
  // LOGIN SCREEN
  // --------------------------------------------------

  if (!user) {
    return (
      <main className="login-page">
        <section className="login-card">
          <div className="brand-icon">L</div>

          <h1>Welcome Back</h1>

          <p className="subtitle">
            Sign in to your Online Learning Management System
          </p>

          <form onSubmit={handleLogin}>
            <label htmlFor="email">Email address</label>

            <input
              id="email"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="username"
            />

            <label htmlFor="password">Password</label>

            <div className="password-wrapper">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                autoComplete="current-password"
              />

              <button
                type="button"
                className="show-password"
                onClick={() => setShowPassword((previous) => !previous)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>

            {error && (
              <p className="error-message" role="alert">
                {error}
              </p>
            )}

            <button
              className="login-button"
              type="submit"
              disabled={loading}
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="login-footer">
            Learn, grow, and achieve your goals.
          </p>
        </section>
      </main>
    );
  }

  // --------------------------------------------------
  // AUTHENTICATED APPLICATION
  // --------------------------------------------------

  let pageContent;

  switch (user.role) {
    case 'DIRECTOR':
      pageContent = renderDirectorPage();
      break;

    case 'TEACHER':
      pageContent = renderTeacherPage();
      break;

    case 'STUDENT':
      pageContent = renderStudentPage();
      break;

    default:
      pageContent = (
        <section className="simple-panel">
          <h2>Unsupported account role</h2>
          <p>Please contact your LMS administrator.</p>
        </section>
      );
  }

  return (
    <DashboardLayout
      user={user}
      activePage={activePage}
      onNavigate={(page) => {
        setError('');
        setActivePage(page);
      }}
      onLogout={handleLogout}
    >
      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}

      {pageLoading && (
        <p className="page-loading" role="status">
          Loading data from the LMS server...
        </p>
      )}

      {pageContent}
    </DashboardLayout>
  );
}

export default App;
