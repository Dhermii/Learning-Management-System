
import { useState } from 'react';
import './App.css';
import { apiRequest, clearCredentials, setCredentials } from './api';
import TeacherGrading from './pages/TeacherGrading';
import ManageUsers from './pages/ManageUsers';
import ManageCourses from './pages/ManageCourses';
import LearningMaterials from './pages/LearningMaterials';
function asRecord(value) {
  return value !== null && typeof value === 'object' ? value : {};
}

function asList(value) {
  return Array.isArray(value) ? value : [];
}

function firstText(record, keys, fallback) {
  for (const key of keys) {
    const value = record[key];

    if (typeof value === 'string' && value.trim()) return value;
    if (typeof value === 'number') return String(value);
  }

  return fallback;
}

function firstId(record, keys) {
  for (const key of keys) {
    const value = record[key];

    if (typeof value === 'number') return value;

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
    id: firstId(item, ['id', 'courseId']),
    title: firstText(item, ['courseTitle', 'title', 'name'], 'Untitled course'),
    code: firstText(item, ['courseCode', 'code'], 'No course code'),
    teacher: firstText(
      item,
      ['teacherName', 'instructorName', 'teacher', 'instructor'],
      'Course instructor',
    ),
  };
}

function App() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [user, setUser] = useState(null);
  const [courses, setCourses] = useState([]);
  const [pendingGradeCount, setPendingGradeCount] = useState(0);
  const [catalogCourses, setCatalogCourses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [submissionMessages, setSubmissionMessages] = useState({});
  const [submittingAssignmentId, setSubmittingAssignmentId] = useState(null);
  const [activePage, setActivePage] = useState('Dashboard');

  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(false);
  const [error, setError] = useState('');

 
async function loadStudentData() {
  setPageLoading(true);

  try {
    const enrollments = asList(
      await apiRequest('/api/enrollments/my'),
    );

    const studentCourses = enrollments.map((enrollment) => ({
      id: enrollment.courseId,
      title: enrollment.courseTitle,
      code: enrollment.courseCode,
      teacher: 'Enrolled course',
    }));

    setCourses(studentCourses);

    const catalog = await apiRequest('/api/courses');
    setCatalogCourses(asList(catalog).map(toCourse));

    const courseAssignments = await Promise.all(
      studentCourses.map(async (course) => {
        try {
          const modules = asList(
            await apiRequest(`/api/courses/${course.id}/modules`),
          );

          const results = await Promise.all(
            modules.map(async (moduleValue) => {
              const moduleRecord = asRecord(moduleValue);
              const moduleId = firstId(moduleRecord, [
                'id',
                'moduleId',
              ]);

              if (!moduleId) return [];

              try {
                const moduleAssignments = asList(
                  await apiRequest(
                    `/api/modules/${moduleId}/assignments`,
                  ),
                );

                return moduleAssignments.map((assignmentValue) => ({
                  assignment: asRecord(assignmentValue),
                  courseTitle: course.title,
                }));
              } catch {
                return [];
              }
            }),
          );

          return results.flat();
        } catch {
          return [];
        }
      }),
    );

    const assignmentItems = courseAssignments.flat();

    const assignmentResults = await Promise.all(
      assignmentItems.map(async ({ assignment, courseTitle }) => {
        const assignmentId = firstId(assignment, [
          'id',
          'assignmentId',
        ]);

        let submitted = false;
        let grade = null;
        let teacherFeedback = '';
        let submissionStatus = 'Not submitted';

        if (assignmentId) {
          try {
            const submission = await apiRequest(
              `/api/assignments/${assignmentId}/submissions/my`,
            );

            const submissionRecord = Array.isArray(submission)
              ? asRecord(submission[0])
              : asRecord(submission);

            submitted = Array.isArray(submission)
              ? submission.length > 0
              : submission !== null &&
                submission !== undefined &&
                Object.keys(submissionRecord).length > 0;

            if (submitted) {
              const gradeValue = submissionRecord.grade;

              grade =
                gradeValue !== null &&
                gradeValue !== undefined &&
                gradeValue !== ''
                  ? gradeValue
                  : null;

              teacherFeedback = firstText(
                submissionRecord,
                ['teacherFeedback', 'feedback'],
                '',
              );

              submissionStatus =
                grade !== null
                  ? 'Graded'
                  : 'Submitted — awaiting grade';
            }
          } catch {
            submitted = false;
            grade = null;
            teacherFeedback = '';
            submissionStatus = 'Not submitted';
          }
        }

        return {
          id: assignmentId,
          title: firstText(
            assignment,
            ['title', 'assignmentTitle', 'name'],
            'Untitled assignment',
          ),
          description: firstText(
            assignment,
            ['description', 'instructions'],
            'No description provided.',
          ),
          courseTitle,
          dueDate: firstText(
            assignment,
            ['dueDate', 'deadline', 'dueAt'],
            '',
          ),
          submitted,
          grade,
          teacherFeedback,
          submissionStatus,
        };
      }),
    );

    setAssignments(
      assignmentResults.filter((item) => item.id > 0),
    );
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : 'Could not load your courses.',
    );
  } finally {
    setPageLoading(false);
  }
}



