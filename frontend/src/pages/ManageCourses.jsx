import { useEffect, useState } from 'react';
import './ManageCourses.css';
import { apiRequest, downloadLearningMaterial } from '../api';

function getId(item) {
  return item?.id ?? item?.courseId ?? item?.moduleId;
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
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [modules, setModules] = useState([]);
  const [selectedModuleId, setSelectedModuleId] = useState('');
  const [materials, setMaterials] = useState([]);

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

  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [savingCourse, setSavingCourse] = useState(false);
  const [savingModule, setSavingModule] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadCourses();
  }, []);

  useEffect(() => {
    if (selectedModuleId) {
      loadMaterials(selectedModuleId);
    } else {
      setMaterials([]);
    }
  }, [selectedModuleId]);

  async function loadCourses(preferredId = '') {
    setLoading(true);
    setError('');

    try {
      const result = await apiRequest('/api/courses');
      const list = Array.isArray(result) ? result : [];

      setCourses(list);

      const nextId = list.some(
        (course) => String(getId(course)) === String(preferredId)
      )
        ? String(preferredId)
        : list.length > 0
          ? String(getId(list[0]))
          : '';

      setSelectedCourseId(nextId);

      if (nextId) {
        await loadModules(nextId);
      } else {
        setModules([]);
        setSelectedModuleId('');
        setMaterials([]);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function loadModules(courseId, preferredModuleId = '') {
    if (!courseId) {
      setModules([]);
      setSelectedModuleId('');
      return;
    }

    setError('');

    try {
      const result = await apiRequest(
        `/api/courses/${courseId}/modules`
      );

      const list = Array.isArray(result) ? result : [];

      list.sort(
        (a, b) => Number(a.moduleOrder ?? 0) - Number(b.moduleOrder ?? 0)
      );

      setModules(list);

      const nextId = list.some(
        (module) => String(getId(module)) === String(preferredModuleId)
      )
        ? String(preferredModuleId)
        : list.length > 0
          ? String(getId(list[0]))
          : '';

      setSelectedModuleId(nextId);
    } catch (err) {
      setModules([]);
      setSelectedModuleId('');
      setMaterials([]);
      setError(getErrorMessage(err));
    }
  }

  async function loadMaterials(moduleId) {
    if (!moduleId) {
      setMaterials([]);
      return;
    }

    try {
      const result = await apiRequest(
        `/api/modules/${moduleId}/materials`
      );

      setMaterials(Array.isArray(result) ? result : []);
    } catch (err) {
      setMaterials([]);
      setError(getErrorMessage(err));
    }
  }

  async function handleCreateCourse(event) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSavingCourse(true);

    try {
      const created = await apiRequest('/api/courses', {
        method: 'POST',
        body: JSON.stringify(courseForm),
      });

      setCourseForm({
        title: '',
        courseCode: '',
        description: '',
      });

      const createdId = created?.id ?? created?.courseId ?? '';

      await loadCourses(createdId ? String(createdId) : '');
      setSuccess('Course created successfully.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSavingCourse(false);
    }
  }

  async function handleCreateModule(event) {
    event.preventDefault();

    if (!selectedCourseId) {
      setError('Please select a course first.');
      return;
    }

    setError('');
    setSuccess('');
    setSavingModule(true);

    try {
      await apiRequest(
        `/api/courses/${selectedCourseId}/modules`,
        {
          method: 'POST',
          body: JSON.stringify({
            ...moduleForm,
            moduleOrder: Number(moduleForm.moduleOrder),
          }),
        }
      );

      setModuleForm({
        title: '',
        description: '',
        moduleOrder: String(modules.length + 1),
      });

      await loadModules(selectedCourseId);
      setSuccess('Module created successfully.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSavingModule(false);
    }
  }

  async function handleUploadMaterial(event) {
    event.preventDefault();

    if (!selectedModuleId) {
      setError('Please select a module first.');
      return;
    }

    if (!selectedFile) {
      setError('Please choose a file to upload.');
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError('File size must not exceed 10 MB.');
      return;
    }

    setError('');
    setSuccess('');
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      await apiRequest(
        `/api/modules/${selectedModuleId}/materials`,
        {
          method: 'POST',
          body: formData,
        }
      );

      setSelectedFile(null);

      const fileInput = document.getElementById('learning-material-file');
      if (fileInput) fileInput.value = '';

      await loadMaterials(selectedModuleId);
      setSuccess('Learning material uploaded successfully.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  }

  
async function handleDownloadMaterial(material) {
  setError('');
  setSuccess('');
  setDownloadingId(material.id);

  try {
    await downloadLearningMaterial(
      material.id,
      material.originalName
    );
  } catch (err) {
    setError(getErrorMessage(err));
  } finally {
    setDownloadingId(null);
  }
}


  return (
    <div className="manage-courses-page">
      <h1>Manage Courses</h1>
      <p>Create courses, organize modules, and upload learning materials.</p>

      {error && (
        <div className="mc-message mc-error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="mc-message mc-success" role="status">
          {success}
        </div>
      )}

      <section className="mc-card">
        <h2>Create Course</h2>

        <form onSubmit={handleCreateCourse} className="mc-form">
          <label>
            Course Title
            <input
              required
              value={courseForm.title}
              onChange={(event) =>
                setCourseForm({ ...courseForm, title: event.target.value })
              }
              placeholder="e.g. Advanced Java Programming"
            />
          </label>

          <label>
            Course Code
            <input
              required
              value={courseForm.courseCode}
              onChange={(event) =>
                setCourseForm({
                  ...courseForm,
                  courseCode: event.target.value,
                })
              }
              placeholder="e.g. SEng3062"
            />
          </label>

          <label>
            Description
            <textarea
              value={courseForm.description}
              onChange={(event) =>
                setCourseForm({
                  ...courseForm,
                  description: event.target.value,
                })
              }
              placeholder="Describe this course"
              rows={3}
            />
          </label>

          <button type="submit" disabled={savingCourse}>
            {savingCourse ? 'Creating...' : 'Create Course'}
          </button>
        </form>
      </section>

      <section className="mc-card">
        <h2>Manage Modules</h2>

        <label>
          Select Course
          <select
            value={selectedCourseId}
            onChange={(event) => {
              const courseId = event.target.value;
              setSelectedCourseId(courseId);
              setSuccess('');
              loadModules(courseId);
            }}
          >
            <option value="">-- Select a course --</option>
            {courses.map((course) => (
              <option key={getId(course)} value={getId(course)}>
                {course.title}
                {course.courseCode ? ` (${course.courseCode})` : ''}
              </option>
            ))}
          </select>
        </label>

        {selectedCourseId && (
          <>
            <form onSubmit={handleCreateModule} className="mc-form">
              <h3>Create Module</h3>

              <label>
                Module Title
                <input
                  required
                  value={moduleForm.title}
                  onChange={(event) =>
                    setModuleForm({
                      ...moduleForm,
                      title: event.target.value,
                    })
                  }
                  placeholder="e.g. Introduction to Java"
                />
              </label>

              <label>
                Description
                <textarea
                  value={moduleForm.description}
                  onChange={(event) =>
                    setModuleForm({
                      ...moduleForm,
                      description: event.target.value,
                    })
                  }
                  placeholder="Describe this module"
                  rows={3}
                />
              </label>

              <label>
                Module Order
                <input
                  required
                  type="number"
                  min="1"
                  value={moduleForm.moduleOrder}
                  onChange={(event) =>
                    setModuleForm({
                      ...moduleForm,
                      moduleOrder: event.target.value,
                    })
                  }
                />
              </label>

              <button type="submit" disabled={savingModule}>
                {savingModule ? 'Creating...' : 'Create Module'}
              </button>
            </form>

            <h3>Existing Modules</h3>

            {modules.length === 0 ? (
              <p>No modules found for this course yet.</p>
            ) : (
              <div className="mc-module-list">
                {modules.map((module) => (
                  <article className="mc-module" key={getId(module)}>
                    <strong>
                      {module.moduleOrder != null
                        ? `${module.moduleOrder}. `
                        : ''}
                      {module.title}
                    </strong>
                    {module.description && <p>{module.description}</p>}
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        {loading && <p>Loading courses...</p>}
      </section>

      <section className="mc-card">
        <h2>Learning Materials</h2>
        <p>
          Upload course notes, PDFs, Word documents, PowerPoint slides, and
          other supported files to a module.
        </p>

        <label>
          Select Module
          <select
            value={selectedModuleId}
            onChange={(event) => setSelectedModuleId(event.target.value)}
            disabled={modules.length === 0}
          >
            <option value="">-- Select a module --</option>
            {modules.map((module) => (
              <option key={getId(module)} value={getId(module)}>
                {module.moduleOrder != null
                  ? `${module.moduleOrder}. `
                  : ''}
                {module.title}
              </option>
            ))}
          </select>
        </label>

        {selectedModuleId && (
          <>
            <form onSubmit={handleUploadMaterial} className="mc-form">
              <label>
                Choose File (maximum 10 MB)
                <input
                  id="learning-material-file"
                  type="file"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.zip,.jpg,.jpeg,.png"
                  onChange={(event) =>
                    setSelectedFile(event.target.files?.[0] ?? null)
                  }
                  required
                />
              </label>

              {selectedFile && (
                <p>
                  Selected: {selectedFile.name} (
                  {formatFileSize(selectedFile.size)})
                </p>
              )}

              <button type="submit" disabled={uploading}>
                {uploading ? 'Uploading...' : 'Upload Learning Material'}
              </button>
            </form>

            <h3>Uploaded Materials</h3>

            {materials.length === 0 ? (
              <p>No learning materials uploaded to this module yet.</p>
            ) : (
              <div className="mc-material-list">
                {materials.map((material) => (
                  <article className="mc-material" key={material.id}>
                    <div>
                      <strong>{material.originalName}</strong>
                      <p>{formatFileSize(material.size)}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDownloadMaterial(material)}
                      disabled={downloadingId === material.id}
                    >
                      {downloadingId === material.id
                        ? 'Downloading...'
                        : 'Download'}
                    </button>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
