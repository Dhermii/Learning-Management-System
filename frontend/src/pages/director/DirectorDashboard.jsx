
import { useEffect, useState } from 'react';
import { apiRequest } from '../../api';
import './DirectorDashboard.css';

function DirectorDashboard({ user, onNavigate }) {
  const [users, setUsers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      setError('');

      try {
        const [usersResult, coursesResult] = await Promise.all([
          apiRequest('/api/users'),
          apiRequest('/api/courses'),
        ]);

        setUsers(Array.isArray(usersResult) ? usersResult : []);
        setCourses(Array.isArray(coursesResult) ? coursesResult : []);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Could not load dashboard information.'
        );
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  const students = users.filter((item) => item.role === 'STUDENT');
  const teachers = users.filter((item) => item.role === 'TEACHER');

  const directorName =
    user?.fullName ||
    user?.name ||
    user?.username ||
    'Director';

  return (
    <section className="director-dashboard">
      <div className="director-welcome">
        <div>
          <p className="director-eyebrow">DIRECTOR WORKSPACE</p>
          <h2>Welcome back, {directorName}</h2>
          <p>
            Manage user accounts, courses, and your college's
            online learning activities.
          </p>
        </div>
      </div>

      {error && (
        <p className="director-error" role="alert">
          {error}
        </p>
      )}

      <div className="director-stats-grid">
        <article className="director-stat-card">
          <span>Registered Users</span>
          <strong>{loading ? '—' : users.length}</strong>
          <p>All user accounts</p>
        </article>

        <article className="director-stat-card">
          <span>Students</span>
          <strong>{loading ? '—' : students.length}</strong>
          <p>Student accounts</p>
        </article>

        <article className="director-stat-card">
          <span>Teachers</span>
          <strong>{loading ? '—' : teachers.length}</strong>
          <p>Teacher accounts</p>
        </article>

        <article className="director-stat-card">
          <span>Courses</span>
          <strong>{loading ? '—' : courses.length}</strong>
          <p>Courses in the system</p>
        </article>
      </div>

      <section className="director-quick-actions">
        <div className="director-section-heading">
          <div>
            <h3>Quick Actions</h3>
            <p>Choose what you want to manage.</p>
          </div>
        </div>

        <div className="director-action-grid">
          <button
            type="button"
            className="director-action-card"
            onClick={() => onNavigate?.('Manage Users')}
          >
            <span className="director-action-icon">👥</span>
            <strong>Manage Users</strong>
            <span>Create and view accounts</span>
          </button>

          <button
            type="button"
            className="director-action-card"
            onClick={() => onNavigate?.('Manage Courses')}
          >
            <span className="director-action-icon">📚</span>
            <strong>Manage Courses</strong>
            <span>View courses and learning content</span>
          </button>

          <button
            type="button"
            className="director-action-card"
            onClick={() => onNavigate?.('My Profile')}
          >
            <span className="director-action-icon">👤</span>
            <strong>My Profile</strong>
            <span>View your account information</span>
          </button>
        </div>
      </section>
    </section>
  );
}

export default DirectorDashboard;