async function loadStaffCourses() {
  setPageLoading(true);

  try {
    const response = await apiRequest('/api/courses');
    const staffCourses = asList(response).map(toCourse);

    setCourses(staffCourses);

    let pendingCount = 0;

    // Load the modules belonging to each course.
    const courseModules = await Promise.all(
      staffCourses.map(async (course) => {
        try {
          return asList(
            await apiRequest(
              `/api/courses/${course.id}/modules`,
            ),
          );
        } catch {
          return [];
        }
      }),
    );

    // Load assignments belonging to each module.
    const allModules = courseModules.flat();

    const moduleAssignments = await Promise.all(
      allModules.map(async (moduleValue) => {
        const moduleRecord = asRecord(moduleValue);
        const moduleId = firstId(moduleRecord, [
          'id',
          'moduleId',
        ]);

        if (!moduleId) return [];

        try {
          return asList(
            await apiRequest(
              `/api/modules/${moduleId}/assignments`,
            ),
          );
        } catch {
          return [];
        }
      }),
    );

    const allAssignments = moduleAssignments.flat();

    // Load student submissions for every assignment.
    await Promise.all(
      allAssignments.map(async (assignmentValue) => {
        const assignment = asRecord(assignmentValue);
        const assignmentId = firstId(assignment, [
          'id',
          'assignmentId',
        ]);

        if (!assignmentId) return;

        try {
          const submissions = asList(
            await apiRequest(
              `/api/assignments/${assignmentId}/submissions`,
            ),
          );

          // A submission is pending if it has no grade.
          pendingCount += submissions.filter((submissionValue) => {
            const submission = asRecord(submissionValue);

            return (
              submission.grade === null ||
              submission.grade === undefined ||
              submission.grade === ''
            );
          }).length;
        } catch {
          // Skip assignments whose submissions cannot be loaded.
        }
      }),
    );

    setPendingGradeCount(pendingCount);
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : 'Could not load courses.',
    );
  } finally {
    setPageLoading(false);
  }
}


  async function handleEnroll(courseId) {
    setError('');
    setPageLoading(true);

    try {
      await apiRequest(`/api/enrollments/${courseId}`, {
        method: 'POST',
      });

      await loadStudentData();
      setActivePage('My Courses');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not enroll in this course.',
      );
    } finally {
      setPageLoading(false);
    }
  }

  
