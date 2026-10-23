
import { useEffect, useState } from 'react';
import { apiRequest } from '../../api';
import './StudentDashboard.css';

function getList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.content)) return data.content;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function getId(item) {
  return item?.id ?? item?.courseId ?? item?.assignmentId;
}

function StudentDashboard({ user, onNavigate }) {
  const [courses, setCourses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      setLoading(true);
      setError('');

      try {
        const courseResponse = await apiRequest('/api/courses');
        const allCourses = getList(courseResponse);

        const courseResults = await Promise.all(
          allCourses.map(async (course) => {
            const courseId = getId(course);
            if (courseId == null) return null;

            try {
              const modulesResponse = await apiRequest(
                `/api/courses/${courseId}/modules`
              );

              const modules = getList(modulesResponse);
              const assignmentGroups = await Promise.all(
                modules.map(async (module) => {
                  const moduleId = getId(module);
                  if (moduleId == null) return [];

                  try {
                    return getList(
                      await apiRequest(
                        `/api/modules/${moduleId}/assignments`
                      )
                    ).map((assignment) => ({
                      ...assignment,
                      courseTitle:
                        course.courseTitle ??
                        course.title ??
                        course.name ??
                        'Course',
                    }));
                  } catch {
                    return [];
                  }
                })
              );

              return {
                course,
                assignments: assignmentGroups.flat(),
              };
            } catch {
              return { course, assignments: [] };
            }
          })
        );

        if (cancelled) return;

        const validResults = courseResults.filter(Boolean);
        setCourses(validResults.map((result) => result.course));
        setAssignments(validResults.flatMap((result) => result.assignments));
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Could not load the student dashboard.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, []);

  const displayName =
    user?.firstName ||
    user?.name ||
    user?.email ||
    'Student';

  return (
    <section className="student-dashboard">
      <div className="student-welcome">
        <div>
          <p className="student-eyebrow">STUDENT PORTAL</p>
          <h1>Welcome, {displayName}!</h1>
          <p>Continue learning and keep track of your assignments.</p>
        </div>
        <div className="student-welcome-icon" aria-hidden="true">
          🎓
        </div>
      </div>

      {error && <p className="student-error">{error}</p>}

      {loading ? (
        <p className="student-message">Loading your dashboard...</p>
      ) : (
        <>
          <div className="student-stat-grid">
            <article className="student-stat-card">
              <span className="student-stat-icon">📚</span>
              <p>Courses returned by API</p>
              <strong>{courses.length}</strong>
            </article>

            <article className="student-stat-card">
              <span className="student-stat-icon">📝</span>
              <p>Available assignments</p>
              <strong>{assignments.length}</strong>
            </article>

            <article className="student-stat-card">
              <span className="student-stat-icon">👤</span>
              <p>Account role</p>
              <strong>{user?.role || 'STUDENT'}</strong>
            </article>
          </div>

          <div className="student-section-heading">
            <div>
              <h2>Quick access</h2>
              <p>Go directly to the tools you need.</p>
            </div>
          </div>

          <div className="student-quick-grid">
            <button
              type="button"
              onClick={() => onNavigate('My Courses')}
            >
              <span>📘</span>
              <strong>My Courses</strong>
              <small>Continue your enrolled courses</small>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('Browse Courses')}
            >
              <span>🔎</span>
              <strong>Browse Courses</strong>
              <small>Explore courses available to you</small>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('Assignments')}
            >
              <span>✍️</span>
              <strong>Assignments</strong>
              <small>Review tasks and deadlines</small>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('Learning Materials')}
            >
              <span>📂</span>
              <strong>Learning Materials</strong>
              <small>Find course resources</small>
            </button>
          </div>
        </>
      )}
    </section>
  );
}

export default StudentDashboard;
