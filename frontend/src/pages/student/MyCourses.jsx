
import { useEffect, useState } from 'react';
import { apiRequest } from '../../api';
import './MyCourses.css';

function getList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.content)) return data.content;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function MyCourses({ onNavigate }) {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadCourses() {
      try {
        const response = await apiRequest('/api/courses');
        if (!cancelled) setCourses(getList(response));
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load courses.');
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
    <section className="student-courses-page">
      <div className="student-page-heading">
        <div>
          <h1>My Courses</h1>
          <p>View your courses and continue your learning.</p>
        </div>
        <button
          type="button"
          className="student-primary-button"
          onClick={() => onNavigate('Browse Courses')}
        >
          Browse courses
        </button>
      </div>

      {error && <p className="student-error">{error}</p>}
      {loading ? (
        <p className="student-muted">Loading courses...</p>
      ) : courses.length === 0 ? (
        <div className="student-empty-state">
          <span>📚</span>
          <h2>No courses found</h2>
          <p>Your enrolled courses will appear here.</p>
          <button
            type="button"
            className="student-primary-button"
            onClick={() => onNavigate('Browse Courses')}
          >
            Explore courses
          </button>
        </div>
      ) : (
        <div className="student-course-grid">
          {courses.map((course, index) => {
            const id = course.id ?? course.courseId ?? index;
            const title =
              course.courseTitle ?? course.title ?? course.name ?? 'Untitled course';
            const code =
              course.courseCode ?? course.code ?? 'Course';

            return (
              <article className="student-course-card" key={id}>
                <div className="student-course-card-banner">📘</div>
                <div className="student-course-card-body">
                  <span className="student-course-code">{code}</span>
                  <h2>{title}</h2>
                  <p>
                    {course.description || 'Open this course to explore its learning content.'}
                  </p>
                  <button
                    type="button"
                    className="student-outline-button"
                    onClick={() => onNavigate('Learning Materials')}
                  >
                    View learning materials
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default MyCourses;
