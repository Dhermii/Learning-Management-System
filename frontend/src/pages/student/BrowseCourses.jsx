import { useEffect, useState } from 'react';
import { apiRequest } from '../../api';
import './BrowseCourses.css';

function getList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.content)) return data.content;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function getCourseId(course) {
  return course?.id ?? course?.courseId ?? null;
}

function getEnrolledCourseIds(data) {
  return getList(data)
    .map((enrollment) => {
      // Support responses that contain either a course object
      // or a course ID directly.
      return (
        enrollment?.courseId ??
        enrollment?.course?.id ??
        enrollment?.course?.courseId ??
        null
      );
    })
    .filter((id) => id !== null)
    .map(Number);
}

function BrowseCourses() {
  const [courses, setCourses] = useState([]);
  const [enrolledCourseIds, setEnrolledCourseIds] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [enrollingId, setEnrollingId] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function loadCourses() {
      setLoading(true);
      setError('');

      try {
        const [coursesResponse, enrollmentsResponse] =
          await Promise.all([
            apiRequest('/api/courses'),
            apiRequest('/api/enrollments/my'),
          ]);

        if (cancelled) return;

        setCourses(getList(coursesResponse));
        setEnrolledCourseIds(
          getEnrolledCourseIds(enrollmentsResponse)
        );
      } catch (err) {
        if (!cancelled) {
          setError(
            err.message ||
              'Unable to load courses or your enrollment information.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadCourses();

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredCourses = courses.filter((course) => {
    const title =
      course.courseTitle ?? course.title ?? course.name ?? '';
    const code = course.courseCode ?? course.code ?? '';
    const description = course.description ?? '';

    const searchText = `${title} ${code} ${description}`.toLowerCase();

    return searchText.includes(search.toLowerCase());
  });

  async function handleEnroll(course) {
    const courseId = getCourseId(course);

    if (courseId == null) {
      setError('This course has no valid ID.');
      return;
    }

    // Prevent duplicate requests for a course already enrolled in.
    if (enrolledCourseIds.includes(Number(courseId))) {
      return;
    }

    setError('');
    setMessage('');
    setEnrollingId(courseId);

    try {
      await apiRequest(`/api/enrollments/${courseId}`, {
        method: 'POST',
      });

      // Update the UI immediately after the backend confirms enrollment.
      setEnrolledCourseIds((previousIds) =>
        previousIds.includes(Number(courseId))
          ? previousIds
          : [...previousIds, Number(courseId)]
      );

      setMessage('You have successfully enrolled in the course.');
    } catch (err) {
      setError(
        err.message ||
          'Enrollment failed. Please try again.'
      );
    } finally {
      setEnrollingId(null);
    }
  }

  return (
    <section className="student-browse-page">
      <div className="student-page-heading">
        <div>
          <h1>Browse Courses</h1>
          <p>
            Discover courses and find your next learning opportunity.
          </p>
        </div>
      </div>

      <label
        className="student-search-label"
        htmlFor="course-search"
      >
        Search courses
      </label>

      <input
        id="course-search"
        className="student-search-input"
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search by course title, code, or description..."
      />

      {error && (
        <p className="student-error" role="alert">
          {error}
        </p>
      )}

      {message && (
        <p className="student-success" role="status">
          {message}
        </p>
      )}

      {loading ? (
        <p className="student-muted">Loading courses...</p>
      ) : (
        <>
          {filteredCourses.length === 0 ? (
            <div className="student-empty-state">
              <h2>No matching courses</h2>
              <p>Try another search term.</p>
            </div>
          ) : (
            <div className="student-course-grid">
              {filteredCourses.map((course, index) => {
                const courseId = getCourseId(course);
                const cardKey = courseId ?? `course-${index}`;

                const title =
                  course.courseTitle ??
                  course.title ??
                  course.name ??
                  'Untitled course';

                const code =
                  course.courseCode ?? course.code ?? 'Course';

                const isEnrolled =
                  courseId != null &&
                  enrolledCourseIds.includes(Number(courseId));

                const isEnrolling =
                  enrollingId != null &&
                  Number(enrollingId) === Number(courseId);

                return (
                  <article
                    className="student-course-card"
                    key={cardKey}
                  >
                    <div className="student-course-card-banner">
                      🎓
                    </div>

                    <div className="student-course-card-body">
                      <span className="student-course-code">
                        {code}
                      </span>

                      <h2>{title}</h2>

                      <p>
                        {course.description ||
                          'Explore this course and its learning materials.'}
                      </p>

                      <button
                        type="button"
                        className={`student-primary-button student-full-button ${
                          isEnrolled ? 'student-enrolled-button' : ''
                        }`}
                        disabled={
                          isEnrolled ||
                          enrollingId !== null ||
                          courseId == null
                        }
                        onClick={() => handleEnroll(course)}
                      >
                        {isEnrolled
                          ? '✓ Enrolled'
                          : isEnrolling
                            ? 'Enrolling...'
                            : 'Enroll'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default BrowseCourses;