async function handleSubmitAssignment(event, assignmentId) {
  event.preventDefault();

  const form = event.currentTarget;
  const formData = new FormData(form);

  const answerText = String(formData.get('answerText') || '').trim();
  const file = formData.get('file');
  const hasFile = file instanceof File && file.size > 0;

  if (!answerText && !hasFile) {
    setSubmissionMessages((previous) => ({
      ...previous,
      [assignmentId]: 'Please enter an answer or choose a file.',
    }));
    return;
  }

  setSubmittingAssignmentId(assignmentId);

  setSubmissionMessages((previous) => ({
    ...previous,
    [assignmentId]: '',
  }));

  try {
    await apiRequest(
      `/api/assignments/${assignmentId}/submissions`,
      {
        method: 'POST',
        body: formData,
      },
    );

    form.reset();

    setSubmissionMessages((previous) => ({
      ...previous,
      [assignmentId]: 'Assignment submitted successfully!',
    }));

    await loadStudentData();
  } catch (err) {
    setSubmissionMessages((previous) => ({
      ...previous,
      [assignmentId]:
        err instanceof Error
          ? err.message
          : 'Could not submit your assignment.',
    }));
  } finally {
    setSubmittingAssignmentId(null);
  }
}


  async function handleLogin(event) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      setCredentials(email, password);

      const authenticatedUser = await apiRequest('/api/auth/me');

      if (!authenticatedUser.email || !authenticatedUser.role) {
        throw new Error('The backend did not return a valid user and role.');
      }

      setUser(authenticatedUser);
      setActivePage('Dashboard');

      if (authenticatedUser.role === 'STUDENT') {
        await loadStudentData();
      } else {
        await loadStaffCourses();
      }

      setPassword('');
    } catch (err) {
      clearCredentials();
      setUser(null);
      setCourses([]);
      setAssignments([]);
      setError(
        err instanceof Error ? err.message : 'Login failed. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    clearCredentials();
    setUser(null);
    setCourses([]);
    setCatalogCourses([]);
    setAssignments([]);
    setEmail('');
    setPassword('');
    setError('');
    setActivePage('Dashboard');
  }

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
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>

            {error && <p className="error-message">{error}</p>}

            <button className="login-button" type="submit" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="login-footer">Learn, grow, and achieve your goals.</p>
        </section>
      </main>
    );
  }

  const isStudent = user.role === 'STUDENT';
  const isTeacher = user.role === 'TEACHER';
  const isDirector = user?.role === 'DIRECTOR';
  const roleLabel = user.role.toLowerCase().replace(/^\w/, (letter) =>
    letter.toUpperCase(),
  );

  const submittedCount = assignments.filter(
    (assignment) => assignment.submitted,
  ).length;

  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-icon small">L</div>
          <span>LearnHub</span>
        </div>

        <p className="sidebar-label">MENU</p>

      
{[
  'Dashboard',
  'My Courses',
  ...(isStudent
  ? ['Browse Courses', 'Assignments', 'Learning Materials']
  : []),
  ...(isTeacher ? ['Manage Courses', 'Grade Assignments'] : []),
  ...(isDirector ? ['Manage Users'] : []),
  'My Profile',
].map((page) => (
  <button
    key={page}
    className={`nav-link ${activePage === page ? 'active' : ''}`}
    onClick={() => setActivePage(page)}
  >
    {page}
  </button>
))}


        <button className="logout-button" onClick={handleLogout}>
          Sign Out
        </button>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <h1>{activePage}</h1>
            <p>
              Welcome to your {isStudent ? 'learning' : 'management'} space.
            </p>
          </div>

          <div className="user-avatar">
            {user.email.charAt(0).toUpperCase()}
          </div>
        </header>

        {error && <p className="error-message">{error}</p>}

        {pageLoading && <p>Loading data from the LMS server...</p>}

       
{activePage === 'Dashboard' && (
  <>
    <section className="welcome-banner">
      <div>
        <p className="eyebrow">
          {roleLabel.toUpperCase()} DASHBOARD
        </p>

        <h2>
          {isStudent
            ? 'Keep learning, keep growing!'
            : isTeacher
              ? 'Welcome to your teaching workspace!'
              : 'Welcome to the LMS administration workspace!'}
        </h2>

        <p>
          {isStudent
            ? 'Track your courses, assignments, and grades in one place.'
            : isTeacher
              ? 'Manage your courses and keep track of student assignments.'
              : 'Manage your learning platform and monitor available courses.'}
        </p>
      </div>
    </section>

    <section className="stats-grid">
      <article className="stat-card">
        <span>
          {isStudent
            ? 'My courses'
            : isTeacher
              ? 'My courses'
              : 'Available courses'}
        </span>
        <strong>{courses.length}</strong>
      </article>

      {isStudent && (
        <>
          <article className="stat-card">
            <span>Total assignments</span>
            <strong>{assignments.length}</strong>
          </article>

          <article className="stat-card">
            <span>Submitted</span>
            <strong>
              {assignments.filter((assignment) => assignment.submitted).length}
            </strong>
          </article>

          <article className="stat-card">
            <span>Graded</span>
            <strong>
              {assignments.filter(
                (assignment) =>
                  assignment.submitted &&
                  assignment.grade !== null &&
                  assignment.grade !== undefined,
              ).length}
            </strong>
          </article>
        </>
      )}

      {isTeacher && (
  <article className="stat-card">
    <span>Assignments awaiting grading</span>
    <strong>{pendingGradeCount}</strong>
    <button
      className="text-button"
      onClick={() => setActivePage('Grade Assignments')}
    >
      Review submissions
    </button>
  </article>
)}

      {!isStudent && !isTeacher && (
        <article className="stat-card">
          <span>Signed in as</span>
          <strong>{roleLabel}</strong>
        </article>
      )}
    </section>

    <section className="courses-section">
      <div className="section-heading">
        <h2>
          {isStudent
            ? 'My Courses'
            : isTeacher
              ? 'My Teaching Courses'
              : 'Course Catalog'}
        </h2>

        <button
          className="text-button"
          onClick={() => setActivePage('My Courses')}
        >
          View all
        </button>
      </div>

      {courses.length === 0 && !pageLoading ? (
        <p>
          {isStudent
            ? 'You are not enrolled in any courses yet.'
            : 'No courses were returned by the server.'}
        </p>
      ) : (
        <div className="course-grid">
          {courses.slice(0, 3).map((course) => (
            <article
              className="course-card"
              key={`${course.id}-${course.code}`}
            >
              <div className="course-icon">📘</div>

              <h3>{course.title}</h3>

              <p>{course.code}</p>

              <p>{course.teacher}</p>

              <button
                className="course-button"
                onClick={() => setActivePage('My Courses')}
              >
                View course
              </button>
            </article>
          ))}
        </div>
      )}
    </section>
  </>
)}


        {activePage === 'My Courses' && (
          <section className="courses-section">
            <h2>{isStudent ? 'My Enrolled Courses' : 'Course Catalog'}</h2>

            {courses.length === 0 && !pageLoading ? (
              <p>No courses found.</p>
            ) : (
              <div className="course-grid">
                {courses.map((course) => (
                  <article
                    className="course-card"
                    key={`${course.id}-${course.code}`}
                  >
                    <div className="course-icon">📘</div>
                    <h3>{course.title}</h3>
                    <p>Code: {course.code}</p>
                    <p>{course.teacher}</p>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {activePage === 'Browse Courses' && isStudent && (
          <section className="courses-section">
            <h2>Browse Available Courses</h2>
            <p>Explore courses and enroll to start learning.</p>

            {catalogCourses.length === 0 && !pageLoading && (
              <p>No courses are currently available.</p>
            )}

            <div className="course-grid">
              {catalogCourses.map((course) => {
                const enrolled = courses.some(
                  (item) => item.id === course.id,
                );

                return (
                  <article className="course-card" key={course.id}>
                    <div className="course-icon">📘</div>
                    <h3>{course.title}</h3>
                    <p>Course code: {course.code}</p>
                    <p>{course.teacher}</p>

                    <button
                      className="course-button"
                      disabled={enrolled || pageLoading}
                      onClick={() => handleEnroll(course.id)}
                    >
                      {enrolled ? 'Already Enrolled' : 'Enroll Now'}
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        )}


{activePage === 'Assignments' && isStudent && (
  <section className="simple-panel">
    <h2>My Assignments</h2>

    {assignments.length === 0 && !pageLoading ? (
      <p>No assignments were found for your enrolled courses.</p>
    ) : (
      assignments.map((assignment) => (
        <article
          className="assignment-item"
          key={assignment.id}
        >
          <h3>{assignment.title}</h3>

          <p>{assignment.courseTitle}</p>

          <p>{assignment.description}</p>

          {assignment.dueDate && (
            <p>Due: {assignment.dueDate}</p>
          )}

          <p>
            <strong>Status:</strong>{' '}
            {assignment.submissionStatus ||
              (assignment.submitted
                ? 'Submitted'
                : 'Not submitted')}
          </p>

          {assignment.grade !== null &&
            assignment.grade !== undefined && (
              <p>
                <strong>Grade:</strong> {assignment.grade}
              </p>
            )}

          {assignment.teacherFeedback && (
            <p>
              <strong>Teacher feedback:</strong>{' '}
              {assignment.teacherFeedback}
            </p>
          )}

          <form
            className="submission-form"
            onSubmit={(event) =>
              handleSubmitAssignment(event, assignment.id)
            }
          >
            <label htmlFor={`answer-${assignment.id}`}>
              Your answer
            </label>

            <textarea
              id={`answer-${assignment.id}`}
              name="answerText"
              rows={4}
              placeholder="Type your answer here..."
            />

            <label htmlFor={`file-${assignment.id}`}>
              Attach a file (optional)
            </label>

            <input
              id={`file-${assignment.id}`}
              type="file"
              name="file"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.zip,.java,.py,.c,.cpp,.jpg,.jpeg,.png"
            />

            <button
              type="submit"
              className="course-button"
              disabled={submittingAssignmentId !== null}
            >
              {submittingAssignmentId === assignment.id
                ? 'Submitting...'
                : 'Submit Assignment'}
            </button>

            {submissionMessages[assignment.id] && (
              <p className="submission-message">
                {submissionMessages[assignment.id]}
              </p>
            )}
          </form>
        </article>
      ))
    )}
  </section>
)}

{activePage === 'Learning Materials' && isStudent && (
  <LearningMaterials courses={courses} />
)}
        
{activePage === 'Grade Assignments' && isTeacher && (
  <TeacherGrading courses={courses} />
)}

{activePage === 'Manage Users' && isDirector && (
  <ManageUsers />
)}
{activePage === 'Manage Courses' && isTeacher && (
  <ManageCourses onCoursesChanged={loadStaffCourses} />
)}



        {activePage === 'My Profile' && (
          <section className="simple-panel">
            <h2>My Profile</h2>
            <p><strong>Email:</strong> {user.email}</p>
            <p><strong>Role:</strong> {roleLabel}</p>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
