
import { useEffect, useState } from 'react';
import { apiRequest, openSubmissionFile } from '../api';
function asList(value) {
  return Array.isArray(value) ? value : [];
}

function asRecord(value) {
  return value && typeof value === 'object' ? value : {};
}

function getId(record, keys) {
  for (const key of keys) {
    const value = record[key];
    const id = Number(value);

    if (value !== null && value !== undefined && value !== '' && Number.isFinite(id) && id > 0) {
      return id;
    }
  }

  return 0;
}

function getText(record, keys, fallback = '') {
  for (const key of keys) {
    const value = record[key];

    if (typeof value === 'string' && value.trim()) {
      return value;
    }

    if (typeof value === 'number') {
      return String(value);
    }
  }

  return fallback;
}

export default function TeacherGrading({ courses }) {
  const [assignments, setAssignments] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [submissions, setSubmissions] = useState([]);
  const [grades, setGrades] = useState({});
  const [feedback, setFeedback] = useState({});
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadAssignments() {
      setLoading(true);
      setError('');
      setAssignments([]);
      setSelectedId('');
      setSubmissions([]);

      try {
        const results = await Promise.all(
          courses.map(async (course) => {
            const courseId = getId(course, ['id', 'courseId']);

            if (!courseId) return [];

            const modules = asList(
              await apiRequest(`/api/courses/${courseId}/modules`),
            );

            const nested = await Promise.all(
              modules.map(async (moduleValue) => {
                const module = asRecord(moduleValue);
                const moduleId = getId(module, ['id', 'moduleId']);

                if (!moduleId) return [];

                const items = asList(
                  await apiRequest(`/api/modules/${moduleId}/assignments`),
                );

                return items.map((item) => ({
                  ...asRecord(item),
                  courseTitle: getText(
                    course,
                    ['title', 'courseTitle', 'name'],
                    'Course',
                  ),
                  moduleTitle: getText(
                    module,
                    ['title', 'moduleTitle', 'name'],
                    'Module',
                  ),
                }));
              }),
            );

            return nested.flat();
          }),
        );

        if (!cancelled) {
          const all = results.flat().filter((item) =>
            getId(item, ['id', 'assignmentId']),
          );

          setAssignments(all);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Could not load assignments.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadAssignments();

    return () => {
      cancelled = true;
    };
  }, [courses]);

  async function loadSubmissions(assignmentId) {
    setSelectedId(String(assignmentId));
    setSubmissions([]);
    setMessage('');
    setError('');
    setLoading(true);

    try {
      const result = await apiRequest(
        `/api/assignments/${assignmentId}/submissions`,
      );

      const items = asList(result);
      setSubmissions(items);

      const initialGrades = {};
      const initialFeedback = {};

      items.forEach((item) => {
        const submission = asRecord(item);
        const id = getId(submission, ['id', 'submissionId']);

        if (id) {
          initialGrades[id] =
            submission.grade === null || submission.grade === undefined
              ? ''
              : String(submission.grade);

          initialFeedback[id] = getText(
            submission,
            ['teacherFeedback', 'feedback'],
          );
        }
      });

      setGrades(initialGrades);
      setFeedback(initialFeedback);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load student submissions.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function saveGrade(submissionValue) {
    const submission = asRecord(submissionValue);
    const submissionId = getId(submission, ['id', 'submissionId']);
    const gradeText = grades[submissionId] ?? '';
    const feedbackText = feedback[submissionId] ?? '';

    if (!submissionId) {
      setError('This submission has no valid ID.');
      return;
    }

    if (gradeText.trim() === '' || !Number.isFinite(Number(gradeText))) {
      setError('Enter a valid numeric grade.');
      return;
    }

    const grade = Number(gradeText);

    if (grade < 0) {
      setError('A grade cannot be negative.');
      return;
    }

    setSavingId(submissionId);
    setError('');
    setMessage('');

    try {
      await apiRequest(`/api/submissions/${submissionId}/grade`, {
        method: 'PATCH',
        body: JSON.stringify({
          grade,
          teacherFeedback: feedbackText,
        }),
      });

      setMessage('Grade and feedback saved successfully.');

      await loadSubmissions(Number(selectedId));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not save the grade.',
      );
    } finally {
      setSavingId(null);
    }
  }

  return (
    <section className="simple-panel">
      <h2>Grade Assignments</h2>
      <p>Select an assignment to review students' submitted work.</p>

      {error && <p className="error-message">{error}</p>}
      {message && <p className="submission-message">{message}</p>}

      <label htmlFor="grading-assignment">Choose assignment</label>

      <select
        id="grading-assignment"
        value={selectedId}
        onChange={(event) => {
          const value = event.target.value;

          if (value) {
            loadSubmissions(Number(value));
          } else {
            setSelectedId('');
            setSubmissions([]);
          }
        }}
      >
        <option value="">Select an assignment</option>

        {assignments.map((assignment) => {
          const id = getId(assignment, ['id', 'assignmentId']);

          return (
            <option key={id} value={id}>
              {getText(assignment, ['title', 'assignmentTitle', 'name'], 'Assignment')}
              {' — '}
              {assignment.courseTitle}
            </option>
          );
        })}
      </select>

      {loading && <p>Loading...</p>}

      {!loading && assignments.length === 0 && (
        <p>No assignments were found for your courses.</p>
      )}

      {!loading && selectedId && submissions.length === 0 && (
        <p>No submissions were found for this assignment.</p>
      )}

      {submissions.map((item, index) => {
        const submission = asRecord(item);
        const id = getId(submission, ['id', 'submissionId']);
        const student = asRecord(submission.student);

        return (
          <article className="assignment-item" key={id || index}>
            <h3>
              {getText(
                submission,
                ['studentEmail', 'email'],
                getText(student, ['email', 'name'], `Student ${index + 1}`),
              )}
            </h3>

            {submission.answerText && (
              <div>
                <strong>Student's answer</strong>
                <p>{submission.answerText}</p>
              </div>
            )}

            {submission.fileName && (
  <p>
    File:{' '}
    <button
      type="button"
      className="course-button"
      onClick={async () => {
        try {
          await openSubmissionFile(submission.id);
        } catch (error) {
          alert(
            error instanceof Error
              ? error.message
              : 'Could not open the file.'
          );
        }
      }}
    >
      {submission.fileName}
    </button>
  </p>
)}

            <label htmlFor={`grade-${id}`}>Grade</label>
            <input
              id={`grade-${id}`}
              type="number"
              min="0"
              step="any"
              value={grades[id] ?? ''}
              onChange={(event) =>
                setGrades((previous) => ({
                  ...previous,
                  [id]: event.target.value,
                }))
              }
              placeholder="Enter grade"
            />

            <label htmlFor={`feedback-${id}`}>Teacher feedback</label>
            <textarea
              id={`feedback-${id}`}
              rows={3}
              value={feedback[id] ?? ''}
              onChange={(event) =>
                setFeedback((previous) => ({
                  ...previous,
                  [id]: event.target.value,
                }))
              }
              placeholder="Write feedback for the student..."
            />

            <button
              type="button"
              className="course-button"
              disabled={savingId !== null}
              onClick={() => saveGrade(submission)}
            >
              {savingId === id ? 'Saving...' : 'Save Grade'}
            </button>
          </article>
        );
      })}
    </section>
  );
}
