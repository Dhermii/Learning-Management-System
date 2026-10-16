
import { useEffect, useState } from 'react';
import { apiRequest } from '../api';
import './ManageCourses.css';

function getId(item) {
  return Number(item?.id ?? item?.courseId ?? item?.moduleId ?? 0);
}

function getErrorMessage(error) {
  return error instanceof Error
    ? error.message
    : 'Something went wrong. Please try again.';
}

export default function ManageCourses({ onCoursesChanged }) {
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [modules, setModules] = useState([]);

  const [courseForm, setCourseForm] = useState({
    title: '',
    courseCode: '',
    description: '',
  });

  const [moduleForm, setModuleForm] = useState({
    title: '',
    description: '',
    moduleOrder: '1',
  });

  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingModules, setLoadingModules] = useState(false);
  const [savingCourse, setSavingCourse] = useState(false);
  const [savingModule, setSavingModule] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function loadCourses(preferredId = '') {
    setLoadingCourses(true);

    try {
      const response = await apiRequest('/api/courses');
      const list = Array.isArray(response) ? response : [];

      setCourses(list);

      const preferred = String(preferredId || selectedCourseId);
      const preferredExists = list.some(
        (course) => String(getId(course)) === preferred,
      );

      const nextId = preferredExists
        ? preferred
        : list.length > 0
          ? String(getId(list[0]))
          : '';

      setSelectedCourseId(nextId);

      if (nextId) {
        await loadModules(nextId);
      } else {
        setModules([]);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoadingCourses(false);
    }
  }

  async function loadModules(courseId) {
    if (!courseId) {
      setModules([]);
      return;
    }

    setLoadingModules(true);

    try {
      const response = await apiRequest(
        `/api/courses/${courseId}/modules`,
      );

      const list = Array.isArray(response) ? response : [];

      list.sort(
        (a, b) =>
          Number(a.moduleOrder ?? 0) - Number(b.moduleOrder ?? 0),
      );

      setModules(list);
    } catch (err) {
      setModules([]);
      setError(getErrorMessage(err));
    } finally {
      setLoadingModules(false);
    }
  }

  useEffect(() => {
    loadCourses();
    // Load the initial course list when this page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleCourseInput(event) {
    const { name, value } = event.target;

    setCourseForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function handleModuleInput(event) {
    const { name, value } = event.target;

    setModuleForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleCreateCourse(event) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSavingCourse(true);

    try {
      const created = await apiRequest('/api/courses', {
        method: 'POST',
        body: JSON.stringify({
          title: courseForm.title.trim(),
          courseCode: courseForm.courseCode.trim(),
          description: courseForm.description.trim(),
        }),
      });

      const createdId = getId(created);

      setCourseForm({
        title: '',
        courseCode: '',
        description: '',
      });

      await loadCourses(createdId ? String(createdId) : '');
      setSuccess('Course created successfully.');
      onCoursesChanged?.();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSavingCourse(false);
    }
  }

  async function handleCreateModule(event) {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!selectedCourseId) {
      setError('Please select a course first.');
      return;
    }

    setSavingModule(true);

    try {
      await apiRequest(
        `/api/courses/${selectedCourseId}/modules`,
        {
          method: 'POST',
          body: JSON.stringify({
            title: moduleForm.title.trim(),
            description: moduleForm.description.trim(),
            moduleOrder: Number(moduleForm.moduleOrder),
          }),
        },
      );

      setModuleForm({
        title: '',
        description: '',
        moduleOrder: String(modules.length + 2),
      });

      await loadModules(selectedCourseId);
      setSuccess('Module added successfully.');
      onCoursesChanged?.();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSavingModule(false);
    }
  }

  function handleCourseSelection(event) {
    const courseId = event.target.value;

    setSelectedCourseId(courseId);
    setError('');
    setSuccess('');
    loadModules(courseId);
  }

  return (
    <div className="manage-courses">
      <div className="manage-courses-heading">
        <div>
          <h1>Manage Courses</h1>
          <p>Create courses and organize them into learning modules.</p>
        </div>
      </div>

      {error && (
        <div className="course-message course-message-error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="course-message course-message-success" role="status">
          {success}
        </div>
      )}

      <section className="course-manager-card">
        <h2>Create a Course</h2>
        <p className="course-manager-description">
          Add a new course that you will teach.
        </p>

        <form onSubmit={handleCreateCourse} className="course-manager-form">
          <label htmlFor="course-title">Course title</label>
          <input
            id="course-title"
            name="title"
            value={courseForm.title}
            onChange={handleCourseInput}
            maxLength={150}
            placeholder="e.g. Introduction to Programming"
            required
          />

          <label htmlFor="course-code">Course code</label>
          <input
            id="course-code"
            name="courseCode"
            value={courseForm.courseCode}
            onChange={handleCourseInput}
            maxLength={30}
            placeholder="e.g. SENG101"
            required
          />

          <label htmlFor="course-description">Description (optional)</label>
          <textarea
            id="course-description"
            name="description"
            value={courseForm.description}
            onChange={handleCourseInput}
            maxLength={2000}
            rows={3}
            placeholder="What will students learn in this course?"
          />

          <button type="submit" disabled={savingCourse}>
            {savingCourse ? 'Creating course...' : 'Create Course'}
          </button>
        </form>
      </section>

      <section className="course-manager-card">
        <h2>Manage Modules</h2>
        <p className="course-manager-description">
          Choose a course to see its modules or add a new one.
        </p>

        <label htmlFor="course-selector">Select course</label>
        <select
          id="course-selector"
          value={selectedCourseId}
          onChange={handleCourseSelection}
          disabled={loadingCourses || courses.length === 0}
        >
          {courses.length === 0 && (
            <option value="">No courses available</option>
          )}

          {courses.map((course) => (
            <option key={getId(course)} value={String(getId(course))}>
              {course.courseCode || 'No code'} — {course.title || 'Untitled course'}
            </option>
          ))}
        </select>

        {selectedCourseId && (
          <>
            <form onSubmit={handleCreateModule} className="course-manager-form">
              <label htmlFor="module-title">Module title</label>
              <input
                id="module-title"
                name="title"
                value={moduleForm.title}
                onChange={handleModuleInput}
                maxLength={150}
                placeholder="e.g. Week 1: Introduction"
                required
              />

              <label htmlFor="module-description">
                Description (optional)
              </label>
              <textarea
                id="module-description"
                name="description"
                value={moduleForm.description}
                onChange={handleModuleInput}
                maxLength={2000}
                rows={3}
                placeholder="Describe the topics in this module."
              />

              <label htmlFor="module-order">Module order</label>
              <input
                id="module-order"
                name="moduleOrder"
                type="number"
                min="1"
                step="1"
                value={moduleForm.moduleOrder}
                onChange={handleModuleInput}
                required
              />

              <button type="submit" disabled={savingModule}>
                {savingModule ? 'Adding module...' : 'Add Module'}
              </button>
            </form>

            <div className="course-module-list">
              <h3>Existing Modules</h3>

              {loadingModules ? (
                <p>Loading modules...</p>
              ) : modules.length === 0 ? (
                <p>No modules yet. Add your first module above.</p>
              ) : (
                modules.map((module) => (
                  <article
                    className="course-module-item"
                    key={getId(module)}
                  >
                    <div className="course-module-order">
                      {module.moduleOrder ?? '—'}
                    </div>

                    <div>
                      <h4>{module.title || 'Untitled module'}</h4>
                      <p>
                        {module.description || 'No description provided.'}
                      </p>
                    </div>
                  </article>
                ))
              )}
            </div>
          </>
        )}

        {loadingCourses && <p>Loading courses...</p>}
      </section>
    </div>
  );
}
