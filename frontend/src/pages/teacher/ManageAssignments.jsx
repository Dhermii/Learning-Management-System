
import { useEffect, useState } from 'react';
import { apiRequest } from '../../api';
import './ManageAssignments.css';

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

function ManageAssignments() {
  const [courses, setCourses] = useState([]);
  const [modules, setModules] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [selectedModuleId, setSelectedModuleId] = useState('');
  const [form, setForm] = useState({
    title: '',
    description: '',
    dueDate: '',
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadCourses() {
      setLoading(true);
      setError('');

      try {
        const response = await apiRequest('/api/courses');
        if (!cancelled) setCourses(asList(response));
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

  useEffect(() => {
    let cancelled = false;

    async function loadModules() {
      setModules([]);
      setAssignments([]);
      setSelectedModuleId('');

      if (!selectedCourseId) return;

      setLoading(true);
      setError('');

      try {
        const response = await apiRequest(
          `/api/courses/${selectedCourseId}/modules`
        );
        if (!cancelled) setModules(asList(response));
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Could not load modules.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadModules();

    return () => {
      cancelled = true;
    };
  }, [selectedCourseId]);

  useEffect(() => {
    let cancelled = false;

    async function loadAssignments() {
      setAssignments([]);
      if (!selectedModuleId) return;

      setLoading(true);
      setError('');

      try {
        const response = await apiRequest(
          `/api/modules/${selectedModuleId}/assignments`
        );
        if (!cancelled) setAssignments(asList(response));
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Could not load assignments.'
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
  }, [selectedModuleId]);

  function handleChange(event) {
    setForm((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  }

  async function handleCreate(event) {
    event.preventDefault();
    setError('');
    setMessage('');

    if (!selectedModuleId) {
      setError('Please select a module first.');
      return;
    }

    setSaving(true);

    try {
      await apiRequest(
        `/api/modules/${selectedModuleId}/assignments`,
        {
          method: 'POST',
          body: JSON.stringify({
            title: form.title.trim(),
            description: form.description.trim(),
            dueDate: form.dueDate || null,
          }),
        }
      );

      setForm({ title: '', description: '', dueDate: '' });
      setMessage('Assignment created successfully.');

      const response = await apiRequest(
        `/api/modules/${selectedModuleId}/assignments`
      );
      setAssignments(asList(response));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not create the assignment.'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="manage-assignments-page">
      <header className="ma-heading">
        <h2>Manage Assignments</h2>
        <p>Create assignments within a course module and view existing tasks.</p>
      </header>

      {error && <p className="ma-message ma-error" role="alert">{error}</p>}
      {message && <p className="ma-message ma-success" role="status">{message}</p>}

      <section className="ma-panel">
        <h3>Select Course and Module</h3>

        <div className="ma-select-grid">
          <label>
            Course
            <select
              value={selectedCourseId}
              onChange={(event) => setSelectedCourseId(event.target.value)}
            >
              <option value="">Select a course</option>
              {courses.map((course, index) => {
                const id = getId(course, ['id', 'courseId']);
                return (
                  <option key={id || index} value={id}>
                    {course.courseTitle || course.title || course.name || `Course ${id}`}
                  </option>
                );
              })}
            </select>
          </label>

          <label>
            Module
            <select
              value={selectedModuleId}
              onChange={(event) => setSelectedModuleId(event.target.value)}
              disabled={!selectedCourseId || modules.length === 0}
            >
              <option value="">Select a module</option>
              {modules.map((module, index) => {
                const id = getId(module, ['id', 'moduleId']);
                return (
                  <option key={id || index} value={id}>
                    {module.moduleOrder != null
                      ? `${module.moduleOrder}. `
                      : ''}
                    {module.title || module.moduleTitle || `Module ${id}`}
                  </option>
                );
              })}
            </select>
          </label>
        </div>

        {loading && <p className="ma-muted">Loading data...</p>}
      </section>

      <section className="ma-panel">
        <h3>Create Assignment</h3>

        <form className="ma-form" onSubmit={handleCreate}>
          <label>
            Assignment title
            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              required
              maxLength={150}
              placeholder="e.g. Java Programming Assignment 1"
            />
          </label>

          <label>
            Instructions
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={4}
              placeholder="Explain the assignment requirements"
            />
          </label>

          <label>
            Due date and time
            <input
              name="dueDate"
              type="datetime-local"
              value={form.dueDate}
              onChange={handleChange}
            />
          </label>

          <button
            type="submit"
            disabled={saving || !selectedModuleId}
          >
            {saving ? 'Creating...' : 'Create Assignment'}
          </button>
        </form>
      </section>

      <section className="ma-panel">
        <h3>Existing Assignments</h3>

        {!selectedModuleId ? (
          <p className="ma-muted">Select a module to view its assignments.</p>
        ) : loading ? (
          <p className="ma-muted">Loading assignments...</p>
        ) : assignments.length === 0 ? (
          <p className="ma-muted">No assignments found for this module.</p>
        ) : (
          <div className="ma-assignment-list">
            {assignments.map((assignment, index) => {
              const id = getId(assignment, ['id', 'assignmentId']);
              return (
                <article className="ma-assignment" key={id || index}>
                  <div>
                    <h4>{assignment.title || assignment.assignmentTitle || 'Untitled assignment'}</h4>
                    <p>{assignment.description || assignment.instructions || 'No instructions provided.'}</p>
                    {assignment.dueDate && (
                      <small>Due: {String(assignment.dueDate).replace('T', ' ')}</small>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </section>
  );
}

export default ManageAssignments;
