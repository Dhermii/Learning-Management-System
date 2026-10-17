
import { useEffect, useState } from 'react';
import { apiRequest, downloadLearningMaterial } from '../api';
import './LearningMaterials.css';

function getId(item) {
  return item?.id ?? item?.moduleId ?? item?.courseId ?? item?.materialId;
}

function getErrorMessage(error) {
  return error instanceof Error
    ? error.message
    : 'Could not load learning materials.';
}

function formatFileSize(bytes) {
  if (bytes == null) return '';
  if (bytes < 1024) return `${bytes} bytes`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function LearningMaterials({ courses = [] }) {
  const [courseMaterials, setCourseMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloadingId, setDownloadingId] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function loadMaterials() {
      setLoading(true);
      setError('');

      try {
        const results = await Promise.all(
          courses.map(async (course) => {
            const courseId = getId(course);

            if (!courseId) {
              return { course, modules: [] };
            }

            const modulesResponse = await apiRequest(
              `/api/courses/${courseId}/modules`,
            );

            const modules = Array.isArray(modulesResponse)
              ? modulesResponse
              : [];

            const moduleResults = await Promise.all(
              modules.map(async (module) => {
                const moduleId = getId(module);

                if (!moduleId) {
                  return { module, materials: [] };
                }

                try {
                  const response = await apiRequest(
                    `/api/modules/${moduleId}/materials`,
                  );

                  return {
                    module,
                    materials: Array.isArray(response) ? response : [],
                  };
                } catch (err) {
                  // Keep other modules visible if one fails.
                  return {
                    module,
                    materials: [],
                    error: getErrorMessage(err),
                  };
                }
              }),
            );

            return { course, modules: moduleResults };
          }),
        );

        if (!cancelled) {
          setCourseMaterials(results);
        }
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadMaterials();

    return () => {
      cancelled = true;
    };
  }, [courses]);

  async function handleDownload(material) {
    const materialId = getId(material);

    if (!materialId) {
      setError('This material has no valid ID.');
      return;
    }

    setError('');
    setDownloadingId(materialId);

    try {
      await downloadLearningMaterial(
        materialId,
        material.originalName || 'learning-material',
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDownloadingId(null);
    }
  }

  if (loading) {
    return (
      <section className="student-materials-page">
        <h2>Learning Materials</h2>
        <p>Loading your learning materials...</p>
      </section>
    );
  }

  return (
    <section className="student-materials-page">
      <div className="student-materials-heading">
        <div>
          <h2>Learning Materials</h2>
          <p>Study resources uploaded by your teachers.</p>
        </div>
        <span className="materials-count">
          {courseMaterials.reduce(
            (total, item) =>
              total +
              item.modules.reduce(
                (count, moduleItem) =>
                  count + moduleItem.materials.length,
                0,
              ),
            0,
          )}{' '}
          files
        </span>
      </div>

      {error && <p className="materials-error">{error}</p>}

      {courses.length === 0 && (
        <div className="materials-empty">
          <h3>No enrolled courses yet</h3>
          <p>Enroll in a course to access its learning materials.</p>
        </div>
      )}

      {courseMaterials.map(({ course, modules }) => (
        <article
          className="student-material-course"
          key={getId(course)}
        >
          <h3>{course.title || course.courseTitle || 'Course'}</h3>
          <p className="student-material-course-code">
            Course code: {course.code || course.courseCode || '—'}
          </p>

          {modules.length === 0 && (
            <p>No modules or materials are available yet.</p>
          )}

          {modules.map(({ module, materials, error: moduleError }) => (
            <section
              className="student-material-module"
              key={getId(module)}
            >
              <h4>
                {module.title ||
                  module.moduleTitle ||
                  module.name ||
                  'Course Module'}
              </h4>

              {moduleError && (
                <p className="materials-error">
                  Could not load this module's materials.
                </p>
              )}

              {!moduleError && materials.length === 0 && (
                <p className="no-module-materials">
                  No materials uploaded for this module yet.
                </p>
              )}

              {materials.map((material) => (
                <div
                  className="student-material-row"
                  key={getId(material)}
                >
                  <div className="student-material-file">
                    <span className="student-material-icon">📄</span>
                    <div className="student-material-file-info">
                      <strong>
                        {material.originalName || 'Learning material'}
                      </strong>
                      <span>
                        {formatFileSize(material.size)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="student-material-download"
                    disabled={downloadingId === getId(material)}
                    onClick={() => handleDownload(material)}
                  >
                    {downloadingId === getId(material)
                      ? 'Downloading...'
                      : 'Download'}
                  </button>
                </div>
              ))}
            </section>
          ))}
        </article>
      ))}
    </section>
  );
}
