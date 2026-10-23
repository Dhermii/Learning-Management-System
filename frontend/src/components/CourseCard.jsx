
function CourseCard({
  course,
  onClick,
  actionLabel = 'View Course',
}) {
  const title = course?.title || course?.name || 'Untitled Course';
  const description =
    course?.description || 'No description available.';
  const courseCode = course?.courseCode || course?.code;
  const teacherName =
    course?.teacherName ||
    course?.teacher?.fullName ||
    course?.teacher?.username;

  return (
    <article className="course-card">
      <div className="course-card-top">
        <div className="course-card-icon">
          {title.charAt(0).toUpperCase()}
        </div>

        {courseCode && (
          <span className="course-code">
            {courseCode}
          </span>
        )}
      </div>

      <div className="course-card-body">
        <h3>{title}</h3>
        <p className="course-description">{description}</p>

        {teacherName && (
          <p className="course-teacher">
            Teacher: {teacherName}
          </p>
        )}
      </div>

      {onClick && (
        <div className="course-card-footer">
          <button
            type="button"
            className="course-card-button"
            onClick={() => onClick(course)}
          >
            {actionLabel}
          </button>
        </div>
      )}
    </article>
  );
}

export default CourseCard;
