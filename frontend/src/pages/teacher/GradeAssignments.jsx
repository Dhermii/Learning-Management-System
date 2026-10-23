
import { useEffect, useState } from 'react';
import { apiRequest } from '../../api';
import TeacherGrading from '../TeacherGrading';
import './GradeAssignments.css';

function GradeAssignments() {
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
            err instanceof Error
              ? err.message
              : 'Could not load courses for grading.'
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
    <section className="teacher-grade-page">
      <header className="teacher-grade-heading">
        <h2>Grade Assignments</h2>
        <p>Review student submissions, provide grades, and give feedback.</p>
      </header>

      {error && (
        <p className="tg-error" role="alert">{error}</p>
      )}

      {loading ? (
        <p className="tg-loading">Loading courses...</p>
      ) : (
        <TeacherGrading courses={courses} />
      )}
    </section>
  );
}

export default GradeAssignments;
