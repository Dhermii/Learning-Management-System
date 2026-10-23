
import { useEffect, useState } from 'react';
import { apiRequest } from '../../api';
import './TeacherDashboard.css';

function asList(value) {
  return Array.isArray(value) ? value : [];
}

function getId(item, keys) {
  for (const key of keys) {
    const id = Number(item?.[key]);
    if (Number.isFinite(id) && id > 0) return id;
  }
  return 0;
}

function TeacherDashboard({ user, onNavigate }) {
  const [courses, setCourses] = useState([]);
  const [pendingGrades, setPendingGrades] = useState(0);
  const [assignmentCount, setAssignmentCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      setLoading(true);
      setError('');

      try {
        const courseResponse = await apiRequest('/api/courses');
        const courseList = asList(courseResponse);
        let allAssignments = [];
        let pendingCount = 0;

        const moduleGroups = await Promise.all(
          courseList.map(async (course) => {
            const courseId = getId(course, ['id', 'courseId']);
            if (!courseId) return [];

            try {
              return asList(
                await apiRequest(`/api/courses/${courseId}/modules`)
              );
            } catch {
              return [];
            }
          })
        );

        const modules = moduleGroups.flat();

        const assignmentGroups = await Promise.all(
          modules.map(async (module) => {
            const moduleId = getId(module, ['id', 'moduleId']);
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

        allAssignments = assignmentGroups.flat();

        await Promise.all(
          allAssignments.map(async (assignment) => {
            const assignmentId = getId(assignment, ['id', 'assignmentId']);
            if (!assignmentId) return;

            try {
              const submissions = asList(
                await apiRequest(
                  `/api/assignments/${assignmentId}/submissions`
                )
              );

              pendingCount += submissions.filter(
                (submission) =>
                  submission.grade === null ||
                  submission.grade === undefined ||
                  submission.grade === ''
              ).length;
            } catch {
              // A failed request is not counted as a pending submission.
            }
          })
        );

        if (!cancelled) {
          setCourses(courseList);
          setAssignmentCount(allAssignments.length);
          setPendingGrades(pendingCount);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Could not load teacher dashboard.'
          );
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

  const name =
    user?.fullName ||
    user?.name ||
    user?.username ||
    'Teacher';

  return (
    <section className="teacher-dashboard">
      <div className="teacher-welcome">
        <p className="teacher-eyebrow">TEACHER WORKSPACE</p>
        <h2>Welcome back, {name}</h2>
        <p>Manage your courses, assignments, and student grading.</p>
      </div>

      {error && (
        <p className="teacher-error" role="alert">{error}</p>
      )}

      <div className="teacher-stats-grid">
        <article className="teacher-stat-card">
          <span>Courses</span>
          <strong>{loading ? '—' : courses.length}</strong>
          <p>Courses returned by the server</p>
        </article>

        <article className="teacher-stat-card">
          <span>Assignments</span>
          <strong>{loading ? '—' : assignmentCount}</strong>
          <p>Assignments in course modules</p>
        </article>

        <article className="teacher-stat-card">
          <span>Awaiting grading</span>
          <strong>{loading ? '—' : pendingGrades}</strong>
          <p>Submissions without a grade</p>
        </article>
      </div>

      <section className="teacher-quick-actions">
        <h3>Quick Actions</h3>

        <div className="teacher-action-grid">
          <button
            type="button"
            onClick={() => onNavigate?.('My Courses')}
          >
            <span>📚</span>
            <strong>My Courses</strong>
            <small>View your course list</small>
          </button>

          <button
            type="button"
            onClick={() => onNavigate?.('Manage Courses')}
          >
            <span>🗂️</span>
            <strong>Manage Courses</strong>
            <small>Manage course content</small>
          </button>

          <button
            type="button"
            onClick={() => onNavigate?.('Manage Assignments')}
          >
            <span>📝</span>
            <strong>Manage Assignments</strong>
            <small>Review assignment tasks</small>
          </button>

          <button
            type="button"
            onClick={() => onNavigate?.('Grade Assignments')}
          >
            <span>✅</span>
            <strong>Grade Assignments</strong>
            <small>{loading ? 'Loading count...' : `${pendingGrades} awaiting grading`}</small>
          </button>
        </div>
      </section>
    </section>
  );
}

export default TeacherDashboard;
