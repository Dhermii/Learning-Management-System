
import { useEffect, useState } from 'react';
import { apiRequest, downloadLearningMaterial } from '../../api';
import './ManageCourses.css';

function getId(item) {
  return item?.id
    ?? item?.courseId
    ?? item?.moduleId
    ?? item?.materialId
    ?? item?._id
    ?? item?._courseId
    ?? item?._moduleId
    ?? item?._materialId;
}

function getErrorMessage(error) {
  return error instanceof Error
    ? error.message
    : 'Something went wrong. Please try again.';
}

function formatFileSize(bytes) {
  if (bytes == null) return 'Unknown size';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ManageCourses() {
  const [courses, setCourses] = useState([]);
  const [modules, setModules] = useState([]);
  const [materials, setMaterials] = useState([]);

  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [selectedModuleId, setSelectedModuleId] = useState('');

  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingModules, setLoadingModules] = useState(false);
  const [loadingMaterials, setLoadingMaterials] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);

  const [error, setError] = useState('');

  useEffect(() => {
    loadCourses();
  }, []);

  useEffect(() => {
    if (selectedCourseId) {
      loadModules(selectedCourseId);
    } else {
      setModules([]);
      setSelectedModuleId('');
      setMaterials([]);
    }
  }, [selectedCourseId]);

  useEffect(() => {
    if (selectedModuleId) {
      loadMaterials(selectedModuleId);
    } else {
      setMaterials([]);
    }
  }, [selectedModuleId]);

  async function loadCourses() {
    setLoadingCourses(true);
    setError('');

    try {
      const result = await apiRequest('/api/courses');
      const list = Array.isArray(result) ? result : [];

      setCourses(list);

      if (list.length > 0) {
        const firstCourseId = getId(list[0]);

        if (firstCourseId != null) {
          setSelectedCourseId(String(firstCourseId));
        } else {
          setError('Courses were returned without an ID.');
        }
      } else {
        setSelectedCourseId('');
        setModules([]);
        setSelectedModuleId('');
        setMaterials([]);
      }
    } catch (err) {
      setError(`Could not load courses: ${getErrorMessage(err)}`);
    } finally {
      setLoadingCourses(false);
    }
  }

  async function loadModules(courseId) {
    setLoadingModules(true);
    setError('');
    setModules([]);
    setSelectedModuleId('');
    setMaterials([]);

    try {
      const result = await apiRequest(
        `/api/courses/${courseId}/modules`
      );

      const list = Array.isArray(result) ? result : [];

      list.sort(
        (a, b) =>
          Number(a.moduleOrder ?? 0) - Number(b.moduleOrder ?? 0)
      );

      setModules(list);

      if (list.length > 0) {
        const firstModuleId = getId(list[0]);

        if (firstModuleId != null) {
          setSelectedModuleId(String(firstModuleId));
        } else {
          setError('Modules were returned without an ID.');
        }
      }
    } catch (err) {
      setError(`Could not load modules: ${getErrorMessage(err)}`);
    } finally {
      setLoadingModules(false);
    }
  }

  async function loadMaterials(moduleId) {
    setLoadingMaterials(true);
    setError('');
    setMaterials([]);

    try {
      const result = await apiRequest(
        `/api/modules/${moduleId}/materials`
      );

      setMaterials(Array.isArray(result) ? result : []);
    } catch (err) {
      setError(`Could not load learning materials: ${getErrorMessage(err)}`);
    } finally {
      setLoadingMaterials(false);
    }
  }

  async function handleDownload(material) {
    const materialId = getId(material);

    if (materialId == null) {
      setError('This material does not have an ID.');
      return;
    }

    setError('');
    setDownloadingId(String(materialId));

    try {
      await downloadLearningMaterial(
        materialId,
        material.originalName ?? 'learning-material'
      );
    } catch (err) {
      setError(`Download failed: ${getErrorMessage(err)}`);
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    <div className="director-course-view">
      <h2>Course Library</h2>
      <p>
        View courses created by teachers, explore their modules,
        and access uploaded learning materials.
      </p>

      {error && (
        <div className="director-course-error" role="alert">
          {error}
        </div>
      )}

      <section className="director-course-card">
        <h3>Available Courses</h3>

        {loadingCourses ? (
          <p>Loading courses...</p>
        ) : courses.length === 0 ? (
          <p>No courses are available yet.</p>
        ) : (
          <>
            <label htmlFor="director-course-select">
              Select a course
            </label>

            <select
              id="director-course-select"
              value={selectedCourseId}
              onChange={(event) =>
                setSelectedCourseId(event.target.value)
              }
            >
              <option value="">Select a course</option>

              {courses.map((course) => {
                const id = getId(course);

                return (
                  <option key={id} value={String(id)}>
                    {course.title ?? course.name ?? 'Untitled course'}
                    {course.courseCode ? ` (${course.courseCode})` : ''}
                  </option>
                );
              })}
            </select>

            {selectedCourseId && (
              <div className="director-course-details">
                <h4>Course Information</h4>

                {courses
                  .filter(
                    (course) =>
                      String(getId(course)) === selectedCourseId
                  )
                  .map((course) => (
                    <div key={getId(course)}>
                      <p>
                        <strong>Title:</strong>{' '}
                        {course.title ?? course.name ?? 'Not provided'}
                      </p>
                      <p>
                        <strong>Course code:</strong>{' '}
                        {course.courseCode ?? 'Not provided'}
                      </p>
                      <p>
                        <strong>Description:</strong>{' '}
                        {course.description || 'No description available.'}
                      </p>
                    </div>
                  ))}
              </div>
            )}
          </>
        )}
      </section>

      {selectedCourseId && (
        <section className="director-course-card">
          <h3>Course Modules</h3>

          {loadingModules ? (
            <p>Loading modules...</p>
          ) : modules.length === 0 ? (
            <p>No modules have been added to this course yet.</p>
          ) : (
            <>
              <label htmlFor="director-module-select">
                Select a module
              </label>

              <select
                id="director-module-select"
                value={selectedModuleId}
                onChange={(event) =>
                  setSelectedModuleId(event.target.value)
                }
              >
                <option value="">Select a module</option>

                {modules.map((module) => (
                  <option
                    key={getId(module)}
                    value={String(getId(module))}
                  >
                    {module.moduleOrder != null
                      ? `${module.moduleOrder}. `
                      : ''}
                    {module.title ?? 'Untitled module'}
                  </option>
                ))}
              </select>

              {modules
                .filter(
                  (module) =>
                    String(getId(module)) === selectedModuleId
                )
                .map((module) => (
                  <div
                    className="director-course-details"
                    key={getId(module)}
                  >
                    <h4>{module.title}</h4>
                    <p>
                      {module.description || 'No description available.'}
                    </p>
                  </div>
                ))}
            </>
          )}
        </section>
      )}

      {selectedModuleId && (
        <section className="director-course-card">
          <h3>Learning Materials</h3>

          {loadingMaterials ? (
            <p>Loading learning materials...</p>
          ) : materials.length === 0 ? (
            <p>No materials have been uploaded to this module yet.</p>
          ) : (
            <div className="director-material-list">
              {materials.map((material) => {
                const materialId = getId(material);

                return (
                  <article
                    className="director-material-item"
                    key={materialId}
                  >
                    <div>
                      <strong>
                        {material.originalName ?? 'Learning material'}
                      </strong>
                      <p>{formatFileSize(material.size)}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDownload(material)}
                      disabled={downloadingId === String(materialId)}
                    >
                      {downloadingId === String(materialId)
                        ? 'Downloading...'
                        : 'Download'}
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
