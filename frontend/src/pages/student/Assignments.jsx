
import { useEffect, useState } from 'react';
import { apiRequest } from '../../api';
import './Assignments.css';

function getList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.content)) return data.content;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function getId(item) {
  return item?.id ?? item?.courseId ?? item?.moduleId;
}

function getAssignmentId(assignment) {
  return assignment?.id ?? assignment?.assignmentId ?? null;
}

function formatDueDate(value) {
  if (!value) return 'No due date provided';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleString();
}

function Assignments({ onNavigate }) {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const [answers, setAnswers] = useState({});
  const [files, setFiles] = useState({});
  const [submittingIds, setSubmittingIds] = useState([]);
  const [submissionMessages, setSubmissionMessages] = useState({});
  const [submissionErrors, setSubmissionErrors] = useState({});
  const [submittedIds, setSubmittedIds] = useState([]);

  useEffect(() => {
    let cancelled = false;

    async function loadAssignments() {
      try {
        setError('');

        const courseResponse = await apiRequest('/api/courses');
        const courses = getList(courseResponse);

        const results = await Promise.all(
          courses.map(async (course) => {
            const courseId = getId(course);

            if (courseId == null) return [];

            try {
              const moduleResponse = await apiRequest(
                `/api/courses/${courseId}/modules`
              );

              const modules = getList(moduleResponse);

              const groups = await Promise.all(
                modules.map(async (module) => {
                  const moduleId = getId(module);

                  if (moduleId == null) return [];

                  try {
                    const response = await apiRequest(
                      `/api/modules/${moduleId}/assignments`
                    );

                    return getList(response).map((assignment) => ({
                      ...assignment,
                      courseTitle:
                        course.courseTitle ??
                        course.title ??
                        course.name ??
                        'Course',
                      moduleTitle:
                        module.title ??
                        module.moduleTitle ??
                        module.name ??
                        'Module',
                    }));
                  } catch (err) {
                    console.error(
                      `Unable to load assignments for module ${moduleId}:`,
                      err
                    );
                    return [];
                  }
                })
              );

              return groups.flat();
            } catch (err) {
              console.error(
                `Unable to load modules for course ${courseId}:`,
                err
              );
              return [];
            }
          })
        );

        if (!cancelled) {
          setAssignments(results.flat());
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load assignments.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadAssignments();

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredAssignments = assignments.filter((assignment) => {
    const text = [
      assignment.title,
      assignment.name,
      assignment.description,
      assignment.courseTitle,
      assignment.moduleTitle,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    return text.includes(search.toLowerCase());
  });

  function handleAnswerChange(assignmentId, value) {
    setAnswers((previous) => ({
      ...previous,
      [assignmentId]: value,
    }));

    setSubmissionErrors((previous) => ({
      ...previous,
      [assignmentId]: '',
    }));
  }

  function handleFileChange(assignmentId, file) {
    setFiles((previous) => ({
      ...previous,
      [assignmentId]: file || null,
    }));

    setSubmissionErrors((previous) => ({
      ...previous,
      [assignmentId]: '',
    }));
  }

  async function handleSubmit(assignment) {
    const assignmentId = getAssignmentId(assignment);

    if (assignmentId == null) {
      setSubmissionErrors((previous) => ({
        ...previous,
        [assignmentId ?? 'unknown']:
          'This assignment has no valid ID.',
      }));
      return;
    }

    const answerText = (answers[assignmentId] || '').trim();
    const file = files[assignmentId];

    if (!answerText && !file) {
      setSubmissionErrors((previous) => ({
        ...previous,
        [assignmentId]:
          'Please write an answer or select a file before submitting.',
      }));
      return;
    }

    if (file && file.size > 10 * 1024 * 1024) {
      setSubmissionErrors((previous) => ({
        ...previous,
        [assignmentId]: 'The file must be 10 MB or smaller.',
      }));
      return;
    }

    setSubmissionErrors((previous) => ({
      ...previous,
      [assignmentId]: '',
    }));

    setSubmissionMessages((previous) => ({
      ...previous,
      [assignmentId]: '',
    }));

    setSubmittingIds((previous) => [...previous, assignmentId]);

    try {
      const formData = new FormData();

      if (answerText) {
        formData.append('answerText', answerText);
      }

      if (file) {
        formData.append('file', file);
      }

      await apiRequest(
        `/api/assignments/${assignmentId}/submissions`,
        {
          method: 'POST',
          body: formData,
        }
      );

      setSubmittedIds((previous) =>
        previous.includes(assignmentId)
          ? previous
          : [...previous, assignmentId]
      );

      setSubmissionMessages((previous) => ({
        ...previous,
        [assignmentId]: 'Assignment submitted successfully!',
      }));

      setAnswers((previous) => ({
        ...previous,
        [assignmentId]: '',
      }));

      setFiles((previous) => ({
        ...previous,
        [assignmentId]: null,
      }));

      const fileInput = document.getElementById(
        `assignment-file-${assignmentId}`
      );

      if (fileInput) {
        fileInput.value = '';
      }
    } catch (err) {
      setSubmissionErrors((previous) => ({
        ...previous,
        [assignmentId]:
          err.message || 'Submission failed. Please try again.',
      }));
    } finally {
      setSubmittingIds((previous) =>
        previous.filter((id) => id !== assignmentId)
      );
    }
  }

  return (
    <section className="student-assignments-page">
      <div className="student-page-heading">
        <div>
          <h1>Assignments</h1>
          <p>
            Review your coursework, submit your work, and keep track
            of due dates.
          </p>
        </div>
      </div>

      <input
        className="student-search-input"
        type="search"
        aria-label="Search assignments"
        placeholder="Search assignments..."
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />

      {error && (
        <p className="student-error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className="student-muted">Loading assignments...</p>
      ) : filteredAssignments.length === 0 ? (
        <div className="student-empty-state">
          <span aria-hidden="true">📝</span>
          <h2>No assignments found</h2>
          <p>
            Assignments available to you will appear here.
          </p>
        </div>
      ) : (
        <div className="student-assignment-list">
          {filteredAssignments.map((assignment, index) => {
            const assignmentId = getAssignmentId(assignment);
            const cardId = assignmentId ?? `assignment-${index}`;

            const title =
              assignment.title ??
              assignment.name ??
              'Untitled assignment';

            const dueDate =
              assignment.dueDate ??
              assignment.deadline ??
              assignment.dueAt;

            const isSubmitting = submittingIds.includes(assignmentId);
            const isSubmitted = submittedIds.includes(assignmentId);

            return (
              <article
                className="student-assignment-card"
                key={cardId}
              >
                <div className="student-assignment-icon" aria-hidden="true">
                  📝
                </div>

                <div className="student-assignment-details">
                  <h2 className="student-assignment-title">
                    {title}
                  </h2>

                  <p className="student-assignment-course">
                    {assignment.courseTitle}
                    {assignment.moduleTitle
                      ? ` · ${assignment.moduleTitle}`
                      : ''}
                  </p>

                  <p>
                    {assignment.description ||
                      'No additional instructions provided.'}
                  </p>

                  <span className="student-due-date">
                    Due: {formatDueDate(dueDate)}
                  </span>

                  <form
                    className="student-submission-form"
                    onSubmit={(event) => {
                      event.preventDefault();
                      handleSubmit(assignment);
                    }}
                  >
                    <h3>Submit your assignment</h3>

                    <label htmlFor={`answer-${cardId}`}>
                      Your answer
                    </label>

                    <textarea
                      id={`answer-${cardId}`}
                      value={answers[assignmentId] || ''}
                      onChange={(event) =>
                        handleAnswerChange(
                          assignmentId,
                          event.target.value
                        )
                      }
                      placeholder="Write your answer here..."
                      rows={5}
                      disabled={isSubmitting}
                    />

                    <label htmlFor={`assignment-file-${cardId}`}>
                      Attach a file (optional)
                    </label>

                    <input
                      id={`assignment-file-${cardId}`}
                      type="file"
                      accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.zip,.java,.py,.c,.cpp,.jpg,.jpeg,.png"
                      disabled={isSubmitting}
                      onChange={(event) =>
                        handleFileChange(
                          assignmentId,
                          event.target.files?.[0] || null
                        )
                      }
                    />

                    {files[assignmentId] && (
                      <p className="student-selected-file">
                        Selected file: {files[assignmentId].name}
                      </p>
                    )}

                    {submissionErrors[assignmentId] && (
                      <p className="student-error" role="alert">
                        {submissionErrors[assignmentId]}
                      </p>
                    )}

                    {submissionMessages[assignmentId] && (
                      <p className="student-success" role="status">
                        {submissionMessages[assignmentId]}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="student-primary-button"
                      disabled={
                        isSubmitting ||
                        assignmentId == null ||
                        isSubmitted
                      }
                    >
                      {isSubmitting
                        ? 'Submitting...'
                        : isSubmitted
                          ? 'Submitted'
                          : 'Submit Assignment'}
                    </button>
                  </form>

                  {onNavigate && (
                    <button
                      type="button"
                      className="student-outline-button"
                      onClick={() =>
                        onNavigate('Learning Materials')
                      }
                    >
                      View course materials
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default Assignments;
