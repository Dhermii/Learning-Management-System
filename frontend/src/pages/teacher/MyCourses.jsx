
import { useEffect, useState } from 'react';
import { apiRequest } from '../../api';
import './MyCourses.css';

function MyCourses({ onNavigate }) {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadCourses() {
      setLoading(true);
      setError('');

      try {
        const response = await apiRequest('/api/courses');
        if (!cancelled) {
          setCourses(Array.isArray(response) ? response : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Could not load courses.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadCourses();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="teacher-courses-page">
      <div className="teacher-courses-heading">
        <div>
          <h2>My Courses</h2>
          <p>View courses and open the course management tools.</p>
        </div>

        <button
          type="button"
          className="tc-primary-button"
          onClick={() => onNavigate?.('Manage Courses')}
        >
          Manage Courses
        </button>
      </div>

      {error && <p className="tc-error" role="alert">{error}</p>}

      {loading ? (
        <p className="tc-empty">Loading courses...</p>
      ) : courses.length === 0 ? (
        <p className="tc-empty">No courses were returned by the server.</p>
      ) : (
        <div className="tc-grid">
          {courses.map((course, index) => {
            const id = course.id ?? course.courseId ?? index;
            const title =
              course.courseTitle || course.title || course.name ||
              'Untitled course';
            const code =
              course.courseCode || course.code || 'No course code';
            const description =
              course.description || 'No course description available.';
            const teacher =
              course.teacherName ||
              course.instructorName ||
              course.teacher?.fullName ||
              '';

            return (
              <article className="tc-card" key={id}>
                <div className="tc-card-icon">📘</div>
                <span className="tc-course-code">{code}</span>
                <h3>{title}</h3>
                <p>{description}</p>

                {teacher && (
                  <small>Teacher: {teacher}</small>
                )}

                <button
                  type="button"
                  className="tc-secondary-button"
                  onClick={() => onNavigate?.('Manage Courses')}
                >
                  Open course tools
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default MyCourses;
